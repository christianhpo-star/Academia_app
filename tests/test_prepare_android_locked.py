"""Synthetic tests for the reviewed npm snapshot boundary; no dependencies."""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import prepare_android_locked as P


class SnapshotTest(unittest.TestCase):
    def fixture(self, tar='8.1.3', override=None, root_version='0.1.0'):
        root = {'name': 'forja-android-debug', 'version': '0.1.0', 'engines': {'node': '>=22'},
                'dependencies': {'@capacitor/core': '8.6.3', '@capacitor/android': '8.6.3'},
                'devDependencies': {'@capacitor/cli': '8.6.3'}}
        package = json.dumps({**root, 'overrides': override if override is not None else {'@capacitor/cli': {'tar': '8.1.3'}}}).encode()
        lock = json.dumps({'lockfileVersion': 3, 'packages': {'': {**root, 'version': root_version}, 'node_modules/tar': {'version': tar}}}).encode()
        return package, lock

    def verify(self, package, lock, expected_package=None, expected_lock=None):
        with patch.object(P, 'PACKAGE_BLOB', P.blob_id(expected_package or package)), patch.object(P, 'LOCK_SHA256', hashlib.sha256(expected_lock or lock).hexdigest()):
            return P.verify_snapshot(package, lock)

    def test_exact_snapshot(self):
        self.assertEqual(self.verify(*self.fixture()), 1)

    def test_changed_lock(self):
        package, lock = self.fixture()
        with self.assertRaisesRegex(ValueError, 'reviewed bytes'):
            self.verify(package, lock + b' ', expected_lock=lock)

    def test_changed_package(self):
        package, lock = self.fixture()
        with self.assertRaisesRegex(ValueError, 'reviewed bytes'):
            self.verify(package + b' ', lock, expected_package=package)

    def test_incompatible_tar_and_override(self):
        with self.assertRaisesRegex(ValueError, 'tar version'):
            self.verify(*self.fixture(tar='7.5.24'))
        with self.assertRaisesRegex(ValueError, 'CLI override'):
            self.verify(*self.fixture(override={}))

    def test_root_mismatch(self):
        with self.assertRaisesRegex(ValueError, 'Root package and lock differ'):
            self.verify(*self.fixture(root_version='0.2.0'))

    def test_reject_nonempty_plan(self):
        with tempfile.TemporaryDirectory() as d:
            www = Path(d)
            (www / 'nutrition-prescription.json').write_text('{"schemaVersion":2,"meals":{"lunch":[]}}')
            with self.assertRaisesRegex(ValueError, 'embeds a meal document'):
                P.verify_empty_plan(www)

    def test_reject_unreviewed_runtime(self):
        with tempfile.TemporaryDirectory() as d:
            www = Path(d)
            (www / 'nutrition-prescription.json').write_text('{"schemaVersion":2,"meals":{}}')
            (www / 'nutrition-prescription-data.js').write_text('unreviewed fixture')
            with self.assertRaisesRegex(ValueError, 'reviewed empty bundle'):
                P.verify_empty_plan(www)


if __name__ == '__main__':
    unittest.main()
