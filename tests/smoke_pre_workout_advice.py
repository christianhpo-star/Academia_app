"""Smoke test for pre-workout suggestions toggle (OFF default + ON popup + Pular + distinct modal)."""
import json
import os
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        exe = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        browser = p.chromium.launch(headless=True, executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR', is_mobile=True, has_touch=True, service_workers='block')
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())

        page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='load')
        page.locator('#screen h1').wait_for()

        # 1. Default OFF (opt-in): starting a workout does NOT pop a blocking .pwa-backdrop
        page.locator('#nav [data-tab="plans"]').click()
        page.locator('[data-action="start"]').first.click()
        page.locator('[data-action="cancel"]').wait_for()
        assert page.locator('.pwa-backdrop').count() == 0, 'Pre-workout modal must NOT block when OFF by default'

        # 2. Verify Quick-Add modal uses distinct data-modal="quick-add" (not pre-workout-advice)
        adjust = page.locator('details[data-workout-fold="adjust"]')
        if adjust.count() and not adjust.evaluate('el => el.open'):
            adjust.locator(':scope > summary').click()
        page.locator('[data-action="quick-add-open"]').click()
        qa = page.locator('.pwa-backdrop[data-modal="quick-add"]')
        assert qa.count() == 1 and qa.is_visible(), 'Quick-Add modal must have data-modal="quick-add"'
        assert page.locator('.pwa-backdrop[data-modal="pre-workout-advice"]').count() == 0
        qa.locator('[data-action="quick-add-close"]').click()
        assert page.locator('.pwa-backdrop').count() == 0

        cancel = page.locator('[data-action="cancel"]')
        modal = page.locator('#workout-discard')
        draft = page.evaluate("localStorage.getItem('forja.academia.draft.v1')")
        assert draft
        for width in (320, 390, 430):
            page.set_viewport_size({'width': width, 'height': 750})
            for theme in ('claro', 'escuro'):
                page.locator('.top-theme').click()
                status = page.locator('#theme-status')
                assert status.inner_text().lower() == f'tema {theme} ativado'
                assert status.evaluate('''e => {
                    const r=e.getBoundingClientRect();
                    return r.top >= document.querySelector('.brandcopy strong').getBoundingClientRect().bottom-1
                        && r.right <= document.querySelector('.top-theme').getBoundingClientRect().left;
                }''')
                cancel.click()
                assert modal.is_visible() and modal.locator('.primary').evaluate('e=>e===document.activeElement')
                assert modal.evaluate('e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth')
                assert modal.get_by_role('button', name='Descartar', exact=True).bounding_box()['height'] >= 44
                if theme == 'claro':
                    page.keyboard.press('Escape')
                else:
                    modal.get_by_role('button', name='Continuar treino').click()
                modal.wait_for(state='detached')
                assert page.evaluate("localStorage.getItem('forja.academia.draft.v1')") == draft
                cancel.click()
                modal.evaluate("el=>el.dispatchEvent(new Event('cancel',{cancelable:true}))")
                modal.wait_for(state='detached', timeout=2000)
                assert page.evaluate("localStorage.getItem('forja.academia.draft.v1')") == draft
        page.set_viewport_size({'width': 390, 'height': 844})
        cancel.click()
        page.locator('#workout-discard [data-discard-confirm]').click()
        page.locator('#nav [data-tab="plans"]').wait_for()

        # 3. Enable in Ajustes -> Perfil e objetivos (dark theme + light theme toggle safe)
        page.locator('.top-settings').click()
        page.locator('[data-pref="goal"]:visible').click()
        toggle = page.locator('#pre-workout-advice-toggle')
        assert toggle.is_visible()
        assert not toggle.is_checked()
        toggle.check()
        assert page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1')).settings.preWorkoutAdvice") is True

        # 4. Seed enough history so balanceReport() produces real alerts/recommendations, reload & start workout
        page.evaluate("""() => {
          const st = JSON.parse(localStorage.getItem('forja.academia.v1'));
          const today = new Date();
          const day = (n) => {
            const d = new Date(today.getTime() - n * 86400000);
            return d.toISOString().slice(0, 10);
          };
          st.sessions = [1, 4, 8, 12].map((n, idx) => ({
            id: 'pre-advice-' + idx,
            day: day(n),
            timestamp: day(n) + 'T12:00:00Z',
            planId: 'B',
            entries: ['supino-halteres', 'voador'].map(eid => ({
              id: eid,
              sets: [{ load: 45, reps: 10, rir: 2, warmup: false }, { load: 45, reps: 10, rir: 2, warmup: false }, { load: 45, reps: 10, rir: 2, warmup: false }]
            }))
          }));
          localStorage.setItem('forja.academia.v1', JSON.stringify(st));
        }""")
        page.reload(wait_until='load')
        page.locator('#screen h1').wait_for()
        page.locator('#nav [data-tab="plans"]').click()
        page.locator('[data-action="start"]').first.click()

        pre = page.locator('.pwa-backdrop[data-modal="pre-workout-advice"]')
        pre.wait_for(timeout=8000)
        assert pre.is_visible(), 'Pre-workout modal must open when enabled and suggestions exist'
        assert page.locator('.pwa-backdrop[data-modal="quick-add"]').count() == 0

        # Click "Pular" and verify workout continues smoothly
        pre.get_by_role('button', name='Pular').click()
        assert page.locator('.pwa-backdrop').count() == 0, 'Modal must close after Pular'
        assert page.locator('[data-action="cancel"]').is_visible(), 'Workout must remain active after Pular'

        assert not errors, errors
        browser.close()
        print('PASS smoke_pre_workout_advice: OFF default, distinct modals, ON popup, Pular, continuity')
finally:
    server.shutdown()
    server.server_close()
