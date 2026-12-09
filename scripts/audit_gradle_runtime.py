"""Check a pinned Gradle runtime inventory against known OSV Maven advisories."""
import argparse
import hashlib
import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ENDPOINT = 'https://api.osv.dev/v1/querybatch'
COORD = re.compile(r'[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+')
VERSION = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.+-]*')
SHA = re.compile(r'[0-9a-f]{40}')
DIGEST = re.compile(r'[0-9a-f]{64}')


def validate_inventory(data):
    if data.get('configuration') != 'debugRuntimeClasspath':
        raise ValueError('Unexpected Gradle configuration')
    if not SHA.fullmatch(data.get('webSha', '')) or not SHA.fullmatch(data.get('toolingSha', '')):
        raise ValueError('Missing pinned source revisions')
    if not DIGEST.fullmatch(data.get('treeSha256', '')) or not DIGEST.fullmatch(data.get('reportZipSha256', '')):
        raise ValueError('Missing report digests')
    rows = data.get('modules')
    if not isinstance(rows, list) or not rows or len(rows) != data.get('moduleCount'):
        raise ValueError('Missing or inconsistent inventory')
    keys = set()
    for row in rows:
        if (not isinstance(row, dict) or set(row) != {'name', 'version'} or
                not COORD.fullmatch(row['name']) or not VERSION.fullmatch(row['version']) or
                row['name'] in keys):
            raise ValueError('Invalid or duplicate resolved module')
        keys.add(row['name'])
    return rows


def request_batch(queries):
    req = urllib.request.Request(ENDPOINT, json.dumps({'queries': queries}).encode(),
                                 headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=35) as response:
        if response.status != 200:
            raise ValueError('OSV request failed')
        data = response.read(4 * 1024 * 1024 + 1)
        if len(data) > 4 * 1024 * 1024:
            raise ValueError('OSV response too large')
        return json.loads(data)


def audit(rows, query=request_batch):
    pending = [(i, {'package': {'ecosystem': 'Maven', 'name': row['name']},
                   'version': row['version']}) for i, row in enumerate(rows)]
    found = [set() for _ in rows]
    seen_tokens = set()
    for _ in range(20):
        if not pending:
            return [{'name': row['name'], 'version': row['version'], 'advisories': sorted(ids)}
                    for row, ids in zip(rows, found)]
        result = query([q for _, q in pending])
        pages = result.get('results') if isinstance(result, dict) else None
        if not isinstance(pages, list) or len(pages) != len(pending):
            raise ValueError('Incomplete OSV response')
        next_pending = []
        for (i, q), page in zip(pending, pages):
            if not isinstance(page, dict) or set(page) - {'vulns', 'next_page_token'}:
                raise ValueError('Unexpected OSV result')
            items = page.get('vulns', [])
            if not isinstance(items, list):
                raise ValueError('Invalid vulnerability list')
            for item in items:
                if not isinstance(item, dict) or not isinstance(item.get('id'), str) or not item['id']:
                    raise ValueError('Invalid advisory ID')
                found[i].add(item['id'])
            token = page.get('next_page_token')
            if token is not None:
                if not isinstance(token, str) or not token or (i, token) in seen_tokens:
                    raise ValueError('Invalid or repeated pagination token')
                seen_tokens.add((i, token))
                next_pending.append((i, {**q, 'page_token': token}))
        pending = next_pending
    raise ValueError('OSV pagination limit reached; audit incomplete')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--inventory', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    if args.output.exists():
        raise ValueError('Choose a new audit output')
    raw = args.inventory.read_bytes()
    inv = json.loads(raw)
    rows = validate_inventory(inv)
    results = audit(rows)
    total = sum(len(r['advisories']) for r in results)
    report = {'status': 'advisories-reported' if total else 'no-matches-reported',
              'source': ENDPOINT, 'checkedAt': datetime.now(timezone.utc).isoformat(),
              'webSha': inv['webSha'], 'toolingSha': inv['toolingSha'],
              'inventorySha256': hashlib.sha256(raw).hexdigest(),
              'moduleCount': len(rows), 'advisoryMatches': total,
              'results': results,
              'scope': 'Maven coordinates from debugRuntimeClasspath only; not buildscript, platform, licenses, or complete security assurance'}
    args.output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(f'{len(rows)} Maven modules checked; {total} advisory matches')
    return int(total != 0)


if __name__ == '__main__':
    raise SystemExit(main())
