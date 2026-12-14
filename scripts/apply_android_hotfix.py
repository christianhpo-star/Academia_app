"""Apply the reviewed FORJA 1.0.2 native-only overlay to a fresh generated workspace.

Never builds, signs, installs, updates the PWA or edits the original repository.
Derive the independent expected APK inventory from the pinned 1.0 proof and
versioned overlay, before Gradle runs. Keep the original proof and APK.
"""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from prepare_android_release import APP_ID, SOURCE, BUNDLE_SHA, SERVER, A, validate_bundle, config_for

OVERLAY = Path(__file__).resolve().parents[1] / 'native/android-1.0.1'
PATCHED = {'app.js', 'index.html', 'nutrition-ui.js', 'nutrition-photo-ui.js', 'styles.css'}
GENERATED = {'cordova.js', 'cordova_plugins.js', 'capacitor.js', 'capacitor_plugins.js'}
VERSION_CODE = 3
VERSION_NAME = '1.0.2'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def replace_once(source, before, after):
    if not before or source.count(before) != 1:
        raise ValueError('Patch anchor absent or ambiguous')
    return source.replace(before, after, 1)


def patched_bytes(data, patches):
    source = data.decode('utf-8')
    for patch in patches:
        if set(patch) != {'before', 'after'}:
            raise ValueError('Unexpected overlay patch')
        source = replace_once(source, patch['before'], patch['after'])
    return source.encode('utf-8')


def inspect_public(public, expected):
    if not public.is_dir() or any(p.is_symlink() for p in public.rglob('*')):
        raise ValueError('Generated Android public assets missing or symlinked')
    actual = {p.relative_to(public).as_posix() for p in public.rglob('*') if p.is_file()}
    if not expected.keys() <= actual or actual - expected.keys() - GENERATED:
        raise ValueError('Generated Android asset allowlist differs')
    for name, row in expected.items():
        data = (public / name).read_bytes()
        if len(data) != row['bytes'] or sha(data) != row['sha256']:
            raise ValueError('Generated asset differs: ' + name)


def check_native(main, appdir):
    manifest = ET.parse(main / 'AndroidManifest.xml').getroot()
    app = manifest.find('application')
    if app is None or any(app.get(A+k) != 'false' for k in
                         ('allowBackup','fullBackupContent','usesCleartextTraffic','debuggable')):
        raise ValueError('Apply the approved release hardening first')
    if app.get(A+'dataExtractionRules') != '@xml/forja_data_extraction_rules':
        raise ValueError('Compiled-backup policy source missing')
    if {p.get(A+'name') for p in manifest.findall('uses-permission')} != {'android.permission.INTERNET'}:
        raise ValueError('Unexpected source permissions')
    providers = [p for p in app.findall('provider') if p.get(A+'authorities') == '${applicationId}.fileprovider']
    if len(providers) != 1:
        raise ValueError('Expected the reviewed FileProvider')
    provider = providers[0]
    if provider.get(A+'name') != 'androidx.core.content.FileProvider' or provider.get(A+'exported') != 'false' or provider.get(A+'grantUriPermissions') != 'true':
        raise ValueError('Unexpected FileProvider security')
    meta = provider.find('meta-data')
    if meta is None or meta.get(A+'name') != 'android.support.FILE_PROVIDER_PATHS' or meta.get(A+'resource') != '@xml/file_paths':
        raise ValueError('Unexpected FileProvider paths')
    fp = main / 'res/xml/file_paths.xml'
    root = ET.parse(fp).getroot()
    if root.tag != 'paths' or {n.tag for n in root} != {'external-path','cache-path'} or len(root) != 2 or any(n.get('path') != '.' for n in root):
        raise ValueError('Unexpected provider template; review before changing')
    policy = main / 'res/xml/forja_data_extraction_rules.xml'
    from verify_android_backup import check_rules
    check_rules(policy.read_bytes())
    gradle = appdir / 'build.gradle'
    source = gradle.read_text(encoding='utf-8')
    if re.search(r'\bsigningConfig[s]?\b', source) or (appdir / 'google-services.json').exists():
        raise ValueError('Unexpected embedded signing or service configuration')
    if len(re.findall(r'^\s*applicationId\s+"br\.com\.forja\.app"\s*$', source,re.M)) != 1:
        raise ValueError('Unexpected app ID')
    source, count = re.subn(r'(?m)^([ \t]*versionCode[ \t]+)1([ \t]*)$', r'\g<1>3\2', source)
    if count != 1: raise ValueError('Expected versionCode 1')
    source, count = re.subn(r'(?m)^([ \t]*versionName[ \t]+)"1\.0"([ \t]*)$', r'\g<1>"1.0.2"\2', source)
    if count != 1: raise ValueError('Expected versionName 1.0')
    activity = main / 'java/br/com/forja/app/MainActivity.java'
    template = 'package br.com.forja.app; import com.getcapacitor.BridgeActivity; public class MainActivity extends BridgeActivity {}'
    if ' '.join(activity.read_text(encoding='utf-8').split()) != template:
        raise ValueError('MainActivity is not the reviewed generated template')
    plugin = activity.with_name('ForjaNativePlugin.java')
    if plugin.exists(): raise ValueError('Plugin already exists; use a fresh generated workspace')
    return fp, gradle, source, activity, plugin


def health_manifest(main):
    """Add exactly the approved read-only permission and a protected rationale alias."""
    path = main / 'AndroidManifest.xml'
    root = ET.parse(path).getroot()
    app = root.find('application')
    permissions = ['android.permission.health.'+name for name in
                   ('READ_STEPS','READ_WEIGHT','READ_BODY_FAT','READ_BASAL_METABOLIC_RATE','READ_SLEEP')]
    if app is None or {p.get(A+'name') for p in root.findall('uses-permission')} != {'android.permission.INTERNET'}:
        raise ValueError('Unexpected manifest permissions before HC1')
    if any(n.get(A+'name') in ('.HealthPrivacyActivity','.HealthPermissionUsageActivity') for n in app):
        raise ValueError('Health Connect overlay already present')
    # The release build type, not a hardcoded manifest flag, controls debuggability.
    # The reviewed staging gate already requires false; the signed-APK verifier
    # rejects any debuggable release. Fail closed on unexpected input.
    if app.get(A+'debuggable') != 'false':
        raise ValueError('Expected hardened non-debuggable template')
    del app.attrib[A+'debuggable']
    ET.register_namespace('android','http://schemas.android.com/apk/res/android')
    for permission in permissions:
        root.insert(0,ET.Element('uses-permission',{A+'name':permission}))
    ET.SubElement(app,'activity',{A+'name':'.HealthPrivacyActivity',A+'exported':'false'})
    alias=ET.SubElement(app,'activity-alias',{A+'name':'.HealthPermissionUsageActivity',
        A+'targetActivity':'.HealthPrivacyActivity',A+'exported':'true',
        A+'permission':'android.permission.START_VIEW_PERMISSION_USAGE'})
    filt=ET.SubElement(alias,'intent-filter')
    ET.SubElement(filt,'action',{A+'name':'android.intent.action.VIEW_PERMISSION_USAGE'})
    ET.SubElement(filt,'category',{A+'name':'android.intent.category.HEALTH_PERMISSIONS'})
    return ET.tostring(root,encoding='utf-8',xml_declaration=True)+b'\n'


def apply(work, base_report, output, overlay=OVERLAY):
    work = Path(work).resolve()
    output = Path(output).resolve()
    if output.exists() or output == work or work in output.parents:
        raise ValueError('Use a new expected-report path outside the generated workspace')
    # This verifies the original 58 www assets and npm lock against the
    # independent 1.0 CI report. Never substitute the generated or APK report.
    report = validate_bundle(work, base_report)
    if json.loads((work/'capacitor.config.json').read_bytes()) != config_for(APP_ID,'FORJA'):
        raise ValueError('Release config differs')
    spec = json.loads((overlay/'patches.json').read_bytes())
    if (spec['baseWebSha'],spec['baseBundleSha256'],spec['versionCode'],spec['versionName']) != (SOURCE,BUNDLE_SHA,VERSION_CODE,VERSION_NAME) or set(spec['patches']) != PATCHED:
        raise ValueError('Unexpected overlay revision')
    expected = {row['path']:row for row in report['files']}
    appdir = work/'android/app'
    main = appdir/'src/main'
    public = main/'assets/public'
    inspect_public(public,expected)
    config = json.loads((main/'assets/capacitor.config.json').read_bytes())
    if config.get('appId') != APP_ID or config.get('webDir') != 'www' or config.get('server') != SERVER or config.get('android',{}).get('allowMixedContent') is not False:
        raise ValueError('Embedded WebView origin differs')
    fp,gradle,gradle_text,activity,plugin = check_native(main,appdir)
    changes = {name:patched_bytes((work/'www'/name).read_bytes(),spec['patches'][name]) for name in sorted(PATCHED)}
    added = ('forja-native.js','forja-health.js','forja-health-metrics.js')
    for name in added:
        if (work/'www'/name).exists() or (public/name).exists():
            raise ValueError('Overlay already present')
        changes[name]=(overlay/name).read_bytes()
    health_java=activity.with_name('ForjaHealthPlugin.java')
    privacy_java=activity.with_name('HealthPrivacyActivity.java')
    metrics_java=activity.with_name('ForjaHealthMetricsPlugin.java')
    if health_java.exists() or privacy_java.exists() or metrics_java.exists():raise ValueError('Health plugin already present')
    native = {activity:(overlay/'MainActivity.java').read_bytes(),plugin:(overlay/'ForjaNativePlugin.java').read_bytes(),
              health_java:(overlay/'ForjaHealthPlugin.java').read_bytes(),privacy_java:(overlay/'HealthPrivacyActivity.java').read_bytes(),
              metrics_java:(overlay/'ForjaHealthMetricsPlugin.java').read_bytes(),
              main/'AndroidManifest.xml':health_manifest(main),
              gradle:gradle_text.encode('utf-8'),
              fp:b'<?xml version="1.0" encoding="utf-8"?>\n<paths><cache-path name="forja_camera" path="forja-camera/" /></paths>\n'}
    # Compute the expected bytes independently from any built APK.
    rows=[]
    for name,row in sorted(expected.items()):
        rows.append({**row,**({'bytes':len(changes[name]),'sha256':sha(changes[name])} if name in changes else {})})
    for name in added:
        rows.append({'path':name,'bytes':len(changes[name]),'sha256':sha(changes[name]),'sourceSha256':sha(changes[name])})
    result={**report,'applicationId':APP_ID,'status':'native-hotfix-workspace-prepared',
            'files':rows,'bytes':sum(r['bytes'] for r in rows),'apkBuilt':False,'nativeRuntimeValidated':False,
            'nativeOverlay':{'versionCode':VERSION_CODE,'versionName':VERSION_NAME,'baseBundleSha256':BUNDLE_SHA,
              'files':{path.name:sha(data) for path,data in native.items()},
              'patchSpecSha256':sha((overlay/'patches.json').read_bytes())}}
    # No writes occurred before all anchors, inputs and privacy gates passed.
    for name,data in changes.items():
        (work/'www'/name).write_bytes(data);(public/name).write_bytes(data)
    for path,data in native.items():path.write_bytes(data)
    inspect_public(public,{row['path']:row for row in rows})
    output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    return result


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('work','base-report','output'):
        p.add_argument('--'+name,type=Path,required=True)
    args=p.parse_args()
    result=apply(args.work,args.base_report,args.output)
    print(json.dumps({'status':result['status'],'assets':len(result['files']),
                      'versionCode':VERSION_CODE,'versionName':VERSION_NAME,
                      'expectedReportSha256':sha(args.output.read_bytes()),'apkBuilt':False},indent=2))
