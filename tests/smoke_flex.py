from workout_test_helpers import confirm_workout_finish
from workout_test_helpers import expand_workout
"""PWA mobile test: flexible workout, optional skip reason, catalogue, recovery and save."""
import os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
RAW=(ROOT/'index.html').read_text(encoding='utf-8')
SCRIPTS=re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>',RAW)
HTML=re.sub(r'<script defer src="\./[^"]+"></script>','',RAW)
HTML=re.sub(r'<link rel="stylesheet" href="\./styles\.css\?v=[^"]+" />','',HTML)
def open_app(context,data,errors):
    page=context.new_page()
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.set_content(HTML)
    page.evaluate("""values=>{
      window.__testStorage={...values};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__testStorage[k]??null},
        setItem(k,v){window.__testStorage[k]=String(v)},
        removeItem(k){delete window.__testStorage[k]}
      }});
    }""",data)
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for script in SCRIPTS:page.add_script_tag(path=str(ROOT/script))
    page.locator('#screen h1').wait_for()
    expand_workout(page)
    return page
with sync_playwright() as p:
    executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    opts={'headless':True,'args':['--no-sandbox']}
    if executable:opts['executable_path']=executable
    browser=p.chromium.launch(**opts)
    context=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
    errors=[]
    page=open_app(context,{},errors)
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.get_by_role('button',name='Iniciar treino A').click()
    expand_workout(page)
    adjust=page.locator('.workout-fold[data-workout-fold="adjust"]')
    assert adjust.locator(':scope > summary').inner_text()=='Ajustar treino'
    assert adjust.evaluate('node=>node.open')
    assert adjust.locator('[data-action="catalog-session-open"][data-mode="add"]').is_visible()
    page.once('dialog',lambda d:d.accept())
    page.locator('[data-action="flex-withdraw"][data-ex="pulley-aberto"]').click()
    assert page.locator('[data-exercise="pulley-aberto"]').count()==0
    page.locator('[data-skip-reason="pulley-aberto"]').select_option('tempo')
    page.locator('[data-action="catalog-session-open"][data-mode="add"]').click()
    assert page.locator('.catalog-session-context').count()==1
    page.locator('#catalog-search').fill('Puxada alta')
    assert page.locator('.catalog-browser-item:visible').count()>0
    page.locator('[data-action="catalog-view"][data-ex="puxada-neutra"]').click()
    page.locator('[data-action="catalog-intent"]').click()
    page.locator('[data-action="catalog-confirm"]').click()
    expand_workout(page)
    target=page.locator('[data-exercise="puxada-neutra"]')
    assert target.count()==1
    target.locator('[data-field="load"]').first.fill('45')
    target.locator('[data-field="reps"]').first.fill('10')
    target.locator('[data-field="rir"]').first.fill('2')
    def dose_summary(active):
        return page.evaluate('''active=>{
          const s=JSON.parse(window.__testStorage['forja.academia.v1']);
          const draft=active?JSON.parse(window.__testStorage['forja.academia.draft.v1']).draft:null;
          return ForjaDose.renderPanel(ForjaDose.analyze({strengthSessions:s.sessions,muaySessions:s.muay.sessions,
            exercises:s.exercises,draft,settings:s.settings,today:new Date().toLocaleDateString('sv-SE')}),{duringWorkout:active});
        }''',active)
    panel=dose_summary(True)
    assert 'Volume por grupo muscular' in panel and 'Costas' in panel and 'Mantenha o volume' in panel

    snapshot=page.evaluate('structuredClone(window.__testStorage)')
    page.close()
    page=open_app(context,snapshot,errors)
    expand_workout(page)
    target=page.locator('[data-exercise="puxada-neutra"]')
    if target.locator('[data-action="open-series"][data-index="0"]').count():
        target.locator('[data-action="open-series"][data-index="0"]').click()
    assert target.locator('[data-field="reps"]').first.input_value()=='10'
    assert page.locator('[data-exercise="pulley-aberto"]').count()==0
    assert page.locator('[data-skip-reason="pulley-aberto"]').input_value()=='tempo'
    assert page.locator('input[data-field="load"][data-ex="puxada-neutra"]').first.input_value()=='45'
    screenshot=ROOT/'screenshots';screenshot.mkdir(exist_ok=True)
    page.screenshot(path=str(screenshot/'flex-training-390.png'),full_page=True)
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'overflow at 320'
    page.screenshot(path=str(screenshot/'flex-training-320.png'),full_page=True)
    page.locator('[data-action="finish"]').click()
    confirm_workout_finish(page)
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    stored=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(stored['sessions'])==1
    saved=stored['sessions'][0]
    assert 'pulley-aberto' in saved['plannedIds']
    assert {'id':'pulley-aberto','reason':'tempo'} in saved['skipped']
    auto=[x for x in saved['skipped'] if x['reason']=='sem-registro']
    assert len(auto)>0, 'exercícios não realizados devem ser pulados automaticamente'
    assert all(x['automatic'] is True for x in auto)
    assert all(x['id'] not in [e['id'] for e in saved['entries']] for x in auto)
    page.locator('.history-card > summary').first.click()
    assert 'Pulados nesta sessão' in page.locator('.history-skipped summary').inner_text()
    page.locator('.history-skipped > summary').first.click()
    assert 'Sem registro' in page.locator('.history-skipped').inner_text()
    assert any(e['id']=='puxada-neutra' for e in saved['entries'])
    assert not any(e['id']=='pulley-aberto' for e in saved['entries'])
    assert next(e for e in stored['exercises'] if e['id']=='puxada-neutra')['active'] is False
    page.get_by_role('button',name='Evolução',exact=True).click()
    page.locator('[data-action="evo-view"][data-view="training"]').click()
    if not page.locator('.muscle-map-card').is_visible():
        page.locator('.evo-demand > summary:has-text("Mapa muscular")').click()
    assert page.get_by_role('heading',name='Mapa muscular',exact=True).count()==1
    assert page.locator('.muscle-map-card svg[data-muscle-body-view="front"]').count()==1
    assert page.locator('.muscle-map-card [data-muscle-region="biceps"]').get_attribute('data-level')!='0'
    assert 'Costas' in dose_summary(False)

    assert not errors,errors
    print('PASS flexible workout: skip only today, optional reason, catalogue, reload, completed history and 320px')
    browser.close()
