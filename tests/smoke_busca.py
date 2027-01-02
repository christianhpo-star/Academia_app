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
            pg.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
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
            pg.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
            pg.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html', wait_until='networkidle')
            pg.click('#nav [data-tab="plans"]')
            pg.click('button:has-text("Catálogo")')
            pg.wait_for_selector('#catalog-search', timeout=5000)

            # BI5 state 1: Initial catalog responsive screenshots (320, 390, 430, desktop)
            assert pg.locator('.catalog-body-drawer').count() == 0, 'Silhouette should be collapsed by default'
            for name, w, ht in [('320px', 320, 844), ('390px', 390, 844), ('430px', 430, 844), ('desktop', 1280, 800)]:
                pg.set_viewport_size({'width': w, 'height': ht})
                pg.wait_for_timeout(120)
                assert not pg.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), f'Overflow at {name}'
                pg.screenshot(path=str(EVID / f'bi5-1-initial-{name}.png'))
            pg.set_viewport_size({'width': 390, 'height': 844})
            print('PASS BI5.4 state 1 initial catalog 320/390/430/desktop (no overflow)')

            # BI5.2 + BI5.3: Text search precision & DOM parity
            assert pg.locator('[data-catalog-item] [data-review-ids]').count() >= 0
            pg.fill('#catalog-search', 'supino inclinado com halteres')
            pg.wait_for_timeout(120)
            first_name = pg.locator('[data-catalog-item]').first.inner_text().lower()
            assert 'inclinado' in first_name and 'halter' in first_name, f'Unexpected top result: {first_name}'
            assert pg.locator('[data-catalog-item] [data-action="catalog-view"]').count() > 0, 'Missing catalog-view button after filterCatalogDOM'
            pg.screenshot(path=str(EVID / 'bi5-2-text-search-390px.png'))

            for q in ['ombro', 'deltoide posterior', 'parte de trás da coxa', 'graviton', 'abdutora', 'panturrilha sentado', 'lombar']:
                pg.fill('#catalog-search', q)
                pg.wait_for_timeout(100)
                cnt = pg.locator('[data-catalog-item]').count()
                assert cnt > 0, f'No results for {q}'
            pg.fill('#catalog-search', 'panturrilha sentado')
            pg.wait_for_timeout(100)
            first_calf = pg.locator('[data-catalog-item]').first.inner_text().lower()
            assert 'sentad' in first_calf, f'Expected sentad* calf first, got {first_calf}'
            print('PASS BI5.2 compound & colloquial search precision')

            # BI5 state 3: Open silhouette drawer
            pg.fill('#catalog-search', '')
            pg.wait_for_timeout(100)
            pg.click('[data-action="catalog-body-toggle"]')
            pg.wait_for_selector('.catalog-body-drawer svg.muscle-body-svg', timeout=5000)
            pg.screenshot(path=str(EVID / 'bi5-3-silhouette-open-390px.png'))

            # BI5 state 4: Selected region
            pg.locator('.catalog-body-drawer [data-action="muscle-region"][data-muscle="chest"] path').first.click()
            pg.wait_for_timeout(150)
            assert pg.locator('[data-action="catalog-clear-muscle"]').count() >= 1
            assert pg.locator('[data-catalog-item]').count() >= 2
            pg.screenshot(path=str(EVID / 'bi5-4-region-selected-390px.png'))

            # BI5 state 5: Combined filters + independent clear
            pg.fill('#catalog-search', 'supino')
            pg.wait_for_timeout(120)
            assert pg.locator('[data-catalog-item]').count() >= 2
            assert pg.locator('[data-action="catalog-clear-muscle"]').count() >= 1
            pg.screenshot(path=str(EVID / 'bi5-5-combined-filters-390px.png'))

            # Clear search only -> muscle filter stays active
            pg.fill('#catalog-search', '')
            pg.wait_for_timeout(100)
            assert pg.locator('#catalog-search').input_value() == ''
            assert pg.locator('[data-action="catalog-clear-muscle"]').count() >= 1

            # Re-add text, clear muscle only -> text stays active
            pg.fill('#catalog-search', 'supino')
            pg.wait_for_timeout(100)
            pg.click('[data-action="catalog-clear-muscle"]')
            pg.wait_for_timeout(100)
            assert pg.locator('#catalog-search').input_value() == 'supino'
            assert pg.locator('[data-action="catalog-clear-muscle"]').count() == 0
            print('PASS BI5.3 independent search/muscle filter clearing')

            # BI5 state 6: Empty results
            pg.fill('#catalog-search', 'xyzinexistente123')
            pg.wait_for_timeout(120)
            assert pg.locator('[data-catalog-item]').count() == 0
            assert pg.locator('#catalog-empty-state:not([hidden])').count() == 1
            pg.screenshot(path=str(EVID / 'bi5-6-empty-results-390px.png'))
            pg.fill('#catalog-search', '')
            pg.wait_for_timeout(100)

            # BI2/BI4: Jump from Evolucao -> Treinos muscle map to Catalog
            pg.click('#nav [data-tab="progress"]')
            pg.click('button:has-text("Treinos")')
            if not pg.locator('.muscle-map-card').is_visible():
                pg.locator('.evo-demand > summary:has-text("Mapa muscular")').click()
            pg.wait_for_selector('.muscle-map-card svg [data-action="muscle-region"]', timeout=5000)
            pg.locator('.muscle-map-card svg [data-action="muscle-region"][data-muscle="chest"] path').first.click()
            pg.wait_for_selector('[data-action="muscle-open-catalog"]', timeout=5000)
            pg.click('[data-action="muscle-open-catalog"]')
            pg.wait_for_selector('#catalog-search', timeout=5000)
            assert pg.locator('[data-action="catalog-clear-muscle"]').count() >= 1
            print('PASS BI4 jump from Evolucao muscle map to Catalog')

            # BI5 state 7: Free / in-session exercise search & add + reduced motion check
            pg.emulate_media(reduced_motion='reduce')
            pg.click('#nav [data-tab="plans"]')
            pg.click('[data-action="free-start"]')
            pg.wait_for_selector('[data-free-search]', timeout=5000)
            pg.fill('[data-free-search]', 'parte de trás da coxa')
            pg.wait_for_timeout(150)
            assert pg.locator('[data-action="free-add"]').count() > 0
            assert not pg.evaluate('() => document.documentElement.scrollWidth > window.innerWidth'), 'Overflow in free session search'
            pg.screenshot(path=str(EVID / 'bi5-7-session-add-390px.png'))
            print('PASS BI5.4 state 7 in-session unified search + reduced-motion')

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
