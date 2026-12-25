"""FORJA S1/S2: real UI paths, one persisted source, and no automatic targets."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, KEY, TODAY, open_app, snapshot

def stored(page):
    return json.loads(snapshot(page)[KEY])

with sync_playwright() as p:
    options={'headless':True,'args':['--no-sandbox']}
    binary=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    if binary:options['executable_path']=binary
    browser=p.chromium.launch(**options)
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
    errors=[]
    page=open_app(ctx,{},errors)
    page.on('dialog',lambda d:d.accept())
    assert page.locator('.home-meal-actions button').count()==4
    assert page.locator('#home-steps-form').count()==1
    assert page.locator('#home-step-count').input_value()==''
    page.locator('#home-step-count').fill('0')
    page.locator('#home-steps-form button[type="submit"]').click()
    assert stored(page)['activitySteps'][0]['steps']==0
    page.locator('[data-action="home-meal-open"][data-meal="lunch"]').click()
    assert page.locator('dialog[open]').count()==1
    assert 'Almoço' in page.locator('.nd-editor-context').inner_text()
    page.locator('.nd-manual-details > summary').click()
    page.locator('#nd-label').fill('Alimento sintético')
    page.locator('#nd-manual button[type="submit"]').click()
    assert page.locator('#nd-items .nd-item').count()==1
    page.locator('[data-nd="close"]').click()
    assert page.locator('[data-action="home-meal-resume"]').is_visible()
    assert len(stored(page)['nutrition']['entries'])==0
    page.locator('[data-action="home-meal-resume"]').click()
    assert page.locator('#nd-items .nd-item').count()==1
    page.locator('.nd-save-sticky button[type="submit"]').click()
    assert len(stored(page)['nutrition']['entries'])==1
    assert stored(page)['nutrition']['entries'][0]['mealType']=='lunch'
    assert not stored(page)['nutrition'].get('draft')
    # The home shortcut must work even if the last body chart was measures.
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('.evo-demand > summary:has-text("Meu corpo")').click()
    page.locator('[data-action="body-explore-mode"][data-mode="measures"]').click()
    page.locator('#nav [data-tab="home"]').click()
    page.locator('[data-action="home-weight-open"]').click()
    assert page.locator('#new-weight').is_visible()
    page.locator('#new-weight').fill('80')
    page.locator('#weight-form button[type="submit"]').click()
    assert stored(page)['weights'][-1]['weight']==80
    page.locator('.top-settings').click()
    page.locator('[data-pref="goal"]:visible').click()
    page.locator('#goal-mode').select_option('muscle_gain')
    page.locator('#goal-form button[type="submit"]').click()
    page.locator('[data-action="nutrition-goals"]').click()
    assert page.locator('#nd-weightKg').get_attribute('readonly') is not None
    assert page.locator('#nd-weightKg').input_value()=='80'
    assert page.locator('#nd-goal').input_value()=='gain'
    page.locator('#nd-heightCm').fill('170')
    page.locator('#nd-age').fill('30')
    page.locator('#nd-sex').select_option('male')
    page.locator('#nd-activity').select_option('1.55')
    page.locator('#nd-profile [name="adultScope"]').check()
    page.locator('[data-nd="open-weight-editor"]').click()
    page.locator('#nd-new-weight').fill('81')
    page.locator('#nd-weight-form button[type="submit"]').click()
    assert page.locator('#nd-heightCm').input_value()=='170'
    assert page.locator('#nd-weightKg').input_value()=='81'
    assert stored(page)['weights'][-1]['weight']==81
    assert stored(page)['nutrition']['settings'].get('targets',[])==[]
    page.locator('#nd-profile button[type="submit"]').click()
    assert stored(page)['nutrition']['settings']['profile']['goal']=='gain'
    page.locator('.nd-goals-manual > summary').click()
    page.locator('#nd-target-energyKcal').fill('2000')
    page.locator('#nd-target-proteinG').fill('120')
    page.locator('#nd-target button[type="submit"]').click()
    targets=stored(page)['nutrition']['settings']['targets']
    assert len(targets)==1 and targets[0]['source']=='manual'
    page.locator('#goal-mode').select_option('fat_loss')
    page.locator('#goal-form button[type="submit"]').click()
    page.locator('[data-action="nutrition-goals"]').click()
    assert page.locator('#nd-goal').input_value()=='gain'
    assert 'separado' in page.locator('#nd-body-goal-summary').inner_text()
    before=snapshot(page)
    page.locator('[data-nd="use-body-goal"]').click()
    assert page.locator('#nd-goal').input_value()=='loss'
    assert snapshot(page)==before
    page.locator('#nd-profile button[type="submit"]').click()
    assert stored(page)['nutrition']['settings']['targets']==targets
    assert stored(page)['nutrition']['settings']['profile']['goal']=='loss'
    page.locator('[data-nd="show-steps"]').click()
    assert page.locator('#nd-steps-form').count()==1
    page.locator('#nd-step-count').fill('8500')
    page.locator('#nd-steps-form button[type="submit"]').click()
    assert len(stored(page)['activitySteps'])==1
    assert stored(page)['activitySteps'][0]['steps']==8500
    assert stored(page)['nutrition']['settings']['targets']==targets
    page.locator('[data-nd="close"]').click()
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('[data-action="evo-view"][data-view="training"]').click()
    page.locator('.evo-demand > summary:has-text("Movimento diário")').click()
    page.locator('#progress-steps-editor > summary').click()
    page.locator('[data-action="steps-edit"]').click()
    assert page.locator('#home-step-count').input_value()=='8500'
    page.locator('#home-step-count').fill('8600')
    page.locator('#home-steps-form button[type="submit"]').click()
    assert len(stored(page)['activitySteps'])==1 and stored(page)['activitySteps'][0]['steps']==8600
    page.locator('#nav [data-tab="plans"]').click()
    assert page.locator('.training-destinations button').count()==3
    before=snapshot(page)
    page.locator('.training-destinations [data-action="mode-muay"]').click()
    assert page.locator('.training-destinations [data-action="mode-muay"]').get_attribute('aria-pressed')=='true'
    page.locator('.training-destinations [data-to="catalog"]').click()
    assert page.locator('#catalog-search').count()==1
    page.locator('.training-destinations [data-to="plans"]').click()
    assert page.locator('.plan-editor-accordion').count()==1
    assert snapshot(page)==before
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    for width in (320,390,430):
        page.set_viewport_size({'width':width,'height':844})
        page.locator('#nav [data-tab="home"]').click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert page.locator('.home-meal-actions button').count()==4
        for item in page.locator('.home-meal-actions button').all():
            assert item.bounding_box()['height']>=44
        page.screenshot(path=str(shots/f'home-simplificacao-{width}.png'),full_page=True)
        page.locator('#nav [data-tab="nutrition"]').click()
        assert page.locator('.nd-quick-macro').count()==3
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.screenshot(path=str(shots/f'nutrition-simplificacao-{width}.png'),full_page=True)
    assert not errors,errors
    browser.close()
print('PASS S1/S2: direct entries, draft, shared weight/steps, targets, navigation and responsive evidence')
