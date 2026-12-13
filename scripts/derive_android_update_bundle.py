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
SOURCE = '938ecf2743c56e8d357d9e216f619dad105bde10'
EXPECTED_SHA = '8f0bf8949d4b7796af7434f51d0c40cb7e215c6326c7603ced379f267edc0d54'
UPDATES = {
    'activity.js': (9455, '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401', '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401'),
    'app.js': (297290, 'f4a761bdb37afedcae6f50b95e5f771385026fd676fe39d9c71825220b181352', '9e6c57c589cda63a349858392f17dcac162ad8c8d19e539cc4ab05881bf03f4b'),
    'health-import.js': (13636, 'e3b8e346ee6cb18ebf15092bfb4947a2d7a101010001c58ac5a797d06f82f48b', 'e3b8e346ee6cb18ebf15092bfb4947a2d7a101010001c58ac5a797d06f82f48b'),
    'index.html': (7393, '129839775c8bf2d2a1d221a5b2fb0c66dec9cd8d541875817dbe70a14ed1338e', '129839775c8bf2d2a1d221a5b2fb0c66dec9cd8d541875817dbe70a14ed1338e'),
    'nutrition-ui.js': (119813, '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6', '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6'),
    'styles.css': (254809, '3490b619196eafe9bd60c76e0fccbfb8e0b22e67c7aa8241add77acb1963639c', '3490b619196eafe9bd60c76e0fccbfb8e0b22e67c7aa8241add77acb1963639c'),
    'sw.js': (5124, 'd563e428ff1e3496a60be385bd56dde1262b80d4b8f1f2f0b971537c8d70ef50', 'd563e428ff1e3496a60be385bd56dde1262b80d4b8f1f2f0b971537c8d70ef50'),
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
