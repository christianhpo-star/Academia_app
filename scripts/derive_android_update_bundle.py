"""Derive the independent expected 1.0.2 base inventory from the reviewed 1.0.1 base proof.

No APK input, no build, no network and no writes to the source report.
The seven replacement rows were computed from Git-verified web sources before build.
"""
import argparse
import hashlib
import json
from pathlib import Path

OLD_SOURCE = '462e3ff1edbd0599ae382880461dea45d2471fe3'
OLD_SHA = '86ab4e174646cb9b2e1400670b87eae3c2545f53f964b9ed8cab913564cddafb'
SOURCE = '792d17baf3f5bd151d403908df2b4d2abf4e3c5b'
EXPECTED_SHA = 'f5151e888a0f11fac102c8c1064c0ef7d77e4edbe790468cc0894cf9c2eda1b9'
UPDATES = {
    'app.js': (302267, 'b8ab413ddff202bb91e09d5261b649f4a3c2aec657d92e512b25d85597a05894', 'ae6f78db7edd513b932d7a3fbe98660b2b86c1fbfc075fc738fcee313024e4f1'),
    'body-measures.js': (18693, 'd81137a6924a44d5c7ac9e735fa2e600f18e8dcf4666da6ba513b46b1de1e5b0', 'd81137a6924a44d5c7ac9e735fa2e600f18e8dcf4666da6ba513b46b1de1e5b0'),
    'evolution-dashboard.js': (49766, '004e075a910808313ab020df4f868dbf017a0ed81393b7b0063654f35a55a8bc', '004e075a910808313ab020df4f868dbf017a0ed81393b7b0063654f35a55a8bc'),
    'index.html': (7351, '3246537e072d65debff9bb5eec574513f10e9817e337b64903d2f5695f6aace1', '3246537e072d65debff9bb5eec574513f10e9817e337b64903d2f5695f6aace1'),
    'muscle-body.js': (20182, '812cf89e785b461b01a8cd455dd0d4bbd8df8c0f3a92f7d4ba9d87c8022910e9', '812cf89e785b461b01a8cd455dd0d4bbd8df8c0f3a92f7d4ba9d87c8022910e9'),
    'styles.css': (268475, 'c5e38efdd8bd97894de6de141daced4a8bb614c54927665f9ba73ef61a5aeb15', 'c5e38efdd8bd97894de6de141daced4a8bb614c54927665f9ba73ef61a5aeb15'),
    'sw.js': (5070, '02b5df585cf1c5d52e4a028277304c4c5779c2d75681878b99fd00f6f98875b6', '02b5df585cf1c5d52e4a028277304c4c5779c2d75681878b99fd00f6f98875b6'),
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
