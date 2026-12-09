"""Test preparation in disposable synthetic Git repositories, without Android SDK."""
import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from prepare_android_debug import prepare, SW_GUARD, EMBEDDED_GUARD, CAPACITOR_VERSION


class DebugWorkspaceTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.repo = self.root / 'source'
        self.repo.mkdir()
        self.git('init', '-q')
        self.git('config', 'user.email', 'fixture@example.invalid')
        self.git('config', 'user.name', 'Fixture')
        self.app = SW_GUARD + "navigator.serviceWorker.register('./sw.js');}\n"
        self.put('app.js', self.app)
        self.put('index.html', '<html><head><script src="./app.js"></script><link rel="stylesheet" href="./styles.css"></head></html>')
        self.put('styles.css', 'body{}')
        self.put('manifest.webmanifest', '{"icons":[{"src":"./icons/icon-192.png"}]}')
        self.put('icons/icon-192.png', 'synthetic icon')
        self.put('assets/muay/adductors-start.webp', 'synthetic visual')
        self.put('sw.js', "const APP_FILES=['./','./app.js','./styles.css','./manifest.webmanifest','./icons/icon-192.png'];const VISUAL_FILES=['./assets/muay/adductors-start.webp'];")
        self.put('backup.json', '{"synthetic":"exclude"}')
        self.commit()
        self.out = self.root / 'debug'
        self.app_id = 'br.com.forja.app.debug'

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.repo), *args])

    def put(self, path, text):
        p = self.repo / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding='utf-8')

    def commit(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'Synthetic fixture')
        self.sha = self.git('rev-parse', 'HEAD').decode().strip()

    def prepare(self, **kwargs):
        return prepare(self.repo, kwargs.get('ref', self.sha), kwargs.get('out', self.out), kwargs.get('app_id', self.app_id))

    def test_prepare_isolated_workspace(self):
        result = self.prepare()
        config = json.loads((self.out / 'capacitor.config.json').read_text())
        pkg = json.loads((self.out / 'package.json').read_text())
        self.assertEqual(config['appId'], self.app_id)
        self.assertEqual(config['webDir'], 'www')
        self.assertEqual(config['server']['androidScheme'], 'https')
        self.assertFalse(config['server']['cleartext'])
        self.assertNotIn('url', config['server'])
        self.assertTrue(pkg['private'])
        self.assertTrue(all(v == CAPACITOR_VERSION for v in [*pkg['dependencies'].values(), *pkg['devDependencies'].values()]))
        self.assertEqual((self.repo / 'app.js').read_text(), self.app)
        self.assertEqual((self.out / 'www/app.js').read_text(), self.app.replace(SW_GUARD, EMBEDDED_GUARD))
        self.assertFalse((self.out / 'www/backup.json').exists())
        self.assertFalse((self.out / 'node_modules').exists())
        self.assertFalse((self.out / 'android').exists())
        self.assertFalse(result['apkBuilt'])
        self.assertFalse(result['lockfileGenerated'])
        for row in result['files']:
            actual = hashlib.sha256((self.out / 'www' / row['path']).read_bytes()).hexdigest()
            self.assertEqual(actual, row['sha256'])
            self.assertEqual(actual == row['sourceSha256'], row['path'] != 'app.js')
        self.assertEqual(json.loads((self.out / 'bundle-manifest.json').read_text()), result)
        self.assertEqual(self.git('status', '--porcelain'), b'')

    def test_reject_branch_instead_of_sha(self):
        with self.assertRaisesRegex(ValueError, 'full reviewed'):
            self.prepare(ref='HEAD')

    def test_reject_release_identity(self):
        with self.assertRaisesRegex(ValueError, 'ending in'):
            self.prepare(app_id='br.com.forja.app')

    def test_reject_source_output_and_existing_output(self):
        with self.assertRaisesRegex(ValueError, 'outside'):
            self.prepare(out=self.repo / 'generated')
        self.out.mkdir()
        (self.out / 'keep').write_text('preserve')
        with self.assertRaisesRegex(ValueError, 'nonexistent'):
            self.prepare()
        self.assertEqual((self.out / 'keep').read_text(), 'preserve')

    def test_fail_closed_on_changed_service_worker(self):
        self.put('app.js', self.app.replace(SW_GUARD, 'if(true){'))
        self.commit()
        with self.assertRaisesRegex(ValueError, 'registration changed'):
            self.prepare()
        self.assertFalse(self.out.exists())

    def test_fail_closed_on_multiple_registrations(self):
        self.put('app.js', self.app + self.app)
        self.commit()
        with self.assertRaisesRegex(ValueError, 'registration changed'):
            self.prepare()
        self.assertFalse(self.out.exists())

    def test_uses_committed_not_uncommitted_bytes(self):
        self.put('app.js', 'uncommitted content')
        self.prepare()
        self.assertEqual((self.out / 'www/app.js').read_text(), self.app.replace(SW_GUARD, EMBEDDED_GUARD))
        self.assertEqual((self.repo / 'app.js').read_text(), 'uncommitted content')


if __name__ == '__main__':
    unittest.main()
