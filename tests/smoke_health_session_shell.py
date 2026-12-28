"""H1 recovery/navigation through the application shell, synthetic native IO.
No service worker, external network, physical device, signing or installation.
"""
import argparse
import hashlib
import json
import mimetypes
import os
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://forja-fixture.test'
BRIDGE_SHA = 'bb334f915a3b43f21383f781aafda401fa9552f1'
NOW = '2026-12-14T15:00:00Z'
ARCHIVE = 'forja_hc3_sessions_v1'
MARKER = 'forja_hc3_recovery_v1'
COPY = 'forja_hc3_recovery_copy_v1'
LEGACY = 'forja.academia.v1'
DRAFT = 'forja.academia.draft.v1'
MISSING = {'consultive-planner.js','consultive-onboarding.js','consultive-coverage.js','consultive-prescription.js'}
INIT = """()=>{
 const T=Date.parse('2026-12-14T15:00:00Z');let granted=true,reads=0;
 window.Capacitor={getPlatform:()=> 'android',Plugins:{ForjaHealthSessions:{
  async status(){return {status:'available',exercise:granted}},
  async connect(){granted=true;return {status:'available',exercise:true}},
  async readSessions(){reads++;return {status:'ok',readAt:T,windowEnd:T,windowStart:T-27*86400000,events:[{op:'upsert',origin:'com.example.synthetic',recordId:'fixture-1',kind:'strength',sourceType:'strength',start:T-7200000,end:T-3600000,modifiedAt:T-3600000,startOffset:-180,endOffset:-180}]}}
 }}};
 window.fixture={reads:()=>reads,deny:()=>{granted=false;window.dispatchEvent(new Event('blur'))}};
}"""

def git_hash(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()


def run(root, diagnostic=False):
    index=(root/'index.html').read_text(encoding='utf-8')
    scripts=re.findall(r'<script defer src="\./([^"?]+)(?:\?[^" ]+)?"></script>',index)
    missing={s for s in scripts if not (root/s).is_file()}
    if missing:
        if not diagnostic or not missing <= MISSING:
            raise RuntimeError('Incomplete candidate: '+', '.join(sorted(missing)))
        print('DIAGNOSTIC ONLY: excluded unused consultive modules '+', '.join(sorted(missing)))
        for name in missing:
            index=re.sub(r'  <script defer src="\./'+re.escape(name)+r'\?[^" ]+"></script>\n','',index)
    bridge=(root/'native/android-hc3/forja-health-sessions.js').read_bytes()
    bridge=bridge.replace(b'\r\n',b'\n')
    assert git_hash(bridge)==BRIDGE_SHA
    anchor=re.search(r'  <script defer src="\./health-session-ui\.js\?[^" ]+"></script>',index)
    assert anchor
    native_index=index[:anchor.start()]+'  <script defer src="./forja-health-sessions.js"></script>\n'+index[anchor.start():]
    captures=os.getenv('FORJA_H1_SHELL_CAPTURES')
    if captures: Path(captures).mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        opts={'headless':True}
        exe=os.getenv('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        if exe: opts['executable_path']=exe
        browser=p.chromium.launch(**opts)
        for width in (320,390,430):
            for native in (False,True):
                context=browser.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo',service_workers='block')
                def serve(route):
                    url=urlsplit(route.request.url)
                    if url.scheme+'://'+url.netloc!=ORIGIN: return route.abort()
                    rel=url.path.lstrip('/') or 'index.html'
                    if rel=='index.html': return route.fulfill(status=200,content_type='text/html; charset=utf-8',body=native_index if native else index)
                    if rel=='forja-health-sessions.js' and native: return route.fulfill(status=200,content_type='text/javascript; charset=utf-8',body=bridge)
                    path=(root/rel).resolve()
                    if root.resolve() not in path.parents or not path.is_file(): return route.fulfill(status=404,body='')
                    route.fulfill(status=200,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',body=path.read_bytes())
                context.route('**/*',serve)
                if native and not diagnostic: context.add_init_script('('+INIT+')()')
                page=context.new_page();page.clock.set_fixed_time(__import__('datetime').datetime.fromisoformat(NOW.replace('Z','+00:00')))
                errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
                if diagnostic:
                    html=native_index if native else index
                    ordered=re.findall(r'<script defer src="\./([^"?]+)(?:\?[^" ]+)?"></script>',html)
                    html=re.sub(r'<script defer src="\./[^" ]+"></script>','',html)
                    html=re.sub(r'<link rel="stylesheet"[^>]+>','',html)
                    page.set_content(html,wait_until='domcontentloaded')
                    page.evaluate("""native=>{const map=new Map(native?[]:[['forja_hc3_sessions_v1','{synthetic-invalid}']]);
                      Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)}});
                      let locked=false;Object.defineProperty(navigator,'locks',{configurable:true,value:{async request(name,opts,fn){if(locked)return fn(null);locked=true;try{return await fn({name})}finally{locked=false}}}});
                    }""",native)
                    if native: page.evaluate(INIT)
                    page.add_style_tag(content=(root/'styles.css').read_text(encoding='utf-8'))
                    for name in ordered:
                        page.add_script_tag(content=(bridge if name=='forja-health-sessions.js' else (root/name).read_bytes()).decode('utf-8'))
                else:
                    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
                    page.goto(ORIGIN+'/',wait_until='load')
                    assert page.evaluate('isSecureContext && !!navigator.locks'), 'Real Web Locks required'
                page.locator('#screen h1').wait_for()
                assert page.locator('#nav [data-tab]').count()==5
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if not native:
                    if not diagnostic:
                        page.evaluate("localStorage.setItem('forja_hc3_sessions_v1','{synthetic-invalid}')")
                        page.reload(wait_until='load');page.locator('#screen h1').wait_for()
                    assert page.evaluate('ForjaHealthSessionUI.get()===undefined')
                    assert page.locator('[data-hc3-private]').count()==0
                    page.locator('.top-settings').click();page.locator('[data-pref="health"]').click()
                    assert page.locator('[data-cp4-action^="hc3-"]').count()==0
                    assert page.evaluate("localStorage.getItem('forja_hc3_sessions_v1')")=='{synthetic-invalid}'
                else:
                    assert page.evaluate('!!ForjaHealthSessionUI.get() && fixture.reads()===0')
                    def keys(): return page.evaluate("[localStorage.getItem('forja.academia.v1'),localStorage.getItem('forja.academia.draft.v1')]")
                    before=keys()
                    page.locator('.top-settings').click();page.locator('[data-pref="health"]').click()
                    page.locator('[data-cp4-action="hc3-sync"]').click()
                    page.get_by_text('1 sessão lida no período.',exact=True).wait_for()
                    assert page.evaluate('fixture.reads()===1')
                    raw=page.evaluate("localStorage.getItem('forja_hc3_sessions_v1')");assert raw
                    assert len(json.loads(raw)['items'])==1
                    page.locator('#nav [data-tab="home"]').click()
                    assert page.get_by_role('heading',name='Treinos · últimos 7 dias').count()==0, 'Home stays simplified'
                    page.locator('#nav [data-tab="progress"]').click();page.locator('[data-action="evo-view"][data-view="training"]').click()
                    card=page.get_by_role('region',name='Treinos · últimos 7 dias');card.wait_for()
                    assert card.locator('.weekly-fold > summary').get_by_text('1 h 0 min',exact=True).is_visible()
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    if captures: card.screenshot(path=str(Path(captures)/f'weekly-{width}.png'))
                    page.locator('.top-settings').click()
                    page.locator('[data-pref="health"]:visible').click()
                    page.evaluate("localStorage.setItem('forja_hc3_recovery_v1','pending-v1')")
                    page.locator('[data-cp4-action="hc3-sync"]').click()
                    page.get_by_text('Sessões protegidas após uma falha.',exact=False).first.wait_for()
                    assert page.evaluate('fixture.reads()===1')
                    tools = page.locator('details:has(> summary:has-text("Permissões, backup e recuperação"))')
                    if tools.count() and not tools.evaluate('el=>el.open'):
                        tools.locator(':scope > summary').click()
                    page.get_by_text('Recuperação de sessões',exact=True).click()
                    page.locator('[data-cp4-action="hc3-recovery-check"]').click()
                    page.get_by_text('Arquivo legível.',exact=False).wait_for()
                    if captures: page.locator('section[aria-label="Sessões de treino"]').screenshot(path=str(Path(captures)/f'recovery-{width}.png'))
                    page.locator('[data-cp4-action="hc3-recovery-resume"]').click()
                    page.get_by_text('Sessões desbloqueadas.',exact=False).wait_for()
                    assert page.evaluate("localStorage.getItem('forja_hc3_recovery_v1')===null")
                    assert page.evaluate("localStorage.getItem('forja_hc3_sessions_v1')")==raw
                    assert json.loads(page.evaluate("localStorage.getItem('forja_hc3_recovery_copy_v1')"))['archiveRaw']==raw
                    assert keys()==before
                    page.locator('[data-cp4-action="hc3-review"]').click()
                    page.get_by_text('Sem sessões pendentes de conciliação.',exact=True).wait_for()
                    page.evaluate('fixture.deny()');assert page.locator('[data-hc3-private]').count()==0
                    page.locator('[data-cp4-action="hc3-review"]').click()
                    page.get_by_text('Permissão de treinos não concedida.',exact=True).first.wait_for()
                    assert page.locator('[data-hc3-private]').count()==0
                    assert keys()==before
                assert not errors,errors
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                print('PASS DIAGNOSTIC' if diagnostic else 'PASS',width,'px','Android bridge fixture' if native else 'Web privacy fallback')
                context.close()
        browser.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=ROOT);ap.add_argument('--diagnostic',action='store_true',help='Local evidence only; synthetic storage/lock, may omit four consultive modules, never CI')
    args=ap.parse_args();run(args.root.resolve(),args.diagnostic)
