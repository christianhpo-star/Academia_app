import http.server
import os
import pathlib
import sys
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

def capture_before():
    httpd = LabServer(('127.0.0.1', 0), QuietHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROMIUM)
            pg = b.new_page(viewport={'width': 390, 'height': 844})
            pg.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html', wait_until='networkidle')
            pg.click('#nav [data-tab="plans"]')
            pg.click('button:has-text("Catálogo")')
            pg.wait_for_selector('#catalog-search', timeout=5000)
            for name, w, ht in [('320px', 320, 844), ('390px', 390, 844), ('430px', 430, 844), ('desktop', 1280, 800)]:
                pg.set_viewport_size({'width': w, 'height': ht})
                pg.wait_for_timeout(120)
                pg.screenshot(path=str(EVID / f'catalog-before-{name}.png'))
            b.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

def run_qa():
    httpd = LabServer(('127.0.0.1', 0), QuietHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errors = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROMIUM)
            pg = b.new_page(viewport={'width': 390, 'height': 844})
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('dialog', lambda d: d.accept())
            pg.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html', wait_until='networkidle')
            pg.click('#nav [data-tab="plans"]')
            pg.click('button:has-text("Catálogo")')
            pg.wait_for_selector('#catalog-search', timeout=5000)

            # Capture after-before-filter responsive screenshots (320, 390, 430, desktop)
            for name, w, ht in [('320px', 320, 844), ('390px', 390, 844), ('430px', 430, 844), ('desktop', 1280, 800)]:
                pg.set_viewport_size({'width': w, 'height': ht})
                pg.wait_for_timeout(120)
                assert not pg.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), f'Overflow at {name}'
                pg.screenshot(path=str(EVID / f'catalog-after-{name}.png'))
            pg.set_viewport_size({'width': 390, 'height': 844})
            print('PASS responsive catalog 320/390/430/desktop (no overflow)')

            # BI1: Colloquial & synonym search
            for q in ['ombro', 'deltoide posterior', 'parte de trás da coxa', 'graviton', 'abdutora', 'panturrilha sentado', 'lombar']:
                pg.fill('#catalog-search', q)
                pg.wait_for_timeout(100)
                cnt = pg.locator('[data-catalog-item]').count()
                assert cnt > 0, f'No results for {q}'
            print('PASS BI1 colloquial & synonym searches in live UI')

            # BI2: Open silhouette drawer, select region, combine with text, capture screenshot
            pg.fill('#catalog-search', '')
            pg.click('[data-action="catalog-body-toggle"]')
            pg.wait_for_selector('.catalog-body-drawer svg.muscle-body-svg', timeout=5000)
            pg.locator('.catalog-body-drawer [data-action="muscle-region"][data-muscle="chest"] path').first.click()
            pg.wait_for_timeout(150)
            assert pg.locator('[data-action="catalog-clear-filters"]').count() >= 1
            assert pg.locator('[data-catalog-item]').count() >= 2
            pg.screenshot(path=str(EVID / 'catalog-silhouette-390px.png'))

            pg.fill('#catalog-search', 'supino')
            pg.wait_for_timeout(100)
            assert pg.locator('[data-catalog-item]').count() >= 2
            pg.click('[data-action="catalog-clear-filters"]')
            pg.wait_for_timeout(100)
            assert pg.locator('#catalog-search').input_value() == ''
            print('PASS BI2 silhouette selection + combined text filter + clear')

            # BI2/BI4: Jump from Evolucao -> Treinos muscle map to Catalog
            pg.click('#nav [data-tab="progress"]')
            pg.click('button:has-text("Treinos")')
            pg.wait_for_selector('.muscle-map-card svg [data-action="muscle-region"]', timeout=5000)
            pg.locator('.muscle-map-card svg [data-action="muscle-region"][data-muscle="chest"] path').first.click()
            pg.wait_for_selector('[data-action="muscle-open-catalog"]', timeout=5000)
            pg.click('[data-action="muscle-open-catalog"]')
            pg.wait_for_selector('#catalog-search', timeout=5000)
            assert pg.locator('[data-action="catalog-clear-filters"]').count() >= 1
            print('PASS BI4 jump from Evolucao muscle map to Catalog')

            # BI4: Free workout uses unified search
            pg.click('#nav [data-tab="plans"]')
            pg.click('[data-action="free-start"]')
            pg.wait_for_selector('[data-free-search]', timeout=5000)
            pg.fill('[data-free-search]', 'parte de trás da coxa')
            pg.wait_for_timeout(150)
            assert pg.locator('[data-action="free-add"]').count() > 0
            print('PASS BI4 free workout unified colloquial search')

            assert errors == [], f'Page errors: {errors}'
            b.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

if __name__ == '__main__':
    if '--before' in sys.argv:
        capture_before()
    else:
        run_qa()
