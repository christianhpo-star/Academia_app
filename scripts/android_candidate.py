"""FORJA 1.0.32 RC (hero notifications, sounds, recovery fix and v109 offline shell).
No signing credentials, upload, device access, migration or installation.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

from stage_android_web import git
from audit_android_web_parity import NATIVE, HC3, BRIDGES, OVERLAY

ROOT = Path(__file__).resolve().parents[1]
WEB_FILES = 516
FINAL_FILES = WEB_FILES + len(BRIDGES) + 1  # notifications
WEB = '9e1a59c92a568035f9d1417c079c2b27ed974497'
CERT = '7d214c48006fbf50dca1ed3061eae9e44628047aa9fb745303c580988245bcaf'
APP = 'br.com.forja.app'
CODE, VERSION = 32, '1.0.32'
ANDROID = 'http://schemas.android.com/apk/res/android'
A = '{'+ANDROID+'}'
READ = {'android.permission.health.READ_'+k for k in
        ('STEPS','WEIGHT','BODY_FAT','BASAL_METABOLIC_RATE','SLEEP','EXERCISE',
         'HEART_RATE','ACTIVE_CALORIES_BURNED','TOTAL_CALORIES_BURNED','DISTANCE','SPEED','NUTRITION')}
NAT = 'native/android-1.0.1/'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(ref, name):
    return git(ROOT,'show',ref+':'+name)


def replace(text, before, after):
    require(text.count(before)==1, 'Missing or ambiguous pinned anchor: '+before[:60])
    return text.replace(before,after,1)


def fetch_tools(out):
    for ref in (WEB,NATIVE,HC3):
        if subprocess.run(['git','cat-file','-e',ref+'^{commit}'], cwd=ROOT,
                          stderr=subprocess.DEVNULL).returncode:
            git(ROOT,'fetch','--no-tags','--depth=1','--no-write-fetch-head','origin',ref)
        require(git(ROOT,'rev-parse',ref+'^{commit}').decode().strip()==ref,'Wrong commit')
    tools=out/'tools'
    tools.mkdir()
    for name in ('prepare_android_debug','prepare_android_locked','android_debug_ci',
                 'prepare_android_release','apply_android_hotfix','apply_android_brand',
                 'verify_android_release','verify_android_backup'):
        (tools/(name+'.py')).write_bytes(blob(NATIVE,'scripts/'+name+'.py'))
    sys.path.insert(0,str(tools))
    return tools


def project(out):
    tools=fetch_tools(out)
    import prepare_android_locked as lock
    import prepare_android_release as release
    import apply_android_hotfix as overlay
    import apply_android_brand as brand
    for name in ('package.json','package-lock.json'):
        (tools/name).write_bytes(blob(NATIVE,'android-build/candidate/'+name))
    work=out/'project'
    proof=lock.prepare_locked(ROOT,WEB,work,APP+'.debug',tools)
    require(len(proof['files'])==WEB_FILES and proof['commit']==WEB,'Unexpected source')
    require(release.APP_ID==APP and release.SERVER['hostname']=='localhost' and
            release.SERVER['androidScheme']=='https','Origin drift')
    cfg=release.config_for(APP,'FORJA')
    (work/'capacitor.config.json').write_text(json.dumps(cfg,indent=2)+'\n',encoding='utf-8')
    npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm')
    require(npm,'npm not found')
    subprocess.run([npm,'ci','--ignore-scripts','--no-audit','--no-fund'],cwd=work,check=True)
    cli=work/'node_modules/@capacitor/cli/bin/capacitor'
    for action in ['add','sync']:
        subprocess.run(['node',str(cli),action,'android'],cwd=work,check=True)
    lock.verify_snapshot((work/'package.json').read_bytes(),(work/'package-lock.json').read_bytes())
    app=work/'android/app'
    main=app/'src/main'
    public=main/'assets/public'
    embedded=json.loads((main/'assets/capacitor.config.json').read_bytes())
    require(all(embedded.get(k)==cfg[k] for k in ('appId','server','webDir')) and
            embedded['android']['allowMixedContent'] is False,'Wrong embedded configuration')
    overlay.inspect_public(public,{r['path']:r for r in proof['files']})
    manifest=main/'AndroidManifest.xml'
    tree=ET.parse(manifest)
    application=tree.find('application')
    for key in ('allowBackup','fullBackupContent','usesCleartextTraffic','debuggable'):
        application.set(A+key,'false')
    application.set(A+'dataExtractionRules','@xml/forja_data_extraction_rules')
    rules=ET.Element('data-extraction-rules')
    for mode in ('cloud-backup','device-transfer'):
        part=ET.SubElement(rules,mode)
        for domain in release.DOMAINS:
            ET.SubElement(part,'exclude',{'domain':domain,'path':'.'})
    ET.ElementTree(rules).write(main/'res/xml/forja_data_extraction_rules.xml',encoding='utf-8',xml_declaration=True)
    tree.write(manifest,encoding='utf-8',xml_declaration=True)
    mark=tools/'mark.svg'
    mark.write_bytes(git(ROOT,'cat-file','blob',brand.MARK_BLOB))
    brand.apply(work,mark)
    fp,gradle,text,activity,_=overlay.check_native(main,app)
    text=re.sub(r'(?m)^(\s*versionCode\s+)3\s*$',rf'\g<1>{CODE}',text)
    text=replace(text,'versionName "1.0.2"',f'versionName "{VERSION}"')
    text=replace(text,"implementation project(':capacitor-android')",
        "implementation project(':capacitor-android')\n    implementation 'com.google.android.gms:play-services-auth:21.2.0'")
    require(re.search(rf'(?m)^\s*versionCode\s+{CODE}\s*$',text),'Wrong version code')
    gradle.write_text(text,encoding='utf-8')
    share_path='native/android-share/ForjaSharePlugin.java'
    with_share=bool(git(ROOT,'ls-tree','--name-only',WEB,'--',share_path).strip())
    share_cache='<cache-path name="forja_share" path="forja-share/" />' if with_share else ''
    fp.write_text('<paths><cache-path name="forja_camera" path="forja-camera/" />'+share_cache+'</paths>',encoding='utf-8')
    root=ET.fromstring(overlay.health_manifest(main))
    for p in ('android.permission.health.READ_EXERCISE','android.permission.health.READ_HEART_RATE',
              'android.permission.health.READ_TOTAL_CALORIES_BURNED',
              'android.permission.health.READ_ACTIVE_CALORIES_BURNED','android.permission.health.READ_DISTANCE',
              'android.permission.health.READ_SPEED','android.permission.health.READ_NUTRITION',
              'android.permission.POST_NOTIFICATIONS','android.permission.SCHEDULE_EXACT_ALARM',
              'android.permission.VIBRATE','android.permission.RECEIVE_BOOT_COMPLETED'):
        root.insert(0,ET.Element('uses-permission',{A+'name':p}))
    EXTRA_PERMS={'android.permission.INTERNET','android.permission.POST_NOTIFICATIONS',
                 'android.permission.SCHEDULE_EXACT_ALARM','android.permission.VIBRATE',
                 'android.permission.RECEIVE_BOOT_COMPLETED'}
    require({e.get(A+'name') for e in root.findall('uses-permission')}==READ|EXTRA_PERMS,'Permission drift')
    # Keep the pinned historical build unchanged. Register the private receivers with timer/plan-enabled sources.
    notifications=blob(WEB,'native/android-notifications/ForjaNotificationsPlugin.java')
    if b'class RestReceiver extends' in notifications:
        ET.SubElement(root.find('application'),'receiver',{A+'name':'.ForjaNotificationsPlugin$RestReceiver',A+'exported':'false'})
    plan_receiver=ET.SubElement(root.find('application'),'receiver',{A+'name':'.ForjaPlanReceiver',A+'exported':'false'})
    plan_filter=ET.SubElement(plan_receiver,'intent-filter')
    for action in ('br.com.forja.app.PLAN_ALARM',
                   'android.intent.action.BOOT_COMPLETED',
                   'android.intent.action.MY_PACKAGE_REPLACED',
                   'android.intent.action.TIME_SET',
                   'android.intent.action.TIMEZONE_CHANGED'):
        ET.SubElement(plan_filter,'action',{A+'name':action})
    ET.ElementTree(root).write(manifest,encoding='utf-8',xml_declaration=True)
    for cls in ['ForjaNativePlugin','HealthPrivacyActivity','ForjaHealthMetricsPlugin']:
        activity.with_name(cls+'.java').write_bytes(blob(NATIVE,NAT+cls+'.java'))
    activity.with_name('ForjaHealthPlugin.java').write_bytes((ROOT/'native/android-health-steps/ForjaHealthPlugin.java').read_bytes())
    activity.with_name('Hc4ReadPolicy.java').write_bytes(blob(WEB,'native/android-hc4/Hc4ReadPolicy.java'))
    activity.with_name('ForjaHealthSessionsPlugin.java').write_bytes(blob(WEB,'native/android-hc4/ForjaHealthSessionsPlugin.java'))
    activity.with_name('Hc5PagePolicy.java').write_bytes(blob(WEB,'native/android-hc5/Hc5PagePolicy.java'))
    activity.with_name('ForjaHealthEnrichmentPlugin.java').write_bytes(blob(WEB,'native/android-hc5/ForjaHealthEnrichmentPlugin.java'))
    activity.with_name('ForjaNotificationsPlugin.java').write_bytes(notifications)
    for cls in ('NotificationPolicy','ForjaScheduler','ForjaPlanReceiver'):
        activity.with_name(cls+'.java').write_bytes(blob(WEB,'native/android-notifications/'+cls+'.java'))
    for res_path in ('drawable/ic_stat_forja.xml','raw/forja_meal.wav',
                     'raw/forja_recovery.wav','raw/forja_rest.wav','raw/forja_routine.wav'):
        dest=main/'res'/res_path
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_bytes(blob(WEB,'native/android-notifications/res/'+res_path))
    activity.with_name('ForjaGoogleAuthPlugin.java').write_bytes(blob(WEB,'native/android-google-auth/ForjaGoogleAuthPlugin.java'))
    source=blob(NATIVE,NAT+'MainActivity.java').decode()
    if with_share:
        activity.with_name('ForjaSharePlugin.java').write_bytes(blob(WEB,share_path))
        source=replace(source,'super.onCreate(savedInstanceState);',
                       'registerPlugin(ForjaSharePlugin.class);\n        super.onCreate(savedInstanceState);')
    activity.write_bytes(replace(source,'super.onCreate(savedInstanceState);',
        'registerPlugin(ForjaHealthSessionsPlugin.class);\n        registerPlugin(ForjaHealthEnrichmentPlugin.class);\n        registerPlugin(ForjaNotificationsPlugin.class);\n        registerPlugin(ForjaGoogleAuthPlugin.class);\n        super.onCreate(savedInstanceState);').encode())
    recipe=json.loads(blob(NATIVE,NAT+'patches.json'))['patches']
    require(set(recipe)==OVERLAY and sum(map(len,recipe.values()))==22,'Unexpected native edits')
    payload={}
    for row in proof['files']:
        name=row['path']
        data=(work/'www'/name).read_bytes()
        require(sha(data)==row['sha256'],'Staged bytes changed')
        if name in recipe:
            src=data.decode()
            for step in recipe[name]:
                before,after=step['before'],step['after']
                if name=='app.js' and ('home-steps-title' in before or 'progress-steps-editor' in before):
                    # Obsolete android-1.0.1 overrides: homeStepsCard() now renders the compact
                    # Passos | kcal strip, and Wave 1 removed the duplicate step editor from Evolution.
                    continue
                if name=='index.html':
                    before,after=[v.replace('20261213-treino1','20270103-forja112') for v in (before,after)]
                if name=='app.js' and 'refreshHealthWidgets' in after:
                    after=after.replace('renderHomeWeight()','renderHomeWeight(true)')
                src=replace(src,before,after)
            if name=='index.html':
                src=replace(src,'  <script defer src="./forja-health-metrics.js"></script>',
                    '  <script defer src="./forja-health-metrics.js"></script>\n  <script defer src="./forja-health-sessions.js"></script>\n  <script defer src="./forja-notifications.js"></script>')
            data=src.encode()
        payload[name]=data
    require(b'if(false /* FORJA Android' in payload['app.js'],'PWA worker still active')
    for name,(ref,path) in BRIDGES.items():
        payload[name]=blob(ref,path)
    payload['forja-notifications.js']=blob(WEB,'native/android-notifications/forja-notifications.js')
    require(b'forja-health-sessions.js' in payload['index.html'],'HC3 bridge missing from index.html')
    require(b'forja-notifications.js' in payload['index.html'],'Notifications bridge missing from index.html')
    rows=[dict(path=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(payload.items())]
    report=dict(commit=WEB,applicationId=APP,versionCode=CODE,versionName=VERSION,
                personalMealBundle=False,files=rows,native=NATIVE,hc3=HC3,lock=lock.LOCK_SHA256)
    receipt=out/'expected-final.json'
    receipt.write_bytes((json.dumps(report,sort_keys=True,indent=2)+'\n').encode())
    for name,data in payload.items():
        (public/name).write_bytes(data)
        (work/'www'/name).write_bytes(data)
    overlay.inspect_public(public,{r['path']:r for r in rows})
    print('FORJA RC INPUT',WEB,VERSION,CODE,len(rows),'assets, receipt',sha(receipt.read_bytes()),flush=True)
    return work,report


def inspect(apk,report,signed):
    import verify_android_release as release
    import verify_android_backup as backup
    sdk=Path(os.environ.get('ANDROID_HOME') or os.environ['ANDROID_SDK_ROOT'])
    bt=sdk/'build-tools'/'36.0.0'
    aapt=bt/('aapt.exe' if os.name=='nt' else 'aapt')
    analyzer=sdk/'cmdline-tools/latest/bin'/('apkanalyzer.bat' if os.name=='nt' else 'apkanalyzer')
    original=sha(apk.read_bytes())
    release.check_identity(APP,CODE,25,CERT,WEB)
    badging=release.command(aapt,'dump','badging',apk)
    require(re.search(rf"^package: name='br\.com\.forja\.app' versionCode='{CODE}' versionName='{re.escape(VERSION)}'",badging,re.M)
            and "targetSdkVersion:'36'" in badging and 'application-debuggable' not in badging,'Bad APK identity')
    permissions=set(re.findall(r"^uses-permission(?:-sdk-23)?: name='([^']+)'",badging,re.M))
    expected_perms=READ|{'android.permission.INTERNET','android.permission.POST_NOTIFICATIONS','android.permission.SCHEDULE_EXACT_ALARM','android.permission.VIBRATE','android.permission.RECEIVE_BOOT_COMPLETED',APP+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}
    require(permissions==expected_perms,'Bad APK permissions')
    release.check_manifest(release.command(aapt,'dump','xmltree',apk,'AndroidManifest.xml'))
    require(release.check_bundle(apk,report,WEB,APP)==FINAL_FILES,'Incorrect packaged files')
    rules=backup.verify(apk,aapt,analyzer)
    require(rules['exclusions']==18,'Unexpected compiled policy')
    if signed:
        signer=bt/('apksigner.bat' if os.name=='nt' else 'apksigner')
        release.check_certificate(release.command(signer,'verify','--print-certs',apk),CERT)
    require(original==sha(apk.read_bytes()),'APK changed')
    print('PASS FORJA RC',APP,VERSION,CODE,'signed check',signed,FINAL_FILES,'assets, 18 exclusions, 12 health reads, SHA256',original)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--verify-signed',type=Path)
    parser.add_argument('--receipt-sha256')
    args=parser.parse_args()
    out=args.out.resolve()
    require(out!=ROOT and ROOT not in out.parents,'Use a fresh external workspace')
    if args.verify_signed:
        raw=(out/'expected-final.json').read_bytes()
        require(sha(raw)==args.receipt_sha256,'Receipt differs from CI')
        sys.path.insert(0,str(out/'tools'))
        inspect(args.verify_signed.resolve(),json.loads(raw),True)
    else:
        out.mkdir(exist_ok=False)
        work,report=project(out)
        android=work/'android'
        cmd=['cmd','/c','gradlew.bat'] if os.name=='nt' else ['bash','gradlew']
        subprocess.run(cmd+['--no-daemon','--max-workers=2','assembleRelease'],cwd=android,check=True)
        inspect(android/'app/build/outputs/apk/release/app-release-unsigned.apk',report,False)
