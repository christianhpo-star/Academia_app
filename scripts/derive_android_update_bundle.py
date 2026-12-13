"""Derive the independent expected 1.0.1 base inventory from the reviewed 1.0 proof.

No APK input, no build, no network and no writes to the source report.
The ten replacement rows were computed from Git-verified web sources before build.
"""
import argparse
import hashlib
import json
from pathlib import Path

OLD_SOURCE = '2a292950af94b8956da440c3aa0b3f8051417e2c'
OLD_SHA = '7e0474b4b286ed588b6b0470154e07adfc9ff5f74b497137ca0ee39deb93a10e'
SOURCE = '462e3ff1edbd0599ae382880461dea45d2471fe3'
EXPECTED_SHA = '86ab4e174646cb9b2e1400670b87eae3c2545f53f964b9ed8cab913564cddafb'
UPDATES = {
    'activity.js': (9455, '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401', '01e8529a0e50996bb9d92a0da462fd686ea1b945153a649573b74bab639aa401'),
    'app.js': (302870, '4bf6c301489d6a0cea059d057b7b2455456594d759c10dea446b68844dfbd5dd', '7db8898ef52b719c6a718dece5a50c3890c29323791dd5847aafdf5d057cc29e'),
    'body-measures.js': (13415, '2fb2fb2a20fc19e7b56f4fd6f81b46de9a985692a41e637c98970d63dfa55878', '2fb2fb2a20fc19e7b56f4fd6f81b46de9a985692a41e637c98970d63dfa55878'),
    'evolution-dashboard.js': (44925, '334af414d7402d9090dfd4311b52a8b649dc817cb470776dd471f7272be4a004', '334af414d7402d9090dfd4311b52a8b649dc817cb470776dd471f7272be4a004'),
    'health-import.js': (13636, 'e3b8e346ee6cb18ebf15092bfb4947a2d7a101010001c58ac5a797d06f82f48b', 'e3b8e346ee6cb18ebf15092bfb4947a2d7a101010001c58ac5a797d06f82f48b'),
    'index.html': (7351, '4c30d7f01f0b4c18a15b8933a960bcc95db6e8c14cb3011846b03a1e3dd30467', '4c30d7f01f0b4c18a15b8933a960bcc95db6e8c14cb3011846b03a1e3dd30467'),
    'muscle-body.js': (18222, 'f81e897bc2b853d09fc6ad9ace77e60a93a7ececc689e45468a9cbe8a1b9489d', 'f81e897bc2b853d09fc6ad9ace77e60a93a7ececc689e45468a9cbe8a1b9489d'),
    'nutrition-ui.js': (119813, '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6', '56b019fead72aec0b98747ad39d6b4f1fc9e24c019bd32bf3ba6874144c4b0b6'),
    'styles.css': (265342, 'b9b09eb64b7e1345e9e1a19bf22bf7f444fd0e8462d675f9d78bc43ee85c29ac', 'b9b09eb64b7e1345e9e1a19bf22bf7f444fd0e8462d675f9d78bc43ee85c29ac'),
    'sw.js': (5070, 'a813e54dd73822c47abbe3ad85d436e6a73723799591d7cf2c6a156e3bd0aa3a', 'a813e54dd73822c47abbe3ad85d436e6a73723799591d7cf2c6a156e3bd0aa3a'),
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
