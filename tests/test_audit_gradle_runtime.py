import unittest
from audit_gradle_runtime import audit, validate_inventory

ROWS = [{'name': 'org.example:core', 'version': '1.0.0'},
        {'name': 'org.example:ui', 'version': '2.0.0'}]


class AuditTest(unittest.TestCase):
    def test_no_matches(self):
        self.assertEqual(audit(ROWS, lambda q: {'results': [{}, {}]}),
                         [dict(row, advisories=[]) for row in ROWS])

    def test_pagination_and_mapping(self):
        calls = []
        def mock(queries):
            calls.append(queries)
            if len(calls) == 1:
                return {'results': [{'vulns': [{'id': 'A'}], 'next_page_token': 'p'},
                                    {'vulns': [{'id': 'B'}]}]}
            self.assertEqual(len(queries), 1)
            self.assertEqual(queries[0]['page_token'], 'p')
            return {'results': [{'vulns': [{'id': 'C'}, {'id': 'A'}]}]}
        self.assertEqual(audit(ROWS, mock), [dict(ROWS[0], advisories=['A', 'C']),
                                             dict(ROWS[1], advisories=['B'])])

    def test_fail_closed(self):
        for bad in [{'results': [{}]}, {'results': [{}, {'error': 'bad'}]},
                    {'results': [{'vulns': None}, {}]}, {'results': [{'vulns': [{}]}, {}]}]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                audit(ROWS, lambda q: bad)

    def test_repeated_page_rejected(self):
        def mock(queries):
            return {'results': [{'next_page_token': 'repeat'} for _ in queries]}
        with self.assertRaisesRegex(ValueError, 'pagination'):
            audit(ROWS, mock)

    def test_validate_inventory(self):
        inv = {'configuration': 'debugRuntimeClasspath', 'webSha': 'a' * 40,
               'toolingSha': 'b' * 40, 'treeSha256': 'c' * 64,
               'reportZipSha256': 'd' * 64, 'moduleCount': 2, 'modules': ROWS}
        self.assertEqual(validate_inventory(inv), ROWS)
        for patch in [{'configuration': 'compileClasspath'}, {'moduleCount': 3},
                      {'modules': [ROWS[0], ROWS[0]]}]:
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                validate_inventory({**inv, **patch})


if __name__ == '__main__':
    unittest.main()
