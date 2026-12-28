"""Lote 6.3 Edge E2E smoke: verifies DOM auth gate on delayed auth,
expired session with storage quota failure (isolationBlocked), safe retry,
and normal unlock once auth resolves."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

FAKE_ADAPTER_JS = """
window.__forjaAuthCb = null;
window.ForjaFirebaseAdapter = {
  onAuthChanged(cb) { window.__forjaAuthCb = cb; },
  async signInGoogle() { return { ok: false }; },
  async signInEmail() { return { ok: false }; },
  async signUpEmail() { return { ok: false }; },
  async ensureProfile() {},
  async readState() { return null; },
  async writeState() {},
  async signOut() {}
};
"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    url = f'http://127.0.0.1:{server.server_port}/'
    errors = []

    # Prepare valid seed state belonging to u-A with a distinctive session note
    seed_page = browser.new_page()
    seed_page.route('**/firebase-config.js*', lambda r: r.fulfill(content_type='application/javascript', body=FAKE_ADAPTER_JS))
    seed_page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
    seed_page.goto(url)
    seed_page.wait_for_selector('#screen h1')
    seed_page.locator('#nav [data-tab="plans"]').click()
    seed_page.locator('[data-action="model-open"]').click()
    seed_page.locator('[data-cmd="new"]').click()
    seed_page.locator('[data-name]').fill('Ficha Privada A')
    seed_page.locator('[data-block-name]').fill('Treino A')
    seed_page.locator('.model-results button').first.click()
    seed_page.locator('[data-cmd="save"]').click()
    seed_state = seed_page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")
    seed_page.close()
    seed_state['sessions'].append({
        'id': 'secret-session-A',
        'planId': 'A',
        'day': '2026-12-27',
        'timestamp': '2026-12-27T12:00:00Z',
        'notes': 'Segredo Exclusivo A',
        'entries': []
    })

    # Scenario 1 & 2: Delayed auth -> expired session with quota error -> retryIsolation
    downloads = []
    page = browser.new_page(viewport={'width': 390, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    page.route('**/firebase-config.js*', lambda r: r.fulfill(content_type='application/javascript', body=FAKE_ADAPTER_JS))
    page.add_init_script(f"""
        if (window === top) {{
            localStorage.setItem('forja.first-access.v1', 'done');
            localStorage.setItem('forja.cloud.owner.v1', 'u-A');
            localStorage.setItem('forja.academia.v1', {json.dumps(json.dumps(seed_state))});
            window.__failAccountCache = true;
            const origSet = Storage.prototype.setItem;
            Storage.prototype.setItem = function(k, v) {{
                if (window.__failAccountCache && String(k).startsWith('forja.cloud.account-state.v1.u-A')) {{
                    throw new DOMException('Quota', 'QuotaExceededError');
                }}
                return origSet.call(this, k, v);
            }};
        }}
    """)
    page.goto(url)
    page.locator('[data-auth-gate="pending"]').wait_for()
    body_pending = page.locator('#screen').inner_text()
    assert 'Confirmando sua conta' in body_pending
    assert 'Segredo Exclusivo A' not in body_pending
    assert 'Ficha Privada A' not in body_pending
    assert page.locator('[data-action="recovery-export-state"]').count() == 0
    assert len(downloads) == 0

    # Emit null (expired session) while quota fails -> blocked screen must appear
    page.evaluate("window.__forjaAuthCb(null)")
    page.locator('[data-auth-gate="blocked"]').wait_for()
    body_blocked = page.locator('#screen').inner_text()
    assert 'Não foi possível isolar' in body_blocked
    assert 'Segredo Exclusivo A' not in body_blocked
    assert 'Ficha Privada A' not in body_blocked
    assert page.locator('[data-action="recovery-export-state"]').count() == 0
    assert len(downloads) == 0

    # Free storage and click retry -> isolates A cleanly and unblocks UI
    page.evaluate("window.__failAccountCache = false;")
    page.locator('[data-action="cloud-retry-isolation"]').click()
    page.wait_for_function("document.querySelector('[data-auth-gate]') === null")
    assert page.evaluate("localStorage.getItem('forja.cloud.owner.v1')") is None
    cached_a = page.evaluate("JSON.parse(localStorage.getItem('forja.cloud.account-state.v1.u-A'))")
    assert any(s['id'] == 'secret-session-A' for s in cached_a['sessions'])
    assert len(downloads) == 0
    page.close()

    # Scenario 3: Lote 6.5 — Complete per-UID pending health isolation in real Edge DOM & storage:
    #   1. Account A defers import.
    #   2. Visitor (logout) cannot see pending health button/records.
    #   3. Account B cannot see or import A's pending health records (and B's cache stays clean).
    #   4. Account A returns and sees its pending health records.
    #   5. Account switch while modal is open invalidates/closes the modal without importing into B.
    #   6. Account A imports once without duplication.
    #   7. Legacy global key (forja.cloud.pending-health.v1) stays untouched and never auto-imported.
    #   8. Zero health fields ever sent to cloud writeState().
    page2 = browser.new_page(viewport={'width': 390, 'height': 800})
    page2.on('pageerror', lambda e: errors.append(str(e)))
    page2.route('**/firebase-config.js*', lambda r: r.fulfill(content_type='application/javascript', body=FAKE_ADAPTER_JS))
    pending_health_a = {
        'ownerUid': 'u-A',
        'healthReadings': [{'id': 'hc-pending-A', 'date': '2026-12-26', 'sleepMinutes': 420}]
    }
    legacy_pending = {
        'healthReadings': [{'id': 'hc-legacy-unowned', 'date': '2026-12-20', 'sleepMinutes': 360}]
    }
    page2.add_init_script(f"""
        if (window === top) {{
            window.__cloudWrites = [];
            localStorage.setItem('forja.first-access.v1', 'done');
            localStorage.setItem('forja.cloud.owner.v1', 'u-A');
            localStorage.setItem('forja.academia.v1', {json.dumps(json.dumps(seed_state))});
            localStorage.setItem('forja.cloud.pending-health.v1', {json.dumps(json.dumps(legacy_pending))});
            localStorage.setItem('forja.cloud.pending-health.v2.u-A', {json.dumps(json.dumps(pending_health_a))});
        }}
    """)
    page2.goto(url)
    page2.locator('[data-auth-gate="pending"]').wait_for()
    page2.evaluate("""() => {
        const origWrite = window.ForjaFirebaseAdapter.writeState;
        window.ForjaFirebaseAdapter.writeState = async (uid, doc) => {
            window.__cloudWrites.push({ uid, payload: JSON.parse(doc.payloadJson) });
            return origWrite.call(window.ForjaFirebaseAdapter, uid, doc);
        };
        window.__forjaAuthCb({ uid: 'u-A', email: 'a@example.com' });
    }""")
    page2.wait_for_function("document.querySelector('[data-auth-gate]') === null")
    page2.locator('.home-day-heading').wait_for()
    page2.locator('.top-settings').click()
    page2.locator('[data-pref="cloud"]:visible').click()

    # 1. Account A opens modal and defers
    page2.locator('[data-action="cloud-health-consent"]').click()
    dlg = page2.locator('.health-consent-dialog')
    dlg.wait_for()
    assert 'somente neste aparelho' in dlg.inner_text()
    assert 'Nenhum dado de saúde é enviado à nuvem' in dlg.inner_text()
    assert '1 leitura(s)' in dlg.inner_text()
    dlg.locator('[data-hc-defer]').click()
    dlg.wait_for(state='detached')
    assert page2.evaluate("localStorage.getItem('forja.cloud.pending-health.v2.u-A') !== null")

    # 2. Logout -> visitor must NOT see cloud-health-consent button or pending health records
    page2.evaluate("window.__forjaAuthCb(null)")
    page2.wait_for_function("localStorage.getItem('forja.cloud.owner.v1') === null")
    assert page2.locator('[data-action="cloud-health-consent"]').count() == 0
    assert 'hc-pending-A' not in (page2.evaluate("localStorage.getItem('forja.academia.v1')") or '')

    # 3. Account B must NOT see cloud-health-consent button or inherit A's pending records
    page2.evaluate("window.__forjaAuthCb({ uid: 'u-B', email: 'b@example.com' })")
    page2.wait_for_function("localStorage.getItem('forja.cloud.owner.v1') === 'u-B'")
    assert page2.locator('[data-action="cloud-health-consent"]').count() == 0
    assert 'hc-pending-A' not in (page2.evaluate("localStorage.getItem('forja.academia.v1')") or '')
    assert 'hc-pending-A' not in (page2.evaluate("localStorage.getItem('forja.cloud.account-state.v1.u-B')") or '')

    # 4. Return to Account A -> sees pending health button again
    page2.evaluate("window.__forjaAuthCb({ uid: 'u-A', email: 'a@example.com' })")
    page2.wait_for_function("localStorage.getItem('forja.cloud.owner.v1') === 'u-A'")
    page2.locator('[data-action="cloud-health-consent"]').wait_for()

    # 5. Open modal as A, then switch to B -> modal MUST auto-close and B's storage stays clean
    page2.locator('[data-action="cloud-health-consent"]').click()
    dlg2 = page2.locator('.health-consent-dialog')
    dlg2.wait_for()
    page2.evaluate("window.__forjaAuthCb({ uid: 'u-B', email: 'b@example.com' })")
    page2.wait_for_function("localStorage.getItem('forja.cloud.owner.v1') === 'u-B'")
    dlg2.wait_for(state='detached')
    assert 'hc-pending-A' not in (page2.evaluate("localStorage.getItem('forja.academia.v1')") or '')
    assert 'hc-pending-A' not in (page2.evaluate("localStorage.getItem('forja.cloud.account-state.v1.u-B')") or '')

    # 6. Return to Account A and import once without duplication
    page2.evaluate("window.__forjaAuthCb({ uid: 'u-A', email: 'a@example.com' })")
    page2.wait_for_function("localStorage.getItem('forja.cloud.owner.v1') === 'u-A'")
    page2.locator('[data-action="cloud-health-consent"]').click()
    dlg3 = page2.locator('.health-consent-dialog')
    dlg3.wait_for()
    dlg3.locator('[data-hc-import]').click()
    dlg3.wait_for(state='detached')
    assert page2.evaluate("localStorage.getItem('forja.cloud.pending-health.v2.u-A')") is None
    assert page2.locator('[data-action="cloud-health-consent"]').count() == 0
    state_a_after = page2.evaluate("JSON.parse(localStorage.getItem('forja.cloud.account-state.v1.u-A'))")
    hc_ids = [r['id'] for r in state_a_after.get('healthReadings', [])]
    assert hc_ids == ['hc-pending-A'], hc_ids

    # 7. Legacy global key MUST remain completely untouched
    legacy_after = page2.evaluate("JSON.parse(localStorage.getItem('forja.cloud.pending-health.v1'))")
    assert legacy_after['healthReadings'][0]['id'] == 'hc-legacy-unowned'

    # 8. Trigger an actual cloud write after importing health records and confirm
    #    zero restricted health fields are ever sent to cloud writeState().
    page2.locator('[data-action="cloud-sync"]').click()
    page2.wait_for_function("window.__cloudWrites.length >= 1")
    cloud_writes = page2.evaluate("window.__cloudWrites")
    assert len(cloud_writes) >= 1, cloud_writes
    for w in cloud_writes:
        for hk in ('healthReadings', 'healthMonthly', 'healthWeightReports'):
            assert hk not in w['payload'], w
    page2.close()

    browser.close()
    server.shutdown()
    assert not errors, errors
    print('PASS auth gate (delayed, expired+quota, no exports, retry, resolved, per-UID health consent isolation)')
