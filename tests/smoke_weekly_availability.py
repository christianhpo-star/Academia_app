"""FA3.2: real controls, explicit confirmation and civil week rollover."""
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
    select = page.locator('[data-choose-week]')
    select.select_option('2027-01-04')
    other = page.locator('[data-sport="muayDays"][value="2027-01-06"]')
    other.check()
    save = page.locator('[data-action="save-availability"]')
    page.once('dialog', lambda d: d.dismiss())
    save.click()
    assert snap(page) == before
    page.on('dialog', lambda d: d.accept())
    save.click()
    weeks = snap(page)['state']['weeklyAvailability']
    assert weeks == {'2026-12-28': {'availableDays':['2026-12-28'], 'muayDays':['2026-12-28']},
                     '2027-01-04': {'availableDays':[], 'muayDays':['2027-01-06']}}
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
    assert not errors, errors
    browser.close()
    server.shutdown()
    print('PASS FA3.2 320px, cancel, overlap, isolation, reload, rollover')
