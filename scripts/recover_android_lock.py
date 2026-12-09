"""Recover the exact npm lock from the successful Android proof, without installing."""
import argparse
import hashlib
import json
import zipfile
from pathlib import Path

SOURCE = 'f734fe8311595cf2c7e7901bd869907cef495cfd'
LOCK_SHA256 = 'ece0d2932e7fc31faa32def983f1ada6f6cd79d58a0f64156bc080405f5ca960'
APK_SHA256 = '2bd1f5bcf65b79b90854482229d57a2292a36d14a72a21319fee9ed7fb29e526'


def recover(report_zip, destination):
    """Validate provenance and bytes; never extract arbitrary ZIP paths or overwrite."""
    destination = Path(destination)
    with zipfile.ZipFile(report_zip) as report:
        for name, limit in [('build-info.json', 8192), ('package-lock.json', 250000)]:
            entries = [x for x in report.infolist() if x.filename == name]
            if len(entries) != 1 or entries[0].file_size > limit:
                raise ValueError('Missing, duplicate or oversized report entry: ' + name)
        info = json.loads(report.read('build-info.json'))
        lock = report.read('package-lock.json')
    if (info.get('sourceCommit') != SOURCE or info.get('apkSha256') != APK_SHA256
            or info.get('status') != 'debug-apk-compiled-and-inspected'):
        raise ValueError('Report does not match the approved Android proof')
    if hashlib.sha256(lock).hexdigest() != LOCK_SHA256:
        raise ValueError('Lockfile bytes differ from the recorded proof')
    data = json.loads(lock)
    if data.get('lockfileVersion') != 3 or len(data.get('packages', {})) != 99:
        raise ValueError('Unexpected lockfile structure')
    # Exclusive write avoids losing an existing reviewed dependency snapshot.
    with destination.open('xb') as f:
        f.write(lock)
    return LOCK_SHA256


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', required=True, type=Path)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    print(recover(args.report, args.out))
