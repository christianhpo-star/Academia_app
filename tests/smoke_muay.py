"""Smoke test for redesigned Muay Thai at home, history, draft recovery, visual guides and mobile sizing."""
import json, re, shutil, os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
RAW=(ROOT/'index.html').read_text(encoding='utf-8')
SCRIPTS=re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>', RAW)
HTML=re.sub(r'<script defer src="./[^"]+"></script>', '', RAW)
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
    for js in SCRIPTS:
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
    page.locator('[data-action="muay-select-place"][data-place="casa"]').click()
    assert page.locator('[data-home-plan]').count()==5
    expected_visuals=page.evaluate('window.ForjaMuayVisuals.ids.length')
    assert expected_visuals>=44
    assert page.locator('.muay-available-visuals [data-action="muay-visual-open"]').count()==expected_visuals
    assert page.locator('.muay-readiness').count()==1

    # Free home session: add a custom activity, verify draft persistence and 320px layout.
    page.locator('[data-action="muay-start"][data-place="casa"]').click()
    assert page.locator('[data-action="muay-custom"]').is_visible()
    page.locator('[data-action="muay-custom"]').click()
    page.locator('[data-muay-prop="name"]').last.fill('Polichinelos')
    page.locator('[data-muay-prop="sets"]').last.fill('3')
    page.locator('[data-muay-prop="quantity"]').last.fill('20')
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
    page.on('pageerror',lambda err:errors.append(str(err)))
    assert page.locator('[data-muay-prop="name"]').last.input_value()=='Polichinelos'
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()=='20'

    page.locator('[data-action="muay-finish"]').click()
    if page.locator('.post-checkin[open]').count():
        page.locator('.post-checkin[open] [data-close]').last.click()
    page.wait_for_function("() => JSON.parse(window.__testStorage['forja.academia.v1']||'{}').muay?.sessions?.length === 1", timeout=5000)
    saved_state=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(saved_state['muay']['sessions'])==1 and saved_state['sessions']==[]
    assert saved_state['muay']['sessions'][0]['place']=='casa'
    assert saved_state['muay']['sessions'][0]['activities'][0]['name']=='Polichinelos'

    # History shows saved Muay session, allows edit without duplicating sessions, fits 320px.
    page.locator('#nav [data-tab="history"]').click()
    page.locator('.muay-record > summary').first.click()
    assert 'Polichinelos' in page.locator('#screen').inner_text()
    original = page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions')
    page.locator('[data-action="muay-edit"]').first.click()
    page.locator('[data-muay-prop="quantity"]').last.fill('29')
    page.locator('[data-action="muay-cancel"]').click()
    assert page.locator('#discard-title').inner_text() == 'Descartar alterações?'
    page.get_by_role('button', name='Continuar edição').click()
    assert page.locator('[data-muay-prop="quantity"]').last.input_value() == '29'
    page.locator('[data-action="muay-cancel"]').click()
    page.locator('#workout-discard [data-discard-confirm]').click()
    assert page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions') == original
    page.locator('#nav [data-tab="history"]').click()
    if not page.locator('.muay-record').first.evaluate('el=>el.open'):
        page.locator('.muay-record > summary').first.click()
    page.locator('[data-action="muay-edit"]').first.click()
    assert page.locator('[data-muay-prop="quantity"]').last.input_value()=='20'
    page.locator('[data-muay-prop="quantity"]').last.fill('25')
    page.locator('[data-action="muay-finish"]').click()
    if page.locator('.post-checkin[open]').count():
        page.locator('.post-checkin[open] [data-close]').last.click()
    edited=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(edited['muay']['sessions'])==1
    assert edited['muay']['sessions'][0]['activities'][0]['quantity']==25
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'history overflow at 320px'
    page.set_viewport_size({'width':390,'height':844})

    # Guided home plan starts without mutating history and saves cleanly to Evolution.
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-home-plan="posture"] > summary').click()
    page.locator('[data-action="muay-home-start"][data-plan="posture"]').click()
    assert page.locator('.muay-home-guided').count()==1
    assert page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions')==edited['muay']['sessions']
    page.locator('[data-home-drill="single-leg"] [data-complete="yes"]').click()
    assert page.locator('[data-muay-prop="quantity"]').first.input_value()=='30'
    page.set_viewport_size({'width':320,'height':740})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'guided home overflow'
    page.screenshot(path=str(shots/'muay-guided-home-320.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':844})
    page.locator('[data-action="muay-finish"]').click()
    if page.locator('.post-checkin[open]').count():
        page.locator('.post-checkin[open] [data-close]').last.click()
    page.wait_for_function("() => JSON.parse(window.__testStorage['forja.academia.v1']||'{}').muay?.sessions?.length === 2", timeout=5000)
    guided_state=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(guided_state['muay']['sessions'])==2 and guided_state['sessions']==[]
    assert guided_state['muay']['sessions'][-1]['homePlanId']=='posture'

    # Discard draft leaves saved sessions intact.
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-home-plan="mechanics"] > summary').click()
    page.locator('[data-action="muay-home-start"][data-plan="mechanics"]').click()
    assert page.locator('.muay-home-guided').count()==1
    page.locator('[data-action="muay-cancel"]').click()
    page.locator('#workout-discard [data-discard-confirm]').click()
    assert page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"]).muay.sessions')==guided_state['muay']['sessions']

    # Conditioning card in Evolution tracks Muay sessions.
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('[data-action="evo-view"][data-view="training"]').click()
    assert page.locator('#evo-conditioning').count()==1
    fold=page.locator('details:has(> #evo-conditioning)')
    if fold.count() and not fold.evaluate('node=>node.open'):
        fold.locator(':scope > summary').click()
    muay_tab=page.locator('[data-action="evo-cond-mode"][data-mode="muay"]')
    if muay_tab.count():
        muay_tab.click()
    assert page.locator('#evo-muay-home').count()==1
    assert '1 sessão(ões)' in page.locator('#evo-muay-home').inner_text()
    page.locator('#evo-muay-home [data-days="7"]').click()
    assert page.locator('#evo-muay-home [data-days="7"]').get_attribute('aria-pressed')=='true'
    assert not errors,errors
    print('PASS Muay home draft, custom activity, 44+ visual guides, guided plan, history edit, isolation, evolution and 320px')
    browser.close()
