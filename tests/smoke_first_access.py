"""First visit, optional profile and Android cancel event, isolated origins."""
import os
import threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    url = f'http://127.0.0.1:{server.server_port}/'
    errors = []
    for width, light in [(320,True),(390,False),(430,True),(320,False),(390,True),(430,False)]:
        page = browser.new_page(viewport={'width':width, 'height':780}, is_mobile=True, has_touch=True,
                                reduced_motion='reduce' if width==320 else 'no-preference')
        page.set_default_timeout(4000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        dlg = page.locator('#first-access')
        dlg.wait_for()
        def click(selector):
            dlg.locator(selector).first.click()
        def check(name):
            page.wait_for_timeout(520)
            assert dlg.locator('main').evaluate('m=>m.scrollWidth<=m.clientWidth && m.getBoundingClientRect().width<=innerWidth')
            if name in ('editor','proposal','complete'):
                assert dlg.locator('.proposal-ex:visible .draft-stats').evaluate_all("""rows=>rows.every(row=>{
                    const top=[...row.children].map(x=>x.getBoundingClientRect().top);
                    return Math.max(...top)-Math.min(...top)<3;
                })""")
            assert dlg.locator('img:visible').evaluate_all('imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)')
            if os.getenv('FORJA_PREVIEW_DIR'):
                page.screenshot(path=str(Path(os.environ['FORJA_PREVIEW_DIR'])/f'l3-{name}-{width}-{"light" if light else "dark"}.png'))
        if light:
            click('.theme')
        check('welcome')
        click('main .box')
        dlg.locator('input').fill('Lia')
        dlg.locator('select').select_option(label='Feminino')
        dlg.locator('.hero').nth(0 if width==320 else 1).click()
        check('identity')
        click('.cta')
        assert 'Lia' in dlg.locator('h1').inner_text()
        click('.cta')
        click('button:has-text("Estou voltando de uma pausa")')
        click('.pill:has-text("1 a 3 meses")')
        check('experience')
        click('.cta')
        click('main button:has-text("Adicionar Muay Thai")')
        dlg.locator('.extra .week button').nth(2).click()
        assert dlg.locator('.cta').is_disabled()
        click('.pill:has-text("Moderado")')
        click('summary:has-text("Outras atividades")')
        click('button:has-text("Corrida")')
        assert dlg.locator('.cta').is_disabled()
        dlg.locator('.pill:has-text("Leve")').last.click()
        check('week')
        click('.cta')
        if width==390:
            click('button:has-text("Vários locais")')
        click('summary:has-text("Halteres")')
        click('button:has-text("Par de halteres")')
        click('.cta.checking')
        click('.movement-row:has-text("Passada reversa") summary')
        assert dlg.locator('.movement[open] img').count()==2
        dlg.locator('.movement[open]').evaluate("m=>m.scrollIntoView({block:'center'})")
        check('movement')
        click('.cta.checking')
        assert dlg.locator('.verified').count()==1
        click('summary:has-text("Conferir exercícios")')
        if width==390:
            dlg.locator('summary:has-text("Halteres")').last.click()
            dlg.locator('button:has-text("Par de halteres")').last.click()
            click('.cta.checking')
            click('.cta.checking')
            assert dlg.locator('.verified').count()==2
            click('[data-fold="homecheck"] summary')
        check('gear')
        click('.cta')
        click('summary:has-text("Exercícios a evitar")')
        dlg.locator('.filter-ex').fill('elevacao lateral')
        click('.avoid-list button:visible')
        click('summary:has-text("Exercícios a evitar")')
        click('button:has-text("Não tenho restrições")')
        click('.pill:has-text("Sim")')
        click('.pill:has-text("Com disposição")')
        check('screening')
        click('.cta')
        check('review')
        assert dlg.locator('.answer').count()==6
        original = dlg.locator('.answer').all_inner_texts()
        dlg.locator('.answer').nth(1).click()
        dlg.locator('.tile').nth(1).click()
        dlg.evaluate("e=>e.dispatchEvent(new Event('cancel',{cancelable:true}))")
        assert dlg.locator('.answer').all_inner_texts()==original
        dlg.locator('.answer').nth(1).click()
        dlg.locator('.tile').nth(1).click()
        click('.cta')
        after = dlg.locator('.answer').all_inner_texts()
        assert 'Ganhar força' in after[1] and after[2:]==original[2:] and after[0]==original[0]
        click('.cta')
        check('summary')
        assert dlg.locator('.proposal').count()==1
        assert 'Elevação lateral' not in dlg.locator('.proposal').text_content()
        click('.proposal summary')
        assert dlg.locator('.proposal-ex:visible').count()>0
        check('proposal')
        assert 'equipamento confirmado' in dlg.locator('.short').inner_text()
        assert 'Muay Thai' in dlg.locator('.panel').inner_text()
        assert 'Proposta parcial' in dlg.locator('.proposal').inner_text()
        click('.proposal-ex summary')
        dose=dlg.locator('.proposal-ex[open]').first
        before=dlg.locator('.direct-sets').text_content()
        for key,val in [('sets','2'),('target','8'),('rir','2'),('rest','120')]:
            dose.locator('[data-field="'+key+'"]').select_option(val)
        assert before!=dlg.locator('.direct-sets').text_content()
        dose.evaluate("e=>e.scrollIntoView({block:'center'})")
        check('editor')
        click('.theme')
        assert dose.locator('[data-field="target"]').input_value()=='8'
        click('.theme')
        click('.undo-dose:visible')
        assert before==dlg.locator('.direct-sets').text_content()
        alt=dlg.locator('.proposal-ex:has(select[data-field="replace"])').first
        if not alt.evaluate('e=>e.open'):
            alt.locator('summary').click()
        original_name=alt.locator('summary').inner_text()
        alt.locator('[data-field="replace"]').select_option(index=1)
        assert original_name!=alt.locator('summary').inner_text()
        click('[data-fold="weekly-muscles"] summary')
        assert dlg.locator('.draft-map svg:visible').count()==2
        assert dlg.locator('.draft-map [data-level="3"]').first.evaluate('g=>getComputedStyle(g).fill')=='rgb(201, 42, 47)'
        dlg.locator('.draft-map').evaluate("e=>e.scrollIntoView({block:'center'})")
        check('muscles')
        if width==430:
            click('header button')
            dlg.locator('.answer').nth(4).click()
            click('button:has-text("Espaço livre no solo")')
            click('summary:has-text("Bancos e apoios")')
            click('button:has-text("Banco plano")')
            assert not dlg.locator('.verified').count()
            click('.cta.checking')
            click('.cta.checking')
            click('.cta')
            click('.cta')
            assert 'Ficha sugerida' in dlg.locator('.proposal').inner_text()
            assert dlg.locator('.proposal > details > summary').count()==2
            click('.proposal summary')
            check('complete')
        if width==390:
            assert 'nos dois locais' in dlg.locator('.short').inner_text()
        if width==320:
            click('header button')
            dlg.locator('.answer').last.click()
            click('button:has-text("Tenho dor ou restrição")')
            click('.cta')
            click('.cta')
            assert 'Somente rotina' in dlg.locator('.short').inner_text()
            assert not dlg.locator('.proposal').count()
        click('.cta')
        dlg.wait_for(state='detached')
        data = page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")
        profile = data['settings']['trainingProfile']
        assert profile['context']['gym']['items']==(['pair','floor','bench'] if width==430 else ['pair'])
        assert profile['context']['pause']==1 and profile['context']['extra']==[1]
        assert not {'adult','safe','ready','avoid','confirmedIds'}.intersection(profile['context'])
        assert profile['goal']==1 and profile['gear']==([0,5] if width==430 else [0]) and profile['other'][2]==1 and 'safe' not in profile
        assert 'sessions' not in profile and 'proposal' not in profile
        assert data['settings']['gender']=='feminino' and data['settings']['heroMascot']==('m' if width==320 else 'f')
        assert not data['sessions']
        page.reload()
        page.locator('.home-primary').wait_for()
        assert not dlg.count()
        page.locator('.top-settings').click()
        page.locator('[data-pref="goal"]:visible').click()
        page.locator('[data-action="training-profile"]').click()
        assert dlg.locator('input').first.input_value()==profile['nameValue']
        page.keyboard.press('Escape')
        dlg.wait_for(state='detached')
        # Simulate an upgrade from a release without the wizard or completion marker.
        page.evaluate("""() => {
            localStorage.removeItem('forja.first-access.v1');
            const state = JSON.parse(localStorage.getItem('forja.academia.v1'));
            delete state.settings.trainingProfile;
            localStorage.setItem('forja.academia.v1', JSON.stringify(state));
        }""")
        del data['settings']['trainingProfile']
        page.reload()
        page.locator('.home-primary').wait_for()
        assert not dlg.count()
        page.locator('.top-settings').click()
        page.locator('[data-pref="goal"]:visible').click()
        page.locator('[data-action="training-profile"]').click()
        dlg.wait_for()
        page.keyboard.press('Escape')
        dlg.wait_for(state='detached')
        assert page.evaluate("JSON.parse(localStorage.getItem('forja.academia.v1'))")==data
        page.locator('#nav [data-tab="plans"]').click()
        page.locator('[data-action="start"]').first.click()
        page.wait_for_function("!!localStorage.getItem('forja.academia.draft.v1')")
        read_draft = "JSON.parse(localStorage.getItem('forja.academia.draft.v1')).draft"
        draft = page.evaluate(read_draft)
        page.reload()
        page.locator('#screen > *').first.wait_for()
        assert not dlg.count()
        restored = page.evaluate(read_draft)
        assert restored==draft, [k for k in draft if draft[k]!=restored.get(k)]
        page.close()
    page = browser.new_page()
    page.goto(url)
    page.get_by_role('button', name='Explorar o FORJA', exact=True).click(timeout=5000)
    page.reload()
    page.locator('.home-primary').wait_for(timeout=5000)
    assert not page.locator('#first-access').count()
    page.wait_for_function("!!navigator.serviceWorker.controller", timeout=15000)
    page.context.set_offline(True)
    page.reload()
    page.locator('.top-settings').click(timeout=5000)
    page.locator('[data-pref="goal"]:visible').click(timeout=5000)
    page.locator('[data-action="training-profile"]').click(timeout=5000)
    page.locator('#first-access main').wait_for(timeout=5000)
    assert page.evaluate("""async () => {
        const poses = ['boas-vindas','apresentacao','objetivo','experiencia','disponibilidade','equipamentos','escuta','celebracao'];
        const paths = poses.flatMap(p => ['m','f'].map(v => './assets/brand/forja-hero-'+p+'-'+v+'.webp'));
        await Promise.all(paths.map(src => {const img=new Image();img.src=src;return img.decode()}));
        return (await fetch('./first-access.css')).ok && window.ForjaTrainingEquipment.ids.length===133 && new Set(window.ForjaTrainingEquipment.ids).size===133 &&
          typeof window.ForjaTrainingProposal.generate==='function';
    }""")
    browser.close()
    server.shutdown()
    assert not errors, errors
    print('PASS first access')
