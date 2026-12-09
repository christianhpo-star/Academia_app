"""Synthetic checks for the Android CI safeguards; no SDK required."""
import hashlib
import json
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from android_debug_ci import A, APP_ID, CORE, check_lock, harden, verify_assets


class AndroidCiTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.work = Path(self.tmp.name)

    def write(self, path, data):
        target = self.work / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(data, encoding='utf-8')
        return target

    def lock(self, url='https://registry.npmjs.org/package/-/package.tgz'):
        packages = {'': {}}
        for name in ('@capacitor/core', '@capacitor/android', '@capacitor/cli'):
            packages['node_modules/' + name] = {'version': CORE, 'resolved': url,
                                                'integrity': 'sha512-YWJjZA=='}
        self.write('package-lock.json', json.dumps({'lockfileVersion': 3, 'packages': packages}))

    def test_lock_and_external_source(self):
        self.lock()
        self.assertEqual(check_lock(self.work), 3)
        self.lock('https://example.invalid/unreviewed.tgz')
        with self.assertRaisesRegex(ValueError, 'Unexpected dependency source'):
            check_lock(self.work)

    def template(self, extra=''):
        self.write('capacitor.config.json', json.dumps({'appId': APP_ID, 'webDir': 'www',
            'server': {'hostname': 'localhost', 'androidScheme': 'https',
                       'cleartext': False, 'allowNavigation': []},
            'android': {'allowMixedContent': False}}))
        return self.write('android/app/src/main/AndroidManifest.xml',
            '<manifest xmlns:android="http://schemas.android.com/apk/res/android">'
            '<application android:allowBackup="true"/>'
            '<uses-permission android:name="android.permission.INTERNET"/>'
            + extra + '</manifest>')

    def test_harden(self):
        path = self.template()
        harden(self.work)
        app = ET.parse(path).getroot().find('application')
        for name in ('allowBackup', 'fullBackupContent', 'usesCleartextTraffic'):
            self.assertEqual(app.get(A + name), 'false')

    def test_unexpected_permission(self):
        self.template('<uses-permission android:name="android.permission.READ_CONTACTS"/>')
        with self.assertRaisesRegex(ValueError, 'Unexpected template permissions'):
            harden(self.work)

    def test_assets(self):
        apk = self.work / 'fixture.apk'
        data = b'test'
        report = {'files': [{'path': 'app.js', 'sha256': hashlib.sha256(data).hexdigest()}]}
        with zipfile.ZipFile(apk, 'w') as z:
            z.writestr('assets/public/app.js', data)
            z.writestr('assets/public/cordova.js', '')
        self.assertEqual(verify_assets(apk, report), 1)
        with zipfile.ZipFile(apk, 'a') as z:
            z.writestr('assets/public/backup.json', '{}')
        with self.assertRaisesRegex(ValueError, 'allowlist'):
            verify_assets(apk, report)

    def test_asset_hash_mismatch(self):
        apk = self.work / 'fixture.apk'
        with zipfile.ZipFile(apk, 'w') as z:
            z.writestr('assets/public/app.js', 'unexpected')
        with self.assertRaisesRegex(ValueError, 'hash mismatch'):
            verify_assets(apk, {'files': [{'path': 'app.js', 'sha256': '0' * 64}]})


if __name__ == '__main__':
    unittest.main()
