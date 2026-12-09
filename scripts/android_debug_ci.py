"""Native debug build safeguards; operates only in the generated CI workspace."""
import argparse
import hashlib
import json
import re
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ANDROID = 'http://schemas.android.com/apk/res/android'
A = '{' + ANDROID + '}'
APP_ID = 'br.com.forja.app.debug'
CORE = '8.6.3'
ET.register_namespace('android', ANDROID)


def check_lock(work):
    lock = json.loads((work / 'package-lock.json').read_text(encoding='utf-8'))
    packages = lock.get('packages', {})
    if lock.get('lockfileVersion') != 3 or '' not in packages:
        raise ValueError('Expected npm lockfile v3 with root package')
    for name in ('@capacitor/core', '@capacitor/android', '@capacitor/cli'):
        if packages.get('node_modules/' + name, {}).get('version') != CORE:
            raise ValueError('Unexpected Capacitor version: ' + name)
    for path, item in packages.items():
        if not path:
            continue
        if (item.get('link') or not item.get('resolved', '').startswith('https://registry.npmjs.org/')
                or not re.fullmatch(r'sha(?:512|384|256|1)-[A-Za-z0-9+/=]+', item.get('integrity', ''))):
            raise ValueError('Unexpected dependency source or integrity: ' + path)
    return len(packages) - 1


def harden(work):
    config = json.loads((work / 'capacitor.config.json').read_text(encoding='utf-8'))
    if (config.get('appId') != APP_ID or config.get('webDir') != 'www'
            or config.get('server') != {'hostname': 'localhost', 'androidScheme': 'https',
                                         'cleartext': False, 'allowNavigation': []}
            or config.get('android', {}).get('allowMixedContent') is not False):
        raise ValueError('Unexpected debug configuration')
    manifest = work / 'android/app/src/main/AndroidManifest.xml'
    tree = ET.parse(manifest)
    root = tree.getroot()
    application = root.find('application')
    if application is None:
        raise ValueError('Missing Android application')
    permissions = {x.get(A + 'name') for x in root.findall('uses-permission')}
    if permissions != {'android.permission.INTERNET'}:
        raise ValueError('Unexpected template permissions')
    application.set(A + 'allowBackup', 'false')
    application.set(A + 'fullBackupContent', 'false')
    application.set(A + 'usesCleartextTraffic', 'false')
    tree.write(manifest, encoding='utf-8', xml_declaration=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify_assets(apk, report):
    expected = {'assets/public/' + row['path']: row['sha256'] for row in report['files']}
    generated = {'assets/public/cordova.js', 'assets/public/cordova_plugins.js',
                 'assets/public/capacitor.js', 'assets/public/capacitor_plugins.js'}
    with zipfile.ZipFile(apk) as z:
        names = [x for x in z.namelist() if not x.endswith('/')]
        if len(names) != len(set(names)):
            raise ValueError('Duplicate ZIP entries')
        public = {x for x in names if x.startswith('assets/public/')}
        if not expected.keys() <= public or public - expected.keys() - generated:
            raise ValueError('APK web assets differ from the reviewed bundle allowlist')
        for name, sha in expected.items():
            if digest(z.read(name)) != sha:
                raise ValueError('APK asset hash mismatch: ' + name)
    return len(expected)


def command(*args):
    return subprocess.check_output([str(x) for x in args], text=True, stderr=subprocess.STDOUT)


def verify(work, build_tools, report_dir):
    apk = work / 'android/app/build/outputs/apk/debug/app-debug.apk'
    report = json.loads((work / 'bundle-manifest.json').read_text(encoding='utf-8'))
    count = verify_assets(apk, report)
    badging = command(build_tools / 'aapt', 'dump', 'badging', apk)
    if not re.search(r"^package: name='" + re.escape(APP_ID) + r"'", badging, re.M):
        raise ValueError('Unexpected APK application ID')
    if "targetSdkVersion:'36'" not in badging:
        raise ValueError('Unexpected target SDK')
    permissions = set(re.findall(r"^uses-permission(?:-sdk-23)?: name='([^']+)'", badging, re.M))
    allowed = {'android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE',
               APP_ID + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}
    if 'android.permission.INTERNET' not in permissions or not permissions <= allowed:
        raise ValueError('Unexpected merged APK permissions: ' + repr(permissions - allowed))
    manifest = command(build_tools / 'aapt', 'dump', 'xmltree', apk, 'AndroidManifest.xml')
    for attr in ('allowBackup', 'usesCleartextTraffic'):
        if not re.search(r'A: android:' + attr + r'\([^)]*\)=\(type 0x12\)0x0\b', manifest):
            raise ValueError('Expected explicit false in compiled manifest: ' + attr)
    config_signature = command(build_tools / 'apksigner', 'verify', '--print-certs', apk)
    report_dir.mkdir(parents=True, exist_ok=True)
    # Only technical diagnostics. No APK, debug signing key, source bundle, or user data.
    info = {'status': 'debug-apk-compiled-and-inspected', 'sourceCommit': report['commit'],
            'applicationId': APP_ID, 'capacitorVersion': CORE,
            'targetSdk': 36, 'webAssetsVerified': count, 'apkBytes': apk.stat().st_size,
            'apkSha256': digest(apk.read_bytes()), 'permissions': sorted(permissions),
            'allowBackup': False, 'cleartext': False,
            'nativeRuntimeValidated': False, 'apkDistributed': False,
            'signing': 'ephemeral debug key; not for production or future in-place updates'}
    (report_dir / 'build-info.json').write_text(json.dumps(info, indent=2) + '\n', encoding='utf-8')
    (report_dir / 'signature.txt').write_text(config_signature, encoding='utf-8')
    for name in ('bundle-manifest.json', 'package-lock.json'):
        (report_dir / name).write_bytes((work / name).read_bytes())
    print(json.dumps(info, indent=2))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('action', choices=['check-lock', 'harden', 'verify'])
    p.add_argument('--work', type=Path, required=True)
    p.add_argument('--build-tools', type=Path)
    p.add_argument('--report', type=Path)
    args = p.parse_args()
    if args.action == 'check-lock':
        print(f'Checked {check_lock(args.work)} dependency lock entries')
    elif args.action == 'harden':
        harden(args.work)
    else:
        if not args.build_tools or not args.report:
            p.error('verify requires --build-tools and --report')
        verify(args.work, args.build_tools, args.report)
