"""P0.3C: paired browser rendering of pinned Web and existing APK assets.
No Android device, network, real data, build, install or service-worker QA.
"""
import argparse
from datetime import datetime, timezone
import json
import re
import os
from pathlib import Path
import shutil
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

KEY = 'forja.academia.v1'
DRAFT = 'forja.academia.draft.v1'
NOW = datetime(2026, 11, 22, 15, 0, tzinfo=timezone.utc)
WIDTHS = (320, 390, 430)


def open_app(browser, files, width, seed):
    ctx = browser.new_context(viewport={'width': width, 'height': 844},
        is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo',
        service_workers='block', reduced_motion='reduce', device_scale_factor=1)
    ctx.route('**/*', lambda route: route.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(type(e).__name__))
    page.set_default_timeout(5000)
    page.clock.set_fixed_time(NOW)
    html = files['index.html'].decode('utf-8')
    pattern = r'<script defer src="\./([^?"#]+)(?:\?[^"#]*)?"></script>'
    scripts = re.findall(pattern, html)
    assert scripts and scripts[-1] == 'app.js' and len(scripts)==len(set(scripts))
    html = re.sub(pattern, '', html)
    html = re.sub(r'<link rel="stylesheet" href="\./styles\.css(?:\?[^"#]*)?" />', '', html)
    page.set_content(html, wait_until='domcontentloaded')
    page.evaluate("""seed=>{
      const store={...seed};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return store[k]??null},setItem(k,v){store[k]=String(v)},
        removeItem(k){delete store[k]}
      }});
    }""",seed)
    page.add_style_tag(content=files['styles.css'].decode('utf-8'))
    for name in scripts:
        page.add_script_tag(content=files[name].decode('utf-8'))
    page.locator('#screen h1').wait_for()
    return ctx, page, errors


def fixture(browser, web):
    ctx, p, errors = open_app(browser, web, 390, {})
    try:
        p.locator('#home-step-count').fill('3200')
        p.locator('#home-steps-form button[type="submit"]').click()
        state = json.loads(p.evaluate('localStorage.getItem(' + json.dumps(KEY) + ')'))
        state['weights'] = [{'id':'synthetic-weight','date':'2026-11-22','weight':80,'initial':False}]
        state['bodyMeasurements'] = [{'id':'synthetic-measure','date':'2026-11-22','values':{'abdomen':92,'chest':101}}]
        state['bioimpedance'] = [{'id':'bia-2026-11-22','date':'2026-11-22','source':'galaxy-watch-manual','values':{'weightKg':80,'bodyFatPercent':20,'skeletalMuscleKg':33,'bodyWaterKg':45}}]
        state['nutrition']['settings']['profile']={'heightCm':175,'age':None,'weightKg':None,'activity':None,'sex':'','goal':'maintain','adultScope':True,'confirmedAt':'2026-11-22'}
        if errors: raise AssertionError('Fixture browser errors')
        return {KEY:json.dumps(state)}
    finally:
        ctx.close()


def render(browser, files, platform, width, seed, output, require_cp4=True):
    ctx, p, errors = open_app(browser, files, width, seed)
    results = []
    def nav(tab):
        p.locator(f'#nav [data-tab="{tab}"]').click()
        p.evaluate('window.scrollTo(0,0)')
    def shot(name, target=None):
        p.locator('#screen h1').wait_for()
        w = p.evaluate('({scroll:document.documentElement.scrollWidth, viewport:innerWidth})')
        assert w['scroll'] <= w['viewport']+1, (name, w)
        if target:
            target.scroll_into_view_if_needed()
            assert target.is_visible(), name
        dest = output / f'{name}-{width}-{platform}.png'
        p.screenshot(path=str(dest), animations='disabled')
        results.append({'state':name, 'viewport':width, 'layout':w, 'file':dest.name})
    try:
        assert p.locator('#nav [data-tab]').count() == 5
        if platform == 'apk-assets':
            assert p.locator('.health-steps-widget').is_visible()
            assert p.evaluate('window.ForjaHealth.getStatus()') == 'unavailable'
        else:
            assert p.locator('#home-steps-form').count() == 1
        shot('01-inicio')
        nav('plans')
        if require_cp4:
            assistant = p.locator('#cp4-assistant')
            assistant.wait_for()
            assistant.locator('summary').click()
            shot('02-assistente', assistant.locator('summary'))
            if assistant.evaluate('e=>e.open'): assistant.locator('summary').click()
        p.locator('[data-action="start"][data-plan="A"]').click()
        fold = p.locator('[data-full-exercise="pulley-aberto"]')
        fold.locator(':scope > summary').click()
        card = fold.locator('.workout-exercise-card')
        card.locator('[data-field="load"]').first.fill('55')
        card.locator('[data-field="reps"]').first.fill('10')
        card.locator('[data-field="reps"]').first.press('Tab')
        shot('03-treino-completo', fold.locator(':scope > summary'))
        p.locator('[data-action="focus-toggle"]').click()
        active = p.locator('[data-exercise="pulley-aberto"]')
        assert active.locator('[data-field="load"]').first.input_value() == '55'
        assert active.locator('[data-field="reps"]').first.input_value() == '10'
        shot('04-treino-focado', active.locator('.ex-anatomy-summary'))
        before = json.loads(p.evaluate('localStorage.getItem(' + json.dumps(DRAFT) + ')'))
        nav('nutrition')
        shot('05-alimentacao')
        p.locator('[data-nd="photo-start"][data-meal="lunch"]').click()
        shot('06-foto', p.locator('#nd-photo-panel'))
        if platform == 'apk-assets':
            p.locator('[data-photo-action="gallery"]').click()
            p.get_by_text('Seletor nativo indisponível.', exact=False).first.wait_for()
            shot('07-foto-indisponivel', p.locator('#nd-photo-panel'))
        p.locator('[data-photo-action="close"]').click()
        p.locator('[data-nd="close"]').click()
        nav('progress')
        p.locator('[data-action="body-explore-mode"][data-mode="composition"]').click()
        shot('08-corpo', p.locator('#body-explorer .body-floating-map'))
        nav('history')
        shot('09-historico')
        p.locator('.top-settings').click()
        fold = p.locator('[data-settings-fold="health"]')
        if not fold.evaluate('e=>e.open'): fold.locator('summary').first.click()
        shot('10-ajustes-saude', fold.locator('summary').first)
        after = json.loads(p.evaluate('localStorage.getItem(' + json.dumps(DRAFT) + ')'))
        assert before['draft']['entries'] == after['draft']['entries'], 'Synthetic workout changed during navigation'
        assert not errors, 'Browser script errors'
        return results
    finally:
        ctx.close()


def main():
    from audit_android_web_parity import source_assets, BRIDGES, APK_SHA, file_digest
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo', type=Path, default=Path('.'))
    ap.add_argument('--apk', required=True, type=Path)
    ap.add_argument('--output', required=True, type=Path)
    args = ap.parse_args()
    if args.output.exists(): ap.error('Use a new output directory')
    if file_digest(args.apk) != APK_SHA: ap.error('Use the exact homologated APK 1.0.2')
    web = source_assets(args.repo)
    # Use the already audited assets as rendering input, not a second parity audit.
    with ZipFile(args.apk) as archive:
        native = {name:archive.read('assets/public/'+name) for name in sorted(set(web)|set(BRIDGES))}
    args.output.mkdir(parents=True, exist_ok=False)
    options = {'headless':True}
    executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    if executable: options['executable_path'] = executable
    rows = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**options)
        seed = fixture(browser, web)
        for width in WIDTHS:
            for platform, bundle in [('web', web), ('apk-assets', native)]:
                rows.extend(render(browser,bundle,platform,width,seed,args.output))
        browser.close()
    report = {'status':'review_captures', 'scope':'browser replay with synthetic data, no Capacitor',
              'apkSha256':APK_SHA, 'sourceCommit':'aa01d9071be9edec7e87c3a5f5b8578e367c59ec',
              'visualParityValidated':False, 'nativeRuntimeValidated':False, 'captures':rows}
    (args.output/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print('REVIEW_CAPTURES:',len(rows),'screens; inspect pairs. Not physical Android validation.')


if __name__ == '__main__':
    main()
