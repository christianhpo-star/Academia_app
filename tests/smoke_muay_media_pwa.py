"""Real HTTP and offline regression for curated Muay images."""
import os, shutil, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
RELEASE='20261220-forja110'
CACHE=f'forja-shell-v104-{RELEASE}-cardio1-drop1-evo1-ui39-welcome5'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):
        super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a): pass
    def do_GET(self):
        if urlsplit(self.path).path=='/assets/muay/adductors-end.webp':
            self.send_error(404); return
        super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        browser=p.chromium.launch(headless=True,executable_path=exe,args=['--no-sandbox']) if exe else p.chromium.launch()
        ctx=browser.new_context(viewport={'width':320,'height':740},locale='pt-BR',is_mobile=True,has_touch=True)
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("if (window === top && !localStorage.length) localStorage.setItem('forja.first-access.v1','done')")
        page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='load')
        page.locator('#screen h1').wait_for()
        assert page.evaluate("window.isSecureContext")
        page.wait_for_function("navigator.serviceWorker.controller !== null && navigator.serviceWorker.controller.state === 'activated'",timeout=60000)
        worker_url=f'http://127.0.0.1:{server.server_port}/sw.js?v={RELEASE}'
        assert page.evaluate("navigator.serviceWorker.controller.scriptURL")==worker_url
        assert page.evaluate("""async ({cacheName,release}) => {
            if (!await caches.has(cacheName)) return false;
            const cache=await caches.open(cacheName);
            const paths=['app.js','evidence-library.js','assets/muay/reverse-lunge-start.webp','assets/muay/reverse-lunge-end.webp'];
            const responses=await Promise.all(paths.map(path=>cache.match(new URL(path+'?v='+release,location.href).href)));
            for (const movement of ['soco','chute','agachamento','joelho']) {
                for (const theme of ['light','dark']) {
                    responses.push(await cache.match('./assets/muay/subtabs/muay-'+movement+'-'+theme+'.webp'));
                }
            }
            return responses.every(response=>response && response.ok);
        }""",{'cacheName':CACHE,'release':RELEASE}), 'Current app and Muay frames must be cached'
        page.get_by_role('button',name='Muay Thai',exact=True).click()
        page.locator('.muay-available-visuals > summary').click()
        page.locator('.muay-available-visuals [data-muay-guide-all]').click()
        thumb=page.locator('.muay-available-visuals [data-drill="reverse-lunge"]')
        thumb.click()
        visual=page.locator('.muay-visual-dialog')
        assert '1/2' in visual.locator('.muay-visual-caption').inner_text()
        page.wait_for_function("document.querySelector('.muay-visual-stage img').naturalWidth>0")
        visual.get_by_role('button',name='Próximo').click()
        assert '2/2' in visual.locator('.muay-visual-caption').inner_text()
        page.wait_for_function("document.querySelector('.muay-visual-stage img').complete && document.querySelector('.muay-visual-stage img').naturalWidth>0")
        visual.get_by_role('button',name='Reproduzir').click()
        assert visual.locator('[data-play]').get_attribute('aria-pressed')=='true'
        visual.get_by_role('button',name='Pausar').click()
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function("document.querySelector('.muay-visual-dialog [data-play]').disabled")
        page.keyboard.press('Escape')
        visual.wait_for(state='detached')
        page.locator('.muay-available-visuals [data-drill="adductors"]').click()
        visual.get_by_role('button',name='Próximo').click()
        page.wait_for_function("document.querySelector('.muay-visual-caption').textContent.includes('Imagem indisponível')")
        visual.get_by_role('button',name='Fechar demonstração').click()
        visual.wait_for(state='detached')
        page.locator('[data-home-plan="posture"] > summary').click()
        page.locator('[data-action="muay-home-start"][data-plan="posture"]').click()
        page.locator('[data-home-drill="single-leg"] [data-complete="yes"]').click()
        saved=page.evaluate("localStorage.getItem('forja.academia.v1')")
        assert saved and '"homeDrillId":"single-leg"' in saved
        ctx.set_offline(True)
        page.reload(wait_until='load')
        page.locator('.muay-home-guided').wait_for()
        assert page.evaluate("navigator.serviceWorker.controller.scriptURL")==worker_url
        assert page.evaluate("localStorage.getItem('forja.academia.v1')")==saved
        page.locator('[data-muay-cat-toggle="balance"]').click()
        page.locator('[data-home-drill="reverse-lunge"] [data-action="muay-visual-open"]').click()
        page.wait_for_function("document.querySelector('.muay-visual-stage img').complete && document.querySelector('.muay-visual-stage img').naturalWidth>0")
        visual.get_by_role('button',name='Próximo').click()
        page.wait_for_function("document.querySelector('.muay-visual-stage img').complete && document.querySelector('.muay-visual-stage img').naturalWidth>0")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
        page.screenshot(path=str(shots/'muay-curated-320.png'))
        assert not errors,errors
        # The first origin deliberately lost one asset. Exercise a clean install
        # separately so the fallback test cannot hide an incomplete offline cache.
        Handler.do_GET=SimpleHTTPRequestHandler.do_GET
        clean=browser.new_context(service_workers='allow')
        offline=clean.new_page()
        offline.goto(f'http://127.0.0.1:{server.server_port}/')
        offline.wait_for_function("navigator.serviceWorker.controller?.state==='activated'",timeout=60000)
        clean.set_offline(True)
        offline.reload()
        offline_res=offline.evaluate("""async () => {
            const guides=ForjaMuayVisuals.ids.map(id=>ForjaMuayVisuals.get(id));
            const paths=new Set(guides.flatMap(g=>g.frames.map(f=>f.src)));
            paths.add('./assets/brand/forja-mascote-pr.webp');
            const missing=[];
            for (const path of paths) {
                if (!(await caches.match(new URL(path,location.href).href))?.ok) { missing.push(path); continue; }
                const image=new Image();
                image.src=path;
                await image.decode();
            }
            if (missing.length) return {ok:false,missing,count:guides.length};
            return {ok:guides.length===ForjaMuayVisuals.ids.length&&guides.length>=44,count:guides.length};
        }""")
        assert offline_res['ok'], f'Offline guide or celebration image missing: {offline_res}'
        clean.close()
        browser.close()
        print('PASS curated media, optional failure, offline and draft')
finally:
    server.shutdown()
    server.server_close()
