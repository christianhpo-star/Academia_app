from workout_test_helpers import expand_workout
"""Integration smoke for PWA UI and persistence, using an isolated localStorage shim.

Run: python tests/smoke_persistence.py
Requires Playwright Python and Chromium. Browser navigation is not required.
A fresh browser page is created to simulate a reload, seeded with the saved storage snapshot.
"""
import os
import json
import copy
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INDEX = re.sub(r'<script defer src="\./[^\"]+"></script>', '', (ROOT / 'index.html').read_text())
INDEX = INDEX.replace('<link rel="stylesheet" href="./styles.css?v=20261115-diary1" />', '')


def open_app(context, storage, errors):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(INDEX)
    page.evaluate("""seed => {
      window.__testStorage = {...seed};
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
          getItem(key){ return Object.hasOwn(window.__testStorage, key) ? window.__testStorage[key] : null; },
          setItem(key, value){ window.__testStorage[key] = String(value); },
          removeItem(key){ delete window.__testStorage[key]; },
        }
      });
    }""", storage)
    page.add_style_tag(path=str(ROOT / 'styles.css'))
    for script in re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>', (ROOT/'index.html').read_text(encoding='utf-8')):
        page.add_script_tag(path=str(ROOT / script))
    page.wait_for_selector('#screen h1')
    expand_workout(page)
    return page


def series_field(card,selector,index):
    heading=card.locator(f'[data-action="open-series"][data-index="{index}"]')
    if heading.get_attribute('aria-expanded')!='true':
        card.page.keyboard.press('Tab')
        if heading.get_attribute('aria-expanded')!='true':
            heading.click()
    return card.locator(f'.execution-series:has([data-action="open-series"][data-index="{index}"])').locator(selector)

def notes(page):
    page.keyboard.press('Tab')
    panel=page.locator('details:has([data-draft-meta="notes"])')
    if not panel.evaluate('e=>e.open'):
        panel.locator('summary').click()
    return panel.locator('textarea')

def storage_snapshot(page):
    return page.evaluate('structuredClone(window.__testStorage)')


with sync_playwright() as p:
    chrome = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    kwargs = {'headless': True, 'args': ['--no-sandbox']}
    if chrome:
        kwargs['executable_path'] = chrome
    browser = p.chromium.launch(**kwargs)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, locale='pt-BR', accept_downloads=True)
    errors = []
    page = open_app(context, {}, errors)
    assert page.locator('.home-day-heading h1').inner_text() == 'Hoje'
    assert page.locator('.home-primary').is_visible()
    assert page.locator('#home-daily-records').inner_text() == 'Atividade'
    assert page.locator('.home-block-ico[aria-label="Bloco A"]').is_visible()
    page.get_by_role('button', name='Escolher outro bloco').click()
    page.locator('[data-action="select-plan"][data-plan="B"]').click()
    page.get_by_role('button', name='Iniciar treino B').click()
    expand_workout(page)
    indicator = page.locator('#draft-status')
    assert indicator.is_visible()
    assert indicator.inner_text() == 'Rascunho salvo'
    assert not indicator.evaluate('node => node.classList.contains("save-error")')
    assert 'forja.academia.draft.v1' in storage_snapshot(page)
    supino = page.locator('[data-exercise="supino-halteres"]')
    assert series_field(supino,'[data-field="load"]',0).input_value() == ''
    for i, (load, reps, rir) in enumerate([('14','12','5'),('16','12','4'),('18','12','3'),('18','10','2')]):
        series_field(supino,'[data-field="load"]',i).fill(load)
        series_field(supino,'[data-field="reps"]',i).fill(reps)
        series_field(supino,'[data-field="rir"]',i).fill(rir)
        if i < 3:
            supino.locator('[data-action="complete-series"]').first.click()
    notes(page).fill('Muay Thai antes do treino; fadiga moderada')
    raw = storage_snapshot(page).get('forja.academia.draft.v1')
    assert raw and '"planId":"B"' in raw and '"reps":"10"' in raw
    # Leaving a focused textarea fires change after input and legitimately
    # updates the autosave timestamp. Verify that it preserves the draft, then
    # take the exact byte snapshot used to test navigation and export purity.
    page.locator('[data-draft-meta="notes"]').blur()
    snapshot = storage_snapshot(page)
    settled = json.loads(snapshot['forja.academia.draft.v1'])
    assert settled['draft'] == json.loads(raw)['draft']
    assert json.loads(raw)['savedAt'] <= settled['savedAt']
    # Portable backup includes active work even with no completed history.
    page.locator('.top-settings').click()
    assert storage_snapshot(page) == snapshot
    page.locator('[data-pref="data"]:visible').click()
    with page.expect_download() as exported:
        page.locator('[data-action="export-json"]').click()
    backup=json.loads(exported.value.path().read_text(encoding='utf-8'))
    record=backup['strengthDraft']
    assert record == settled
    assert storage_snapshot(page)==snapshot
    assert backup['sessions']==[]

    def restore(target, document, accept=True, expect_dialog=True):
        target.locator('.top-settings').click()
        dialogs = []

        def confirm_import(dialog):
            dialogs.append(dialog.type)
            if accept and expect_dialog:
                dialog.accept()
            else:
                dialog.dismiss()

        # Invalid backups must fail before confirmation. Scope the listener to
        # this operation so it cannot accept a later, unrelated import.
        target.on('dialog', confirm_import)
        try:
            target.locator('#import-file').set_input_files({
                'name':'synthetic-workout-backup.json','mimeType':'application/json',
                'buffer':json.dumps(document,ensure_ascii=False).encode('utf-8')})
            target.wait_for_function("document.getElementById('import-file').value === ''",timeout=10000)
        finally:
            target.remove_listener('dialog', confirm_import)
        assert dialogs == (['confirm'] if expect_dialog else []), dialogs

    target=open_app(context,{},errors)
    restore(target,backup,accept=False)
    assert storage_snapshot(target)=={}
    malformed=copy.deepcopy(backup)
    malformed['strengthDraft']['draft']['entries']['missing-exercise']={'id':'missing-exercise','sets':[{}]}
    restore(target,malformed,expect_dialog=False)
    assert storage_snapshot(target)=={}
    assert 'Não foi possível importar' in target.locator('#toast').inner_text()
    target.evaluate("""() => {
      const setter=localStorage.setItem.bind(localStorage);
      localStorage.setItem=(k,v)=>{if(k==='forja.academia.v1')throw Error('synthetic quota');setter(k,v);};
    }""")
    restore(target,backup)
    assert storage_snapshot(target)=={}
    target.close()

    # Fail only the separate draft write. The backup must remain retryable.
    target=open_app(context,{},errors)
    target.evaluate("""() => {
      const setter=localStorage.setItem.bind(localStorage);
      window.__originalSetter=setter;
      localStorage.setItem=(k,v)=>{if(k==='forja.academia.draft.v1')throw Error('synthetic quota');setter(k,v);};
    }""")
    restore(target,backup)
    assert 'rascunho não foi gravado' in target.locator('#toast').inner_text()
    partial=storage_snapshot(target)
    assert 'forja.academia.draft.v1' not in partial
    assert 'strengthDraft' not in json.loads(partial['forja.academia.v1'])
    target.evaluate("localStorage.setItem=window.__originalSetter")
    restore(target,backup)
    assert 'Rascunho de musculação restaurado' in target.locator('#toast').inner_text()
    restored=storage_snapshot(target)
    assert json.loads(restored['forja.academia.draft.v1'])==record
    assert json.loads(restored['forja.academia.v1'])['sessions']==[]
    target.close()
    target=open_app(context,restored,errors)
    assert 'Treino recuperado após interrupção.' in target.locator('#screen').inner_text()
    target_supino=target.locator('[data-exercise="supino-halteres"]')
    assert series_field(target_supino,'[data-field="reps"]',3).input_value()=='10'
    series_field(target_supino,'[data-field="reps"]',3).fill('9')
    series_field(target_supino,'[data-field="reps"]',3).blur()
    current=storage_snapshot(target)['forja.academia.draft.v1']
    assert json.loads(current)['draft']['entries']['supino-halteres']['sets'][3]['reps']=='9'
    restore(target,backup)
    assert 'Rascunho deste aparelho mantido' in target.locator('#toast').inner_text()
    assert storage_snapshot(target)['forja.academia.draft.v1']==current
    legacy=copy.deepcopy(backup)
    del legacy['strengthDraft']
    restore(target,legacy)
    assert storage_snapshot(target)['forja.academia.draft.v1']==current
    target.close()

    clean=open_app(context,{},errors)
    restore(clean,backup)
    assert 'Rascunho de musculação restaurado' in clean.locator('#toast').inner_text()
    assert json.loads(storage_snapshot(clean)['forja.academia.draft.v1'])==record
    clean.close()
    page.close()
    page = open_app(context, snapshot, errors)
    assert 'Treino recuperado após interrupção.' in page.locator('#screen').inner_text()
    supino = page.locator('[data-exercise="supino-halteres"]')
    assert series_field(supino,'[data-field="reps"]',0).input_value() == '12'
    assert series_field(supino,'[data-field="reps"]',3).input_value() == '10'
    assert series_field(supino,'[data-field="rir"]',3).input_value() == '2'
    assert 'Muay Thai antes do treino' in notes(page).input_value()
    page.locator('[data-draft-meta="notes"]').blur()
    page.get_by_role('button', name='Início', exact=True).click()
    assert 'Continuar treino' in page.locator('#screen').inner_text()
    page.locator('.home-primary [data-action="resume"]').click()
    expand_workout(page)
    supino = page.locator('[data-exercise="supino-halteres"]')
    assert series_field(supino,'[data-field="reps"]',3).input_value() == '10'
    for i in range(4):
        series_field(supino,'[data-field="reps"]',i).fill('10' if i == 3 else '12')
        series_field(supino,'[data-field="rir"]',i).fill('5' if i == 0 else '2')
    page.keyboard.press('Tab')
    page.locator('[data-action="finish"]').click()
    if page.locator('#finish-confirm[open]').count():
        page.wait_for_timeout(320)
        page.locator('#finish-confirm [data-finish-confirm]').click()
    if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
    assert 'Histórico de treinos' in page.locator('#screen').inner_text()
    assert 'forja.academia.draft.v1' not in storage_snapshot(page)
    page.locator('.history-card > summary').first.click()
    page.locator('.history-details summary').first.click()
    assert ['18 kg/halter','10'] in [row.locator('td').all_inner_texts()[:2] for row in page.locator('.history-details').first.locator('tbody tr').all()]
    page.get_by_role('button', name='Início', exact=True).click()
    home = page.locator('#screen').inner_text()
    assert page.locator('.home-block-ico[aria-label="Bloco A"]').is_visible()
    assert page.locator('.home-day-heading h1').inner_text() == 'Hoje'
    assert page.locator('.home-primary').is_visible()
    assert page.locator('#home-daily-records').inner_text() == 'Atividade'
    page.get_by_role('button', name='Treinos', exact=True).click()
    page.locator('[data-action="select-plan"][data-plan="B"]').click()
    page.get_by_role('button', name='Iniciar treino B').click()
    expand_workout(page)
    supino = page.locator('[data-exercise="supino-halteres"]')
    assert supino.locator('.exercise-last-session,.ref-inline-bar').count()==0
    supino.locator('[data-action="ex-history-toggle"]').click()
    assert '18' in supino.locator('.ex-history-drawer').inner_text()
    supino.locator('[data-action="ex-history-toggle"]').click()
    previous=json.loads(storage_snapshot(page)['forja.academia.v1'])['sessions']
    series_field(supino,'[data-field="reps"]',0).fill('12')
    assert json.loads(storage_snapshot(page)['forja.academia.v1'])['sessions']==previous
    page.keyboard.press('Tab')
    out = ROOT / 'screenshots'
    out.mkdir(exist_ok=True)
    page.screenshot(path=str(out / 'forja-v2-training.png'), full_page=True)
    wb = supino.locator('[data-action="toggle-warmup"][data-index="0"]')
    if 'is-warmup' not in (wb.get_attribute('class') or ''):
        wb.click()
        if 'is-warmup' not in (wb.get_attribute('class') or ''):
            wb.click()
    snapshot = storage_snapshot(page)
    page.close()
    page = open_app(context, snapshot, errors)
    assert 'Treino recuperado após interrupção.' in page.locator('#screen').inner_text()
    supino = page.locator('[data-exercise="supino-halteres"]')
    assert series_field(supino,'[data-field="reps"]',0).input_value() == '12'
    assert 'is-warmup' in (supino.locator('[data-action="toggle-warmup"][data-index="0"]').get_attribute('class') or '')
    assert json.loads(storage_snapshot(page)['forja.academia.draft.v1'])['draft']['entries']['supino-halteres']['sets'][0]['warmup']
    assert json.loads(storage_snapshot(page)['forja.academia.v1'])['sessions']==previous
    page.locator('[data-action="cancel"]').click()
    page.locator('#workout-discard [data-discard-confirm]').click()
    assert 'forja.academia.draft.v1' not in storage_snapshot(page)
    page.get_by_role('button', name='Histórico', exact=True).click()
    page.locator('.history-card > summary').first.click()
    assert 'Supino reto com halteres' in page.locator('#screen').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    page.set_viewport_size({'width': 320, 'height': 720})
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'horizontal overflow on small phones'
    assert errors == [], errors
    page.get_by_role('button', name='Início', exact=True).click()
    page.screenshot(path=str(out / 'forja-v2-home.png'), full_page=True)
    # Saving the history can fail while the in-progress draft remains recoverable.
    failed = open_app(context, {}, errors)
    failed.get_by_role('button', name='Escolher outro bloco').click()
    failed.locator('[data-action="select-plan"][data-plan="B"]').click()
    failed.get_by_role('button', name='Iniciar treino B').click()
    expand_workout(failed)
    failed_supino = failed.locator('[data-exercise="supino-halteres"]')
    series_field(failed_supino,'[data-field="load"]',0).fill('10')
    series_field(failed_supino,'[data-field="reps"]',0).fill('12')
    failed_supino.locator('[data-action="complete-series"]').first.click()
    series_field(failed_supino,'[data-field="load"]',1).fill('16')
    series_field(failed_supino,'[data-field="reps"]',1).fill('10')
    series_field(failed_supino,'[data-field="rir"]',1).fill('2')
    failed.evaluate("""() => {
      const setter = localStorage.setItem.bind(localStorage);
      localStorage.setItem = (key, value) => {
        if (key === 'forja.academia.v1') throw new Error('simulated quota failure');
        setter(key, value);
      };
    }""")
    failed.keyboard.press('Tab')
    failed.locator('[data-action="finish"]').click()
    if failed.locator('#finish-confirm[open]').count():
        failed.wait_for_timeout(320)
        failed.locator('#finish-confirm [data-finish-confirm]').click()
    if failed.locator('.post-checkin').count(): failed.locator('.post-checkin [data-close]').last.click()
    assert 'Não foi possível salvar o histórico' in failed.locator('#toast').inner_text()
    failing_snapshot = storage_snapshot(failed)
    assert 'forja.academia.draft.v1' in failing_snapshot
    assert 'forja.academia.v1' not in failing_snapshot
    failed.close()
    recovered = open_app(context, failing_snapshot, errors)
    assert 'Treino recuperado após interrupção.' in recovered.locator('#screen').inner_text()
    assert series_field(recovered.locator('[data-exercise="supino-halteres"]'),'[data-field="reps"]',1).input_value() == '10'
    recovered.close()
    # Synthetic private-agnostic import: dedup by stable ID; never replace the phone's sessions.
    original = json.loads(storage_snapshot(page)['forja.academia.v1'])
    incoming = copy.deepcopy(original)
    inherited = copy.deepcopy(original['sessions'][0])
    inherited['id'] = 'synthetic-old-session'
    inherited['day'] = '2026-10-30'
    inherited['timestamp'] = '2026-10-30T13:00:00.000Z'
    incoming['sessions'].append(inherited)
    incoming['migrationAudit'] = {'schema':'FORJA v1 compatible / UX7'}
    page.locator('.top-settings').click()
    page.once('dialog', lambda dialog: dialog.accept())
    page.locator('#import-file').set_input_files({
        'name':'forja-test-merge.json',
        'mimeType':'application/json',
        'buffer':json.dumps(incoming,ensure_ascii=False).encode('utf-8'),
    })
    # File.text() is asynchronous; wait for the import handler to finish before reading storage.
    page.wait_for_function("document.getElementById('import-file').value === ''", timeout=10000)
    merged = json.loads(storage_snapshot(page)['forja.academia.v1'])
    assert len(merged['sessions']) == len(original['sessions'])+1
    assert len({x['id'] for x in merged['sessions']}) == len(merged['sessions'])
    assert merged['sessions'][0] == original['sessions'][0]
    assert merged['migrationAudit']['schema'] == 'FORJA v1 compatible / UX7'
    # Repeated import is idempotent: no duplicated series, sessions or weight records.
    page.locator('.top-settings').click()
    page.once('dialog', lambda dialog: dialog.accept())
    page.locator('#import-file').set_input_files({
        'name':'forja-test-merge.json',
        'mimeType':'application/json',
        'buffer':json.dumps(incoming,ensure_ascii=False).encode('utf-8'),
    })
    page.wait_for_function("document.getElementById('import-file').value === ''", timeout=10000)
    again = json.loads(storage_snapshot(page)['forja.academia.v1'])
    assert len(again['sessions']) == len(merged['sessions'])
    assert len(again['weights']) == len(merged['weights'])
    assert errors == [], errors
    print('PASS: autosave, interrupted draft recovery, history and safe idempotent backup merge')
    browser.close()
