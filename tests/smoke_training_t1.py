"""T1 real session: anatomical header, shared fields, continuity and separate action bar."""
import json,os,shutil
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, DRAFT_KEY, open_app, snapshot, readonly_baseline, assert_readonly

with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox']}
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    if exe:opts['executable_path']=exe
    browser=p.chromium.launch(**opts)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='pt-BR')
    errors=[];page=open_app(context,{},errors)
    page.locator('#nav [data-tab="plans"]').click();page.locator('[data-action="start"][data-plan="A"]').click()
    first='pulley-aberto';fold=page.locator('[data-full-exercise="'+first+'"]');card=fold.locator('.workout-exercise-card')
    thumb=fold.locator(':scope > summary .t1-muscle-thumb')
    assert thumb.is_visible() and thumb.locator('svg[data-anatomy-figure-view="back"]').count()==1
    assert 'Principal' in fold.locator(':scope > summary').inner_text() and 'Auxiliares' in fold.locator(':scope > summary').inner_text()
    assert card.locator('.t1-anatomy-detail .ex-anatomy-thumb').count()==0
    fold.locator(':scope > summary').click()
    assert card.locator('.quick-rir,.quick-set-confirm').count()==0
    assert card.locator('[data-field="rir"]').first.get_attribute('type')=='number'
    assert card.locator('[data-field="rir"]').first.input_value()==''
    assert card.locator('[data-action="remove-set"]').is_visible()
    before=readonly_baseline(page)
    assert card.locator('[data-action="flex-withdraw"]').is_visible();assert_readonly(page,before)
    before=readonly_baseline(page);card.locator('[data-action="anatomy-panel-toggle"]').click()
    card.locator('[data-action="anatomy-view"][data-view="front"]').click()
    assert thumb.locator('svg[data-anatomy-figure-view="front"]').count()==1
    assert_readonly(page,before);card.locator('[data-action="anatomy-view"][data-view="back"]').click();assert_readonly(page,before);card.locator('[data-action="anatomy-panel-toggle"]').click()
    card.locator('[data-field="load"]').first.fill('55');card.locator('[data-field="rir"]').first.fill('0')
    assert card.locator('[data-full-status]').count()==0 or '0/' in fold.locator('[data-full-status]').inner_text()
    card.locator('[data-field="reps"]').first.fill('10');card.locator('[data-field="reps"]').first.press('Tab')
    assert fold.locator('[data-full-status]').count()==0 or '1/' in fold.locator('[data-full-status]').inner_text()
    if card.locator('[data-field="rir"]').count()==0 and card.locator('[data-action="open-series"][data-index="0"]').count():
        card.locator('[data-action="open-series"][data-index="0"]').click()
    card.locator('[data-field="rir"]').first.fill('10');card.locator('[data-field="rir"]').first.fill('')
    card.locator('[data-field="rir"]').first.blur()
    assert card.locator('[data-field="rir"]').first.input_value()==''
    assert 'Rascunho salvo' in page.locator('#draft-status').inner_text()
    saved=snapshot(page);assert json.loads(saved[DRAFT_KEY])['draft']['entries'][first]['sets'][0]['reps']=='10'
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    for width in (320,360,390,430):
        page.set_viewport_size({'width':width,'height':844});fold.locator(':scope > summary').scroll_into_view_if_needed()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert page.locator('.t1-session-scroll').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        for control in card.locator('.t1-set-grid input,.t1-set-grid select,.t1-set-grid button').all():
            b=control.bounding_box();assert b and b['height']>=44,(width,b)
        scroll=page.locator('.t1-session-scroll').bounding_box();actions=page.locator('.t1-training-controls').bounding_box();nav=page.locator('#nav').bounding_box()
        assert scroll['y']+scroll['height']<=actions['y']+1 and actions['y']+actions['height']<=nav['y']+1,(scroll,actions,nav)
        if width==390:
            page.evaluate('document.querySelector(".t1-session-scroll").scrollTop=document.querySelector("[data-full-exercise=pulley-aberto]").offsetTop-65')
            page.screenshot(path=str(shots/'t1-integrated-390.png'))
    page.locator('[data-action="focus-toggle"]').click();active=page.locator('[data-exercise="'+first+'"]')
    assert active.locator('.forja-visual-bar .t1-muscle-thumb').is_visible()
    if active.locator('[data-action="open-series"][data-index="0"]').count():
        active.locator('[data-action="open-series"][data-index="0"]').click()
    assert active.locator('[data-field="load"]').first.input_value()=='55'
    assert active.locator('[data-field="reps"]').first.input_value()=='10'
    assert active.locator('[data-field="rir"]').first.input_value()==''
    page.set_viewport_size({'width':390,'height':844});active.locator('.forja-visual-bar').scroll_into_view_if_needed()
    page.screenshot(path=str(shots/'t1-focused-390.png'))
    before=readonly_baseline(page);active.locator('[data-action="anatomy-panel-toggle"]').click()
    active.locator('[data-action="anatomy-view"][data-view="front"]').click();assert_readonly(page,before)
    active.locator('[data-action="anatomy-panel-toggle"]').click()
    page.locator('[data-action="focus-toggle"]').click()
    if card.locator('[data-field="reps"]').first.input_value()!='10' and card.locator('[data-action="open-series"][data-index="0"]').count():
        card.locator('[data-action="open-series"][data-index="0"]').click()
    assert fold.evaluate('e=>e.open') and card.locator('[data-field="reps"]').first.input_value()=='10'
    before=readonly_baseline(page);assert page.locator('[data-action="cancel"]').is_visible();assert_readonly(page,before)
    # A short viewport is not a physical IME test. The field must nevertheless
    # be scrollable to an unoccluded position with both bars in their own rows.
    page.set_viewport_size({'width':320,'height':750})
    page.wait_for_timeout(100)
    field=card.locator('[data-field="reps"]').first;field.focus()
    page.set_viewport_size({'width':320,'height':360})
    page.wait_for_function("document.documentElement.hasAttribute('data-workout-ime')")
    field.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
    assert field.evaluate('e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&hit===e}')
    assert not page.locator('#nav').is_visible()
    # Android Back restores the viewport without blurring the input.
    page.set_viewport_size({'width':320,'height':750})
    page.locator('#nav').wait_for(state='visible',timeout=2000)
    assert field.evaluate('e=>document.activeElement===e') and field.input_value()=='10'
    field.blur()
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('#nav').is_visible()
    assert not errors,errors
    browser.close()
print('PASS T1: permanent anatomy, independent action row, 320/360/390/430px, RIR, draft, focused continuity and short viewport')
