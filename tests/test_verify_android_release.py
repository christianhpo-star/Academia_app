import hashlib
import tempfile
import unittest
from pathlib import Path
from verify_android_release import check_identity, check_badging, check_manifest, check_certificate, read_bundle

APP = 'br.com.example.forja'
CERT = 'a' * 64
SHA = 'b' * 40
BADGING = (f"package: name='{APP}' versionCode='2' versionName='0.2'\n"
           "targetSdkVersion:'36'\nuses-permission: name='android.permission.INTERNET'\n")
MANIFEST = ('A: android:allowBackup(0x01010280)=(type 0x12)0x0\n'
            'A: android:fullBackupContent(0x010104eb)=(type 0x12)0x0\n'
            'A: android:usesCleartextTraffic(0x010104ec)=(type 0x12)0x0\n'
            'A: android:dataExtractionRules(0x01010603)=@0x7f120001\n')
SIGNER = f'Signer #1 certificate SHA-256 digest: {CERT}\n'


class ReleaseGateTest(unittest.TestCase):
    def test_identity_and_monotonic_version(self):
        check_identity(APP, 2, 1, CERT, SHA)
        for args in [(APP + '.debug', 2, 1, CERT, SHA), (APP, 1, 1, CERT, SHA),
                     (APP, 1, 2, CERT, SHA), (APP, 2, 1, 'x', SHA), (APP, 2, 1, CERT, 'main')]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                check_identity(*args)

    def test_badging(self):
        self.assertEqual(check_badging(BADGING, APP, 2), ['android.permission.INTERNET'])
        for bad in [BADGING.replace(APP, APP + '.debug'), BADGING.replace("versionCode='2'", "versionCode='1'"),
                    BADGING.replace("'36'", "'35'"), BADGING + 'application-debuggable\n',
                    BADGING + "uses-permission: name='android.permission.CAMERA'\n"]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                check_badging(bad, APP, 2)

    def test_manifest(self):
        check_manifest(MANIFEST)
        for attr in ['allowBackup', 'fullBackupContent', 'usesCleartextTraffic', 'dataExtractionRules']:
            with self.subTest(attr=attr), self.assertRaises(ValueError):
                check_manifest('\n'.join(x for x in MANIFEST.splitlines() if attr not in x))
        with self.assertRaises(ValueError):
            check_manifest(MANIFEST + 'A: android:debuggable(0x0101000f)=(type 0x12)0xffffffff\n')

    def test_pinned_bundle(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'bundle.json'
            path.write_bytes(b'{"files": []}')
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            self.assertEqual(read_bundle(path, digest), {'files': []})
            path.write_bytes(b'{"files": []} ')
            with self.assertRaises(ValueError):
                read_bundle(path, digest)

    def test_pinned_signer(self):
        check_certificate(SIGNER, CERT)
        check_certificate(SIGNER.upper().replace('SIGNER', 'Signer').replace('CERTIFICATE SHA-256 DIGEST', 'certificate SHA-256 digest'), CERT)
        for bad in ['', SIGNER.replace(CERT, 'c' * 64), SIGNER + SIGNER.replace('#1', '#2')]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                check_certificate(bad, CERT)


if __name__ == '__main__':
    unittest.main()
