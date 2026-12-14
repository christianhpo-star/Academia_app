"""Read-only byte comparison of the homologated FORJA APK and pinned web source."""
import argparse
import hashlib
import json
import re
import subprocess
import zipfile
from pathlib import Path

BASE = 'aa01d9071be9edec7e87c3a5f5b8578e367c59ec'
APK_SHA = 'eda27c78870dd91464c03ae89c5830335247f4e2cc579babc2968a4daaee8cf9'
NATIVE = 'd0e566933fe477e18f18b9e511740b923d757db0'
HC3 = '77c09d69b6c903924f8953ef2b1bb72d62b5e041'
BRIDGES = {name: (NATIVE, 'native/android-1.0.1/' + name) for name in
           ('forja-native.js', 'forja-health.js', 'forja-health-metrics.js')}
BRIDGES['forja-health-sessions.js'] = (HC3, 'native/android-hc3/forja-health-sessions.js')
OVERLAY = {'index.html', 'app.js', 'styles.css', 'nutrition-ui.js', 'nutrition-photo-ui.js'}
PREFIX = 'assets/public/'
MAX_ASSET = 8 * 1024 * 1024
MAX_TOTAL = 40 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def file_digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def safe_name(name):
    return (isinstance(name, str) and bool(name) and len(name) <= 240 and
            '\\' not in name and not name.startswith('/') and
            all(p not in ('', '.', '..') for p in name.split('/')) and
            not any(ord(c) < 32 or ord(c) == 127 for c in name))


def git_blob(repo, ref, name):
    if not safe_name(name) or not re.fullmatch(r'[0-9a-f]{40}', ref):
        raise ValueError('Invalid pinned source locator')
    return subprocess.check_output(['git', '-C', str(repo), 'show', ref + ':' + name],
                                   stderr=subprocess.DEVNULL)


def source_assets(repo):
    sw = git_blob(repo, BASE, 'sw.js').decode('utf-8')
    paths = {'sw.js'}
    for name in ('APP_FILES', 'VISUAL_FILES'):
        a = re.findall(r'\bconst\s+' + name + r'\s*=\s*\[([^\]]*)\]\s*;', sw, re.S)
        if len(a) != 1:
            raise ValueError('Missing or ambiguous cache declaration')
        tokens = re.findall(r'''(['"])([^'"\\\r\n]+)\1''', a[0])
        if not tokens or re.sub(r'''(['"])([^'"\\\r\n]+)\1''', '', a[0]).strip(' \t\r\n,'):
            raise ValueError('Cache declaration is not a literal list')
        for _, url in tokens:
            path = url.split('?', 1)[0]
            if not path.startswith('./'):
                raise ValueError('Unexpected cache URL')
            path = path[2:] or 'index.html'
            if not safe_name(path):
                raise ValueError('Invalid cache path')
            paths.add(path)
    if len(paths) != 68 or not {'index.html', 'app.js', 'styles.css', 'manifest.webmanifest', 'nutrition-prescription.json'} <= paths:
        raise ValueError('Pinned web asset inventory differs')
    return {p: git_blob(repo, BASE, p) for p in sorted(paths)}


def receipt_rows(receipt, names):
    if not isinstance(receipt, dict) or receipt.get('commit') != BASE or not isinstance(receipt.get('files'), list):
        return None
    rows = {}
    for row in receipt['files']:
        if not isinstance(row, dict):
            return None
        p, n, h = row.get('path'), row.get('bytes'), row.get('sha256')
        if (not safe_name(p) or p not in names or p in rows or type(n) is not int or
                not 0 <= n <= MAX_ASSET or not isinstance(h, str) or not re.fullmatch(r'[0-9a-f]{64}', h)):
            return None
        rows[p] = (n, h)
    return rows if set(rows) == names else None


def audit(apk, web, bridges, receipt=None, approved_sha=APK_SHA):
    actual_sha = file_digest(apk)
    if actual_sha != approved_sha:
        raise ValueError('APK SHA-256 differs from the homologated artifact')
    if set(web) & set(bridges) or not all(safe_name(p) for p in {*web, *bridges}):
        raise ValueError('Invalid source inventory')
    names = set(web) | set(bridges)
    expected = receipt_rows(receipt, names)
    rows, unknown, duplicates = [], 0, 0
    with zipfile.ZipFile(apk) as z:
        entries = {}
        for info in z.infolist():
            if not info.filename.startswith(PREFIX) or info.is_dir():
                continue
            p = info.filename[len(PREFIX):]
            if p not in names:
                unknown += 1
                continue
            if p in entries:
                duplicates += 1
                continue
            entries[p] = info
        if any(i.file_size > MAX_ASSET for i in entries.values()) or sum(i.file_size for i in entries.values()) > MAX_TOTAL:
            raise ValueError('Unexpected APK asset size')
        for p in sorted(names):
            source = web[p] if p in web else bridges[p]
            base_sha = digest(source)
            if p not in entries:
                rows.append({'path': p, 'sourceSha256': base_sha, 'status': 'missing', 'receiptMatch': False})
                continue
            data = z.read(entries[p])
            h = digest(data)
            state = ('common_identical' if p in web else 'native_bridge_identical') if data == source else (
                'overlay_candidate' if p in OVERLAY else 'unexplained_difference')
            rows.append({'path': p, 'bytes': len(data), 'sourceSha256': base_sha,
                         'apkSha256': h, 'status': state,
                         'receiptMatch': None if expected is None else expected[p] == (len(data), h)})
        privacy_ok = False
        if 'nutrition-prescription.json' in entries:
            try:
                privacy_ok = json.loads(z.read(entries['nutrition-prescription.json'])) == {'schemaVersion': 2, 'meals': {}}
            except (ValueError, UnicodeError):
                pass
    counts = {status: sum(row['status'] == status for row in rows) for status in
              ('common_identical', 'native_bridge_identical', 'overlay_candidate', 'unexplained_difference', 'missing')}
    receipt_match = expected is not None and all(r['receiptMatch'] is True for r in rows)
    # A manifest match authenticates bytes, not the intent of overlay edits.
    # Even known overlay paths require review against the actual build recipe.
    passed = (receipt_match and privacy_ok and not unknown and not duplicates and
              not any(counts[k] for k in ('overlay_candidate', 'unexplained_difference', 'missing')))
    return {'status': 'byte_parity_pass' if passed else 'review_required', 'sourceCommit': BASE,
            'apkSha256': actual_sha, 'webCount': len(web), 'bridgeCount': len(bridges),
            'receiptMatches': receipt_match, 'privacyEmptyMealPlan': privacy_ok,
            'unexpectedAssetCount': unknown, 'duplicateAssetCount': duplicates,
            'counts': counts, 'files': rows, 'visualParityValidated': False,
            'nativeRuntimeValidated': False}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo', type=Path, default=Path('.'))
    p.add_argument('--apk', type=Path, required=True)
    p.add_argument('--receipt', type=Path)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    try:
        if a.output.exists():
            raise ValueError('Output already exists; choose a new path')
        if file_digest(a.apk) != APK_SHA:
            raise ValueError('APK SHA-256 differs from the homologated artifact')
        web = source_assets(a.repo)
        bridges = {p: git_blob(a.repo, ref, name) for p, (ref, name) in BRIDGES.items()}
        receipt = json.loads(a.receipt.read_bytes()) if a.receipt else None
        report = audit(a.apk, web, bridges, receipt)
        with a.output.open('x', encoding='utf-8') as f:
            f.write(json.dumps(report, indent=2, ensure_ascii=True) + '\n')
        print(json.dumps({k: v for k, v in report.items() if k != 'files'}))
        return 0 if report['status'] == 'byte_parity_pass' else 2
    except (OSError, ValueError, subprocess.CalledProcessError, zipfile.BadZipFile, RuntimeError):
        # Do not print source bytes, unknown filenames or local paths.
        print('BLOCKED: check the APK digest, pinned source, receipt and output path. No parity claim.')
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
