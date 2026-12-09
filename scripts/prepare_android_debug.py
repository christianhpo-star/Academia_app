"""Prepare an isolated FORJA Capacitor debug workspace; no install or build."""
import argparse
import hashlib
import json
import re
import shutil
import tempfile
from pathlib import Path

from stage_android_web import stage

CAPACITOR_VERSION = '8.6.3'
SW_GUARD = "if('serviceWorker' in navigator && window.isSecureContext && ['http:','https:'].includes(location.protocol)){"
EMBEDDED_GUARD = "if(false /* FORJA Android: bundled assets; no PWA service worker */ && 'serviceWorker' in navigator && window.isSecureContext && ['http:','https:'].includes(location.protocol)){"


def write_json(path, obj):
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def prepare(repo, ref, out, app_id):
    """Copy one explicitly selected commit into a new, external debug directory.

    The caller must first check CI for ref. The tool does not certify its validity.
    Only the generated Android copy of app.js is changed; the PWA is untouched.
    No commands that install dependencies, build, sign, or deploy are executed.
    """
    repo, out = Path(repo).resolve(), Path(out).resolve()
    if not re.fullmatch(r'[0-9a-f]{40}', ref):
        raise ValueError('Supply the full reviewed Git commit SHA, not a branch')
    if not re.fullmatch(r'[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+\.debug', app_id):
        raise ValueError('Supply an explicit Android applicationId ending in .debug')
    if out == repo or repo in out.parents:
        raise ValueError('The debug workspace must be outside the source repository')
    if out.exists() or not out.parent.is_dir():
        raise ValueError('Choose a nonexistent output directory with an existing parent')
    with tempfile.TemporaryDirectory(prefix='forja-debug-', dir=out.parent) as tmp:
        work = Path(tmp) / 'project'
        source = stage(repo, ref, work)
        if source['commit'] != ref:
            raise ValueError('Staged revision differs from the requested SHA')
        js = work / 'www' / 'app.js'
        before = js.read_bytes()
        guard = SW_GUARD.encode()
        if before.count(guard) != 1 or before.count(b'navigator.serviceWorker.register(') != 1:
            raise ValueError('Service worker registration changed: review the native adaptation')
        js.write_bytes(before.replace(guard, EMBEDDED_GUARD.encode(), 1))
        # Report checksums of final bundled bytes, keeping the original source hash.
        records = []
        for row in source['files']:
            data = (work / 'www' / row['path']).read_bytes()
            record = {'path': row['path'], 'bytes': len(data),
                      'sha256': hashlib.sha256(data).hexdigest(),
                      'sourceSha256': row['sha256']}
            if row['path'] != 'app.js' and record['sha256'] != row['sha256']:
                raise ValueError('Unexpected change to ' + row['path'])
            records.append(record)
        package = {'name': 'forja-android-debug', 'version': '0.1.0', 'private': True,
                   'engines': {'node': '>=22'},
                   'scripts': {'android:add': 'cap add android',
                               'android:sync': 'cap sync android',
                               'android:doctor': 'cap doctor'},
                   'dependencies': {'@capacitor/core': CAPACITOR_VERSION,
                                    '@capacitor/android': CAPACITOR_VERSION},
                   'devDependencies': {'@capacitor/cli': CAPACITOR_VERSION}}
        config = {'appId': app_id, 'appName': 'FORJA (teste)', 'webDir': 'www',
                  'server': {'hostname': 'localhost', 'androidScheme': 'https',
                             'cleartext': False, 'allowNavigation': []},
                  'android': {'allowMixedContent': False}}
        write_json(work / 'package.json', package)
        write_json(work / 'capacitor.config.json', config)
        (work / '.gitignore').write_text('node_modules/\n.gradle/\n**/build/\n**/local.properties\n*.jks\n*.keystore\n.env*\ngoogle-services.json\n', encoding='utf-8')
        report = {'commit': ref, 'applicationId': app_id, 'capacitor': CAPACITOR_VERSION,
                  'status': 'debug-workspace-prepared', 'files': records,
                  'bytes': sum(r['bytes'] for r in records),
                  'nativeChanges': ['Disable PWA service worker registration in staged app.js only'],
                  'lockfileGenerated': False, 'dependenciesInstalled': False,
                  'apkBuilt': False, 'nativeRuntimeValidated': False}
        write_json(work / 'bundle-manifest.json', report)
        shutil.copytree(work, out)  # Refuses to overwrite an existing directory.
    return report


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo', default='.')
    p.add_argument('--ref', required=True)
    p.add_argument('--out', required=True, type=Path)
    p.add_argument('--app-id', required=True)
    args = p.parse_args()
    r = prepare(args.repo, args.ref, args.out, args.app_id)
    print(f"Prepared {len(r['files'])} web files from {r['commit']}; no APK built")
