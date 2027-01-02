"""Mobile ergonomics: synthetic data, Chromium, no physical IME claims."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, KEY, open_app, snapshot


def visible_input(locator):
    locator.evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
    return locator.evaluate("""e=>{const r=e.getBoundingClientRect(),h=innerHeight;
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.top>=0 && r.bottom<=h && (hit===e||e.contains(hit));}""")


with sync_playwright() as p:
    binary=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    opts={'headless':True,'args':['--no-sandbox']}
    if binary:opts['executable_path']=binary
    browser=p.chromium.launch(**opts)
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='pt-BR')
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    errors=[]
    page=open_app(ctx,{},errors)
    for route in ['home','plans','nutrition','progress','history','settings']:
        if route=='settings':page.locator('.top-settings').click()
        else:page.locator(f'#nav [data-tab="{route}"]').click()
        for w in (320,390,430,768):
            page.set_viewport_size({'width':w,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (route,w)
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('.pref-menu [data-pref]').count()>=7
    assert not page.locator('#goal-form').is_visible()
    assert not page.locator('[data-action="export-json"]').is_visible()
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=str(shots/'mobile-ergonomics-settings.png'),full_page=True)
    baseline=snapshot(page)
    page.locator('[data-pref="routine"]:visible').click()
    routine=page.locator('[data-settings-fold="routine"]')
    routine.locator('summary').first.click()
    page.locator('#routine-medication-label').fill('Registro simulado')
    routine.locator('summary').first.click()
    routine.locator('summary').first.click()
    assert page.locator('#routine-medication-label').input_value()=='Registro simulado'
    assert snapshot(page)==baseline
    page.locator('.pref-back:visible').click()
    page.locator('[data-pref="goal"]:visible').click()
    page.locator('#goal-mode').select_option('muscle_gain')
    page.locator('#goal-form button[type="submit"]').click()
    assert page.locator('#goal-form').is_visible()
    assert json.loads(snapshot(page)[KEY])['settings']['goalMode']=='muscle_gain'
    page.close()
    page=open_app(ctx,{},errors)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="start"][data-plan="A"]').click()
    page.locator('[data-action="focus-toggle"]').click()
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=str(shots/'mobile-ergonomics-focus.png'))
    active=page.locator('.focused-exercise-card')
    active.locator('[data-field="load"]').fill('55')
    reps=active.locator('[data-field="reps"]');reps.fill('10')
    for h in (460,360):
        page.set_viewport_size({'width':390,'height':h})
        reps.focus()
        page.wait_for_function("document.documentElement.hasAttribute('data-workout-ime')",timeout=2500)
        assert visible_input(reps), h
        assert not page.locator('#nav').is_visible()
        assert page.locator('.training-controls').evaluate('e=>getComputedStyle(e).position')=='static'
        page.screenshot(path=str(shots/f'mobile-ergonomics-edit-{h}.png'))
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#nav').wait_for(state='visible',timeout=2500)
    assert reps.evaluate('e=>document.activeElement===e && e.value==="10"')
    reps.blur()
    assert page.locator('#nav').is_visible()
    page.locator('[data-action="focus-next"]').click()
    page.locator('[data-action="focus-prev"]').click()
    page.locator('.focused-exercise-card [data-action="open-series"][data-index="0"]').click()
    assert page.locator('.focused-exercise-card [data-field="load"]').input_value()=='55'
    assert page.locator('.focused-exercise-card [data-field="reps"]').input_value()=='10'
    assert page.locator('[data-action="finish"]').is_visible()
    picker=page.locator('.focus-exercise-list')
    picker.locator('summary').click()
    assert picker.locator('[data-action="focus-select"]').first.is_visible()
    picker.locator('summary').click()
    assert not picker.evaluate('e=>e.open')
    page.close()
    page=open_app(ctx,{},errors)
    page.locator('#nav [data-tab="nutrition"]').click()
    page.locator('.nd-meal-top [data-nd="add"]').first.click()
    search=page.locator('#nd-search');search.fill('arroz')
    for h in (460,360):
        page.set_viewport_size({'width':390,'height':h})
        search.focus()
        assert visible_input(search), h
        assert page.locator('.nd-editor.nd-query-active').count()==1
        assert page.locator('#nd-results').evaluate("e=>!!(e.compareDocumentPosition(document.querySelector('#nd-meal'))&Node.DOCUMENT_POSITION_FOLLOWING)")
        assert page.locator('#nd-results [data-nd="pick"]').count()>0
        page.screenshot(path=str(shots/f'mobile-ergonomics-search-{h}.png'))
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#nd-results [data-nd="pick"]').first.click()
    page.locator('#nd-count').fill('123')
    page.locator('#nd-catalog button[type="submit"]').click()
    assert page.locator('#nd-items .nd-item').count()==1
    search.fill('')
    assert page.locator('.nd-editor-tabs').evaluate("e=>e.parentElement.matches('.nd-search-section')")
    page.locator('.nd-save-sticky button').click()
    assert len(json.loads(snapshot(page)[KEY])['nutrition']['entries'])==1
    assert not errors,errors
    browser.close()
print('PASS mobile ergonomics: settings, short viewport series, food search and save')
