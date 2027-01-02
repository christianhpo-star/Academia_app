"""Embedded card preview, real unilateral modules, in-memory v2 gateway."""
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
html=(ROOT/'previews/unilateral-card.html').read_text(encoding='utf-8')
html=re.sub(r'<link rel="stylesheet" href="\.\./([^" ]+)">',lambda m:'<style>'+(ROOT/m[1]).read_text(encoding='utf-8')+'</style>',html)
html=re.sub(r'<script src="\.\./([^" ]+)"></script>',lambda m:'<script>'+(ROOT/m[1]).read_text(encoding='utf-8')+'</script>',html)
with sync_playwright() as pw:
    opts={'headless':True}
    exe=os.getenv('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    if exe: opts['executable_path']=exe
    browser=pw.chromium.launch(**opts)
    for width in (320,390,430):
        p=browser.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,locale='pt-BR')
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/*',lambda r:r.abort());p.set_content(html)
        def check():
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert p.locator('h3',has_text='Remada unilateral com halter').count()==1
            assert p.get_by_role('button',name='Revisar treino',exact=True).count()==1
        def fields(panel,load,reps):
            panel.locator('[data-field="load"]').fill(load);panel.locator('[data-field="result"]').fill(reps)
        check()
        assert p.locator('[data-u-action="split"],[data-u-action="join"],.execution-mode').count()==0
        assert p.locator('[data-slot="slot-2"]').is_disabled()
        for side in ('left','right'):
            fields(p.locator(f'[data-u-fields="{side}"]'),'20','12')
        out=os.getenv('FORJA_U1_CAPTURES')
        if out: Path(out).mkdir(parents=True,exist_ok=True);p.locator('#screen').screenshot(path=str(Path(out)/f'equal-{width}.png'))
        p.get_by_role('button',name='Concluir série').click()
        assert p.locator('[data-slot="slot-2"]').get_attribute('aria-expanded')=='true'
        fields(p.locator('[data-u-fields="left"]'),'20','12');p.get_by_role('button',name='Confirmar esquerdo').click()
        assert '1 parcial' in p.locator('#progress').inner_text()
        if out: p.locator('#screen').screenshot(path=str(Path(out)/f'partial-{width}.png'))
        p.locator('#mode').click();assert p.evaluate('fixture.mode()')==1;check()
        assert p.locator('[data-slot="slot-2"]').get_attribute('aria-pressed')=='true'
        assert p.locator('[data-u-fields="right"]').count()==1
        p.locator('#fail').click();fields(p.locator('[data-u-fields="right"]'),'18','10')
        p.locator('#mode').click();assert p.evaluate('fixture.mode()')==1
        p.locator('#finish').click();assert 'Revise' in p.locator('#notice').inner_text()
        p.locator('#fail').click();fields(p.locator('[data-u-fields="right"]'),'17,5','10')
        p.get_by_role('button',name='Concluir série').click();p.locator('#mode').click();assert p.evaluate('fixture.mode()')==2;check()
        p.locator('#finish').click();assert '2 pares completos' in p.locator('#notice').inner_text()
        assert p.evaluate("fixture.snapshot().draft.entries['remada-unilateral-halter'].sideSeries[1].right.load") == 17.5
        assert not errors,errors;print('PASS embedded card',width,'px');p.close()
    browser.close()
