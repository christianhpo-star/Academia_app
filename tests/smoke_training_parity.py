"""Matched browser QA of Web and the staged Android UI. No APK, plugins or device."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from smoke_fa2_r3_e2e import CLOCK_INIT, snap

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from stage_android_web import ALLOWED, stage, git
from audit_android_web_parity import BRIDGES, NATIVE, OVERLAY

BEFORE = 'f2a63c3c832b51d6efbd00bf341ecf667696761e'
SHOTS = ROOT / 'screenshots'
SHOTS.mkdir(exist_ok=True)


def stage_worktree(target):
    www = target / 'www'
    www.mkdir(parents=True, exist_ok=True)
    files = []
    for rel in sorted(ALLOWED):
        src = ROOT / rel
        if not src.is_file():
            continue
        dst = www / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        files.append({'path': rel})
    return {'commit': 'WORKTREE', 'files': files}


def pin(ref):
    if subprocess.run(['git','cat-file','-e',ref+'^{commit}'], cwd=ROOT, stderr=subprocess.DEVNULL).returncode:
        if os.environ.get('GITHUB_ACTIONS') != 'true':
            raise RuntimeError('Fetch pinned commit before local QA: '+ref)
        git(ROOT,'fetch','--no-tags','--no-write-fetch-head','--depth=1','origin',ref)
    assert git(ROOT,'rev-parse',ref+'^{commit}').decode().strip()==ref


def prepare(out):
    for ref in {BEFORE,NATIVE,*(v[0] for v in BRIDGES.values())}:
        pin(ref)
    use_worktree = os.environ.get('FORJA_PARITY_WORKTREE') == '1' or '--worktree' in sys.argv
    report = stage_worktree(out/'web') if use_worktree else stage(ROOT,'HEAD',out/'web')
    web=out/'web'/'www'
    android=out/'android'
    old=out/'before'
    shutil.copytree(web,android)
    shutil.copytree(web,old)
    for path in ('app.js','styles.css','consultive-ui.js'):
        (old/path).write_bytes(git(ROOT,'show',BEFORE+':'+path))
    recipe=json.loads(git(ROOT,'show',NATIVE+':native/android-1.0.1/patches.json'))['patches']
    assert set(recipe)==OVERLAY
    count=0
    for path,steps in recipe.items():
        source=(web/path).read_text()
        for step in steps:
            before,after=step['before'],step['after']
            if path=='index.html' and '20261213-treino1' in before:
                name=before.split('./')[1].split('?')[0]
                version,=re.findall(re.escape('./'+name+'?v=')+r'([\w-]+)"',source)
                before,after=[s.replace('20261213-treino1',version) for s in (before,after)]
            if path=='app.js' and ('home-steps-title' in before or 'progress-steps-editor' in before):
                # Obsolete android-1.0.1 overrides: homeStepsCard() now renders the compact
                # Passos | kcal strip, and Wave 1 removed the duplicate step editor from Evolution.
                continue
            assert source.count(before)==1,(path,count,'ambiguous overlay')
            source=source.replace(before,after,1)
            count+=1
        (android/path).write_text(source)
    assert count==20
    for path,(ref,src) in BRIDGES.items():
        (android/path).write_bytes(git(ROOT,'show',ref+':'+src))
    changed={r['path'] for r in report['files'] if (android/r['path']).read_bytes()!=(web/r['path']).read_bytes()}
    assert changed==OVERLAY
    print('PARITY staging',report['commit'],len(report['files']),'common assets;',count,'patches;',len(BRIDGES),'bridges; changed',sorted(changed),flush=True)
    return old,web,android


def check(browser,folder,platform,width,height):
    ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,
        device_scale_factor=1,timezone_id='America/Sao_Paulo',locale='pt-BR',service_workers='block',reduced_motion='reduce')
    ctx.add_init_script(CLOCK_INIT)
    def serve(route):
        path=urlsplit(route.request.url)
        item=(folder/(path.path.lstrip('/') or 'index.html')).resolve()
        if path.hostname!='localhost' or folder not in item.parents or not item.is_file():
            return route.abort()
        route.fulfill(path=item)
    ctx.route('**/*',serve)
    p=ctx.new_page()
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    p.goto('https://localhost/index.html')
    def tap(sel):
        p.locator(sel).first.tap()
    def measure(stage_name):
        m=p.evaluate(r"""() => {
          const el=document.querySelector('[data-action=start]');
          const b=el?.getBoundingClientRect(),n=document.querySelector('#nav').getBoundingClientRect();
          const limit=n.top>0&&n.top<innerHeight?n.top:innerHeight;
          return {height:document.documentElement.scrollHeight,overflow:document.documentElement.scrollWidth-innerWidth,
              bottom:b?Math.round(b.bottom):null,limit:Math.round(limit),visible:b?!!document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('[data-action=start]'):null,
              words:document.querySelector('#screen').innerText.trim().split(/\s+/).length};
        }""")
        print('UX',platform,width,stage_name,m,flush=True)
        assert m['overflow']<=1,(platform,width,stage_name,m)
        if stage_name in ('saved','focused','week'):
            p.screenshot(path=SHOTS/f'blocks-qa-{platform}-{width}-{stage_name}.png')
        return m
    p.wait_for_selector('.home-day-heading h1')
    tap('#nav [data-tab=plans]')
    tap('#fa2-plan-library > summary')
    if platform!='before':
        search=p.locator('[data-temp-search]')
        search.fill('bulgaro')
        assert p.locator('[data-fa2-temp-ex="bulgaro"]').is_visible()
        assert not p.locator('[data-fa2-temp-ex="pulley-aberto"]').is_visible()
        search.fill('')
    tap('[data-action=fa2-save-habitual]')
    assert snap(p)['state']['planLibrary']['base']
    p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
    p.wait_for_timeout(160)
    m=measure('saved')
    if platform=='before':
        ctx.close()
        return m
    assert p.evaluate('''() => {
      const t=document.querySelector('#toast').getBoundingClientRect();
      return [...document.querySelectorAll('#screen button,#screen summary')].every(el=>{
        const r=el.getBoundingClientRect();
        return !r.width || r.top>=t.bottom || r.bottom<=t.top;
      });
    }''')
    assert m['visible'] and m['bottom']<=m['limit'],m
    assert not p.locator('#weekly-availability[open],#plan-editor[open],#fa2-plan-library[open]').count()
    tap('#weekly-availability > summary')
    tap('[data-sport=availableDays][value="2026-12-28"]')
    tap('[data-action=preview-availability]')
    assert 'Bloco A' in p.locator('[data-week-preview]').inner_text()
    assert p.locator('#toast').is_hidden()
    measure('week')
    tap('#weekly-availability > summary')
    p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
    tap('[data-action=start]')
    p.wait_for_selector('[data-action=focus-toggle]')
    ids=snap(p)['draft']['draft']['plannedIds']
    assert ids==next(b['exerciseIds'] for b in snap(p)['state']['planLibrary']['base'] if b['id']=='A')
    measure('full')
    tap('[data-action=focus-toggle]')
    p.wait_for_selector('.focused-exercise-card')
    assert p.locator('#toast').is_hidden()
    assert p.locator('[data-action=finish]').evaluate('''el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }''')
    measure('focused')
    saved=snap(p)['draft']['draft']
    if platform=='android':
        assert p.evaluate('window.ForjaNativeBack()') is True
        assert snap(p)['draft']['draft']==saved
    p.reload()
    p.wait_for_selector('[data-action=focus-toggle]')
    assert snap(p)['draft']['draft']==saved
    measure('resumed')
    tap('#nav [data-tab=home]')
    tap('[data-action=resume]')
    p.wait_for_selector('[data-action=focus-toggle]')
    assert snap(p)['draft']['draft']==saved
    assert not errors,errors
    ctx.close()
    return m,ids


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as temp,sync_playwright() as pw:
        old,web,android=prepare(Path(temp))
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for w,h in [(320,640),(390,844),(430,932)]:
            base=check(browser,old,'before',w,h)
            current,ids=check(browser,web,'web',w,h)
            native,other=check(browser,android,'android',w,h)
            assert ids==other and current['bottom']<=base['bottom']
            assert current['words']==native['words']
        browser.close()
        print('PASS training parity 320/390/430, simulated Android only')
