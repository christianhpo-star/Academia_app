import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import apply_android_brand as brand

PATHS = ['M43.4 33.5H86.7L75.4 46.6H54.6L50.3 56.9H66.1L55.6 69H45.5L37.3 89.1H22.6Z',
         'M62.6 81.8L82.4 61.7H72.8L85 49.2H101.6V65.7L89.3 78.4V68.1L73.5 84.4Z']


class NativeBrandTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.work = Path(self.tmp.name)
        self.main = self.work / 'android/app/src/main'
        (self.main / 'res/values').mkdir(parents=True)
        self.manifest = self.main / 'AndroidManifest.xml'
        self.manifest.write_text(f'<manifest xmlns:android="{brand.NS}"><uses-permission android:name="android.permission.INTERNET"/><application android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round" android:allowBackup="false"/></manifest>')
        self.styles = self.main / 'res/values/styles.xml'
        self.styles.write_text('<resources><style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar"><item name="android:background">@null</item></style><style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"><item name="android:background">@drawable/splash</item></style></resources>')
        (self.work / 'www').mkdir()
        self.web = self.work / 'www/index.html'
        self.web.write_text('synthetic web')

    def test_reject_unapproved_mark_before_write(self):
        raw = self.manifest.read_bytes()
        with self.assertRaises(ValueError):
            brand.apply(self.work, self.web)
        self.assertEqual(self.manifest.read_bytes(), raw)

    @patch.object(brand, 'read_mark', return_value=PATHS)
    def test_resource_refs_and_security_preserved(self, _):
        report = brand.apply(self.work, 'unused')
        self.assertEqual(len(report['nativeResources']), 11)
        root = ET.parse(self.manifest).getroot()
        app = root.find('application')
        self.assertEqual(app.get(brand.A+'icon'), '@mipmap/forja_launcher')
        self.assertEqual(app.get(brand.A+'allowBackup'), 'false')
        self.assertEqual(root.find('uses-permission').get(brand.A+'name'), 'android.permission.INTERNET')
        self.assertEqual(self.web.read_text(), 'synthetic web')
        self.assertFalse(report['compiled'])
        self.assertEqual(report, brand.apply(self.work, 'unused'))

    @patch.object(brand, 'read_mark', return_value=PATHS)
    def test_versioned_icons_and_splash(self, _):
        brand.apply(self.work, 'unused')
        res = self.main / 'res'
        for version in (26, 33):
            for name in ('forja_launcher', 'forja_launcher_round'):
                root = ET.parse(res / f'mipmap-anydpi-v{version}/{name}.xml').getroot()
                self.assertEqual(root.find('foreground').get(brand.A+'drawable'), '@drawable/forja_foreground')
                self.assertEqual(root.find('monochrome') is not None, version == 33)
        launch = ET.parse(self.styles).getroot().find("style[@name='AppTheme.NoActionBarLaunch']")
        self.assertEqual(launch.find("item[@name='windowSplashScreenAnimatedIcon']").text, '@drawable/forja_splash_mark')
        self.assertEqual(launch.find("item[@name='postSplashScreenTheme']").text, '@style/AppTheme.NoActionBar')
        foreground = ET.parse(res / 'drawable/forja_foreground.xml').getroot()
        self.assertEqual([p.get(brand.A+'pathData') for p in foreground.find('group')], PATHS)

    @patch.object(brand, 'read_mark', return_value=PATHS)
    def test_template_drift_rejected(self, _):
        self.styles.write_text('<resources/>')
        old = self.manifest.read_bytes()
        with self.assertRaises(ValueError):
            brand.apply(self.work, 'unused')
        self.assertEqual(old, self.manifest.read_bytes())


if __name__ == '__main__':
    unittest.main()
