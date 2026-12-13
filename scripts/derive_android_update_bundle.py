"""Derive the independent expected 1.0.1 base inventory from the reviewed 1.0 proof.

No APK input, no build, no network and no writes to the source report.
The five replacement rows were computed from Git-verified web sources before build.
"""
import argparse
import hashlib
import json
from pathlib import Path

OLD_SOURCE = '2a292950af94b8956da440c3aa0b3f8051417e2c'
OLD_SHA = '7e0474b4b286ed588b6b0470154e07adfc9ff5f74b497137ca0ee39deb93a10e'
SOURCE = '876efe89429362a9c23f49030320da0538ca656e'
EXPECTED_SHA = 'db1e59238d2159fdf901798dbb58dda53332131445a15b2c901ba2a7bf679c88'
UPDATES = {
    'app.js': (291817, '88cdcf93116cb60bcc84b9719815485de62fa912e9f500ad0b396351977d3c3f', '7c9ad52c8ee39fa6ce92afcd9d2d3940b82a288c98b22a125df52174610586f9'),
    'index.html': (7687, 'fb52ca804451542a7ba9583c699e36febb31d9b09beeaf73d5699081ac9eb54b', 'fb52ca804451542a7ba9583c699e36febb31d9b09beeaf73d5699081ac9eb54b'),
    'nutrition-ui.js': (119521, 'b12e560bc8a57b636eb94c80ca754ddb9ddd594262a4d4d07e07cc4df892c242', 'b12e560bc8a57b636eb94c80ca754ddb9ddd594262a4d4d07e07cc4df892c242'),
    'styles.css': (253815, '2fbbdd89351da38278221c56c409c802a9843f22ec5c204630edcd618459a8fb', '2fbbdd89351da38278221c56c409c802a9843f22ec5c204630edcd618459a8fb'),
    'sw.js': (5502, '95b4b644570e37ba2340306fcd13352755ded78fdfd9b0bb0d5ed6abf9295210', '95b4b644570e37ba2340306fcd13352755ded78fdfd9b0bb0d5ed6abf9295210'),
}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def derive(raw):
    if sha(raw) != OLD_SHA:
        raise ValueError('Original independently reviewed bundle differs')
    report = json.loads(raw)
    rows = report['files']
    paths = {row['path'] for row in rows}
    if report.get('commit') != OLD_SOURCE or report.get('personalMealBundle') is not False or len(rows) != 58 or len(paths) != 58 or not UPDATES.keys() <= paths:
        raise ValueError('Unexpected base inventory')
    report['commit'] = SOURCE
    report['files'] = [row if row['path'] not in UPDATES else dict(path=row['path'], bytes=UPDATES[row['path']][0], sha256=UPDATES[row['path']][1], sourceSha256=UPDATES[row['path']][2]) for row in rows]
    report['bytes'] = sum(row['bytes'] for row in report['files'])
    result = (json.dumps(report, indent=2) + '\n').encode('utf-8')
    if sha(result) != EXPECTED_SHA:
        raise ValueError('Derived report differs from pre-build expected digest')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--original', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    result = derive(args.original.read_bytes())
    with args.output.open('xb') as out:
        out.write(result)
    print(json.dumps({'status': 'expected-update-base-derived', 'commit': SOURCE,
                      'sha256': EXPECTED_SHA, 'assets': 58, 'apkBuilt': False}, indent=2))


if __name__ == '__main__':
    main()
