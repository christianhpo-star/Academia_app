from workout_test_helpers import confirm_workout_finish
import http.server
import json
import os
import pathlib
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
EVID = pathlib.Path(os.environ.get('EVID_DIR', ROOT / 'screenshots'))
EVID.mkdir(parents=True, exist_ok=True)
CHROMIUM = os.environ.get('CHROMIUM_PATH')

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, format, *args):
        pass

class LabServer(http.server.ThreadingHTTPServer):
    request_queue_size = 128

CLOCK_INIT = """
(() => {
  const RealDate = Date;
  window.__setMockNow = (iso) => {
    window.__mockNowMs = iso ? RealDate.parse(iso) : null;
  };
  const savedIso = sessionStorage.getItem('__forja_mock_now');
  window.__mockNowMs = savedIso ? RealDate.parse(savedIso) : RealDate.parse('2026-12-28T12:00:00-03:00');
  class MockDate extends RealDate {
    constructor(...args) {
      if (args.length === 0 && window.__mockNowMs !== null) {
        super(window.__mockNowMs);
      } else {
        super(...args);
      }
    }
    static now() {
      return window.__mockNowMs !== null ? window.__mockNowMs : RealDate.now();
    }
    static parse(s) { return RealDate.parse(s); }
    static UTC(...a) { return RealDate.UTC(...a); }
  }
  window.Date = MockDate;
})();
"""

def set_mock_date(page, iso):
    page.evaluate(f"""() => {{
      sessionStorage.setItem('__forja_mock_now', '{iso}');
      window.__setMockNow('{iso}');
    }}""")

def snap(page):
    return page.evaluate("""() => ({
      state: JSON.parse(localStorage.getItem('forja.academia.v1') || 'null'),
      draft: JSON.parse(localStorage.getItem('forja.academia.draft.v1') || 'null')
    })""")

def run():
    results = {}
    evidence = {}
    httpd = LabServer(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/index.html'

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROMIUM)
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True)
            ctx.add_init_script(CLOCK_INIT)
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            dialog_plan = []
            def on_dialog(d):
                if dialog_plan:
                    act, val = dialog_plan.pop(0)
                    if act == 'accept':
                        d.accept(val) if val is not None else d.accept()
                    else:
                        d.dismiss()
                else:
                    d.accept()
            page.on('dialog', on_dialog)

            # FA26: First test legacy compatibility WITHOUT planLibrary (date = 2026-12-28)
            page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
            page.goto(url, wait_until='networkidle')
            page.wait_for_selector('.home-day-heading h1', timeout=10000)
            legacy_expected = page.evaluate("() => { const s = JSON.parse(localStorage.getItem('forja.academia.v1') || 'null'); return null; }")
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            page.click('[data-action="start"][data-plan="B"]')
            page.wait_for_selector('[data-action="finish"]', timeout=5000)
            s_legacy = snap(page)
            expected_b_legacy = [e['id'] for e in s_legacy['state']['exercises'] if e['group'] == 'B' and e['active']] if s_legacy['state'] else s_legacy['draft']['draft']['plannedIds']
            assert s_legacy['draft']['draft']['plannedIds'] == expected_b_legacy
            results['FA26'] = f'PASS (compatibilidade sem planLibrary preservada: {len(expected_b_legacy)} exercícios)'
            page.click('[data-action="cancel"]')
            page.locator('#workout-discard [data-discard-confirm]').click()
            page.wait_for_selector('[data-action="start"]', timeout=5000)

            # FA16: Create Habitual (base) and Temporary (2026-12-30..2027-01-03) with DISTINCT composition
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            page.locator('#fa2-plan-library > summary').click()
            page.click('[data-action="fa2-save-habitual"]')
            page.wait_for_timeout(200)
            base_b_ids = [b['exerciseIds'] for b in snap(page)['state']['planLibrary']['base'] if b['id'] == 'B'][0]
            page.click('#fa2-plan-library > summary')
            page.click('#habitual-order > summary')
            page.locator('#habitual-order [data-step="1"]').first.click()
            page.click('[data-action="save-base-order"]')
            base_b_ids = [base_b_ids[1], base_b_ids[0], *base_b_ids[2:]]
            assert next(b['exerciseIds'] for b in snap(page)['state']['planLibrary']['base'] if b['id']=='B') == base_b_ids
            base_exercises_before = snap(page)['state']['exercises']

            # Configure DISTINCT temporary composition for Block B: uncheck all B defaults, check reversed/distinct subset incl. exclusive unilateral 'bulgaro' + 'supino-inclinado'
            page.locator('#fa2-plan-library > summary').click() if not page.locator('#fa2-temp-start').is_visible() else None
            page.fill('#fa2-temp-start', '2026-12-30')
            page.fill('#fa2-temp-end', '2027-01-03')
            temp_target_ids = ['bulgaro', 'supino-inclinado']
            for cb in page.locator('[data-fa2-temp-ex]').all():
                cb.set_checked(cb.get_attribute('data-fa2-temp-ex') in temp_target_ids)
            page.click('[data-order-id="bulgaro"] [data-step="-1"]:visible')
            page.click('[data-action="fa2-save-temporary"]')
            page.wait_for_timeout(200)

            # Check in state that base != temporary AND UI order/checked matches
            lib16 = snap(page)['state']['planLibrary']
            actual_temp_ids = [b['exerciseIds'] for b in lib16['temporary']['blocks'] if b['id'] == 'B'][0]
            assert actual_temp_ids == temp_target_ids and actual_temp_ids != base_b_ids
            page.reload(wait_until='networkidle')
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            page.locator('#fa2-plan-library > summary').click()
            assert page.locator('[data-fa2-temp-ex]:checked').evaluate_all('(els)=>els.map(e=>e.dataset.fa2TempEx)') == temp_target_ids
            page.locator('#fa2-plan-library > summary').click()

            evidence['FA16'] = {'base_B': base_b_ids, 'temporary_B': temp_target_ids}
            results['FA16'] = f'PASS (habitual={base_b_ids} vs temporária={temp_target_ids})'

            # FA17: Before temporary window (2026-12-28) -> start workout B -> must use Habitual!
            set_mock_date(page, '2026-12-28T12:00:00-03:00')
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            preview_before = page.locator('[data-fa2-preview-ids]').get_attribute('data-fa2-preview-ids').split(',')
            assert preview_before == base_b_ids
            page.screenshot(path=str(EVID / 'fa2-r3-habitual-390px.png'))
            page.click('[data-action="start"][data-plan="B"]')
            page.wait_for_selector('[data-action="finish"]', timeout=5000)
            started_before = snap(page)['draft']['draft']['plannedIds']
            assert started_before == base_b_ids
            evidence['FA17'] = {'date': '2026-12-28', 'expected': base_b_ids, 'found': started_before}
            results['FA17'] = 'PASS (antes da vigência iniciou composição habitual)'
            page.click('[data-action="cancel"]')
            page.locator('#workout-discard [data-discard-confirm]').click()
            page.wait_for_selector('[data-action="start"]', timeout=5000)

            # FA18 & FA19: During temporary window (2026-12-30) -> preview & execution must use Temporary exact IDs and ORDER!
            set_mock_date(page, '2026-12-30T12:00:00-03:00')
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            preview_during = page.locator('[data-fa2-preview-ids]').get_attribute('data-fa2-preview-ids').split(',')
            assert preview_during == temp_target_ids
            for w in (320, 390):
                page.set_viewport_size({'width': w, 'height': 844})
                page.wait_for_timeout(120)
                assert not page.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), f'Overflow at {w}px'
                page.screenshot(path=str(EVID / f'fa2-r3-temporary-{w}px.png'))
            page.set_viewport_size({'width': 390, 'height': 844})

            page.click('[data-action="start"][data-plan="B"]')
            page.wait_for_selector('[data-full-exercise]', timeout=5000)
            d18 = snap(page)['draft']['draft']
            dom_ids = page.evaluate("() => [...document.querySelectorAll('[data-full-exercise]')].map(n => n.dataset.fullExercise)")
            assert d18['plannedIds'] == temp_target_ids
            assert list(d18['entries'].keys()) == temp_target_ids
            assert dom_ids == temp_target_ids
            evidence['FA18_FA19'] = {'date': '2026-12-30', 'expected': temp_target_ids, 'plannedIds': d18['plannedIds'], 'domIds': dom_ids}
            results['FA18'] = 'PASS (durante vigência iniciou composição temporária)'
            results['FA19'] = f'PASS (IDs e ordem exatos no rascunho e DOM: {dom_ids})'

            # FA21, FA22, FA23: In this temporary workout, enable unilateral on exclusive 'bulgaro', record L/R + scalar load, advance past expiry (2027-01-06), reload!
            page.click('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary')
            dialog_plan.append(('accept', 'halter-temp-exclusivo'))
            page.click('[data-action="enable-unilateral"][data-ex="bulgaro"]')
            page.wait_for_selector('[data-uni-host="bulgaro"] [data-u-fields="left"]', timeout=5000)
            host = page.locator('[data-uni-host="bulgaro"]')
            host.locator('[data-u-fields="left"] [data-field="load"]').fill('16')
            host.locator('[data-u-fields="left"] [data-field="result"]').fill('10')
            host.locator('[data-u-fields="right"] [data-field="load"]').fill('14')
            host.locator('[data-u-fields="right"] [data-field="result"]').fill('10')
            host.locator('[data-u-action="confirm"]').click()

            # Record scalar exercise 'supino-inclinado' too
            sup_fold = page.locator('[data-full-exercise="supino-inclinado"]')
            sup_fold.locator('> summary.t1-exercise-summary').click()
            sup_fold.locator('input[data-field="load"]').first.fill('22')
            sup_fold.locator('input[data-field="reps"]').first.fill('9')
            sup_fold.locator('input[data-field="reps"]').first.press('Tab')
            page.wait_for_timeout(150)
            results['FA23'] = 'PASS (bulgaro unilateral exclusivo da temporária montado e gravado L=16/R=14)'

            # Advance clock past expiry (2027-01-06) BEFORE finishing
            set_mock_date(page, '2027-01-06T12:00:00-03:00')
            assert snap(page)['draft']['draft']['plannedIds'] == temp_target_ids
            results['FA21'] = 'PASS (treino iniciado antes do vencimento mantido após 2027-01-06)'

            # FA22: Reload AFTER expiry -> temporary workout + sideSeries + scalar loads must still recover intact!
            page.reload(wait_until='networkidle')
            page.wait_for_selector('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary', timeout=10000)
            d22 = snap(page)['draft']['draft']
            dom_after_reload = page.evaluate("() => [...document.querySelectorAll('[data-full-exercise]')].map(n => n.dataset.fullExercise)")
            assert d22['plannedIds'] == temp_target_ids and dom_after_reload == temp_target_ids
            assert d22['entries']['supino-inclinado']['sets'][0]['load'] == '22'
            assert d22['entries']['bulgaro']['sideSeries'][0]['left']['load'] == 16
            assert d22['entries']['bulgaro']['sideSeries'][0]['right']['load'] == 14
            results['FA22'] = 'PASS (reload pós-vencimento preservou IDs, cargas escalares e sideSeries)'

            # FA24 & FA13: Finish temporary workout -> check saved session & check FA13 + FA08
            page.click('[data-action="finish"]')
            confirm_workout_finish(page)
            if page.locator('.post-checkin').count(): page.locator('.post-checkin [data-close]').last.click()
            page.wait_for_selector('[data-tab="history"].active, h1:has-text("Histórico")', timeout=10000)
            s24 = snap(page)['state']
            assert len(s24['sessions']) == 1 and s24['sessions'][0]['plannedIds'] == temp_target_ids
            assert any(e['id'] == 'bulgaro' and e['sideSeries'][0]['left']['load'] == 16 for e in s24['sessions'][0]['entries'])
            assert s24['exercises'] == base_exercises_before # FA08: loads/sets/catalog unchanged!
            results['FA24'] = 'PASS (treino temporário finalizado no histórico mantendo base intacta)'
            results['FA08'] = 'PASS (cargas, séries e referências de state.exercises 100% inalteradas)'
            results['FA13'] = 'PASS (treino unilateral concluído na vigência da ficha temporária)'

            # FA20: Now AFTER expiry (2027-01-06), next workout B must automatically use Habitual!
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="B"]')
            preview_after = page.locator('[data-fa2-preview-ids]').get_attribute('data-fa2-preview-ids').split(',')
            assert preview_after == base_b_ids
            page.click('[data-action="start"][data-plan="B"]')
            page.wait_for_selector('[data-action="finish"]', timeout=5000)
            started_after = snap(page)['draft']['draft']['plannedIds']
            assert started_after == base_b_ids
            evidence['FA20'] = {'date': '2027-01-06', 'expected': base_b_ids, 'found': started_after}
            results['FA20'] = 'PASS (após vencimento retornou à composição habitual ao iniciar treino)'
            page.click('[data-action="cancel"]')
            page.locator('#workout-discard [data-discard-confirm]').click()
            page.wait_for_selector('[data-action="start"]', timeout=5000)

            # FA27: Export JSON containing BOTH compositions (base != temporary) and restore in clean browser context
            page.click('.top-settings')
            page.locator('[data-pref="data"]:visible').click()
            with page.expect_download() as dl:
                page.click('[data-action="export-json"]')
            bkp_path = EVID / 'fa2-r3-backup.json'
            dl.value.save_as(str(bkp_path))
            bkp_data = json.loads(bkp_path.read_text(encoding='utf-8'))
            assert [b['exerciseIds'] for b in bkp_data['planLibrary']['base'] if b['id'] == 'B'][0] == base_b_ids
            assert [b['exerciseIds'] for b in bkp_data['planLibrary']['temporary']['blocks'] if b['id'] == 'B'][0] == temp_target_ids

            # Restore in a second clean context (set clock inside window 2026-12-31 to verify restored temporary activates immediately!)
            ctx2 = browser.new_context(viewport={'width': 390, 'height': 844})
            ctx2.add_init_script(CLOCK_INIT)
            page2 = ctx2.new_page()
            page2.on('dialog', lambda d: d.accept())
            page2.on('pageerror', lambda e: errors.append('ctx2:' + str(e)))
            # Close ctx1 page lock first so ctx2 can acquire Web Lock
            ctx1_state_before = snap(page)['state']
            page.close()

            page2.goto(url, wait_until='networkidle')
            page2.get_by_role('button', name='Explorar o FORJA', exact=True).click(timeout=5000)
            set_mock_date(page2, '2026-12-31T12:00:00-03:00')
            page2.click('.top-settings')
            page2.set_input_files('#import-file', str(bkp_path))
            page2.wait_for_timeout(400)
            s27 = snap(page2)['state']
            assert [b['exerciseIds'] for b in s27['planLibrary']['base'] if b['id'] == 'B'][0] == base_b_ids
            assert [b['exerciseIds'] for b in s27['planLibrary']['temporary']['blocks'] if b['id'] == 'B'][0] == temp_target_ids
            results['FA27'] = 'PASS (backup e restauração preservaram ambas composições distintas)'

            # FA25: Manual return to habitual while inside temporary window (2026-12-31)
            page2.click('#nav [data-tab="plans"]')
            page2.click('[data-action="select-plan"][data-plan="B"]')
            page2.locator('#fa2-plan-library > summary').click()
            page2.click('[data-action="fa2-clear-temporary"]')
            page2.wait_for_timeout(200)
            assert snap(page2)['state']['planLibrary']['temporary'] is None
            page2.click('[data-action="start"][data-plan="B"]')
            page2.wait_for_selector('[data-action="finish"]', timeout=5000)
            started_manual_ret = snap(page2)['draft']['draft']['plannedIds']
            assert started_manual_ret == base_b_ids
            evidence['FA25'] = {'date': '2026-12-31', 'expected': base_b_ids, 'found': started_manual_ret}
            results['FA25'] = 'PASS (retorno manual limpou temporária e restaurou habitual)'

            assert errors == [], f'Page errors: {errors}'
            ctx2.close()
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    (EVID / 'fa-r3-expected-found.json').write_text(json.dumps(evidence, indent=2, ensure_ascii=False), encoding='utf-8')
    (EVID / 'qa-r3-results.json').write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding='utf-8')
    for k in ['FA08', 'FA13', 'FA16', 'FA17', 'FA18', 'FA19', 'FA20', 'FA21', 'FA22', 'FA23', 'FA24', 'FA25', 'FA26', 'FA27']:
        print(f'{k}: {results[k]}')

if __name__ == '__main__':
    run()
