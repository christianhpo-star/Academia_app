"""Derive the independent expected 1.0.2 base inventory from the reviewed C5 base proof.

No APK input, no build, no network and no writes to the source report.
The five replacement rows were computed from Git-verified web sources before build.
"""
import argparse
import hashlib
import json
from pathlib import Path

OLD_SOURCE = '792d17baf3f5bd151d403908df2b4d2abf4e3c5b'
OLD_SHA = 'f5151e888a0f11fac102c8c1064c0ef7d77e4edbe790468cc0894cf9c2eda1b9'
SOURCE = 'ec8d139efa3263e25e3bec53f6ba0eb68da8afbf'
EXPECTED_SHA = 'ddd25444d035d94ea1145d0272669430547bf0d4799d73ff2deda0cc28584023'
UPDATES = {
    'app.js': (303900, '231b5eb5bb652c75d365eec79b13fbd4540b7814a3bfa1871f259dfe11bfb3b6', '628343653289403a84a0dda43689567979d2fd76ab06385cf7767a455ec6756f'),
    'exercise-anatomy.js': (32108, '931207a85f82ddabafb19a56eb910ea5ea3b3e6ea9151a452f1ef8648fabd8b0', '931207a85f82ddabafb19a56eb910ea5ea3b3e6ea9151a452f1ef8648fabd8b0'),
    'index.html': (7393, 'f08c31fa9b0980684ab66f64dcba47a95d0df388a727c6136740c8e1541f3e33', 'f08c31fa9b0980684ab66f64dcba47a95d0df388a727c6136740c8e1541f3e33'),
    'styles.css': (275554, '8ef1b36f4f9d2b9ab4c5787dbd8dd46802be5a8656e7c2213e54955d509182f9', '8ef1b36f4f9d2b9ab4c5787dbd8dd46802be5a8656e7c2213e54955d509182f9'),
    'sw.js': (5124, '68ff2a1eb8b1e253803c1a3896472be9ab9015327f44627606cfacd7101fe9b3', '68ff2a1eb8b1e253803c1a3896472be9ab9015327f44627606cfacd7101fe9b3'),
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
