"""Inspect a signed APK against owner-approved identity and reviewed web assets.

This is a local, read-only release gate. It never signs, installs or uploads.
"""
import argparse
import hashlib
import json
import re
import subprocess
import zipfile
from pathlib import Path


APP_ID = re.compile(r'[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+')
HEX40 = re.compile(r'[a-f0-9]{40}')
HEX64 = re.compile(r'[a-f0-9]{64}')
SERVER = {'hostname': 'localhost', 'androidScheme': 'https',
          'cleartext': False, 'allowNavigation': []}


def check_identity(app_id, code, previous_code, cert, source):
    if not APP_ID.fullmatch(app_id) or app_id.endswith('.debug'):
        raise ValueError('Supply the confirmed non-debug application ID')
    if not 0 <= previous_code < code <= 2100000000:
        raise ValueError('Version code must increase; use previous code 0 only for first install')
    if not HEX64.fullmatch(cert) or not HEX40.fullmatch(source):
        raise ValueError('Supply pinned certificate SHA-256 and full web commit SHA')


def check_badging(badging, app_id, code, health_steps=False, health_metrics=False):
    if not re.search(r"^package: name='" + re.escape(app_id) +
                     r"' versionCode='" + str(code) + r"'\s", badging, re.M):
        raise ValueError('APK identity or version code differs')
    if "targetSdkVersion:'36'" not in badging or 'application-debuggable' in badging:
        raise ValueError('Unexpected target SDK or debuggable release')
    permissions = set(re.findall(r"^uses-permission(?:-sdk-23)?: name='([^']+)'", badging, re.M))
    allowed = {'android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE',
               app_id + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}
    required = {'android.permission.INTERNET'}
    if health_steps or health_metrics:
        required.add('android.permission.health.READ_STEPS')
        allowed.add('android.permission.health.READ_STEPS')
    if health_metrics:
        additional = {'android.permission.health.'+name for name in
                      ('READ_WEIGHT','READ_BODY_FAT','READ_BASAL_METABOLIC_RATE','READ_SLEEP')}
        required.update(additional)
        allowed.update(additional)
    if not required <= permissions or not permissions <= allowed:
        raise ValueError('Unexpected APK permissions')
    return sorted(permissions)


def check_manifest(manifest):
    for attr in ('allowBackup', 'fullBackupContent', 'usesCleartextTraffic'):
        if not re.search(r'A: android:' + attr + r'\([^)]*\)=\(type 0x12\)0x0\b', manifest):
            raise ValueError('Expected explicit false: ' + attr)
    if not re.search(r'A: android:dataExtractionRules\([^)]*\)=@0x[0-9a-f]+', manifest):
        raise ValueError('Android 12+ data extraction rules missing')
    if re.search(r'A: android:debuggable\([^)]*\)=\(type 0x12\)0x(?!0\b)[0-9a-f]+', manifest):
        raise ValueError('Debuggable application')


def check_certificate(output, expected):
    certs = re.findall(r'^Signer #(\d+) certificate SHA-256 digest: ([a-fA-F0-9]{64})\s*$', output, re.M)
    if [(n, d.lower()) for n, d in certs] != [('1', expected)]:
        raise ValueError('Expected exactly the owner-approved signing certificate')


def check_bundle(apk, report, source, app_id):
    # Reuse the actual build proof's asset verification. The pinned report is
    # obtained from the reviewed build, not created from the APK under test.
    from android_debug_ci import verify_assets
    if report.get('commit') != source or report.get('personalMealBundle') is not False:
        raise ValueError('Unreviewed bundle report')
    rows = report.get('files', [])
    paths = {r['path'] for r in rows}
    if not {'index.html', 'app.js', 'nutrition-prescription.json'} <= paths or len(paths) != len(rows):
        raise ValueError('Incomplete or duplicate asset inventory')
    count = verify_assets(apk, report)
    with zipfile.ZipFile(apk) as z:
        config = json.loads(z.read('assets/capacitor.config.json'))
        if (config.get('appId') != app_id or config.get('webDir') != 'www' or
                config.get('server') != SERVER or config.get('android', {}).get('allowMixedContent') is not False):
            raise ValueError('WebView origin or configuration changed')
        if json.loads(z.read('assets/public/nutrition-prescription.json')) != {'schemaVersion': 2, 'meals': {}}:
            raise ValueError('Personal meal plan embedded in APK')
    return count


def command(*args):
    return subprocess.check_output([str(x) for x in args], text=True, stderr=subprocess.STDOUT)


def read_bundle(bundle, expected_digest):
    raw = bundle.read_bytes()
    if not HEX64.fullmatch(expected_digest) or hashlib.sha256(raw).hexdigest() != expected_digest:
        raise ValueError('Reviewed bundle report checksum differs')
    return json.loads(raw)


def verify(apk, bundle, build_tools, app_id, code, previous_code, cert, source, bundle_digest, health_steps=False, health_metrics=False):
    check_identity(app_id, code, previous_code, cert, source)
    report = read_bundle(bundle, bundle_digest)
    count = check_bundle(apk, report, source, app_id)
    permissions = check_badging(command(build_tools / 'aapt', 'dump', 'badging', apk), app_id, code, health_steps, health_metrics)
    check_manifest(command(build_tools / 'aapt', 'dump', 'xmltree', apk, 'AndroidManifest.xml'))
    check_certificate(command(build_tools / 'apksigner', 'verify', '--print-certs', apk), cert)
    return {'status': 'signed-apk-static-gates-passed', 'webSha': source,
            'applicationId': app_id, 'versionCode': code, 'previousVersionCode': previous_code,
            'certificateSha256': cert, 'apkSha256': hashlib.sha256(apk.read_bytes()).hexdigest(),
            'bundleReportSha256': bundle_digest,
            'webAssetsVerified': count, 'permissions': permissions,
            'backupRulesContentsReviewed': False, 'nativeRuntimeValidated': False,
            'distributed': False}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ('apk', 'bundle', 'build-tools'):
        p.add_argument('--' + arg, type=Path, required=True)
    for arg in ('app-id', 'certificate-sha256', 'web-sha', 'bundle-sha256'):
        p.add_argument('--' + arg, required=True)
    for arg in ('version-code', 'previous-version-code'):
        p.add_argument('--' + arg, type=int, required=True)
    health = p.add_mutually_exclusive_group()
    health.add_argument('--health-steps', action='store_true', help='Require only READ_STEPS (HC1)')
    health.add_argument('--health-metrics', action='store_true', help='Require the five approved read-only Health Connect permissions (HC2)')
    a = p.parse_args()
    print(json.dumps(verify(a.apk, a.bundle, a.build_tools, a.app_id, a.version_code,
                            a.previous_version_code, a.certificate_sha256.lower(), a.web_sha,
                            a.bundle_sha256.lower(), a.health_steps, a.health_metrics), indent=2))
