import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import prepare_android_release as release


class ReleasePreparationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.work = Path(self.tmp.name)
        self.bundle = self.work / 'reviewed.json'
        www = self.work / 'www'
        www.mkdir()
        rows = []
        for i in range(58):
            name = f'{i}.txt'
            data = f'synthetic-{i}'.encode()
            (www / name).write_bytes(data)
            rows.append({'path': name, 'bytes': len(data), 'sha256': release.sha(data)})
        self.bundle.write_text(json.dumps({'commit': release.SOURCE, 'personalMealBundle': False, 'files': rows}))
        (self.work / 'package-lock.json').write_bytes(b'synthetic-lock')
        (self.work / 'package.json').write_bytes(b'synthetic-package')
        for key, value in [('BUNDLE_SHA', release.sha(self.bundle.read_bytes())),
                           ('LOCK_SHA', release.sha(b'synthetic-lock')),
                           ('PACKAGE_BLOB', release.git_blob(b'synthetic-package'))]:
            p = patch.object(release, key, value)
            p.start()
            self.addCleanup(p.stop)
        self.config = self.work / 'capacitor.config.json'
        self.config.write_text(json.dumps(release.config_for(release.APP_ID + '.debug', 'FORJA (teste)')))

    def native(self):
        release.identity(self.work, self.bundle, True)
        app = self.work / 'android/app'
        self.main = app / 'src/main'
        (self.main / 'res/values').mkdir(parents=True)
        (app / 'build.gradle').write_text('namespace = "br.com.forja.app"\napplicationId "br.com.forja.app"\nversionCode 1\nversionName "1.0"\n')
        (self.main / 'res/values/strings.xml').write_text('<resources><string name="app_name">FORJA</string><string name="title_activity_main">FORJA</string></resources>')
        self.manifest = self.main / 'AndroidManifest.xml'
        self.manifest.write_text(f'<manifest xmlns:android="{release.NS}"><uses-permission android:name="android.permission.INTERNET"/><application android:allowBackup="true"/></manifest>')

    def test_requires_first_install_confirmation(self):
        old = self.config.read_bytes()
        with self.assertRaises(ValueError):
            release.identity(self.work, self.bundle, False)
        self.assertEqual(old, self.config.read_bytes())

    def test_identity_preserves_web_origin(self):
        result = release.identity(self.work, self.bundle, True)
        self.assertEqual(result['versionCode'], 1)
        self.assertEqual(json.loads(self.config.read_text()), release.config_for(release.APP_ID, 'FORJA'))
        self.assertFalse(result['signed'])
        self.assertEqual(result, release.identity(self.work, self.bundle, True))

    def test_update_requires_installed_version_2(self):
        old=self.config.read_bytes()
        for code in (None,0,1,3):
            with self.assertRaises(ValueError):
                release.identity_update(self.work,self.bundle,code)
            self.assertEqual(old,self.config.read_bytes())
        result=release.identity_update(self.work,self.bundle,2)
        self.assertEqual(result['targetVersionCode'],3)
        self.assertEqual(result['versionName'],'1.0.2')
        self.assertFalse(result['installedIdentityVerified'])

    def test_rejects_changed_bundle_and_web(self):
        raw = self.bundle.read_bytes()
        self.bundle.write_bytes(raw + b' ')
        with self.assertRaises(ValueError):
            release.identity(self.work, self.bundle, True)
        self.bundle.write_bytes(raw)
        (self.work / 'www/0.txt').write_bytes(b'tampered')
        with self.assertRaises(ValueError):
            release.identity(self.work, self.bundle, True)

    def test_rejects_extra_asset_and_lock(self):
        extra = self.work / 'www/secret.txt'
        extra.write_text('synthetic')
        with self.assertRaises(ValueError):
            release.identity(self.work, self.bundle, True)
        extra.unlink()
        (self.work / 'package-lock.json').write_bytes(b'drift')
        with self.assertRaises(ValueError):
            release.identity(self.work, self.bundle, True)

    def test_harden_backup_and_permissions(self):
        self.native()
        report = release.harden(self.work, self.bundle)
        self.assertEqual(report['webAssetsVerified'], 58)
        app = ET.parse(self.manifest).getroot().find('application')
        for key in ('allowBackup', 'fullBackupContent', 'usesCleartextTraffic', 'debuggable'):
            self.assertEqual(app.get(release.A+key), 'false')
        policy = ET.parse(self.main / 'res/xml/forja_data_extraction_rules.xml').getroot()
        for mode in ('cloud-backup', 'device-transfer'):
            self.assertEqual({(n.get('domain'), n.get('path')) for n in policy.find(mode)}, {(d, '.') for d in release.DOMAINS})
        self.assertEqual(report, release.harden(self.work, self.bundle))

    def test_rejects_extra_permission_without_write(self):
        self.native()
        raw = self.manifest.read_text().replace('<application', '<uses-permission android:name="android.permission.CAMERA"/><application')
        self.manifest.write_text(raw)
        with self.assertRaises(ValueError):
            release.harden(self.work, self.bundle)
        self.assertEqual(self.manifest.read_text(), raw)

    def test_rejects_signing_configuration(self):
        self.native()
        gradle = self.work / 'android/app/build.gradle'
        gradle.write_text(gradle.read_text() + 'signingConfig signingConfigs.debug\n')
        with self.assertRaises(ValueError):
            release.harden(self.work, self.bundle)


if __name__ == '__main__':
    unittest.main()
