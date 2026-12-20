"""Compile-only HC5 native probe on the frozen 1.0.6 Android scaffolding.
No APK, signing, install, release, device access, or permission changes.
The historical android_candidate.py and its pinned inputs remain untouched.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess

import android_candidate as baseline

ROOT = Path(__file__).resolve().parents[1]
NATIVE = 'native/android-hc5/'
FILES = ('Hc5PagePolicy.java', 'ForjaHealthEnrichmentPlugin.java')
TEST = 'tests/native/Hc5PagePolicyTest.java'


def committed(path):
    meta = baseline.git(ROOT, 'ls-tree', 'HEAD', '--', path).decode().split()
    baseline.require(len(meta) == 4 and meta[0] == '100644' and meta[1] == 'blob'
                     and meta[3] == path, 'Missing regular committed input')
    return baseline.git(ROOT, 'show', 'HEAD:' + path)


def run(out):
    out = out.resolve()
    baseline.require(out != ROOT and ROOT not in out.parents and not out.exists(),
                     'Use a fresh external workspace')
    out.mkdir()
    src = out / 'native-probe'
    src.mkdir()
    for path in [NATIVE + name for name in FILES] + [TEST]:
        data = committed(path)
        (src / Path(path).name).write_bytes(data)
        print('INPUT', path, hashlib.sha256(data).hexdigest(), flush=True)
    classes = out / 'classes'
    classes.mkdir()
    subprocess.run(['javac', '-d', str(classes), str(src / FILES[0]),
                    str(src / Path(TEST).name)], check=True)
    subprocess.run(['java', '-cp', str(classes), 'br.com.forja.app.Hc5PagePolicyTest'], check=True)

    # Prepare exactly the historical scaffolding, then substitute only the
    # two candidate sources. Do not call project verification or assemble.
    work, _ = baseline.project(out)
    (out / 'expected-final.json').rename(out / 'baseline-staging.json')
    android = work / 'android'
    target = android / 'app/src/main/java/br/com/forja/app'
    baseline.require(not (target / FILES[1]).exists() and not (target / FILES[0]).exists(),
                     'Unexpected native source layout')
    for name in FILES:
        (target / name).write_bytes((src / name).read_bytes())
    subprocess.run(['bash', 'gradlew', '--no-daemon', '--max-workers=2',
                    ':app:compileReleaseJavaWithJavac'], cwd=android, check=True)
    baseline.require(not list(android.glob('**/*.apk')), 'Unexpected APK in compile-only probe')
    print('PASS HC5 native compile-only; no APK or physical test', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    run(parser.parse_args().out)
