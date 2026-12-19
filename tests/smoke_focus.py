"""Focused workout and quick-load mobile acceptance checks."""
import re,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=re.sub(r'<script defer src="./[^"]+"></script>','',(ROOT/'index.html').read_text()).replace('<link rel="stylesheet" href="./styles.css?v=20261115-diary1" />','')
FILES=['data.js','training-sets.js','engine.js','muay.js','calendar.js','flex.js','free-workout.js','dose.js','focus.js','catalog-advice.js','body-measures.js','activity.js','health-import.js','nutrition-goals.js','goal-planner.js','reminders.js','daily-routine.js','nutrition.js','nutrition-catalog.js','nutrition-balance.js','nutrition-ui.js','evolution-dashboard.js','cardio.js','unilateral-bootstrap.js','app.js']
def app(ctx,storage,errors):
    page=ctx.new_page()
    page.on('pageerror',lambda error:errors.append(str(error)))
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
    for file in FILES:page.add_script_tag(path=str(ROOT/file))
    page.locator('#screen h1').wait_for()
    return page
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
    errors=[]
    page=app(ctx,{},errors)
    page.get_by_role('button',name='Treinos',exact=True).click()
    page.locator('[data-action="start"][data-plan="A"]').click()
    total=page.locator('.exercise-card').count()
    assert total>=3,total
    assert page.locator('.full-exercise-fold').count()==total
    assert page.locator('.full-exercise-fold[open],.workout-fold[open]').count()==0
    assert page.locator('.session-cardio').evaluate('node=>!node.open')
    assert page.locator('.workout-analysis').count()==1
    assert page.locator('.exercise-card:visible').count()==0
    initial_storage=page.evaluate('structuredClone(window.__testStorage)')
    page.locator('[data-action="full-expand"]').click()
    assert page.locator('.full-exercise-fold[open]').count()==total
    assert page.locator('.exercise-card:visible').count()==total
    page.locator('[data-action="full-expand"]').click()
    assert page.locator('.full-exercise-fold[open]').count()==0
    assert page.locator('.exercise-card:visible').count()==0
    assert page.evaluate('structuredClone(window.__testStorage)')==initial_storage
    assert page.get_by_role('button',name='Ativar modo focado').count()==1
    page.get_by_role('button',name='Ativar modo focado').click()
    assert page.locator('.exercise-card').count()==1
    assert page.locator('.focus-exercise-pill').count()==total
    assert page.locator('#session-cardio-panel').count()==0
    assert page.locator('.dose-card,.balance-session,.workout-analysis').count()==0
    assert page.locator('.training-destinations').count()==0
    assert page.locator('.workout-fold[open]').count()==0
    shortcut=page.locator('[data-action="focus-cardio"]')
    assert shortcut.count()==1 and shortcut.is_visible()
    shortcut.click()
    dialog=page.locator('#focus-cardio-dialog')
    panel=page.locator('#session-cardio-panel')
    assert dialog.evaluate('node => node.open')
    assert dialog.locator('.focus-cardio-dismiss').evaluate('node => document.activeElement === node')
    assert dialog.locator('#session-cardio-panel').count()==1
    assert page.locator('#session-cardio-panel').count()==1
    assert page.evaluate('structuredClone(window.__testStorage)')==initial_storage
    panel.locator('[data-action="cardio-add"]').click()
    assert dialog.evaluate('node => node.open')
    panel.locator('[data-cardio-field="type"]').first.select_option('escada')
    panel.locator('[data-cardio-field="minutes"]').first.fill('12')
    panel.locator('[data-cardio-field="avgSpeed"]').first.fill('56')
    assert 'Escada · 12 min · 56 degraus/min' in page.locator('#workout-review').text_content()
    assert '12 min' in shortcut.inner_text()
    for width in (320,390,768):
        page.set_viewport_size({'width':width,'height':844})
        bounds=dialog.bounding_box()
        assert bounds and bounds['x']>=-1 and bounds['x']+bounds['width']<=width+1, (width,bounds)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'cardio modal overflow {width}'
    page.set_viewport_size({'width':390,'height':844})
    dialog.locator('footer [data-action="focus-cardio-close"]').click()
    assert dialog.count()==0 and panel.count()==0
    assert shortcut.evaluate('node => document.activeElement === node')
    first=page.locator('.exercise-card').get_attribute('data-exercise')
    page.locator('[data-action="focus-next"]').click()
    assert page.locator('.exercise-card').count()==1
    assert page.locator('.exercise-card').get_attribute('data-exercise')!=first
    assert page.locator('.session-cardio').count()==0
    shortcut.click()
    assert panel.locator('[data-cardio-field="minutes"]').first.input_value()=='12'
    assert panel.locator('[data-cardio-field="avgSpeed"]').first.input_value()=='56'
    page.keyboard.press('Escape')
    dialog.wait_for(state='detached')
    assert not page.locator('.focus-exercise-list').evaluate('node=>node.open')
    page.locator('.focus-exercise-list > summary').click()
    page.locator('[data-action="focus-select"][data-ex="'+first+'"]').click()
    entry=page.locator('[data-exercise="'+first+'"]')
    # Fill first working set. Quick copy must prepare only load for remaining rows.
    assert entry.locator('.focused-series[open]').count()==1
    active=entry.locator('.focused-series[open]')
    assert active.locator('label.focused-number-field').count()==2
    assert 'Carga (' in active.locator('label.focused-number-field').first.inner_text()
    assert 'Repetições' in active.locator('label.focused-number-field').last.inner_text()
    active.locator('[data-field="load"]').fill('55')
    active.locator('[data-field="reps"]').fill('93')
    assert active.locator('[data-series-warning]').is_visible()
    active.locator('[data-field="reps"]').fill('10')
    assert not active.locator('[data-series-warning]').is_visible()
    active.locator('[data-field="rir"]').select_option('2')
    assert '55 kg' in active.locator('[data-series-result]').inner_text()
    assert '10 rep.' in active.locator('[data-series-result]').inner_text()
    assert 'RIR 2' in active.locator('[data-series-result]').inner_text()
    page.locator('.focus-exercise-list > summary').click()
    assert 'Parcial' in page.locator('[data-focus-status="'+first+'"]').inner_text()
    progress=page.evaluate("""id=>ForjaFocus.summary(JSON.parse(window.__testStorage['forja.academia.draft.v1']).draft.entries).byExercise[id]""",first)
    assert progress['done']==1 and not progress['finished'],progress
    page.locator('.focus-exercise-list > summary').click()
    assert '1 série efetiva registrada' in entry.locator('[data-exercise-count]').inner_text()
    assert '1 série efetiva registrada' in page.locator('.focus-progress-label').inner_text()
    tools_panel=entry.locator('.focus-exercise-tools')
    assert not tools_panel.evaluate('node => node.open')
    assert entry.locator('[data-action="add-set"]').is_visible()
    tools_panel.locator('summary').click()
    assert tools_panel.evaluate('node => node.open')
    entry.locator('[data-action="quick-current"]').click()
    assert tools_panel.evaluate('node => node.open')
    entry=page.locator('[data-exercise="'+first+'"]')
    assert entry.locator('[data-field="load"]').nth(1).input_value()=='55'
    assert entry.locator('[data-field="reps"]').nth(1).input_value()==''
    assert entry.locator('[data-field="rir"]').nth(1).input_value()==''
    assert '1 série efetiva registrada' in page.locator('.focus-progress-label').inner_text()
    data=page.evaluate('JSON.parse(window.__testStorage["forja.academia.draft.v1"]).draft')
    assert data['entries'][first]['sets'][1]['reps']==''
    entry.locator('.focused-series[open] [data-action="quick-set-confirm"]').click()
    assert entry.locator('.focused-series[open]').get_attribute('data-focused-set')=='1'
    assert entry.locator('.focused-series[open] [data-field="reps"]').input_value()==''
    assert entry.locator('.focused-series.is-performed').count()==1
    page.get_by_role('button',name='Ver ficha completa').click()
    assert page.locator('.exercise-card').count()==total
    assert page.locator('.full-exercise-fold[open]').count()==1
    assert page.locator('.full-exercise-fold[open]').get_attribute('data-full-exercise')==first
    assert page.locator('.workout-analysis').count()==1
    assert page.locator('.session-cardio').count()==1
    assert not page.locator('.session-cardio').evaluate('node=>node.open')
    assert page.locator('[data-cardio-field="minutes"]').first.input_value()=='12'
    assert page.locator('[data-cardio-field="avgSpeed"]').first.input_value()=='56'
    assert page.locator('[data-action="focus-cardio"]').count()==0
    fold=page.locator('.full-exercise-fold[data-full-exercise="'+first+'"]')
    assert fold.evaluate('node=>node.open')
    assert 'Parcial' in fold.locator('[data-full-status]').inner_text()
    assert fold.locator('[data-field="reps"]').first.input_value()=='10'
    fold.locator('summary').first.click()
    assert page.locator('.full-exercise-fold[open]').count()==0
    page.get_by_role('button',name='Ativar modo focado').click()
    assert page.locator('.session-cardio').count()==0
    assert page.locator('[data-action="focus-cardio"]').count()==1
    shortcut.click()
    assert panel.locator('[data-cardio-field="avgSpeed"]').first.input_value()=='56'
    panel.locator('[data-action="cardio-add"]').click()
    assert panel.locator('[data-cardio-field="type"]').count()==2
    panel.locator('[data-action="cardio-remove"][data-index="1"]').click()
    assert panel.locator('[data-cardio-field="type"]').count()==1
    page.keyboard.press('Escape')
    dialog.wait_for(state='detached')
    shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
    for width in [320,390,768]:
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow {width}'
        if width in [320,390]:page.screenshot(path=str(shots/f'focus-{width}.png'),full_page=True)
    snapshot=page.evaluate('structuredClone(window.__testStorage)')
    page.close()
    page=app(ctx,snapshot,errors)
    assert page.locator('.exercise-card').count()==total # default full mode on new session
    assert page.locator('.full-exercise-fold[open],.workout-fold[open]').count()==0
    assert page.locator('.session-cardio').evaluate('node=>!node.open')
    assert page.locator('[data-exercise="'+first+'"] [data-field="reps"]').nth(0).input_value()=='10'
    assert page.locator('[data-exercise="'+first+'"] [data-field="reps"]').nth(1).input_value()==''
    assert page.locator('[data-cardio-field="minutes"]').first.input_value()=='12'
    assert page.locator('[data-cardio-field="avgSpeed"]').first.input_value()=='56'
    page.get_by_role('button',name='Salvar treino',exact=True).click()
    state=page.evaluate('JSON.parse(window.__testStorage["forja.academia.v1"])')
    assert len(state['sessions'])==1
    saved=next(x for x in state['sessions'][0]['entries'] if x['id']==first)
    assert len(saved['sets'])==1, saved
    assert state['sessions'][0]['cardio']==[{'type':'escada','minutes':12,'avgSpeed':56,'speedUnit':'steps_min'}]
    page.locator('.history-card > summary').first.click()
    assert '56 degraus/min' in page.locator('.cardio-history').inner_text()
    assert not errors,errors
    print('PASS focus: single exercise, cardio shortcut, stair pace and minutes shared with complete mode, draft/recovery/history preserved, 320/390/768px')
    browser.close()
