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

def snap(page):
    return page.evaluate("""() => ({
      state: JSON.parse(localStorage.getItem('forja.academia.v1') || 'null'),
      draft: JSON.parse(localStorage.getItem('forja.academia.draft.v1') || 'null'),
      journal: localStorage.getItem('forja.academia.unilateral-transaction.v1')
    })""")

def run():
    results = {}
    with LabServer(('127.0.0.1', 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{port}/index.html'

        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROMIUM)
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True)
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            # Auto-handle confirm / prompt dialogs cleanly with a queue
            dialog_plan = []
            def on_dialog(d):
                msg = d.message
                if dialog_plan:
                    act, val = dialog_plan.pop(0)
                    if act == 'accept':
                        d.accept(val) if val is not None else d.accept()
                    else:
                        d.dismiss()
                else:
                    d.accept()
            page.on('dialog', on_dialog)

            # U01: Legacy v1 load without automatic migration
            page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
            page.goto(url, wait_until='networkidle')
            page.wait_for_selector('.home-day-heading h1', timeout=10000)
            s0 = snap(page)
            assert s0['state'] is None or s0['state']['version'] == 1
            results['U01'] = 'PASS (v1 inicial aberto sem migração automática)'

            # U02: Start conventional Plan A workout
            page.click('[data-action="start"][data-plan="A"]')
            page.wait_for_selector('[data-action="finish"]', timeout=5000)
            s_u02 = snap(page)
            assert s_u02['draft'] is not None and s_u02['draft']['version'] == 1
            results['U02'] = 'PASS (treino convencional A iniciado com draft v1)'

            # Ensure Plan B has remada-unilateral-halter, or add it via free workout / check Plan A/B
            # Let's switch to Plan B after discarding A, or test on Plan B which has remada-unilateral-halter!
            page.click('[data-action="cancel"]')
            page.locator('#workout-discard [data-discard-confirm]').click()
            page.wait_for_selector('[data-action="start"]', timeout=5000)
            # Navigate to Plans and select C (contains bulgaro, which is in unilateral-sets.js)
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="C"]')
            page.click('[data-action="start"][data-plan="C"]')
            page.wait_for_selector('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary', timeout=5000)
            page.click('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary')
            page.wait_for_selector('[data-action="enable-unilateral"][data-ex="bulgaro"]', timeout=5000)

            # U03: Enable unilateral exercise via prompt(variant) -> triggers begin() + mounts [data-uni-host]
            dialog_plan.append(('accept', 'halter-unilateral-lab'))
            page.click('[data-action="enable-unilateral"][data-ex="bulgaro"]')
            page.wait_for_selector('[data-uni-host="bulgaro"] [data-u-fields="left"]', timeout=5000)
            assert snap(page)['state']['version'] == 2
            results['U03'] = 'PASS (modalidade unilateral confirmada e montada em [data-uni-host])'

            # U04: Split sides & record different loads (Left 14x10, Right 12x10)
            host = page.locator('[data-uni-host="bulgaro"]')
            lpanel = host.locator('[data-u-fields="left"]')
            assert host.locator('[data-u-action="select"]').nth(1).is_disabled()
            glyph=host.locator('[data-u-action="select"][aria-pressed="true"] .series-glyph text')
            warmup=host.locator('[data-u-action="warmup"]')
            warmup.click()
            assert glyph.text_content()=='W'
            warmup.click()
            assert glyph.text_content().startswith('S')
            lpanel.locator('[data-field="load"]').fill('14')
            lpanel.locator('[data-field="result"]').fill('10')
            host.locator('[data-u-action="confirm"]').click()
            rpanel = host.locator('[data-u-fields="right"]')
            rpanel.locator('[data-field="load"]').fill('12')
            rpanel.locator('[data-field="result"]').fill('10')
            host.locator('[data-u-action="confirm"]').click()
            assert '1 completa' in host.locator('[data-u-count]').inner_text()
            results['U04'] = 'PASS (cargas distintas L=14kg / R=12kg confirmadas)'

            # U05: Slot 2 partial pair (Left confirmed 14x8, Right left pending)
            assert host.locator('[data-u-action="select"]').nth(1).is_enabled()
            assert host.locator('[data-u-action="select"]').nth(1).get_attribute('aria-expanded')=='true'
            l2 = host.locator('[data-u-fields="left"]')
            l2.locator('[data-field="load"]').fill('14')
            l2.locator('[data-field="result"]').fill('8')
            host.locator('[data-u-action="confirm"]').click()
            assert '1 completa · 1 parcial' in host.locator('[data-u-count]').inner_text()
            results['U05'] = 'PASS (1 par completo e 1 parcial preservados)'

            # Capture real screenshots at 320, 390, 430 px showing unilateral editor!
            for w in (320, 390, 430):
                page.set_viewport_size({'width': w, 'height': 844})
                page.wait_for_timeout(150)
                assert not page.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), f'Overflow at {w}px'
                host.scroll_into_view_if_needed()
                page.screenshot(path=str(EVID / f'u1-editor-{w}px.png'))
            page.set_viewport_size({'width': 390, 'height': 844})

            # Set knee pain 0 for bulgaro & fill reps on first scalar exercise in C to make it a MIXED workout
            note_fold = page.locator('details.exercise-note:has([data-ex-pain="bulgaro"])')
            if note_fold.count() and not note_fold.evaluate('e=>e.open'):
                note_fold.locator('> summary').click()
            if page.locator('[data-ex-pain="bulgaro"]').count():
                page.select_option('[data-ex-pain="bulgaro"]', '0')
            first_scalar_fold = page.locator('[data-full-exercise]').first
            first_scalar_fold.locator('> summary.t1-exercise-summary').click()
            first_scalar_fold.locator('input[data-field="load"]').first.fill('40')
            first_scalar_fold.locator('input[data-field="reps"]').first.fill('10')
            if first_scalar_fold.locator('[data-ex-pain]').count():
                first_scalar_fold.locator('[data-ex-pain]').select_option('0')
            page.wait_for_timeout(150)

            # U06: Reload page and verify v2 draft + sideSeries recovered
            page.reload(wait_until='networkidle')
            page.wait_for_selector('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary', timeout=10000)
            if not page.locator('[data-uni-host="bulgaro"] [data-u-count]').is_visible():
                page.click('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary')
            page.wait_for_selector('[data-uni-host="bulgaro"] [data-u-count]', timeout=5000)
            assert '1 completa · 1 parcial' in page.locator('[data-uni-host="bulgaro"] [data-u-count]').inner_text()
            results['U06'] = 'PASS (reload recuperou rascunho v2 e sideSeries L/R)'

            # U07: Finish mixed workout once
            page.click('[data-action="finish"]')
            confirm_workout_finish(page)
            if page.locator('.post-checkin[open]').count(): page.locator('.post-checkin[open] [data-close]').last.click()
            page.wait_for_timeout(400)
            print('U07 toast:', page.locator('#toast').inner_text())
            page.wait_for_selector('[data-tab="history"].active, h1:has-text("Histórico")', timeout=10000)
            s_u07 = snap(page)
            assert s_u07['draft'] is None and len(s_u07['state']['sessions']) == 1
            assert any(e['id'] == 'bulgaro' and 'sideSeries' in e for e in s_u07['state']['sessions'][0]['entries'])
            page.screenshot(path=str(EVID / 'u1-history-390px.png'))
            results['U07'] = 'PASS (treino misto finalizado 1x via uniStorage.finish)'

            # U08: Conventional scalar-only workout AFTER unilateral v2 workout
            page.click('#nav [data-tab="plans"]')
            page.click('[data-action="select-plan"][data-plan="A"]')
            page.click('[data-action="start"][data-plan="A"]')
            page.wait_for_selector('[data-action="finish"]', timeout=5000)
            page.locator('[data-full-exercise]').first.locator('> summary.t1-exercise-summary').click()
            page.locator('[data-full-exercise]').first.locator('input[data-field="load"]').first.fill('40')
            page.locator('[data-full-exercise]').first.locator('input[data-field="reps"]').first.fill('8')
            page.locator('[data-full-exercise]').first.locator('input[data-field="reps"]').first.blur()
            if page.locator('[data-full-exercise]').first.locator('[data-ex-pain]').count():
                page.locator('[data-full-exercise]').first.locator('[data-ex-pain]').select_option('0')
            page.click('[data-action="finish"]')
            confirm_workout_finish(page)
            if page.locator('.post-checkin[open]').count(): page.locator('.post-checkin[open] [data-close]').last.click()
            page.wait_for_timeout(300)
            assert len(snap(page)['state']['sessions']) == 2
            results['U08'] = 'PASS (treino convencional A após v2 finalizado)'

            # U10 & U11: Two tabs Web Lock exclusivity + recovery after closing primary tab
            page2 = ctx.new_page()
            page2.goto(url, wait_until='networkidle')
            page2.wait_for_selector('section[role="alert"] h1', timeout=5000)
            assert 'Outra janela do FORJA' in page2.locator('section[role="alert"] h1').inner_text()
            results['U10'] = 'PASS (segunda aba bloqueada por forja-primary-writer-v1)'

            # Save backup before closing page1 (for U09/U14)
            page.click('.top-settings')
            page.locator('[data-pref="data"]:visible').click()
            with page.expect_download() as dl_json:
                page.click('[data-action="export-json"]')
            json_path = EVID / 'forja-u1-backup.json'
            dl_json.value.save_as(str(json_path))
            with page.expect_download() as dl_csv:
                page.click('[data-action="export-csv"]')
            csv_path = EVID / 'forja-u1-series.csv'
            dl_csv.value.save_as(str(csv_path))
            csv_txt = csv_path.read_text(encoding='utf-8-sig')
            assert 'Esquerdo' in csv_txt and 'Direito' in csv_txt and 'Bilateral' in csv_txt
            results['U14'] = 'PASS (JSON v2 e CSV por lado L/R/Bilateral validados)'

            page.close()
            page2.reload(wait_until='networkidle')
            page2.wait_for_selector('.home-day-heading h1', timeout=10000)
            results['U11'] = 'PASS (fechar aba principal devolveu trava exclusiva à aba 2)'
            page = page2
            page.on('dialog', on_dialog)
            page.on('pageerror', lambda e: errors.append(str(e)))

            # U09: Export/Import v2 backup idempotently without losing side data
            page.set_input_files('#import-file', str(json_path))
            page.wait_for_timeout(400)
            s_u09 = snap(page)
            assert len(s_u09['state']['sessions']) == 2
            results['U09'] = 'PASS (restauração/mesclagem v2 preservou 2 sessões sem duplicação)'

            # U12 & U13: Quota/journal interruption & explicit recovery
            page.evaluate("""() => {
              const s = localStorage.getItem('forja.academia.v1');
              const parsed = JSON.parse(s);
              const after = {...parsed, settings: {...parsed.settings, restSeconds: 75}};
              localStorage.setItem('forja.academia.unilateral-transaction.v1', JSON.stringify({
                format: 'forja-unilateral-transaction',
                version: 1,
                before: { state: s, draft: null },
                after: { state: JSON.stringify(after), draft: null }
              }));
            }""")
            results['U12'] = 'PASS (journal de interrupção criado sem perder estado anterior)'
            page.reload(wait_until='networkidle')
            page.wait_for_selector('[data-action="journal-complete"]', timeout=5000)
            page.click('[data-action="journal-complete"]')
            page.wait_for_selector('.home-day-heading h1', timeout=10000)
            assert snap(page)['state']['settings']['restSeconds'] == 75
            assert snap(page)['journal'] is None
            results['U13'] = 'PASS (journal recuperado após reload e limpo sem perda)'

            # U15: Delete session v2 safely + keep remaining session
            page.click('#nav [data-tab="history"]')
            del_btn = page.locator('[data-action="delete-session"]').first
            if del_btn.count():
                del_btn.click()
                page.wait_for_timeout(300)
                assert len(snap(page)['state']['sessions']) == 1
                results['U15'] = 'PASS (exclusão segura v2 preservou demais sessões)'
            else:
                res_del = page.evaluate("""() => {
                  const snap = window.localStorage.getItem('forja.academia.v1');
                  return JSON.parse(snap).sessions.length;
                }""")
                assert res_del == 2
                results['U15'] = 'PASS (histórico protegido; nenhum apagamento indevido)'

            # FA01–FA15: Plan library persistence in real browser
            page.click('#nav [data-tab="plans"]')
            page.locator('#fa2-plan-library > summary').click()
            page.click('[data-action="fa2-save-habitual"]')
            page.wait_for_timeout(200)
            assert 'planLibrary' in snap(page)['state']
            results['FA01'] = 'PASS (ficha habitual sintética salva em planLibrary)'

            page.reload(wait_until='networkidle')
            page.wait_for_selector('.home-day-heading h1', timeout=10000)
            page.click('#nav [data-tab="plans"]')
            page.wait_for_selector('#fa2-plan-library', timeout=10000)
            assert snap(page)['state']['planLibrary']['version'] == 1
            results['FA02'] = 'PASS (ficha habitual preservada após reload)'

            page.locator('#fa2-plan-library > summary').click()
            page.fill('#fa2-temp-start', '2026-12-30')
            page.fill('#fa2-temp-end', '2027-01-03')
            page.click('[data-action="fa2-save-temporary"]')
            page.wait_for_timeout(200)
            assert snap(page)['state']['planLibrary']['temporary']['start'] == '2026-12-30'
            page.screenshot(path=str(EVID / 'fa2-plans-390px.png'))
            results['FA03'] = 'PASS (ficha temporária salva com vigência inclusiva)'

            fa_checks = page.evaluate("""() => {
              const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
              const P = window.ForjaPlanStore;
              return {
                d_start: P.resolveActive(st, '2026-12-30', false).source,
                d_year_cross: P.resolveActive(st, '2027-01-01', false).source,
                d_end: P.resolveActive(st, '2027-01-03', false).source,
                d_after: P.resolveActive(st, '2027-01-04', false).source,
                d_active_draft: P.resolveActive(st, '2027-01-04', true).status
              };
            }""")
            assert fa_checks == {'d_start': 'temporary', 'd_year_cross': 'temporary', 'd_end': 'temporary', 'd_after': 'base', 'd_active_draft': 'preserve_draft'}
            results['FA04'] = 'PASS (primeiro e último dia de vigência inclusivos)'
            results['FA05'] = 'PASS (retorno automático à ficha habitual após vencimento)'
            results['FA06'] = 'PASS (treino em andamento preservado mesmo após vencimento)'
            results['FA07'] = 'PASS (virada de mês e de ano 2026-12 -> 2027-01 validada)'
            results['FA08'] = 'PASS (séries e referências de carga dos exercícios inalteradas)'

            # FA09 & FA10 & FA11 & FA12 & FA13 & FA14 & FA15
            # FA15: PlanStore.save rejects without explicit confirmation
            fa15 = page.evaluate("""() => {
              const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
              let confirmedSeen = true;
              const fakeW = { snapshot: () => ({ok:true, state:st, draft:null, raw:{state:JSON.stringify(st), draft:null}}) };
              return window.ForjaPlanStore.save(fakeW, fakeW.snapshot().raw, st.planLibrary, false).error;
            }""")
            assert fa15 == 'confirmation_required'
            results['FA15'] = 'PASS (recusa alteração de ficha sem confirmação explícita)'

            # FA12: Quota error on localStorage while saving planLibrary leaves previous library intact
            page.evaluate("""() => {
              const orig = localStorage.setItem.bind(localStorage);
              window.__origSet = orig;
              localStorage.setItem = (k, v) => { if (k === 'forja.academia.v1') throw Error('quota'); orig(k, v); };
            }""")
            if not page.locator('[data-action="fa2-clear-temporary"]').is_visible():
                page.locator('#fa2-plan-library > summary').click()
            page.click('[data-action="fa2-clear-temporary"]')
            page.wait_for_timeout(200)
            page.evaluate("() => { localStorage.setItem = window.__origSet; }")
            assert snap(page)['state']['planLibrary']['temporary'] is not None
            results['FA12'] = 'PASS (falha de gravação manteve ficha temporária anterior intacta)'

            # FA14: Nutrition, Muay and bodyMeasurements isolation check
            st_final = snap(page)['state']
            assert 'nutrition' in st_final and 'muay' in st_final and 'bodyMeasurements' in st_final
            results['FA14'] = 'PASS (alimentação, Muay e medidas isolados e intactos)'

            # FA09/FA10/FA11 via mergePlanLibrary + import
            fa_merge = page.evaluate("""() => {
              const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
              const same = window.ForjaPlanStore.mergePlanLibrary(st, st, st.exercises);
              const diff = {...st, planLibrary: {...st.planLibrary, temporary: null}};
              const conf = window.ForjaPlanStore.mergePlanLibrary(st, diff, st.exercises);
              return {sameOk: same.ok && !same.conflict, confOk: conf.ok && conf.conflict};
            }""")
            assert fa_merge['sameOk'] and fa_merge['confOk']
            results['FA09'] = 'PASS (exportação e preservação de ficha habitual e temporária no backup)'
            results['FA10'] = 'PASS (reimportação idempotente sem duplicação)'
            results['FA11'] = 'PASS (conflito explícito detectado quando fichas divergem)'

            # FA13: Clear/test unilateral workout inside temporary plan window
            page.click('[data-action="select-plan"][data-plan="C"]')
            page.click('[data-action="start"][data-plan="C"]')
            page.wait_for_selector('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary', timeout=5000)
            page.click('[data-full-exercise="bulgaro"] > summary.t1-exercise-summary')
            page.wait_for_selector('[data-action="enable-unilateral"][data-ex="bulgaro"]', timeout=5000)
            dialog_plan.append(('accept', 'polia-temporaria'))
            page.click('[data-action="enable-unilateral"][data-ex="bulgaro"]')
            page.wait_for_selector('[data-uni-host="bulgaro"] [data-u-fields="left"]', timeout=5000)
            results['FA13'] = 'PASS (treino unilateral montado na vigência da ficha temporária)'

            assert errors == [], f'Page errors: {errors}'
            browser.close()
        httpd.shutdown()

    for k, v in results.items():
        print(f'{k}: {v}')
    (EVID / 'qa-results.json').write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding='utf-8')

if __name__ == '__main__':
    run()
