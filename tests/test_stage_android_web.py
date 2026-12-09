"""Synthetic Git fixtures; no FORJA personal records, dependencies, or network."""
import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location('stage_android_web', Path(__file__).resolve().parents[1] / 'scripts/stage_android_web.py')
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class StageTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        self.git('init', '-q')
        self.git('config', 'user.email', 'test@example.invalid')
        self.git('config', 'user.name', 'Synthetic fixture')
        self.put('index.html', '<html><head><script src="./app.js?v=1"></script><link href="./styles.css" rel="stylesheet"></head></html>')
        self.put('app.js', '/* committed */')
        self.put('styles.css', 'body{}')
        self.put('manifest.webmanifest', json.dumps({'icons': [{'src': './icons/icon-192.png'}]}))
        self.put('icons/icon-192.png', b'fake-icon')
        self.put('assets/muay/adductors-start.webp', b'fake-media')
        self.put('sw.js', "const APP_FILES=['./','./app.js?v=1','./styles.css','./manifest.webmanifest','./icons/icon-192.png']; const VISUAL_FILES=['./assets/muay/adductors-start.webp'];")
        self.put('backup.json', '{"synthetic":"must not copy"}')
        self.put('docs/private.md', 'synthetic excluded content')
        self.commit()

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.repo), *args])

    def put(self, name, data):
        target = self.repo / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data if isinstance(data, bytes) else data.encode())

    def commit(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'fixture')

    def stage(self):
        return MODULE.stage(self.repo, 'HEAD', self.root / 'output')

    def test_committed_allowlist_and_hashes(self):
        self.put('app.js', 'UNCOMMITTED')
        self.put('untracked-secret.txt', 'synthetic excluded')
        report = self.stage()
        web = self.root / 'output/www'
        self.assertEqual((web / 'app.js').read_text(), '/* committed */')
        self.assertFalse((web / 'backup.json').exists())
        self.assertFalse((web / 'docs').exists())
        self.assertFalse((web / 'untracked-secret.txt').exists())
        self.assertEqual(len(report['files']), 7)
        self.assertFalse(report['nativeRuntimeValidated'])
        self.assertEqual(report['commit'], self.git('rev-parse', 'HEAD').decode().strip())
        self.assertTrue(all(len(r['sha256']) == 64 for r in report['files']))
        with self.assertRaisesRegex(ValueError, 'already exists'):
            self.stage()

    def test_reject_unapproved_path(self):
        path = self.repo / 'sw.js'
        self.put('sw.js', path.read_text().replace("'./app.js?v=1'", "'./backup.json'"))
        self.commit()
        with self.assertRaisesRegex(ValueError, 'allowlist'):
            self.stage()
        self.assertFalse((self.root / 'output').exists())

    def test_missing_committed_asset(self):
        self.git('rm', 'assets/muay/adductors-start.webp')
        self.commit()
        with self.assertRaisesRegex(ValueError, 'Missing or nonregular'):
            self.stage()
        self.assertFalse((self.root / 'output').exists())

    def test_reject_nonliteral_array(self):
        with self.assertRaisesRegex(ValueError, 'Nonliteral'):
            MODULE.cache_paths("const APP_FILES=['./app.js', getAsset()];", 'APP_FILES')

    def test_missing_entry_reference(self):
        self.put('index.html', '<script src="./nutrition.js"></script>')
        self.commit()
        with self.assertRaisesRegex(ValueError, 'does not cover'):
            self.stage()

    def test_reject_symlink(self):
        (self.repo / 'app.js').unlink()
        (self.repo / 'app.js').symlink_to('backup.json')
        self.commit()
        with self.assertRaisesRegex(ValueError, 'nonregular'):
            self.stage()


if __name__ == '__main__':
    unittest.main()
