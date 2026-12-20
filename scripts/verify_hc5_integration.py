"""Stage and compile an isolated HC4/HC5 candidate. Never builds an APK or touches a device."""
import argparse
import hashlib
import json
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
import android_candidate as baseline
from verify_hc5_native import committed

ROOT=Path(__file__).resolve().parents[1]
A='{http://schemas.android.com/apk/res/android}'
EXTRA={'android.permission.health.READ_'+x for x in ('NUTRITION','HEART_RATE','ACTIVE_CALORIES_BURNED','DISTANCE','SPEED')}
JAVA=['native/android-hc4/Hc4ReadPolicy.java','native/android-hc4/ForjaHealthSessionsPlugin.java','native/android-hc5/Hc5PagePolicy.java','native/android-hc5/ForjaHealthEnrichmentPlugin.java']
WEB=['muay.js','health-sessions.js','health-session-review.js','health-session-archive.js','health-session-store.js','health-session-runtime.js','health-weekly-training.js','health-weekly-connection.js','health-session-host.js','health-session-ui.js','health-enrichment.js','health-enrichment-ui.js']

def run(out):
    out=out.resolve()
    baseline.require(out!=ROOT and ROOT not in out.parents and not out.exists(),'Fresh external workspace only')
    out.mkdir()
    work,report=baseline.project(out)
    android=work/'android';main=android/'app/src/main';target=main/'java/br/com/forja/app'
    for path in JAVA:
        data=committed(path);(target/Path(path).name).write_bytes(data)
    activity=target/'MainActivity.java'
    source=activity.read_text()
    marker='registerPlugin(ForjaHealthSessionsPlugin.class);'
    baseline.require(source.count(marker)==1 and 'ForjaHealthEnrichmentPlugin' not in source,'Unexpected registration')
    activity.write_text(source.replace(marker,marker+'\n        registerPlugin(ForjaHealthEnrichmentPlugin.class);'))
    manifest=main/'AndroidManifest.xml';tree=ET.parse(manifest);root=tree.getroot()
    original={x.get(A+'name') for x in root.findall('uses-permission')}
    baseline.require(not EXTRA & original,'Unexpected extra permissions')
    for name in sorted(EXTRA):root.insert(0,ET.Element('uses-permission',{A+'name':name}))
    tree.write(manifest,encoding='utf-8',xml_declaration=True)
    baseline.require({x.get(A+'name') for x in ET.parse(manifest).getroot().findall('uses-permission')}==original|EXTRA,'Permission drift')
    public=main/'assets/public'
    for name in WEB:
        data=committed(name)
        for dest in (public,work/'www'):(dest/name).write_bytes(data)
        print('CANDIDATE',name,hashlib.sha256(data).hexdigest(),flush=True)
    recipe=json.loads(baseline.blob(baseline.NATIVE,baseline.NAT+'patches.json'))['patches']
    nutrition=committed('nutrition-ui.js').decode()
    for step in recipe['nutrition-ui.js']:
        nutrition=baseline.replace(nutrition,step['before'],step['after'])
    for dest in (public,work/'www'):
        (dest/'nutrition-ui.js').write_text(nutrition)
        app=dest/'app.js'
        js=baseline.replace(app.read_text(),'const totals=NUTRITION.recordedBreakdown(archive.entries,date);','const {totals,external}=NUI.diaryView(archive,date);')
        js=baseline.replace(js,'class="home-muay-link home-nutrition-link"','class="home-muay-link home-nutrition-link" '+chr(39)+'+(external.length?"data-hc5-diary":"")+'+chr(39))
        marker='${cardio.entries.length?`<section class="cardio-history"'
        js=baseline.replace(js,marker,"${window.ForjaHealthSessionUI?.get()?.historyMetrics?.('workout:'+session.id,session.day)||''}"+marker)
        app.write_text(js)
        for name in ['app.js','nutrition-ui.js']:
            subprocess.run(['node','--check',str(dest/name)],check=True)
        index=dest/'index.html';html=index.read_text()
        marker='  <script defer src="./health-session-ui.js?v=20261220-forja106"></script>'
        baseline.require(html.count(marker)==1,'Unexpected health UI anchor')
        index.write_text(html.replace(marker,'  <script defer src="./health-enrichment.js"></script>\n  <script defer src="./health-enrichment-ui.js"></script>\n'+marker))
        baseline.require('forja-health-sessions.js' in index.read_text(),'Session bridge lost')
    baseline.require((public/'index.html').read_bytes()==(work/'www/index.html').read_bytes(),'Staging drift')
    # Existing Android 1.0.6 release recipe remains pinned and unchanged.
    (out/'expected-final.json').rename(out/'baseline-only.json')
    subprocess.run(['bash','gradlew','--no-daemon','--max-workers=2',':app:compileReleaseJavaWithJavac'],cwd=android,check=True)
    baseline.require(not list(android.glob('**/*.apk')),'Unexpected APK')
    print('PASS HC5 staged registration, read-only manifest, web adapter and Java compile; no APK',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);run(p.parse_args().out)
