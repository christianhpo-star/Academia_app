"""Pin the audited Android npm snapshot; do not install or build."""
import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

LOCK_SHA256 = '8a958fb8a0e3f552430c1455630cace2223781d0cf633e7f3c6337c1cca1df6c'
PACKAGE_BLOB = 'c9d8a7b55e1fbeef9552837d5682765f5fd850c6'
TAR = '8.1.3'


def blob_id(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def verify_snapshot(package, lock):
    """Reject drift from the actual compatibility proof before npm ci."""
    if blob_id(package) != PACKAGE_BLOB or hashlib.sha256(lock).hexdigest() != LOCK_SHA256:
        raise ValueError('Dependency snapshot differs from reviewed bytes')
    config, manifest = json.loads(package), json.loads(lock)
    if config.get('overrides') != {'@capacitor/cli': {'tar': TAR}}:
        raise ValueError('Unexpected CLI override')
    if manifest.get('lockfileVersion') != 3:
        raise ValueError('Unexpected npm lock format')
    packages = manifest['packages']
    root = packages['']
    for key in ('name', 'version', 'engines', 'dependencies', 'devDependencies'):
        if root.get(key) != config.get(key):
            raise ValueError('Root package and lock differ: ' + key)
    tars = [v.get('version') for k, v in packages.items() if k.endswith('/tar')]
    if not tars or any(v != TAR for v in tars):
        raise ValueError('Unexpected tar version')
    return len(packages) - 1


def verify_empty_plan(www):
    """A narrow privacy gate, not a complete review of all source assets."""
    if json.loads((www / 'nutrition-prescription.json').read_bytes()) != {'schemaVersion': 2, 'meals': {}}:
        raise ValueError('Distribution candidate still embeds a meal document')
    if blob_id((www / 'nutrition-prescription-data.js').read_bytes()) != '3d46b64d41cf81296567f506fca8c643e6b7fadb':
        raise ValueError('Meal runtime differs from reviewed empty bundle')
    if not (www / 'nutrition-plan-contract.js').is_file():
        raise ValueError('Local meal plan contract missing')


def prepare_locked(repo, ref, out, app_id, snapshot_dir):
    from prepare_android_debug import prepare
    from android_debug_ci import check_lock
    repo, out, snapshot_dir = Path(repo).resolve(), Path(out).resolve(), Path(snapshot_dir).resolve()
    if out == repo or repo in out.parents or out.exists() or not out.parent.is_dir():
        raise ValueError('Choose a new external output directory')
    package = (snapshot_dir / 'package.json').read_bytes()
    lock = (snapshot_dir / 'package-lock.json').read_bytes()
    count = verify_snapshot(package, lock)
    with tempfile.TemporaryDirectory(prefix='forja-locked-', dir=out.parent) as tmp:
        work = Path(tmp) / 'workspace'
        report = prepare(repo, ref, work, app_id)
        verify_empty_plan(work / 'www')
        generated = json.loads((work / 'package.json').read_bytes())
        generated['overrides'] = {'@capacitor/cli': {'tar': TAR}}
        if generated != json.loads(package):
            raise ValueError('Generated package differs from reviewed snapshot')
        (work / 'package.json').write_bytes(package)
        (work / 'package-lock.json').write_bytes(lock)
        if check_lock(work) != count:
            raise ValueError('Lock entry count differs')
        report.update(lockfileGenerated=False, lockfilePreserved=True,
                      lockSha256=LOCK_SHA256, lockPackageCount=count,
                      tarVersion=TAR, personalMealBundle=False)
        (work / 'bundle-manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
        shutil.copytree(work, out)
    return report


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo', default='.')
    p.add_argument('--ref', required=True)
    p.add_argument('--out', required=True, type=Path)
    p.add_argument('--app-id', required=True)
    p.add_argument('--snapshot', type=Path, default=Path(__file__).resolve().parents[1] / 'android-build/candidate')
    args = p.parse_args()
    report = prepare_locked(args.repo, args.ref, args.out, args.app_id, args.snapshot)
    print(f"Prepared {len(report['files'])} assets with {report['lockPackageCount']} locked dependencies; no APK built")
