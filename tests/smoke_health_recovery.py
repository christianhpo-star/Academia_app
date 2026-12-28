import http.server
import json
import os
import pathlib
import shutil
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROMIUM = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, format, *args):
        pass

httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
errors = []

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROMIUM, args=['--no-sandbox']) if CHROMIUM else p.chromium.launch()
        pg = b.new_page(viewport={'width': 390, 'height': 844})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        pg.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html', wait_until='networkidle')

        # Trigger initial state persistence and seed synthetic Health Connect sleep (<6h) and steps (>=12k)
        pg.click('.home-recovery > summary')
        pg.click('[data-action="recovery-energy"][data-value="normal"]')
        pg.wait_for_timeout(120)
        pg.evaluate("""() => {
            const raw = localStorage.getItem('forja.academia.v1');
            const st = JSON.parse(raw);
            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            const day = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate());
            const end = Date.now();
            const start = end - 315 * 60000;
            st.healthReadings = [{
                id: 'hc-sleep-' + day,
                kind: 'sleep',
                date: day,
                source: 'health-connect',
                origin: 'com.sec.android.app.shealth',
                recordId: 'sleep-synth-1',
                start,
                measuredAt: end,
                syncedAt: end,
                stages: { awake: 0, light: 315 * 60000, deep: 0, rem: 0, sleeping: 0, unknown: 0 }
            }];
            st.activitySteps = [{ id: 'steps-' + day, date: day, steps: 13100, source: 'samsung-health-manual' }];
            localStorage.setItem('forja.academia.v1', JSON.stringify(st));
        }""")
        pg.reload(wait_until='networkidle')
        pg.wait_for_selector('.home-recovery', timeout=5000)

        # Open "Por que este treino?" and "Recuperação de hoje"
        pg.click('.home-reason > summary')
        pg.wait_for_selector('[data-health-reason]', timeout=5000)
        reason_text = pg.locator('[data-health-reason]').inner_text()
        assert 'Sono curto registrado' in reason_text and '13100' in reason_text, reason_text

        pg.click('.home-recovery > summary')
        pg.wait_for_selector('[data-health-recovery-note]', timeout=5000)
        rec_text = pg.locator('[data-health-recovery-note]').inner_text()
        assert 'Health Connect' in rec_text, rec_text

        for w in (320, 390):
            pg.set_viewport_size({'width': w, 'height': 844})
            pg.wait_for_timeout(100)
            assert not pg.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), f'Overflow at {w}px'

        pg.click('#nav [data-tab="plans"]')
        pg.wait_for_selector('#cp4-assistant > summary', timeout=5000)
        pg.click('#cp4-assistant > summary')
        pg.wait_for_selector('[data-cp4-health]', timeout=5000)
        cp4_health = pg.locator('[data-cp4-health]').inner_text()
        assert '5h 15min' in cp4_health and 'passos elevados recentes' in cp4_health, cp4_health
        assert not pg.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), 'Overflow in CP4 assistant'

        assert errors == [], f'Page errors: {errors}'
        print('PASS health recovery: sleep + steps signals surfaced in Home reason, recovery checkin and CP4 assistant (320/390px)')
        b.close()
finally:
    httpd.shutdown()
    httpd.server_close()
