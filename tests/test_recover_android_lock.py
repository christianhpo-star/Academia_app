"""Exercise the lock recovery boundary using synthetic ZIPs only."""
import hashlib
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import recover_android_lock as R


class RecoveryTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.archive = self.root / 'proof.zip'
        self.out = self.root / 'package-lock.json'
        self.lock = json.dumps({'lockfileVersion': 3, 'packages': {str(i): {} for i in range(99)}}).encode()
        self.sha = hashlib.sha256(self.lock).hexdigest()
        self.info = {'sourceCommit': R.SOURCE, 'apkSha256': R.APK_SHA256,
                     'status': 'debug-apk-compiled-and-inspected'}

    def fixture(self, lock=None, info=None):
        with zipfile.ZipFile(self.archive, 'w') as z:
            z.writestr('build-info.json', json.dumps(self.info if info is None else info))
            z.writestr('package-lock.json', self.lock if lock is None else lock)
            z.writestr('../unrelated.txt', 'never extracted')

    def recover(self):
        with patch.object(R, 'LOCK_SHA256', self.sha):
            return R.recover(self.archive, self.out)

    def test_exact_copy_no_other_extraction(self):
        self.fixture()
        self.assertEqual(self.recover(), self.sha)
        self.assertEqual(self.out.read_bytes(), self.lock)
        self.assertEqual(sorted(x.name for x in self.root.iterdir()), ['package-lock.json', 'proof.zip'])

    def test_changed_lock(self):
        self.fixture(lock=self.lock+b' ')
        with self.assertRaisesRegex(ValueError, 'Lockfile bytes'):
            self.recover()
        self.assertFalse(self.out.exists())

    def test_wrong_source(self):
        self.fixture(info={**self.info, 'sourceCommit': 'incorrect'})
        with self.assertRaisesRegex(ValueError, 'approved Android proof'):
            self.recover()

    def test_refuses_overwrite(self):
        self.fixture()
        self.out.write_bytes(b'preserve')
        with self.assertRaises(FileExistsError):
            self.recover()
        self.assertEqual(self.out.read_bytes(), b'preserve')

    def test_missing_entry(self):
        with zipfile.ZipFile(self.archive, 'w') as z:
            z.writestr('build-info.json', json.dumps(self.info))
        with self.assertRaisesRegex(ValueError, 'Missing'):
            self.recover()


if __name__ == '__main__':
    unittest.main()
