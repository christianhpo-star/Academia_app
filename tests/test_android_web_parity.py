import importlib.util
import json
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('audit', Path(__file__).resolve().parents[1] / 'scripts/audit_android_web_parity.py')
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
WEB = {'app.js': b'common code', 'styles.css': b'brand', 'nutrition-prescription.json': b'{"schemaVersion":2,"meals":{}}'}
BRIDGE = {'forja-native.js': b'native bridge'}


class Parity(unittest.TestCase):
    def run_case(self, changes=None, omitted=(), extra=(), receipt=True, wrong_sha=False, alter_receipt=None):
        data = {**WEB, **BRIDGE, **(changes or {})}
        for name in omitted:
            data.pop(name)
        with tempfile.TemporaryDirectory() as d:
            apk = Path(d) / 'synthetic.apk'
            with warnings.catch_warnings():
                warnings.simplefilter('ignore', UserWarning)
                with zipfile.ZipFile(apk, 'w') as z:
                    for name, raw in [*data.items(), *extra]:
                        z.writestr(a.PREFIX + name, raw)
                    z.writestr('assets/other-private', b'not inspected')
            r = {'commit': a.BASE, 'files': [{'path': p, 'bytes': len(b), 'sha256': a.digest(b)} for p, b in data.items()]}
            if alter_receipt:
                alter_receipt(r)
            return a.audit(apk, WEB, BRIDGE, r if receipt else None, '0'*64 if wrong_sha else a.file_digest(apk))

    def test_identical(self):
        r = self.run_case()
        self.assertEqual(r['status'], 'byte_parity_pass')
        self.assertTrue(r['receiptMatches'])
        self.assertEqual(r['counts']['common_identical'], 3)
        self.assertFalse(r['visualParityValidated'])

    def test_wrong_apk_rejected(self):
        with self.assertRaises(ValueError):
            self.run_case(wrong_sha=True)

    def test_missing_receipt_review(self):
        r = self.run_case(receipt=False)
        self.assertEqual(r['status'], 'review_required')
        self.assertFalse(r['receiptMatches'])

    def test_overlay_requires_review_even_if_receipt_matches(self):
        r = self.run_case(changes={'app.js': b'overlay'})
        self.assertTrue(r['receiptMatches'])
        self.assertEqual(r['counts']['overlay_candidate'], 1)
        self.assertEqual(r['status'], 'review_required')

    def test_changed_bridge_unexplained(self):
        r = self.run_case(changes={'forja-native.js': b'changed'})
        self.assertEqual(r['counts']['unexplained_difference'], 1)
        self.assertEqual(r['status'], 'review_required')

    def test_missing_asset(self):
        r = self.run_case(omitted=('styles.css',))
        self.assertEqual(r['counts']['missing'], 1)
        self.assertFalse(r['receiptMatches'])

    def test_duplicate_and_unknown_names_not_leaked(self):
        r = self.run_case(extra=[('app.js', b'duplicate'), ('../private-name', b'secret')])
        self.assertEqual(r['duplicateAssetCount'], 1)
        self.assertEqual(r['unexpectedAssetCount'], 1)
        self.assertNotIn('private-name', json.dumps(r))
        self.assertNotIn('secret', json.dumps(r))
        self.assertEqual(r['status'], 'review_required')

    def test_receipt_wrong_commit_or_hash(self):
        for update in (lambda r: r.update(commit='wrong'), lambda r: r['files'][0].update(sha256='0'*64), lambda r: r['files'].append(r['files'][0])):
            r = self.run_case(alter_receipt=update)
            self.assertFalse(r['receiptMatches'])
            self.assertEqual(r['status'], 'review_required')

    def test_private_meal_plan_not_disclosed(self):
        r = self.run_case(changes={'nutrition-prescription.json': b'{"meals":{"private":"value"}}'})
        self.assertFalse(r['privacyEmptyMealPlan'])
        self.assertNotIn('private', json.dumps(r))
        self.assertEqual(r['status'], 'review_required')


if __name__ == '__main__':
    unittest.main()
