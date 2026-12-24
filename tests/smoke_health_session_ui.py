"""Component/browser integration of real HC3/H1 modules, synthetic native boundary."""
from pathlib import Path
import os
import shutil
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
MODULES=['cardio.js','health-sessions.js','health-session-review.js','health-session-archive.js',
         'health-session-store.js','health-session-runtime.js','health-weekly-training.js',
         'health-weekly-connection.js','health-session-host.js','health-session-ui.js']
HARNESS="""()=>{
 const H=ForjaHealthSessionHost, NOW=Date.parse('2026-12-14T15:00:00Z'), DAY=86400000;
 const state={sessions:[{id:'synthetic-wrong',day:'2026-12-13',planId:'B',entries:[{id:'pulley',sets:[{reps:10,load:55}]}]},
 {id:'synthetic-target',day:'2026-12-14',planId:'A',entries:[{id:'pulley',sets:[{reps:10,load:55}]}]}],muay:{sessions:[]}};
 const store=new Map([[H.DRAFT,'synthetic-draft'],[H.LEGACY,'synthetic-history']]);
 let granted=true,locked=false,reads=0,exported=null,view='settings';
 const bridge={async status(){return {status:'available',exercise:granted}},async connect(){granted=true;return {status:'available',exercise:true}},
  async readSessions(){reads++;return {status:'ok',readAt:NOW,windowStart:NOW-27*DAY,windowEnd:NOW,events:[{op:'upsert',origin:'com.example.synthetic',recordId:'fixture-1',kind:'strength',sourceType:'strength',start:NOW-7200000,end:NOW-3600000,modifiedAt:NOW-3600000,startOffset:-180,endOffset:-180}]}}};
 const host=H.createHost({storage:{get:k=>store.get(k)??null,set:(k,v)=>store.set(k,v),remove:k=>store.delete(k)},bridge,
  exclusive:async fn=>{if(locked)return {ok:false,status:'busy'};locked=true;try{return await fn()}finally{locked=false}},allowed:()=>true,getState:()=>state,now:()=>NOW,timezone:()=> 'America/Sao_Paulo'});
 const screen=document.querySelector('#screen');
 const ui=ForjaHealthSessionUI.create({host,today:()=> '2026-12-14',allowed:()=>true,getState:()=>state,render,notify:msg=>document.querySelector('#notice').textContent=msg,confirmAction:()=>true,saveFile:async(n,c,t)=>{exported=JSON.parse(c);return true}});
 function render(){screen.innerHTML=view==='settings'?ui.renderSettings():view==='progress'?ui.renderWeekly(true):ui.renderWeekly()+ui.renderHomePending()}
 screen.addEventListener('click',e=>{const b=e.target.closest('[data-cp4-action]');if(b)ui.handleAction(b)});
 screen.addEventListener('change',e=>{if(e.target.matches('[data-hc3-file]'))ui.handleFile(e.target)});
 window.fixture={reads:()=>reads,view:v=>{view=v;render()},deny:()=>{granted=false;ui.invalidate();render()},grant:()=>{granted=true},exported:()=>exported,archive:()=>JSON.parse(store.get(H.ARCHIVE)||'null'),untouched:()=>store.get(H.DRAFT)==='synthetic-draft'&&store.get(H.LEGACY)==='synthetic-history'};
 render();
}"""

def check_layout(page):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Horizontal overflow'

with sync_playwright() as p:
    opts={'headless':True}
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    if exe: opts['executable_path']=exe
    browser=p.chromium.launch(**opts)
    for width in (320,390,430):
        page=browser.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.abort())
        page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><div class="app-shell"><main id="screen"></main><p id="notice" role="status"></p></div>')
        page.add_style_tag(content=(ROOT/'styles.css').read_text(encoding='utf-8'))
        for mod in MODULES: page.add_script_tag(content=(ROOT/mod).read_text(encoding='utf-8'))
        # Real UI installer on ordinary Web: no bridge or storage access.
        assert page.evaluate('ForjaHealthSessionUI.install({})===null')
        page.evaluate(HARNESS)
        assert page.evaluate('fixture.reads()===0')
        check_layout(page)
        page.get_by_role('button',name='Sincronizar sessões',exact=True).click()
        page.locator('[data-cp4-action="hc3-review"]').click()
        page.locator('details:has([data-cp4-action="hc3-link"]) > summary').last.click()
        page.get_by_role('button',name='Treino A',exact=False).wait_for()
        assert page.get_by_text('1 sessão recebida. Cobertura integral não confirmada.',exact=True).is_visible()
        assert page.evaluate('fixture.reads()===1')
        assert 'fixture-1' not in page.locator('#screen').inner_html()
        assert 'synthetic-wrong' not in page.locator('#screen').inner_html()
        check_layout(page)
        page.evaluate("fixture.view('progress')")
        assert page.get_by_text('1 h 0 min',exact=True).count()>=1
        page.locator('.weekly-fold > summary').click()
        assert page.get_by_text('cobertura não confirmada',exact=False).is_visible()
        check_layout(page)
        output=os.environ.get('FORJA_H1_CAPTURES')
        if output:
            dest=Path(output);dest.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(dest/f'h1-week-{width}.png'))
        page.evaluate("fixture.view('home')")
        assert page.locator('.hc-review-count').count()==0
        page.evaluate("fixture.view('settings')")
        page.locator('details:has([data-cp4-action="hc3-link"]) > summary').last.click()
        page.get_by_role('button',name='Treino A',exact=False).wait_for()
        check_layout(page)
        if output: page.screenshot(path=str(dest/f'h1-home-{width}.png'))
        page.get_by_role('button',name='Treino A',exact=False).click()
        page.wait_for_function('fixture.archive().review.links.length===1')
        page.evaluate("fixture.view('settings')")
        # Wait for review refresh rather than assume a promise has resolved.
        page.locator('summary',has_text='Revisões salvas').wait_for()
        page.locator('summary',has_text='Revisões salvas').click()
        page.get_by_role('button',name='Desvincular').click()
        page.wait_for_function('fixture.archive().review.links.length===0')
        # Unlink pauses suggestions until the user explicitly reconsiders.
        page.locator('summary',has_text='Revisões salvas').click()
        assert page.locator('[data-cp4-action="hc3-link"]').count()==0
        page.get_by_role('button',name='Reconsiderar').click()
        page.locator('details:has([data-cp4-action="hc3-link"]) > summary').last.click()
        page.get_by_role('button',name='Treino A',exact=False).wait_for()
        tools = page.locator('details:has(> summary:has-text("Permissões, backup e recuperação"))')
        if tools.count() and not tools.evaluate('el=>el.open'):
            tools.locator(':scope > summary').click()
        page.locator('summary',has_text='Cópia de sessões').click()
        page.get_by_role('button',name='Salvar cópia').click()
        page.wait_for_function('fixture.exported()?.type==="forja-health-sessions"')
        assert page.evaluate('fixture.untouched()')
        page.evaluate('fixture.deny()')
        assert page.locator('[data-hc3-private]').count()==0
        page.locator('[data-cp4-action="hc3-review"]').click()
        page.get_by_text('Permissão de treinos não concedida.',exact=True).first.wait_for()
        assert page.locator('[data-hc3-private]').count()==0
        assert not errors, errors
        print(f'PASS H1 component {width}px: sync, weekly, review, undo, export boundary, privacy, layout')
        page.close()
    browser.close()
