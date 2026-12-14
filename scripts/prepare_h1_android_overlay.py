"""Prepare only the nine public Android overlay assets for the H1 candidate.
No build, install, signing, device access or version promotion.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import subprocess

NATIVE='d0e566933fe477e18f18b9e511740b923d757db0'
HC3='77c09d69b6c903924f8953ef2b1bb72d62b5e041'
BASE='d9a80a4183be9d6d2c33e882acdeb3d9b7a2edd3'
RELEASE='20261214-u1c2d2'
FILES={'index.html','app.js','styles.css','nutrition-ui.js','nutrition-photo-ui.js'}
BRIDGES={name:(NATIVE,'native/android-1.0.1/'+name) for name in ('forja-native.js','forja-health.js','forja-health-metrics.js')}
BRIDGES['forja-health-sessions.js']=(HC3,'native/android-hc3/forja-health-sessions.js')
MODULES=('health-sessions.js','health-session-review.js','health-session-archive.js','health-session-store.js','health-session-runtime.js','health-weekly-training.js','health-weekly-connection.js','health-session-host.js','health-session-ui.js')


def blob(repo,ref,path):
    return subprocess.check_output(['git','-C',str(repo),'show',ref+':'+path])


def once(text,before,after):
    if not before or text.count(before)!=1:
        raise ValueError('Missing or ambiguous overlay anchor')
    return text.replace(before,after,1)


def prepare(source,spec,bridges):
    if set(source)!=FILES or set(spec.get('patches',{}))!=FILES or set(bridges)!=set(BRIDGES):
        raise ValueError('Unexpected overlay inventory')
    result={}
    for name,data in source.items():
        text=data.decode('utf-8')
        patches=spec['patches'][name]
        for edit in patches:
            if set(edit)!={'before','after'}: raise ValueError('Unexpected patch')
            b,a=edit['before'],edit['after']
            if name=='index.html':
                b,a=b.replace('20261213-treino1',RELEASE),a.replace('20261213-treino1',RELEASE)
            text=once(text,b,a)
        if name=='index.html':
            target=f'  <script defer src="./health-session-ui.js?v={RELEASE}"></script>'
            text=once(text,target,'  <script defer src="./forja-health-sessions.js"></script>\n'+target)
            names=[x.split('?')[0] for x in re.findall(r'<script defer src="\./([^"\r\n]+)"></script>',text)]
            if any(names.count(x)!=1 for x in (*MODULES,*BRIDGES,'app.js')):
                raise ValueError('Missing or duplicate runtime/bridge script')
            order=[names.index(x) for x in (*MODULES[:-1],'forja-health-sessions.js',MODULES[-1],'app.js')]
            if order!=sorted(order): raise ValueError('Incorrect HC3 load order')
        result[name]=text.encode('utf-8')
    if b'ForjaHealthSessionUI?.install(' not in result['app.js']:
        raise ValueError('Missing application consumer')
    result.update(bridges)
    return result


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo',type=Path,default=Path('.'))
    p.add_argument('--source',required=True)
    p.add_argument('--output',required=True,type=Path)
    a=p.parse_args()
    if not re.fullmatch(r'[0-9a-f]{40}',a.source): p.error('Use a full candidate commit SHA')
    if a.output.exists(): p.error('Use a new output directory')
    subprocess.run(['git','-C',str(a.repo),'merge-base','--is-ancestor',BASE,a.source],check=True)
    spec=json.loads(blob(a.repo,NATIVE,'native/android-1.0.1/patches.json'))
    source={name:blob(a.repo,a.source,name) for name in FILES}
    bridges={name:blob(a.repo,ref,path) for name,(ref,path) in BRIDGES.items()}
    files=prepare(source,spec,bridges)
    # The executor must verify the common bundle, Java registration and release
    # receipt separately. This writes only adapted overlay assets.
    a.output.mkdir(parents=True,exist_ok=False)
    for name,data in files.items(): (a.output/name).write_bytes(data)
    receipt={'scope':'overlay-only-not-apk','sourceCommit':a.source,'nativeRecipeCommit':NATIVE,'hc3Commit':HC3,
             'files':[{'path':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()} for name,data in sorted(files.items())]}
    (a.output/'overlay-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    print('PREPARED_OVERLAY:',len(files),'public assets. No APK generated.')


if __name__=='__main__': main()
