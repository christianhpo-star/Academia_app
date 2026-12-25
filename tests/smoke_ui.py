from workout_test_helpers import expand_workout
"""Mobile UX regression: full block labels and hierarchical previous-set values."""
import os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=re.sub(r'<script defer src="./[^"]+"></script>','',(ROOT/'index.html').read_text())
HTML=HTML.replace('<link rel="stylesheet" href="./styles.css?v=20261115-diary1" />','')
SCRIPTS=re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>', (ROOT/'index.html').read_text(encoding='utf-8'))
def open_app(ctx, storage, errors, width):
    page=ctx.new_page()
    page.set_viewport_size({'width':width,'height':800})
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.set_content(HTML)
    page.evaluate("""seed=>{
      window.__testStorage={...seed};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__testStorage[k]??null},
        setItem(k,v){window.__testStorage[k]=String(v)},
        removeItem(k){delete window.__testStorage[k]}
      }});
    }""",storage)
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for js in SCRIPTS:page.add_script_tag(path=str(ROOT/js))
    page.locator('#screen h1').wait_for()
    expand_workout(page)
    return page
with sync_playwright() as p:
    chrome=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    kwargs={'headless':True,'args':['--no-sandbox']}
    if chrome:kwargs['executable_path']=chrome
    browser=p.chromium.launch(**kwargs)
    ctx=browser.new_context(locale='pt-BR')
    errors=[]
    shots=ROOT/'screenshots'
    shots.mkdir(exist_ok=True)
    page=open_app(ctx,{},errors,390)
    assert page.locator('.home-primary').count()==1
    assert page.locator('.home-primary [data-action="start"]').count()==1
    assert page.locator('.hero').count()==0
    assert page.locator('.kpi-row').count()==0
    assert page.locator('#nav [data-tab="nutrition"]').count()==1
    assert page.locator('#nav [data-tab="settings"]').count()==0
    assert page.locator('.home-recovery').count()==1
    # v92: quick daily records precede secondary training; alternative dates stay available.
    assert page.locator('#home-daily-records').count()==1
    assert page.locator('#home-steps-form #home-step-count').is_visible()
    assert page.locator('#home-steps-form button[type="submit"]').is_visible()
    assert not page.locator('#home-step-date').is_visible()
    assert page.locator('#home-other-training').count()==0
    assert page.locator('.home-primary [data-action="open-muay"]').count()==1
    assert page.locator('.home-primary [data-action="free-start"]').count()==1
    assert page.locator('.home-meal-actions button').count()==4
    page.locator('.home-steps-advanced > summary').click()
    assert page.locator('#home-step-date').is_visible()
    page.locator('#home-step-date').fill('2026-11-25')
    assert page.locator('#home-steps-form button[type="submit"]').inner_text()=='Salvar'
    page.locator('#home-step-count').fill('8100')
    page.locator('#home-steps-form button[type="submit"]').click()
    recorded=page.evaluate('JSON.parse(localStorage.getItem("forja.academia.v1")).activitySteps')
    assert any(row['date']=='2026-11-25' and row['steps']==8100 for row in recorded)
    page.locator('.home-recovery > summary').click()
    assert page.locator('.recovery-checkin').count()==1
    page.locator('[data-action="recovery-energy"][data-value="boa"]').click()
    check=page.evaluate('JSON.parse(localStorage.getItem("forja.academia.v1")).settings.recoveryCheckin')
    assert check['energy']=='boa'
    page.locator('[data-recovery-field="fatigue"]').select_option('moderada')
    check=page.evaluate('JSON.parse(localStorage.getItem("forja.academia.v1")).settings.recoveryCheckin')
    assert check['fatigue']=='moderada'
    page.get_by_role('button',name='Treinos',exact=True).click()
    labels=['Costas','Quadríceps','Peito','Posteriores']
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':800})
        buttons=page.locator('.plan-block-selector .plan-block-choice')
        assert buttons.count()==4
        assert not page.locator('.workout-queue-compact').count()
        assert page.locator('[data-block-status=next]').count()==1
        assert page.locator('[data-block-status=pending], [data-block-status=done]').count()==3
        for index,label in enumerate(labels):
            button=buttons.nth(index)
            assert label in button.inner_text()
            assert button.is_visible()
            metrics=button.evaluate("""el=>{
              const e=el.getBoundingClientRect(),t=el.querySelector('.plan-choice-name').getBoundingClientRect();
              return {left:e.left,right:e.right,top:e.top,bottom:e.bottom,
                textLeft:t.left,textRight:t.right,textWidth:el.querySelector('.plan-choice-name').scrollWidth,
                textClientWidth:el.querySelector('.plan-choice-name').clientWidth}
            }""")
            assert metrics['left']>=0 and metrics['right']<=width+1,(width,label,metrics)
            assert metrics['textRight']<=metrics['right']+1,(width,label,metrics)
            assert metrics['textWidth']<=metrics['textClientWidth']+1,(width,label,metrics)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow {width}'
        if width in [320,390]:page.screenshot(path=str(shots/f'blocks-{width}.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':800})
    page.locator('[data-action="select-plan"][data-plan="B"]').click()
    assert page.locator('.plan-editor-accordion').count()==1
    assert not page.locator('.plan-exercise-item').first.is_visible()
    page.locator('.plan-editor-accordion > summary').click()
    assert page.locator('.plan-exercise-item').first.is_visible()
    assert page.locator('.plan-exercise-item').count()>0
    assert not page.locator('.plan-exercise-index').count()
    tabs=page.locator('[data-region-choice]')
    assert tabs.count()>1
    assert 'Peito' in tabs.first.inner_text()
    tabs.nth(1).click()
    assert tabs.nth(1).get_attribute('aria-pressed')=='true'
    assert not page.locator('.plan-exercise-item').first.is_visible()
    toggle=page.locator('[data-region-page]:visible input[data-ex-active]').first
    checked=toggle.is_checked()
    toggle.click()
    assert toggle.evaluate('e=>e===document.activeElement')
    assert toggle.is_checked()!=checked and tabs.nth(1).get_attribute('aria-pressed')=='true'
    toggle.click()
    tabs.first.click()
    assert '+' not in page.locator('.plan-exercise-meta').first.inner_text()
    assert page.locator('.plan-exercise-item h3').first.inner_text().startswith('Supino reto com halteres')
    assert '×' in page.locator('.plan-exercise-meta').first.inner_text()
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'plan list overflow at {width}'
        for item in page.locator('.plan-exercise-item').all():
            assert item.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),f'plan item clipping at {width}'
    page.set_viewport_size({'width':390,'height':800})
    page.locator('[data-action="start"][data-plan="B"]').click()
    expand_workout(page)
    assert page.locator('.session-exercises-header h2').inner_text()=='Exercícios da sessão'
    cards=page.locator('.workout-exercise-card')
    assert cards.count()>0
    assert page.locator('.full-exercise-order').first.inner_text()=='1'
    assert page.locator('.full-exercise-name strong').first.inner_text()=='Supino reto com halteres'
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'workout card overflow at {width}'
        for card in page.locator('.workout-exercise-card').all():
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),f'workout card clipping at {width}'
    page.set_viewport_size({'width':390,'height':800})
    supino=page.locator('[data-exercise="supino-halteres"]')
    assert supino.locator('.set-history-empty').count()==1
    # The bench press uses the bilateral/unilateral series editor.
    assert supino.locator('.series-heading').count()==4
    assert supino.locator('[data-action="complete-series"]').count()==1
    page.locator('[data-action="finish"]').click()
    assert "Registre pelo menos uma série efetiva" in page.locator("#toast").inner_text()
    for i, load in enumerate(['14','16','18','18']):
        row=supino.locator('.execution-series').nth(i)
        assert row.locator('.series-heading').get_attribute('aria-expanded')=='true'
        row.locator('[data-field="load"]').fill(load)
        row.locator('[data-field="reps"]').fill('12')
        row.locator('[data-field="rir"]').fill('2')
        assert row.locator('[data-field="rir"]').input_value()=='2'
        row.locator('[data-action="complete-series"]').click()
    page.locator('[data-action="finish"]').click()
    page.locator('dialog [data-save]').click()
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-action="select-plan"][data-plan="B"]').click()
    page.locator('[data-action="start"][data-plan="B"]').click()
    expand_workout(page)
    supino=page.locator('[data-exercise="supino-halteres"]')
    cards=supino.locator('.previous-workout-reference')
    for i,load in enumerate(['14','16','18','18']):
        heading=supino.locator('.series-heading').nth(i)
        if heading.get_attribute('aria-expanded')!='true':heading.click()
        assert load in cards.locator('.history-metric').first.inner_text()
    supino.locator('.series-heading').first.click()
    first=cards.first
    assert first.locator('.history-metric').count()==3
    assert '14' in first.locator('.history-metric').nth(0).inner_text()
    assert '12' in first.locator('.history-metric').nth(1).inner_text()
    assert '2' in first.locator('.history-metric').nth(2).inner_text()
    assert 'REFERÊNCIA ANTERIOR' in first.inner_text()
    assert supino.locator('.exercise-last-session').count()==1
    first_metrics=first.locator('.history-metric')
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow in workout {width}'
        for metric in first_metrics.all():
            assert metric.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),f'clipped metric at {width}'
        if width in [320,390]:page.screenshot(path=str(shots/f'previous-series-{width}.png'),full_page=True)
    first.locator('[data-action="use-previous-set"]').click()
    assert float(supino.locator('[data-field="load"]').first.input_value())==14
    assert supino.locator('[data-field="reps"]').first.input_value()==''
    assert supino.locator('[data-field="rir"]').first.input_value()==''
    # Editing a new set recomputes feedback without erasing the reference.
    supino.locator('[data-field="reps"]').nth(0).fill('10')
    assert '14' in first.locator('.history-metric').nth(0).inner_text()
    assert not errors,errors
    print('PASS UX: block names 320/390/768, prior series metrics, no overflow, dynamic comparison')
    browser.close()
