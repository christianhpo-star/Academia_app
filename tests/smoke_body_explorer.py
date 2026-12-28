"""Integrated body map: modes, observed data and contextual editor."""
import json
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, ROOT, open_app, snapshot, readonly_baseline, assert_readonly

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'],**({'executable_path':__import__('os').environ['CHROMIUM_PATH']} if __import__('os').environ.get('CHROMIUM_PATH') else {}))
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo')
    errors=[]
    page=open_app(ctx,{},errors)
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('.evo-demand > summary:has-text("Meu corpo")').click()
    empty=page.locator('#body-explorer')
    assert empty.is_visible()
    empty.locator('[data-action="body-explore-mode"][data-mode="composition"]').click()
    assert empty.locator('.body-explore-massbar').count()==0
    page.locator('#nav [data-tab="home"]').click()
    page.locator('#home-step-count').fill('3200')
    page.locator('#home-steps-form button[type="submit"]').click()
    seed=snapshot(page)
    state=json.loads(seed[KEY])
    state['weights']=[{'id':'weight-synthetic','date':'2026-11-20','weight':80,'initial':False}]
    state['bodyMeasurements']=[
        {'id':'body-2026-11-01','date':'2026-11-01','values':{'abdomen':95,'chest':100}},
        {'id':'body-2026-11-20','date':'2026-11-20','values':{'abdomen':92,'chest':101,'armRight':34}}]
    state['bioimpedance']=[{'id':'bia-2026-11-01','date':'2026-11-01','source':'galaxy-watch-manual','values':{'weightKg':80,'bodyFatPercent':25,'skeletalMuscleKg':30,'bodyWaterKg':44}},{'id':'bia-2026-11-20','date':'2026-11-20','source':'galaxy-watch-manual','values':{'weightKg':80,'bodyFatPercent':20,'skeletalMuscleKg':33,'bodyWaterKg':45}}]
    state['nutrition']['settings']['profile']={'heightCm':175,'age':None,'weightKg':None,'activity':None,'sex':'','goal':'maintain','adultScope':True,'confirmedAt':'2026-11-20'}
    seed[KEY]=json.dumps(state)
    page.close()
    page=open_app(ctx,seed,errors)
    page.locator('#nav [data-tab="progress"]').click()
    page.locator('.evo-demand > summary:has-text("Meu corpo")').click()
    card=page.locator('#body-explorer')
    assert card.is_visible()
    before=readonly_baseline(page)
    assert card.locator('[data-action="body-explore-select"]').count()==12
    assert '80 kg' in card.locator('.body-explore-kpis').inner_text()
    assert '175 cm' in card.locator('.body-explore-kpis').inner_text()
    assert '175 cm' in card.locator('.body-explore-height').inner_text()
    assert card.locator('.body-floating-map').count()==1
    card.locator('#body-explore-date').select_option('2026-11-01')
    assert '95 cm' in card.locator('[data-field="abdomen"]').inner_text()
    assert 'Histórico' in card.inner_text()
    card.locator('#body-explore-date').select_option('')
    assert not page.locator('#evo-weight-history').evaluate('(e)=>e.open')
    card.locator('[data-action="body-explore-weight"]').click()
    point=page.locator('[data-action="body-explore-history"][data-date="2026-11-20"]')
    point.focus();point.press('Enter')
    assert card.locator('#body-explore-date').input_value()=='2026-11-20'
    card.locator('#body-explore-date').select_option('')
    card.locator('[data-action="body-explore-select"][data-field="abdomen"]').click()
    assert '92 cm' in card.locator('.body-explore-detail').inner_text()
    card.locator('.body-indicator-history > summary').click()
    assert card.locator('.body-indicator-history svg[role="img"]').count()==1
    card.locator('[data-action="body-explore-select"][data-field="chest"]').click()
    assert card.locator('.body-indicator-history').evaluate('(e)=>e.open')
    assert 'Peitoral' in card.locator('.body-indicator-history svg').get_attribute('aria-label')
    card.locator('[data-action="body-explore-select"][data-field="abdomen"]').click()
    card.locator('.body-indicator-history > summary').click()
    card.locator('[data-action="body-explore-view"][data-view="back"]').click()
    assert card.locator('svg[data-body-anatomy-view="back"]').count()==1
    card.locator('[data-action="body-explore-view"][data-view="front"]').click()
    card.locator('[data-action="body-explore-sim"]').click()
    slider=card.locator('[data-body-sim-field="abdomen"]')
    slider.fill('100')
    assert '100 cm' in card.locator('[data-field="abdomen"][data-action="body-explore-select"]').inner_text()
    assert '92 cm' in card.locator('.body-explore-detail').inner_text()
    assert card.locator('.body-sim-badge').is_visible()
    (ROOT/'screenshots').mkdir(exist_ok=True)
    card.screenshot(path=str(ROOT/'screenshots'/'body-explorer-simulation-390.png'))
    assert_readonly(page,before)
    card.locator('[data-action="body-explore-sim-reset"]').click()
    assert '92 cm' in card.locator('[data-field="abdomen"][data-action="body-explore-select"]').inner_text()
    card.locator('[data-action="body-explore-sim"]').click()
    assert card.locator('.body-sim-badge').count()==0
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    for mode in ('measures','composition','compare'):
        card.locator('[data-action="body-explore-mode"][data-mode="'+mode+'"]').click()
        if mode=='composition':
            assert card.locator('svg.body-anatomy-svg').count()==1
            assert card.locator('.body-global-callouts').count()==1
            assert card.locator('[data-action="body-explore-select"]').count()==6
            assert '16 kg' in card.locator('[data-field="fatMassKg"][data-action="body-explore-select"]').inner_text()
            assert '64 kg' in card.locator('[data-field="leanMassKg"][data-action="body-explore-select"]').inner_text()
            assert card.locator('.body-explore-metric').count()==0
            card.locator('[data-action="body-explore-view"][data-view="back"]').click()
            assert card.locator('svg[data-body-anatomy-view="back"]').count()==1
            card.locator('[data-action="body-explore-view"][data-view="front"]').click()
            card.locator('[data-action="body-explore-sim"]').click()
            assert card.locator('.body-sim-badge').is_visible()
            for fat,muscle in ((8,20),(8,55),(40,20),(40,55)):
                card.locator('[data-body-sim-field="bodyFatPercent"]').fill(str(fat))
                card.locator('[data-body-sim-field="skeletalMuscleKg"]').fill(str(muscle))
                assert str(fat)+' %' in card.locator('[data-field="bodyFatPercent"][data-action="body-explore-select"]').inner_text()
                assert str(muscle)+' kg' in card.locator('[data-field="skeletalMuscleKg"][data-action="body-explore-select"]').inner_text()
                assert card.locator('.body-fat-layer').count()==1
                assert card.locator('[data-body-sim-field="skeletalMuscleKg"]').evaluate('(el)=>document.activeElement===el')
                card.locator('.body-floating-map').screenshot(path=str(shots/f'body-composition-example-{fat}-{muscle}.png'))
            assert_readonly(page,before)
            card.locator('[data-action="body-explore-sim-reset"]').click()
            assert '20 %' in card.locator('[data-field="bodyFatPercent"][data-action="body-explore-select"]').inner_text()
            card.locator('[data-action="body-explore-sim"]').click()
            assert card.locator('.body-sim-badge').count()==0
        if mode=='compare':
            assert '-3 cm' in card.locator('.body-explore-delta').inner_text().replace('−','-')
            card.locator('[data-action="body-explore-period"][data-days="7"]').click()
            assert 'duas aferições' in card.locator('.body-explore-delta').inner_text()
            card.locator('[data-action="body-explore-period"][data-days="30"]').click()
            card.locator('[data-action="body-explore-kind"][data-kind="composition"]').click()
            assert '-5 p.p.' in card.locator('.body-explore-delta').inner_text().replace('−','-')
            assert '25 %' in card.locator('.body-explore-delta').inner_text()
            assert '20 %' in card.locator('.body-explore-delta').inner_text()
            card.locator('[data-action="body-explore-select"][data-field="skeletalMuscleKg"]').click()
            assert '+3 kg' in card.locator('.body-explore-delta').inner_text()
            if card.locator('.body-visual-compare').get_attribute('open') is None:
                card.locator('.body-visual-compare > summary').click()
            assert card.locator('.body-pair-figure').count()==2
            assert '25 %' in card.locator('.body-pair-figure').first.inner_text()
            assert '33 kg' in card.locator('.body-pair-figure').last.inner_text()
            page.set_viewport_size({'width':390,'height':844})
            card.locator('.body-visual-compare').screenshot(path=str(shots/'body-composition-pair-390.png'))
            card.locator('[data-action="body-explore-period"][data-days="7"]').click()
            assert card.locator('.body-visual-compare').evaluate('(e)=>e.open')
            assert card.locator('.body-pair-figure').count()==0
            card.locator('[data-action="body-explore-period"][data-days="30"]').click()
            assert card.locator('.body-pair-figure').count()==2
            if card.locator('.body-visual-compare').get_attribute('open') is None:
                card.locator('.body-visual-compare > summary').click()
            for width in (320,360,390,430):
                page.set_viewport_size({'width':width,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                assert all(btn.bounding_box()['height']>=44 for btn in card.locator('button:visible').all())
                if width in (320,390):card.screenshot(path=str(shots/f'body-explorer-compare-composition-{width}.png'))
            card.locator('[data-action="body-explore-kind"][data-kind="measures"]').click()
            assert '-3 cm' in card.locator('.body-explore-delta').inner_text().replace('−','-')
        for width in (320,360,390,430,768):
            page.set_viewport_size({'width':width,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert all(btn.bounding_box()['height']>=44 for btn in card.locator('button:visible').all())
            assert card.locator('[data-action="body-explore-mode"]').evaluate_all('''buttons => buttons.every(b => {const range=document.createRange();range.selectNodeContents(b);const rects=Array.from(range.getClientRects()).filter(r=>r.width>0);return rects.length===1&&rects[0].width<=b.clientWidth;})''')
            if width in (320,390,768):
                card.screenshot(path=str(shots/f'body-explorer-{mode}-{width}.png'))
    # Global Evolution tabs remain accessible and restore the inner mode.
    for view in ('training','nutrition','weight'):
        tab=page.locator('#evo-tab-'+view)
        tab.click()
        assert page.locator('#evo-panel-'+view).is_visible()
        assert tab.get_attribute('aria-selected')=='true'
        assert tab.evaluate('(el)=>document.activeElement===el')
        assert page.locator('.evo-tabs [role="tab"]').count()==3
    assert card.locator('[data-action="body-explore-mode"][data-mode="compare"]').get_attribute('aria-pressed')=='true'
    page.locator('#evo-tab-weight').press('ArrowRight')
    assert page.locator('#evo-panel-training').is_visible()
    page.locator('#evo-tab-training').press('End')
    assert page.locator('#evo-panel-nutrition').is_visible()
    page.locator('#evo-tab-nutrition').press('Home')
    assert card.is_visible()
    # Observe real animation calls; reduced motion must not animate history.
    page.evaluate("""()=>{window.__bodyAnimations=[];const original=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.matches('.body-anatomy-svg'))window.__bodyAnimations.push(o.duration);return original.call(this,k,o)}}""")
    for motion in ('no-preference','reduce'):
        page.emulate_media(reduced_motion=motion)
        page.evaluate('window.__bodyAnimations=[]')
        card.locator('#body-explore-date').select_option('2026-11-01')
        assert card.locator('#body-explore-date').evaluate('(el)=>document.activeElement===el')
        assert page.evaluate('window.__bodyAnimations')==([180] if motion=='no-preference' else [])
        card.locator('#body-explore-date').select_option('')
    assert_readonly(page,before)
    card.locator('[data-action="body-explore-edit"][data-date="2026-11-20"]').click()
    assert page.locator('#measure-abdomen').input_value()=='92'
    assert page.locator('#measure-abdomen').evaluate('(el)=>document.activeElement===el')
    assert page.locator('#body-date').input_value()=='2026-11-20'
    assert_readonly(page,before)
    assert not errors,errors
    browser.close()
print('PASS body explorer: modes, comparison, responsive controls and contextual editor')
