import http.server
import os
import pathlib
import socketserver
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

# Serve concurrent asset requests without a single-connection bottleneck.
class LabServer(http.server.ThreadingHTTPServer):
    request_queue_size = 128

with LabServer(('127.0.0.1', 0), QuietHandler) as httpd:
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/index.html'

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROMIUM)
        context = browser.new_context(viewport={'width': 390, 'height': 844})

        page1 = context.new_page()
        errors1 = []
        page1.on('pageerror', lambda e: errors1.append(str(e)))
        import hashlib
        from urllib.parse import urlsplit
        assets = {'nutrition-plan-contract.js', 'nutrition-presets.js',
                  'unilateral-workout-ui.js', 'weekly-planner.js', 'app.js'}
        def trace(page, label):
            responses = []
            page.on('requestfailed', lambda req: print(label, 'FAILED', urlsplit(req.url).path, req.failure))
            page.on('response', lambda res: responses.append(res) if res.request.resource_type == 'script' else None)
            def verify():
                seen = set()
                for res in responses:
                    name = pathlib.Path(urlsplit(res.url).path).name
                    if name not in assets:
                        continue
                    data = res.body()
                    print(label, name, res.status, len(data), hashlib.sha256(data).hexdigest(), 'SW', res.from_service_worker)
                    assert res.ok and data == (ROOT / name).read_bytes(), name
                    seen.add(name)
                assert seen == assets, assets - seen
                assert page.evaluate("typeof window.ForjaMealPlanContract?.parseLocalPlan === 'function'")
            return verify
        verify1 = trace(page1, 'first')
        page1.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page1.goto(url, wait_until='networkidle')
        page1.wait_for_timeout(1000)

        verify1()
        globals_ok = page1.evaluate("""() => ({
          boot: Boolean(window.ForjaUnilateralBootstrap),
          storage: Boolean(window.ForjaUnilateralStorage),
          editor: Boolean(window.ForjaUnilateralEditor),
          workoutUI: Boolean(window.ForjaUnilateralWorkoutUI),
          weeklyPlanner: Boolean(window.ForjaWeeklyPlanner),
          locks: Boolean(navigator.locks)
        })""")
        assert all(globals_ok.values()), f'Missing globals: {globals_ok}'
        print('PASS globals:', globals_ok)

        # U10: Web Lock conflict on second tab
        page2 = context.new_page()
        page2.on('pageerror', lambda e: errors1.append(str(e)))
        verify2 = trace(page2, 'second')
        page2.goto(url, wait_until='networkidle')
        page2.wait_for_selector('section[role="alert"] h1', timeout=10000)
        alert_h1 = page2.locator('section[role="alert"] h1').inner_text()
        assert 'Outra janela do FORJA' in alert_h1, f'Expected lock conflict, got: {alert_h1}'
        print('PASS U10: Web Lock conflict blocked second tab')
        verify2()
        page2.close()

        # Captures at 320, 390, 430 px + horizontal overflow check
        for w in (320, 390, 430):
            page1.set_viewport_size({'width': w, 'height': 844})
            page1.wait_for_timeout(200)
            overflow = page1.evaluate('() => document.documentElement.scrollWidth > window.innerWidth')
            assert not overflow, f'Horizontal overflow at {w}px'
            page1.screenshot(path=str(EVID / f'app-{w}px.png'), full_page=False)
            print(f'PASS viewport {w}px (no horizontal overflow)')

        assert errors1 == [], f'Page errors: {errors1}'
        browser.close()
