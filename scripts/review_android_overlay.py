"""Recover the known FORJA overlay against existing P0.2A hashes, without the APK."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

BASE = 'aa01d9071be9edec7e87c3a5f5b8578e367c59ec'
NATIVE = 'd0e566933fe477e18f18b9e511740b923d757db0'
APK_SHA = 'eda27c78870dd91464c03ae89c5830335247f4e2cc579babc2968a4daaee8cf9'
COUNTS = {'app.js': 13, 'index.html': 3, 'nutrition-ui.js': 3,
          'nutrition-photo-ui.js': 2, 'styles.css': 1}
OLD, NEW = '20261213-treino1', '20261214-hc3-cp4'
BRIDGE = './forja-health-sessions.js'
STATS = {'common_identical': 63, 'native_bridge_identical': 4,
         'overlay_candidate': 5, 'unexplained_difference': 0, 'missing': 0}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_json(path):
    if path.stat().st_size > 1024 * 1024:
        raise ValueError('Oversized evidence')
    return json.loads(path.read_bytes())


def git_blob(repo, ref, path):
    return subprocess.check_output(['git', '-C', str(repo), 'show', ref + ':' + path],
                                   stderr=subprocess.DEVNULL)


def rows_by_path(rows):
    if not isinstance(rows, list) or len(rows) != 72:
        raise ValueError('Expected 72 existing evidence rows')
    result = {}
    for row in rows:
        name = row['path']
        if not isinstance(name, str) or name in result:
            raise ValueError('Ambiguous evidence path')
        result[name] = row
    return result


def evidence(report, receipt):
    if (report.get('sourceCommit') != BASE or report.get('apkSha256') != APK_SHA
            or report.get('status') != 'review_required' or report.get('counts') != STATS
            or report.get('webCount') != 68 or report.get('bridgeCount') != 4
            or report.get('receiptMatches') is not True
            or report.get('privacyEmptyMealPlan') is not True
            or report.get('duplicateAssetCount') != 0 or report.get('unexpectedAssetCount') != 2
            or receipt.get('commit') != BASE):
        raise ValueError('P0.2A evidence does not match the registered checkpoint')
    audited, expected = rows_by_path(report['files']), rows_by_path(receipt['files'])
    if audited.keys() != expected.keys():
        raise ValueError('Different evidence inventories')
    if {p for p, r in audited.items() if r['status'] == 'overlay_candidate'} != set(COUNTS):
        raise ValueError('Different overlay inventory')
    for name, row in audited.items():
        rec = expected[name]
        h, n = row.get('apkSha256'), row.get('bytes')
        if (not isinstance(h, str) or not re.fullmatch(r'[0-9a-f]{64}', h)
                or type(n) is not int or not 0 <= n <= 8 * 1024 * 1024
                or row.get('receiptMatch') is not True
                or (h, n) != (rec.get('sha256'), rec.get('bytes'))):
            raise ValueError('Receipt and audit disagree')
    return {p: audited[p] for p in COUNTS}


def replay(path, source, patches):
    if not isinstance(patches, list) or len(patches) != COUNTS[path]:
        raise ValueError('Different pinned patch count')
    data = source
    for i, edit in enumerate(patches):
        before, after = edit['before'], edit['after']
        if path == 'index.html' and i in (1, 2):
            # Only the two known script-version anchors, not a global replace.
            if before.count(OLD) != 1 or after.count(OLD) != 1:
                raise ValueError('Unexpected index version anchor')
            before, after = before.replace(OLD, NEW), after.replace(OLD, NEW)
        b, a = before.encode('utf-8'), after.encode('utf-8')
        if not b or data.count(b) != 1:
            raise ValueError('Missing or ambiguous patch anchor')
        data = data.replace(b, a, 1)
    return data


def index_candidates(data):
    # Search only insertions of the known fourth bridge before app.js, at
    # existing deferred-script boundaries; an exact digest selects the recipe.
    if BRIDGE.encode() in data:
        raise ValueError('Fourth bridge already present')
    scripts = list(re.finditer(rb'(?m)^([ \t]*)<script defer src="(\./[^"\r\n]+)"></script>\r?\n', data))
    app = [m for m in scripts if m.group(2).split(b'?', 1)[0] == b'./app.js']
    if len(app) != 1:
        raise ValueError('Missing or ambiguous app script')
    for m in scripts:
        if m.start() > app[0].start():
            break
        eol = b'\r\n' if m.group(0).endswith(b'\r\n') else b'\n'
        for suffix in ('', '?v=' + NEW):
            line = m.group(1) + ('<script defer src="' + BRIDGE + suffix + '"></script>').encode() + eol
            yield (data[:m.start()] + line + data[m.start():],
                   {'beforeScript': m.group(2).decode(), 'versioned': bool(suffix)})


def review(sources, patches, report, receipt):
    targets = evidence(report, receipt)
    if set(sources) != set(COUNTS) or set(patches) != set(COUNTS):
        raise ValueError('Unexpected source or patch inventory')
    out = []
    for path in sorted(COUNTS):
        source, row = sources[path], targets[path]
        if sha(source) != row.get('sourceSha256'):
            raise ValueError('Pinned source does not match audit')
        data = replay(path, source, patches[path])
        candidates = index_candidates(data) if path == 'index.html' else [(data, None)]
        matches = [(sha(c), info) for c, info in candidates
                   if len(c) == row['bytes'] and sha(c) == row['apkSha256']]
        result = {'path': path, 'sourceSha256': sha(source),
                  'expectedSha256': row['apkSha256'], 'exactMatch': len(matches) == 1}
        if len(matches) == 1 and matches[0][1] is not None:
            result['hc3Insertion'] = matches[0][1]
        out.append(result)
    passed = all(row['exactMatch'] for row in out)
    return {'status': 'overlay_reproduced' if passed else 'review_required',
            'sourceCommit': BASE, 'nativeRecipeCommit': NATIVE, 'apkSha256': APK_SHA,
            'files': out, 'visualParityValidated': False, 'nativeRuntimeValidated': False,
            'evidenceScope': 'existing P0.2A report and independent receipt; no APK reread'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo', type=Path, default=Path('.'))
    p.add_argument('--report', type=Path, required=True)
    p.add_argument('--receipt', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    try:
        if a.output.exists():
            raise ValueError('Output already exists')
        recipe = json.loads(git_blob(a.repo, NATIVE, 'native/android-1.0.1/patches.json'))
        sources = {path: git_blob(a.repo, BASE, path) for path in COUNTS}
        result = review(sources, recipe['patches'], read_json(a.report), read_json(a.receipt))
        with a.output.open('x', encoding='utf-8') as f:
            f.write(json.dumps(result, indent=2) + '\n')
        print(json.dumps(result))
        return 0 if result['status'] == 'overlay_reproduced' else 2
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.CalledProcessError):
        print('BLOCKED: check pinned Git sources, existing evidence and output path. No parity claim.')
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
