"""Browser smoke: CP4 consultive assistant + HC3 reconciliation across 320/390/430px."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import json
import time
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
srv = ThreadingHTTPServer(('127.0.0.1', 0), handler)
Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/'

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(320, 800), (390, 844), (430, 932)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page.goto(url, wait_until='networkidle')

        # Seed a pending HC3 session in isolated candidate key without touching forja_state
        now_ms = int(time.time() * 1000)
        hc3_archive = {
            'version': 1,
            'items': [{
                'origin': 'com.sec.android.app.shealth',
                'recordId': 'hc-smoke-1',
                'kind': 'strength',
                'sourceType': 'STRENGTH_TRAINING',
                'status': 'live',
                'start': now_ms - 3600000,
                'end': now_ms - 60000,
                'modifiedAt': now_ms,
                'readAt': now_ms,
                'startOffset': -180,
                'endOffset': -180
            }],
            'review': {'links': [], 'ignored': []}
        }
        page.evaluate(f"localStorage.setItem('forja_hc3_sessions_v1', {json.dumps(json.dumps(hc3_archive))})")
        page.reload(wait_until='networkidle')
        # A persisted archive alone is not permission to disclose health data.
        assert page.locator('.cp4-hc3-card').count() == 0, f'Unconsented HC3 card at {width}px'
        assert page.locator('[data-hc3-private]').count() == 0
        assert page.evaluate("JSON.parse(localStorage.getItem('forja_hc3_sessions_v1'))") == hc3_archive
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'Overflow on Home at {width}px'

        # Navigate to Treinos and exercise CP4 assistant
        page.locator('[data-tab="plans"]').click()
        assistant = page.locator('#cp4-assistant')
        assert assistant.is_visible()
        assistant.locator('summary').click()
        assert assistant.evaluate('el => el.open')
        assistant.locator('[data-cp4-field="goal"]').select_option('strength')
        # Changing a goal alone cannot confirm the required context.
        assert assistant.locator('.cp4-dose, .cp4-tag--ev, .cp4-tag--heu').count() == 0
        assert page.evaluate("""() => ForjaConsultivePrescription.prescribe(
            ForjaConsultiveUI.buildInput({exercises: []}), null, null, []
        ).status""") == 'context_pending'
        assistant.locator('[data-cp4-action="compare-ex"]').first.click()
        assistant.locator('[data-cp4-action="preserve-plan"]').click()
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'Overflow on Treinos at {width}px'
        # Separate rendering fixture after the real flow. Keep the real CP3
        # gates and restore the adapter immediately, even on render failure.
        page.evaluate("""() => {
            const cp = ForjaConsultivePrescription, original = cp.prescribe;
            try {
                cp.prescribe = (input, ...args) => original({...input, contextConfirmed:true}, ...args);
                const host = document.createElement('div');
                host.id = 'confirmed-fixture';
                host.innerHTML = ForjaConsultiveUI.renderPlansAssistant(
                    {exercises:[], sessions:[]}, {id:'A', title:'A'});
                host.querySelector('details').open = true;
                document.body.replaceChildren(host);
            } finally { cp.prescribe = original; }
        }""")
        confirmed = page.locator('#confirmed-fixture')
        assert confirmed.locator('.cp4-tag--ev').is_visible()
        assert confirmed.locator('.cp4-tag--heu').is_visible()
        assert not errors, errors
        page.close()
    browser.close()
srv.shutdown()
print('PASS CP4 mobile: HC3 privacy fallback, adaptive assistant, pending context, compare, preserve, 320/390/430px')
