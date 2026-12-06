"""Central do Dia: compact on short screens with a real pending-knee alert."""
import json
import os
import shutil
from datetime import timedelta
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, KEY, TODAY, open_app, snapshot, readonly_baseline, assert_readonly
from smoke_abdomen import make_seed

with sync_playwright() as p:
    binary = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    options = {'headless': True, 'args': ['--no-sandbox']}
    if binary:
        options['executable_path'] = binary
    browser = p.chromium.launch(**options)
    context = browser.new_context(viewport={'width': 390, 'height': 760}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    errors = []
    seed = make_seed(context, errors)
    state = json.loads(seed[KEY])
    state['activitySteps'] = []
    for i, plan in enumerate(('A', 'B', 'C')):
        exercise = next(e for e in state['exercises'] if e['group'] == plan and e.get('active') and (plan != 'C' or e.get('knee')))
        day = (TODAY - timedelta(days=5-i*2)).isoformat()
        state['sessions'].append({'id': 'qa-home-'+plan, 'planId': plan, 'day': day,
            'timestamp': day+'T10:00:00Z', 'notes': '', 'energy': 'normal',
            'kneeNextDay': None if plan == 'C' else 0,
            'entries': [{'id': exercise['id'], 'pain': None, 'sets': [{'load': 20, 'reps': 10, 'rir': 2, 'warmup': False}]}]})
    seed[KEY] = json.dumps(state)
    page = open_app(context, seed, errors)
    assert page.locator('.home-pending').count() == 1
    assert '1 treino pendente após 24 h' in page.locator('.home-pending').inner_text()
    assert page.get_by_role('button', name='Iniciar treino D').is_visible()
    assert page.get_by_role('button', name='Avaliar no histórico').is_visible()
    before = readonly_baseline(page)
    for width, height in ((390, 760), (320, 700), (412, 844), (768, 900)):
        page.set_viewport_size({'width': width, 'height': height})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), width
        nav = page.locator('#nav').bounding_box()['y']
        for selector in ('.home-main-action', '[data-action="history-knee"]', '.home-recovery>summary', '.home-nutrition-link', '#home-steps-form button[type="submit"]'):
            box = page.locator(selector).bounding_box()
            assert box['height'] >= 44, (selector, width, box)
        if width in (320, 390):
            for selector in ('#home-step-count', '#home-steps-form button[type="submit"]'):
                box = page.locator(selector).bounding_box()
                assert box['y'] + box['height'] <= nav + 1, (selector, width, box, nav)
            shots = ROOT/'screenshots'
            shots.mkdir(exist_ok=True)
            page.screenshot(path=str(shots/f'home-density-{width}.png'))
    page.set_viewport_size({'width': 390, 'height': 760})
    reason = page.locator('.home-reason')
    assert not reason.evaluate('el => el.open')
    reason.locator('summary').click()
    assert 'Cadeia posterior e estabilidade' in reason.inner_text()
    reason.locator('summary').click()
    recovery = page.locator('.home-recovery')
    recovery.locator('summary').click()
    assert page.locator('#recovery-knee').is_visible()
    recovery.locator('summary').click()
    assert_readonly(page, before)
    page.get_by_role('button', name='Avaliar no histórico').click()
    assert page.locator('#nav [data-tab="history"]').get_attribute('aria-current') in ('page','true')
    page.locator('#nav [data-tab="home"]').click()
    page.locator('#home-step-count').fill('8500')
    page.locator('#home-steps-form button[type="submit"]').click()
    saved = json.loads(snapshot(page)[KEY])
    assert any(row['date'] == TODAY.isoformat() and row['steps'] == 8500 for row in saved['activitySteps'])
    assert saved['sessions'] == state['sessions'], 'steps must not alter the training history'
    assert not errors, errors
    browser.close()
print('PASS compact Home: pending knee, reason, short viewports, read-only details and step persistence')
