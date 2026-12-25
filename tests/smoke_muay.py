"""Smoke test for Muay Thai at home, history, draft recovery, legacy backup and mobile sizing."""
import json, re, shutil, os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=re.sub(r'<script defer src="./[^"]+"></script>', '', (ROOT/'index.html').read_text())
HTML=HTML.replace('<link rel="stylesheet" href="./styles.css?v=20261115-diary1" />','')

def open_app(ctx, storage=None):
    page=ctx.new_page()
    page.set_content(HTML)
    page.evaluate("""seed=>{
      window.__testStorage={...seed};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__testStorage[k]??null},
        setItem(k,v){window.__testStorage[k]=String(v)},
        removeItem(k){delete window.__testStorage[k]}
      }})
    }""",storage or {})
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for js in ['data.js','training-sets.js','engine.js','muay-visuals.js','muay.js','calendar.js','flex.js','free-workout.js','dose.js','focus.js','catalog-advice.js','body-measures.js','activity.js','health-import.js','nutrition-goals.js','goal-planner.js','reminders.js','daily-routine.js','nutrition.js','nutrition-catalog.js','nutrition-balance.js','nutrition-ui.js','evolution-dashboard.js','cardio.js','unilateral-bootstrap.js','app.js']:
        page.add_script_tag(path=str(ROOT/js))
    page.locator('#screen h1').wait_for()
    return page

with sync_playwright() as p:
    executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    browser=p.chromium.launch(headless=True, executable_path=executable, args=['--no-sandbox']) if executable else p.chromium.launch(headless=True, args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',accept_downloads=True)
    errors=[]
    page=open_app(ctx)
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.get_by_role('button',name='Muay Thai',exact=True).click()
    page.get_by_role('button',name='Treino em casa').click()
    assert page.locator('.muay-readiness').count()==1
    page.get_by_role('button',name='+ 50 chutes por perna').click()
    assert page.locator('[data-muay-prop="category"]').first.input_value()=='exhaustion'
    assert page.locator('[data-muay-prop="side"]').first.input_value()=='each'
    assert page.locator('[data-muay-prop="quantity"]').first.input_value()=='50'
    page.get_by_role('button',name='+ Jab + direto + chute').click()
    assert page.locator('[data-muay-prop="category"]').nth(1).input_value()=='combination'
    assert page.locator('[data-muay-prop="unit"]').nth(1).input_value()=='min'
    assert page.locator('[data-muay-prop="quantity"]').nth(1).input_value()=='3'
    page.get_by_role('button',name='+ Polichinelos').click()
    name=page.locator('[data-muay-prop="name"]').last
    assert name.input_value()=='Polichinelos'
    page.locator('[data-muay-prop="sets"]').last.fill('3')
    page.locator('[data-muay-prop="quantity"]').last.fill('20')
    page.locator('[data-muay-field="duration"]').fill('35')
    page.locator('[data-action="muay-effort"][data-value="7"]').click()
    shots=ROOT/'screenshots'
    shots.mkdir(exist_ok=True)
    page.screenshot(path=str(shots/'muay-editor-390.png'),full_page=True)
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'editor overflow at 320px'
    page.screenshot(path=str(shots/'muay-editor-320.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':844})
    snap=page.evaluate('structuredClone(window.__testStorage)')
    page.close()
    page=open_app(ctx,snap)
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()=='20'
    assert page.locator('[data-muay-prop="quantity"]').first.input_value()=='50'
    assert page.locator('[data-muay-prop="side"]').first.input_value()=='each'
    assert page.locator('[data-muay-field="duration"]').input_value()=='35'
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Salvar treino').click()
    page.locator('.muay-record > summary').first.click()
    assert 'Polichinelos' in page.locator('#screen').inner_text()
    assert '50 repetições por lado' in page.locator('#screen').inner_text()
    assert '3 minutos' in page.locator('#screen').inner_text()

    snap=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(snap['muay']['sessions'])==1 and snap['sessions']==[]
    assert snap['muay']['sessions'][0]['place']=='casa'
    assert snap['muay']['sessions'][0]['activities'][0]['side']=='each'
    assert snap['muay']['sessions'][0]['activities'][1]['category']=='combination'
    page.get_by_role('button',name='Início',exact=True).click()
    # Recuperação detalhada é exibida no Muay Thai, mantendo a Home enxuta.
    page.get_by_role('button',name='Treinos',exact=True).click()
    assert page.locator('.muay-readiness').count()==1
    page.get_by_role('button',name='Histórico',exact=True).click()
    page.screenshot(path=str(shots/'muay-history-390.png'),full_page=True)
    page.locator('.muay-record > summary').first.click()
    page.locator('[data-action="muay-edit"]').click()
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()=='20'
    page.locator('[data-muay-prop="quantity"]').last.fill('25')
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Salvar treino').click()
    assert len(page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions'))==1
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'history overflow at 320px'
    page.screenshot(path=str(shots/'muay-history-320.png'),full_page=True)
    # Independent guided home plans: the chosen plan does not create executed activities.
    old=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    page.get_by_role('button',name='Treinos',exact=True).click()
    assert page.locator('[data-home-plan]').count()==4
    assert page.locator('.muay-available-visuals [data-action="muay-visual-open"]').count()==21
    assert page.locator('[data-drill="teep"][data-action="muay-visual-open"]').count()==0
    page.locator('[data-home-plan="posture"] > summary').click()
    page.locator('[data-action="muay-home-start"][data-plan="posture"]').click()
    assert page.locator('.muay-home-guided').count()==1
    assert page.locator('.muay-compact-activity').count()==0
    assert page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions')==old['muay']['sessions']
    assert page.locator('[data-home-drill="single-leg"] [data-action="muay-visual-open"]').count()==0
    assert page.locator('[data-home-drill="footwork"] .muay-home-visual-row.no-visual').count()==1
    assert page.locator('[data-home-drill="reverse-lunge"] [data-action="muay-visual-open"]').count()==1
    assert page.locator('.muay-compact-activity').count()==0
    page.locator('[data-home-drill="single-leg"] [data-complete="yes"]').click()
    assert page.locator('[data-muay-prop="quantity"]').first.input_value()=='30'
    assert page.locator('[data-muay-prop="sets"]').first.input_value()=='2'
    page.locator('[data-home-drill="footwork"] [data-complete="no"]').click()
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()==''
    page.get_by_role('button',name='Salvar treino',exact=True).click()
    assert page.locator('.muay-home-guided').count()==1
    page.locator('[data-muay-prop="quantity"]').last.fill('0.5')
    page.locator('[data-muay-prop="sets"]').last.fill('2')
    page.locator('.muay-advanced > summary').click()
    page.locator('#muay-home-quality').select_option('4')
    snap=page.evaluate('structuredClone(window.__testStorage)')
    page.close()
    page=open_app(ctx,snap)
    page.on('pageerror',lambda err:errors.append(str(err)))
    assert page.locator('.muay-home-guided').count()==1
    assert page.locator('.muay-compact-activity').count()==2
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()=='0.5'
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'guided home overflow'
    page.screenshot(path=str(shots/'muay-guided-home-320.png'),full_page=True)
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Salvar treino',exact=True).click()
    state=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(state['muay']['sessions'])==2 and state['sessions']==old['sessions']
    assert state['muay']['sessions'][0]==old['muay']['sessions'][0]
    saved=state['muay']['sessions'][-1]
    assert saved['homePlanId']=='posture' and saved['homeQuality']==4
    assert len(saved['activities'])==2
    assert saved['activities'][0]['unit']=='sec' and saved['activities'][0]['side']=='each'
    assert saved['activities'][0]['quantity']==30 and saved['activities'][1]['quantity']==0.5
    assert saved['duration']==None
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-home-plan="mechanics"] > summary').click()
    page.locator('[data-action="muay-home-start"][data-plan="mechanics"]').click()
    assert page.locator('.muay-home-guided').inner_text().find('Mecânica')>=0
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Descartar rascunho').click()
    assert page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions')==state['muay']['sessions']
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('[data-action="evo-view"][data-view="training"]').click()
    assert page.locator('#evo-muay-home').count()==1
    fold=page.locator('details:has(> #evo-muay-home)')
    if fold.count() and not fold.evaluate('node=>node.open'):
        fold.locator(':scope > summary').click()
    assert '1 sessão(ões)' in page.locator('#evo-muay-home').inner_text()
    page.locator('#evo-muay-home [data-days="7"]').click()
    assert page.locator('#evo-muay-home [data-days="7"]').get_attribute('aria-pressed')=='true'
    assert not errors,errors
    print('PASS Muay home draft, guided training without fixed schedule, actual volume, progress, edit, isolation and mobile')
    browser.close()
