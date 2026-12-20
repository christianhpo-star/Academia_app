import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import review_android_overlay as m


def fixture():
    sources, patches, final = {}, {}, {}
    for path, count in m.COUNTS.items():
        if path == 'index.html':
            sources[path] = ('viewport-fit=cover\n  <script defer src="./nutrition-photo-ui.js?v=' + m.NEW + '"></script>\n  <script defer src="./activity.js?v=' + m.NEW + '"></script>\n  <script defer src="./app.js?v=' + m.NEW + '"></script>\n').encode()
            patches[path] = [{'before': 'viewport-fit=cover', 'after': 'viewport=adapted'}]
            for name, bridge in [('nutrition-photo-ui', 'forja-native'), ('activity', 'forja-health')]:
                anchor = '  <script defer src="./' + name + '.js?v=' + m.OLD + '"></script>'
                patches[path].append({'before': anchor, 'after': anchor + '\n  <script defer src="./' + bridge + '.js"></script>'})
            final[path] = sources[path].replace(b'viewport-fit=cover', b'viewport=adapted').replace(b'  <script defer src="./activity.js', b'  <script defer src="./forja-native.js"></script>\n  <script defer src="./activity.js').replace(b'  <script defer src="./app.js', b'  <script defer src="./forja-health.js"></script>\n  <script defer src="./forja-health-sessions.js"></script>\n  <script defer src="./app.js')
        else:
            sources[path] = ''.join(f'old{i};' for i in range(count)).encode()
            patches[path] = [{'before': f'old{i};', 'after': f'new{i};'} for i in range(count)]
            final[path] = ''.join(f'new{i};' for i in range(count)).encode()
    report = dict(sourceCommit=m.BASE, apkSha256=m.APK_SHA, status='review_required',
                  counts=m.STATS.copy(), webCount=68, bridgeCount=4, receiptMatches=True,
                  privacyEmptyMealPlan=True, duplicateAssetCount=0, unexpectedAssetCount=2, files=[])
    receipt = dict(commit=m.BASE, files=[])
    for path, data in final.items():
        report['files'].append(dict(path=path, bytes=len(data), apkSha256=m.sha(data),
                                    sourceSha256=m.sha(sources[path]), status='overlay_candidate', receiptMatch=True))
        receipt['files'].append(dict(path=path, bytes=len(data), sha256=m.sha(data)))
    for i in range(67):
        row = dict(path=f'fixture-{i}.js', bytes=0, sha256=m.sha(b''))
        receipt['files'].append(row)
        report['files'].append(dict(path=row['path'], bytes=0, apkSha256=row['sha256'],
                                    status='common_identical' if i < 63 else 'native_bridge_identical', receiptMatch=True))
    return sources, patches, report, receipt, final


class Review(unittest.TestCase):
    def test_exact_five(self):
        s, p, a, r, _ = fixture()
        result = m.review(s, p, a, r)
        self.assertEqual(result['status'], 'overlay_reproduced')
        index = next(x for x in result['files'] if x['path'] == 'index.html')
        self.assertEqual(index['hc3Insertion'], {'beforeScript': './app.js?v=' + m.NEW, 'versioned': False})
        self.assertFalse(result['visualParityValidated'])
        self.assertFalse(result['nativeRuntimeValidated'])

    def test_unexplained_change_not_accepted_even_with_matching_receipt(self):
        s, p, a, r, f = fixture()
        target = f['app.js'] + b'extra'
        a['files'][0].update(bytes=len(target), apkSha256=m.sha(target))
        r['files'][0].update(bytes=len(target), sha256=m.sha(target))
        self.assertEqual(m.review(s, p, a, r)['status'], 'review_required')

    def test_receipt_mismatch(self):
        s, p, a, r, _ = fixture()
        r['files'][0]['sha256'] = '0' * 64
        with self.assertRaises(ValueError): m.review(s, p, a, r)

    def test_wrong_source(self):
        s, p, a, r, _ = fixture()
        s['styles.css'] += b'extra'
        with self.assertRaises(ValueError): m.review(s, p, a, r)

    def test_ambiguous_anchor(self):
        s, p, a, r, _ = fixture()
        s['styles.css'] += s['styles.css']
        next(x for x in a['files'] if x['path'] == 'styles.css')['sourceSha256'] = m.sha(s['styles.css'])
        with self.assertRaises(ValueError): m.review(s, p, a, r)

    def test_wrong_apk_report(self):
        s, p, a, r, _ = fixture()
        a['apkSha256'] = '0' * 64
        with self.assertRaises(ValueError): m.review(s, p, a, r)

    def test_missing_or_duplicate_receipt_path(self):
        s, p, a, r, _ = fixture()
        r['files'][1] = copy.deepcopy(r['files'][0])
        with self.assertRaises(ValueError): m.review(s, p, a, r)

    def test_unknown_hc3_placement(self):
        s, p, a, r, f = fixture()
        target = f['index.html'].replace(b'./forja-health-sessions.js', b'./different.js')
        next(x for x in a['files'] if x['path'] == 'index.html').update(bytes=len(target), apkSha256=m.sha(target))
        next(x for x in r['files'] if x['path'] == 'index.html').update(bytes=len(target), sha256=m.sha(target))
        self.assertEqual(m.review(s, p, a, r)['status'], 'review_required')


if __name__ == '__main__':
    unittest.main()
