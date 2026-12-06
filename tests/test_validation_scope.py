"""Fast unit checks for the safety boundary of CI selection."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from validation_scope import CACHE_FILES, classify, scope_from_git

OLD = b'20261206-polish5'
NEW = b'20261206-polish6'


def cache_pair(path):
    before = b"const CACHE = 'forja-shell-v92-" + OLD + b"';" if path == 'sw.js' else b'asset?v=' + OLD
    return before, before.replace(OLD, NEW)


class ScopeTests(unittest.TestCase):
    def test_docs_only(self):
        self.assertEqual(classify({'docs/notes.md': 'A', 'README.md': 'M'}, cache_pair, 'push')[0], 'docs')

    def test_css_only(self):
        self.assertEqual(classify({'styles.css': 'M'}, cache_pair, 'pull_request')[0], 'visual')

    def test_synchronised_cache_bump(self):
        changed = dict.fromkeys(CACHE_FILES | {'styles.css'}, 'M')
        self.assertEqual(classify(changed, cache_pair, 'push')[0], 'visual')

    def test_extra_code_cannot_be_downgraded(self):
        changed = dict.fromkeys(CACHE_FILES | {'styles.css'}, 'M')
        def read(path):
            old, new = cache_pair(path)
            return old, new + (b'\nlocalStorage.clear()' if path == 'app.js' else b'')
        self.assertEqual(classify(changed, read, 'push')[0], 'full')

    def test_cache_epoch_and_incomplete_bumps(self):
        changed = dict.fromkeys(CACHE_FILES | {'styles.css'}, 'M')
        def read(path):
            old, new = cache_pair(path)
            return old, new.replace(b'v92', b'v93')
        self.assertEqual(classify(changed, read, 'push')[0], 'full')
        self.assertEqual(classify({'styles.css': 'M', 'sw.js': 'M'}, cache_pair, 'push')[0], 'full')

    def test_unknown_or_structural_changes(self):
        for changed in ({'app.js': 'M'}, {'nutrition.js': 'M'}, {'data.js': 'M'},
                        {'tests/smoke_ui.py': 'M'}, {'.github/workflows/validate.yml': 'M'},
                        {'styles.css': 'D'}, {'styles.css': 'T'}, {'docs/script.js': 'A'}):
            self.assertEqual(classify(changed, cache_pair, 'push')[0], 'full', changed)
        self.assertEqual(classify({'styles.css': 'M'}, cache_pair, 'workflow_dispatch')[0], 'full')
        self.assertEqual(scope_from_git('0' * 40, 'push')[0], 'full')

    def test_real_git_diff(self):
        original = Path.cwd()
        with tempfile.TemporaryDirectory() as directory:
            try:
                os.chdir(directory)
                def run(*args):
                    return subprocess.check_output(['git', *args], stderr=subprocess.DEVNULL).decode().strip()
                run('init', '-q')
                run('config', 'user.email', 'qa@example.invalid')
                run('config', 'user.name', 'QA')
                Path('styles.css').write_text('body{color:red}')
                run('add', '.')
                run('commit', '-qm', 'base')
                base = run('rev-parse', 'HEAD')
                Path('styles.css').write_text('body{color:blue}')
                run('commit', '-qam', 'style')
                self.assertEqual(scope_from_git(base, 'pull_request')[0], 'visual')
                Path('app.js').write_text('let x = 1;')
                run('add', '.')
                run('commit', '-qm', 'logic')
                self.assertEqual(scope_from_git(base, 'push')[0], 'full')
                self.assertEqual(scope_from_git('f' * 40, 'push')[0], 'full')
            finally:
                os.chdir(original)


if __name__ == '__main__':
    unittest.main()
