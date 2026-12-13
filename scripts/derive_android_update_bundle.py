"""Derive the independent expected 1.0.1 base inventory from the reviewed 1.0 proof.

No APK input, no build, no network and no writes to the source report.
The seven replacement rows were computed from Git-verified web sources before build.
"""
import argparse
import hashlib
import json
from pathlib import Path

OLD_SOURCE = '2a292950af94b8956da440c3aa0b3f8051417e2c'
OLD_SHA = '7e0474b4b286ed588b6b0470154e07adfc9ff5f74b497137ca0ee39deb93a10e'
SOURCE = 'f549833d2918727a1f5bf88cb58f16dbb4296204'
EXPECTED_SHA = 'cb5301fad0cf7291e0f8fb2fb16625d2b6e83785eb07669be95b806991c2eb9f'
UPDATES = {
    'activity.js': (9455, '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401', '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401'),
    'app.js': (292203, '56ae05a3695da4510c6b82fed0bfb524fed69f1b4d1ec839bbb20a81bc88ee76', '193551805c51c21c05613eac61d600d566b7623d8dd72e063ea27963a30160d1'),
    'health-import.js': (6718, '811d715bb193958b878f326c13a13f6ed12625a423b9553b48f32c6cd19bc647', '811d715bb193958b878f326c13a13f6ed12625a423b9553b48f32c6cd19bc647'),
    'index.html': (7393, '6ec4186c9d2cb28cab7ee221d45ea6b584079a7ac7d12a8765d953274b8371ca', '6ec4186c9d2cb28cab7ee221d45ea6b584079a7ac7d12a8765d953274b8371ca'),
    'nutrition-ui.js': (119813, '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6', '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6'),
    'styles.css': (253815, '2fbbdd89351da38278221c56c409c802a9843f22ec5c204630edcd618459a8fb', '2fbbdd89351da38278221c56c409c802a9843f22ec5c204630edcd618459a8fb'),
    'sw.js': (5124, '2bc0efb8dc5453370e4466d16ed8bd176294947f2d439d300d061be27aae5fab', '2bc0efb8dc5453370e4466d16ed8bd176294947f2d439d300d061be27aae5fab'),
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
