"""Prepare the approved FORJA 1.0 native release; never sign, install or upload."""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

APP_ID = 'br.com.forja.app'
SOURCE = '792d17baf3f5bd151d403908df2b4d2abf4e3c5b'
BUNDLE_SHA = 'f5151e888a0f11fac102c8c1064c0ef7d77e4edbe790468cc0894cf9c2eda1b9'
LOCK_SHA = '8a958fb8a0e3f552430c1455630cace2223781d0cf633e7f3c6337c1cca1df6c'
PACKAGE_BLOB = 'c9d8a7b55e1fbeef9552837d5682765f5fd850c6'
NS = 'http://schemas.android.com/apk/res/android'
A = '{' + NS + '}'
ET.register_namespace('android', NS)
SERVER = {'hostname': 'localhost', 'androidScheme': 'https', 'cleartext': False, 'allowNavigation': []}
DOMAINS = ('root', 'file', 'database', 'sharedpref', 'external', 'device_root',
           'device_file', 'device_database', 'device_sharedpref')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def validate_bundle(work, bundle):
    """Compare staged bytes with the independently captured CI report."""
    work = Path(work).resolve()
    raw = Path(bundle).read_bytes()
    if sha(raw) != BUNDLE_SHA:
        raise ValueError('Independent bundle report differs from approved proof')
    report = json.loads(raw)
    if report.get('commit') != SOURCE or report.get('personalMealBundle') is not False:
        raise ValueError('Unexpected source or embedded personal meal plan')
    rows = report['files']
    www = work / 'www'
    expected = {row['path']: row for row in rows}
    if len(expected) != 58 or len(expected) != len(rows):
        raise ValueError('Unexpected web inventory')
    actual = {p.relative_to(www).as_posix() for p in www.rglob('*') if p.is_file()}
    if actual != expected.keys() or any(p.is_symlink() for p in www.rglob('*')):
        raise ValueError('Unexpected staged web files or symlinks')
    for name, row in expected.items():
        data = (www / name).read_bytes()
        if len(data) != row['bytes'] or sha(data) != row['sha256']:
            raise ValueError('Staged web bytes changed: ' + name)
    if sha((work / 'package-lock.json').read_bytes()) != LOCK_SHA:
        raise ValueError('Reviewed dependency lock changed')
    if git_blob((work / 'package.json').read_bytes()) != PACKAGE_BLOB:
        raise ValueError('Reviewed npm package changed')
    return report


def config_for(app_id, app_name):
    return {'appId': app_id, 'appName': app_name, 'webDir': 'www',
            'server': SERVER, 'android': {'allowMixedContent': False}}


def identity(work, bundle, first_install):
    """Run before cap add; a human must first confirm the device is a new install."""
    work = Path(work).resolve()
    if not first_install:
        raise ValueError('Confirm no previous installation of this ID before using versionCode 1')
    validate_bundle(work, bundle)
    if (work / 'android').exists():
        raise ValueError('Set release identity before generating Android project')
    path = work / 'capacitor.config.json'
    config = json.loads(path.read_bytes())
    release = config_for(APP_ID, 'FORJA')
    if config not in (config_for(APP_ID + '.debug', 'FORJA (teste)'), release):
        raise ValueError('Unexpected generated Capacitor configuration')
    path.write_text(json.dumps(release, indent=2) + '\n', encoding='utf-8')
    return {'applicationId': APP_ID, 'versionName': '1.0', 'versionCode': 1,
            'sourceCommit': SOURCE, 'signed': False}


def identity_update(work, bundle, previous_version):
    """Prepare the template for an update, never assert a new installation.

    The installed package/signature and the authorization to update must still
    be checked on the actual device. The reviewed hotfix overlay later sets code 3.
    """
    work = Path(work).resolve()
    if previous_version != 2:
        raise ValueError('Expected the reviewed installed versionCode 2')
    validate_bundle(work, bundle)
    if (work / 'android').exists():
        raise ValueError('Set release identity before generating Android project')
    path = work / 'capacitor.config.json'
    config = json.loads(path.read_bytes())
    release = config_for(APP_ID, 'FORJA')
    if config not in (config_for(APP_ID + '.debug', 'FORJA (teste)'), release):
        raise ValueError('Unexpected generated Capacitor configuration')
    path.write_text(json.dumps(release, indent=2) + '\n', encoding='utf-8')
    return {'applicationId': APP_ID, 'templateVersionCode': 1,
            'targetVersionCode': 3, 'versionName': '1.0.2',
            'sourceCommit': SOURCE, 'signed': False, 'installedIdentityVerified': False}


def harden(work, bundle):
    """Apply privacy policy after cap sync, before applying branding or building."""
    work = Path(work).resolve()
    validate_bundle(work, bundle)
    if json.loads((work / 'capacitor.config.json').read_bytes()) != config_for(APP_ID, 'FORJA'):
        raise ValueError('Unexpected release identity or WebView origin')
    appdir = work / 'android/app'
    gradle = (appdir / 'build.gradle').read_text(encoding='utf-8')
    for pattern in (r'^\s*namespace\s*=\s*"br\.com\.forja\.app"\s*$',
                    r'^\s*applicationId\s+"br\.com\.forja\.app"\s*$',
                    r'^\s*versionCode\s+1\s*$', r'^\s*versionName\s+"1\.0"\s*$'):
        if len(re.findall(pattern, gradle, re.M)) != 1:
            raise ValueError('Unexpected generated application identity or version')
    if re.search(r'\bsigningConfig[s]?\b', gradle) or (appdir / 'google-services.json').exists():
        raise ValueError('Unexpected signing or external service configuration')
    main = appdir / 'src/main'
    strings = ET.parse(main / 'res/values/strings.xml').getroot()
    for name in ('app_name', 'title_activity_main'):
        node = strings.find(f"string[@name='{name}']")
        if node is None or node.text != 'FORJA':
            raise ValueError('Unexpected generated label')
    manifest = main / 'AndroidManifest.xml'
    tree = ET.parse(manifest)
    root = tree.getroot()
    app = root.find('application')
    if app is None or {p.get(A+'name') for p in root.findall('uses-permission')} != {'android.permission.INTERNET'}:
        raise ValueError('Unexpected manifest or permissions')
    if app.get(A+'dataExtractionRules') not in (None, '@xml/forja_data_extraction_rules'):
        raise ValueError('Unexpected existing backup policy')
    for key in ('allowBackup', 'fullBackupContent', 'usesCleartextTraffic', 'debuggable'):
        app.set(A+key, 'false')
    app.set(A+'dataExtractionRules', '@xml/forja_data_extraction_rules')
    rules = ET.Element('data-extraction-rules')
    for mode in ('cloud-backup', 'device-transfer'):
        section = ET.SubElement(rules, mode)
        for domain in DOMAINS:
            ET.SubElement(section, 'exclude', {'domain': domain, 'path': '.'})
    policy = main / 'res/xml/forja_data_extraction_rules.xml'
    ET.indent(rules, space='    ')
    policy.parent.mkdir(parents=True, exist_ok=True)
    ET.ElementTree(rules).write(policy, encoding='utf-8', xml_declaration=True)
    tree.write(manifest, encoding='utf-8', xml_declaration=True)
    return {'applicationId': APP_ID, 'versionName': '1.0', 'versionCode': 1,
            'sourceCommit': SOURCE, 'webAssetsVerified': 58, 'backupDomainsExcluded': list(DOMAINS),
            'signed': False, 'compiled': False, 'physicalDeviceValidated': False}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('action', choices=('identity', 'identity-update', 'harden'))
    p.add_argument('--work', type=Path, required=True)
    p.add_argument('--bundle', type=Path, required=True)
    p.add_argument('--first-install-confirmed', action='store_true')
    p.add_argument('--previous-version-code', type=int)
    a = p.parse_args()
    if a.action == 'identity-update':
        result = identity_update(a.work, a.bundle, a.previous_version_code)
    elif a.action == 'identity':
        result = identity(a.work, a.bundle, a.first_install_confirmed)
    else:
        result = harden(a.work, a.bundle)
    print(json.dumps(result, indent=2))
