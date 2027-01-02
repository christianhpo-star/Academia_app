"""Regression: 0 kg bodyweight lumbar bench and incline crunch save in history editor.

Isolated mock storage; never accesses a user's real training records.
"""
import json, os, re, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, open_app, snapshot

KEY='forja.academia.v1'
with sync_playwright() as p:
    browser_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    opts={'headless':True, 'args':['--no-sandbox']}
    if browser_path:opts['executable_path']=browser_path
    browser=p.chromium.launch(**opts)
    context=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
    errors=[]
    page=open_app(context,{},errors)
    page.locator('[data-action="free-start"]').first.click()
    assert page.get_by_role('heading',name='Treino livre').count()==1
    for ident,query in [('extensao-lombar-horizontal','extensor lombar'),('abdominal-inclinado','abdominal inclinado')]:
        page.locator('#free-search').fill(query)
        button=page.locator('#free-exercise-results [data-ex="'+ident+'"]')
        assert button.count()==1,ident
        button.click()
        card=page.locator('[data-free-exercise="'+ident+'"]')
        assert card.locator('[data-field="load"]').first.input_value()=='0',ident
        assert card.locator('[data-field="reps"]').first.input_value()==''
        card.locator('[data-field="reps"]').first.fill('12')
        card.locator('[data-field="rir"]').first.fill('1')
        if ident=='extensao-lombar-horizontal':
            page.locator('[data-action="add-set"][data-ex="'+ident+'"]').click()
            card.locator('[data-field="reps"]').last.fill('12')
            card.locator('[data-field="rir"]').last.fill('1')
    assert '2 exercícios' in page.locator('#free-count').inner_text()
    page.locator('[data-action="finish"]').click()
    if page.locator('#finish-confirm[open]').count():
        page.wait_for_timeout(320)
        page.locator('#finish-confirm [data-finish-confirm]').click()
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    state=json.loads(snapshot(page)[KEY])
    assert len(state['sessions'])==1
    saved=state['sessions'][0]
    assert len(saved['entries'])==2
    for entry in saved['entries']:
        assert all(set['load']==0 and set['reps']==12 and set['rir']==1 for set in entry['sets']),entry
    hist=page.locator('.history-card[data-history-id="'+saved['id']+'"]')
    if not hist.evaluate('(el)=>el.open'):hist.locator('summary').first.click()
    options=hist.locator('..').locator('.lift-options')
    options.locator('summary').click()
    options.locator('[data-action="history-edit"]').click()
    assert page.get_by_role('heading',name='Editar treino').count()==1
    lombar=page.locator('[data-free-exercise="extensao-lombar-horizontal"]')
    assert lombar.locator('[data-field="load"]').first.input_value()=='0'
    lombar.locator('[data-field="rir"]').first.fill('2')
    lombar.locator('[data-field="rir"]').first.blur()
    page.locator('[data-action="finish"]').click()
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    revised=json.loads(snapshot(page)[KEY])
    assert len(revised['sessions'])==1
    assert revised['sessions'][0]['id']==saved['id']
    lumbar=next(en for en in revised['sessions'][0]['entries'] if en['id']=='extensao-lombar-horizontal')
    incline=next(en for en in revised['sessions'][0]['entries'] if en['id']=='abdominal-inclinado')
    assert [(s['load'],s['reps'],s['rir']) for s in lumbar['sets']]==[(0,12,2),(0,12,1)]
    assert [(s['load'],s['reps'],s['rir']) for s in incline['sets']]==[(0,12,1)]
    assert errors==[],errors
    browser.close()
    print('PASS zero load: lumbar horizontal + incline crunch, two sets, history edit, preserved ID')
