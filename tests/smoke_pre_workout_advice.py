"""Smoke test for pre-workout suggestions toggle (OFF by default / opt-in ON)."""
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

        page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='load')
        page.locator('#screen h1').wait_for()

        # 1. Default OFF (opt-in): starting a workout does NOT pop a blocking .pwa-backdrop
        page.locator('#nav [data-tab="plans"]').click()
        page.locator('[data-action="start"]').first.click()
        page.locator('[data-action="cancel"]').wait_for()
        assert page.locator('.pwa-backdrop').count() == 0, 'Pre-workout modal must NOT block when OFF by default'

        # Cancel draft so we can start again with opt-in ON
        page.locator('[data-action="cancel"]').click()
        page.locator('#nav [data-tab="plans"]').wait_for()

        # 2. Enable in Ajustes -> Perfil e objetivos
        page.locator('.top-settings').click()
        page.locator('[data-pref="goal"]:visible').click()
        toggle = page.locator('#pre-workout-advice-toggle')
        assert toggle.is_visible()
        assert not toggle.is_checked()
        toggle.check()
        assert toggle.is_checked()
        saved = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1')).settings.preWorkoutAdvice")
        assert saved is True, f'Expected preWorkoutAdvice=True, got {saved}'

        # 3. Disable cleanly via toggle (no regression)
        toggle.uncheck()
        assert not toggle.is_checked()
        saved_off = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1')).settings.preWorkoutAdvice")
        assert saved_off is False, f'Expected preWorkoutAdvice=False, got {saved_off}'

        assert not errors, errors
        browser.close()
        print('PASS smoke_pre_workout_advice: opt-in OFF default, ON toggle persistence, clean disable')
finally:
    server.shutdown()
    server.server_close()
