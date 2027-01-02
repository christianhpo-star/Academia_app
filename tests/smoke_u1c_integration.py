import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROMIUM = os.environ.get('CHROMIUM_PATH')

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, format, *args):
        pass

class LabServer(http.server.ThreadingHTTPServer):
    request_queue_size = 128

with LabServer(('127.0.0.1', 0), QuietHandler) as httpd:
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    url = f'http://127.0.0.1:{port}/index.html'

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROMIUM)
        context = browser.new_context(viewport={'width': 390, 'height': 844})

        # 1. Web Lock conflict between two pages on the same secure origin
        page1 = context.new_page()
        errors1 = []
        page1.on('pageerror', lambda e: errors1.append(str(e)))
        page1.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page1.goto(url, wait_until='networkidle')
        page1.wait_for_selector('.home-day-heading h1', timeout=10000)

        page2 = context.new_page()
        page2.goto(url, wait_until='networkidle')
        page2.wait_for_selector('section[role="alert"] h1', timeout=10000)
        alert_text = page2.locator('section[role="alert"] h1').inner_text()
        assert 'Outra janela do FORJA' in alert_text, f'Expected lock conflict, got: {alert_text}'
        print('PASS: Web Lock conflict (forja-primary-writer-v1) blocked second tab')
        page2.close()

        # 2. Verify v2 state/draft + unilateral-storage + unilateral-workout-ui are wired in real shell
        wired = page1.evaluate("""() => ({
          hasBootstrap: Boolean(window.ForjaUnilateralBootstrap),
          hasStorage: Boolean(window.ForjaUnilateralStorage),
          hasEditor: Boolean(window.ForjaUnilateralEditor),
          hasWorkoutUI: Boolean(window.ForjaUnilateralWorkoutUI),
          hasLocks: Boolean(navigator.locks)
        })""")
        assert all(wired.values()), f'Missing wired globals: {wired}'
        print('PASS: All unilateral modules and Web Locks wired in real app shell')

        assert errors1 == [], f'Page errors: {errors1}'
        browser.close()
