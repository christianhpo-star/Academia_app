"""FA3.2: real controls, explicit confirmation and civil week rollover."""
from workout_test_helpers import confirm_workout_finish
from smoke_fa2_r3_e2e import (LabServer, QuietHandler, CLOCK_INIT, CHROMIUM,
                              set_mock_date, snap, sync_playwright)
import threading

with LabServer(('127.0.0.1', 0), QuietHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=CHROMIUM)
    page = browser.new_page(viewport={'width': 320, 'height': 800})
    page.set_default_timeout(6000)
    page.add_init_script(CLOCK_INIT)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    page.goto(f'http://127.0.0.1:{server.server_port}/index.html', wait_until='networkidle')
    def open_editor():
        page.click('#nav [data-tab="plans"]')
        page.click('#weekly-availability > summary')
    open_editor()
    before = snap(page)
    gym = page.locator('[data-sport="availableDays"][value="2026-12-28"]')
    muay = page.locator('[data-sport="muayDays"][value="2026-12-28"]')
    gym.check()
    muay.check()
    assert '1 dia em comum' in page.locator('[data-week="2026-12-28"] p').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    preview = page.locator('[data-week-preview]')
    simulate = page.locator('[data-action="preview-availability"]')
    simulate.click()
    assert 'Histórico insuficiente' in preview.inner_text()
    assert '28/12 · Bloco A · Muay Thai no mesmo dia' in preview.inner_text()
    assert 'Sem data nesta semana · C, B, D' in preview.inner_text()
    assert snap(page) == before
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    select = page.locator('[data-choose-week]')
    select.select_option('2027-01-04')
    assert preview.is_hidden()
    simulate.click()
    assert 'Marque os dias' in preview.inner_text()
    other = page.locator('[data-sport="muayDays"][value="2027-01-06"]')
    other.check()
    effort = page.locator('[data-effort="2027-01-06"]')
    effort.select_option('9')
    next_gym = page.locator('[data-sport="availableDays"][value="2027-01-06"]')
    next_gym.check()
    simulate.click()
    assert 'Dia reservado' in preview.inner_text() and 'Bloco ' not in preview.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    next_gym.uncheck()
    assert preview.is_hidden()
    save = page.locator('[data-action="save-availability"]')
    page.once('dialog', lambda d: d.dismiss())
    save.click()
    assert snap(page) == before
    page.on('dialog', lambda d: d.accept())
    save.click()
    weeks = snap(page)['state']['weeklyAvailability']
    assert weeks == {'2026-12-28': {'availableDays':['2026-12-28'], 'muayDays':['2026-12-28']},
                     '2027-01-04': {'availableDays':[], 'muayDays':['2027-01-06'], 'muayEffort':{'2027-01-06':9}}}
    page.reload(wait_until='networkidle')
    open_editor()
    assert gym.is_checked() and muay.is_checked()
    prior = snap(page)
    gym.uncheck()
    save.click()
    prior['state']['weeklyAvailability']['2026-12-28']['availableDays'] = []
    assert snap(page) == prior
    set_mock_date(page,'2027-01-04T12:00:00-03:00')
    page.reload(wait_until='networkidle')
    open_editor()
    assert select.input_value() == '2027-01-04' and other.is_checked()
    simulate.click()
    assert '28/12' not in preview.inner_text()
    assert effort.input_value() == '9'
    after_rollover = snap(page)
    next_gym.check()
    effort.select_option('6')
    simulate.click()
    assert 'Bloco A' in preview.inner_text()
    other.uncheck()
    assert effort.is_hidden()
    assert snap(page) == after_rollover
    # Synthetic history only, isolated context. No fixture writes after reload.
    page.evaluate("""() => {
      const key='forja.academia.v1', st=JSON.parse(localStorage.getItem(key));
      st.sessions=['2026-12-16','2026-12-23','2026-12-30'].map((day,i)=>({
        day, timestamp:day+'T12:00:00Z',id:'volume-'+i,planId:'B',
        entries:[{id:'supino-halteres',sets:Array.from({length:3},()=>({load:20,reps:10,rir:2,warmup:false}))}]
      }));
      localStorage.setItem(key,JSON.stringify(st));
    }""")
    page.reload(wait_until='networkidle')
    open_editor()
    baseline = snap(page)
    next_gym.check()
    effort.select_option('6')
    simulate.click()
    page.click('[data-muscle-review] > summary')
    page.click('[data-muscle-review] > details > summary')
    lats = page.locator('[data-volume-region="lats"]').inner_text()
    assert '0 diretas' in lats and 'previstas em A' in lats, lats
    assert 'Rever recuperação' in lats
    assert page.locator('[data-volume-region="chest"]').count() == 0
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert snap(page) == baseline
    assert page.locator('[data-week-options]').count() == 0
    assert 'Muay Thai' in page.locator('[data-adjustment-status]').inner_text()
    other.uncheck()
    simulate.click()
    page.click('[data-muscle-review] > summary')
    assert page.locator('[data-adjustment="exercise"]').is_visible()
    assert 'Bloco A' in page.locator('[data-week-options]').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert snap(page) == baseline
    # FA3.7: use the real editor to compare, decline, accept and undo.
    save.click()
    clean = snap(page)
    card = page.locator('[data-adjustment="exercise"]')
    card.locator('[data-action="decline-weekly"]').click()
    assert 'Recusada' in card.inner_text() and snap(page) == clean
    def apply_choice():
        simulate.click()
        page.click('[data-muscle-review] > summary')
        card.locator('select').select_option(value='pulley-aberto')
        assert '0 → 1' in card.inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        card.locator('[data-action="accept-weekly"]').click()
        page.wait_for_selector('[data-active-adjustment]')
        return snap(page)['state']['weeklyAdjustments']['2027-01-04']
    change = apply_choice()
    assert change['date']=='2027-01-06' and change['source']=='pulley-aberto'
    page.reload(wait_until='networkidle')
    page.click('#nav [data-tab="plans"]')
    page.click('[data-action="undo-weekly"]')
    assert snap(page) == clean
    page.click('#weekly-availability > summary')
    change = apply_choice()
    def start_at(day):
        set_mock_date(page,day+'T12:00:00-03:00')
        page.reload(wait_until='networkidle')
        page.click('#nav [data-tab="plans"]')
        page.click('[data-action="select-plan"][data-plan="A"]')
        page.click('[data-action="start"][data-plan="A"]')
        return snap(page)['draft']['draft']['entries']
    def count_sets(entries,key):
        return len([s for s in entries[key]['sets'] if not s.get('warmup')])
    source,target=change['source'],change['target']
    adjusted=start_at('2027-01-06')
    assert count_sets(adjusted,source)==change['before']-1 and count_sets(adjusted,target)==1
    set_mock_date(page,'2027-01-11T12:00:00-03:00')
    page.reload(wait_until='networkidle')
    assert snap(page)['draft']['draft']['entries']==adjusted
    page.click('#nav [data-tab="plans"]')
    fold=page.locator('[data-full-exercise="pulley-aberto"]')
    if fold.get_attribute('open') is None:
        fold.locator('> summary.t1-exercise-summary').click()
    fold.locator('input[data-field="load"]').first.fill('30')
    fold.locator('input[data-field="reps"]').first.fill('10')
    fold.locator('input[data-field="reps"]').first.blur()
    page.click('[data-action="finish"]')
    confirm_workout_finish(page)
    for _ in range(2):
        if page.locator('.post-checkin[open]').count():
            page.locator('.post-checkin[open] [data-close]').last.click()
    page.wait_for_selector('[data-tab="history"].active, h1:has-text("Histórico")')
    saved=snap(page)['state']
    assert len(saved['sessions'])==4 and saved['sessions'][:3]==clean['state']['sessions']
    assert source in saved['sessions'][-1]['adjustedIds']
    restored=start_at('2027-01-12')
    assert count_sets(restored,source)==change['before'] and target not in restored
    assert snap(page)['state']['exercises']==clean['state']['exercises']
    assert not errors, errors
    browser.close()
    server.shutdown()
    print('PASS FA3.2 320px + FA3.3 preview + FA3.4 effort + FA3.5 volume + FA3.6 options + FA3.7 lifecycle, cancel, overlap, isolation, reload, rollover')
