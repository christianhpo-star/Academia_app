"""Body-period controls compare real measurements, without writing storage."""
import json
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, ROOT, open_app, snapshot, readonly_baseline, assert_readonly

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'],**({'executable_path':__import__('os').environ['CHROMIUM_PATH']} if __import__('os').environ.get('CHROMIUM_PATH') else {}))
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo')
    errors=[]
    page=open_app(ctx,{},errors)
    page.locator('#home-step-count').fill('3200')
    page.locator('#home-steps-form button[type="submit"]').click()
    seed=snapshot(page)
    state=json.loads(seed[KEY])
    state['weights']=[
      {'id':'w-a','date':'2026-10-28','weight':91,'initial':True},
      {'id':'w-b','date':'2026-11-01','weight':90,'initial':False},
      {'id':'w-c','date':'2026-11-21','weight':88,'initial':False}]
    state['bodyMeasurements']=[
      {'id':'body-2026-11-02','date':'2026-11-02','values':{'abdomen':94}},
      {'id':'body-2026-11-20','date':'2026-11-20','values':{'abdomen':91}}]
    seed[KEY]=json.dumps(state)
    page.close()
    page=open_app(ctx,seed,errors)
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('.evo-demand > summary:has-text("Meu corpo")').click()
    page.locator('[data-action="body-explore-weight"]').click()
    period=page.locator('[data-action="evo-period"][data-kind="body"]')
    assert period.count()==3
    before=readonly_baseline(page)
    change=page.locator('.evo-body-change strong')
    assert change.inner_text().replace('−','-')=='-2 kg'
    period.filter(has_text='7 dias').click()
    assert 'Somente uma aferição' in page.locator('.evo-body-coverage').inner_text()
    assert change.inner_text()=='—'
    assert period.filter(has_text='7 dias').get_attribute('aria-pressed')=='true'
    period.filter(has_text='90 dias').click()
    assert change.inner_text().replace('−','-')=='-2 kg'
    page.locator('#evo-weight-history > summary').click()
    page.locator('[data-action="body-explore-mode"][data-mode="compare"]').click()
    page.locator('[data-action="body-explore-kind"][data-kind="measures"]').click()
    page.locator('[data-action="body-explore-select"][data-field="abdomen"]').click()
    period=page.locator('[data-action="body-explore-period"]')
    assert period.filter(has_text='90 dias').get_attribute('aria-pressed')=='true'
    assert '-3 cm' in page.locator('.body-explore-delta').inner_text().replace('−','-')
    assert not page.locator('.evo-body-goals').is_visible()
    assert not page.locator('[data-action="evo-add-weight"]').is_visible()
    assert page.locator('#evo-measure-field').count()==0
    assert page.locator('.body-indicator-history').count()==1
    for width in (320,360,390,412,768):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert all(b.bounding_box()['height']>=44 for b in period.all())
        assert page.locator('[data-action="body-explore-edit"]:not([data-date])').bounding_box()['height']>=44
        assert page.locator('[data-action="body-explore-mode"]').first.bounding_box()['height']>=44
    assert_readonly(page,before)
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    page.set_viewport_size({'width':390,'height':844})
    page.screenshot(path=str(shots/'navigation-evo-v92-compact.png'),full_page=True)
    assert not errors,errors
    browser.close()
print('PASS body period controls')
