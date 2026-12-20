from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
base=Path(__file__).resolve().parents[1]
html=(base/'previews/unilateral-mobile.html').read_text(encoding='utf-8')
for script in ['training-sets.js','unilateral-sets.js','unilateral-entry.js','unilateral-editor.js']:
    content=(base/script).read_text(encoding='utf-8')
    assert '</script' not in content.lower()
    html=html.replace(f'<script src="../{script}"></script>', '<script>'+content+'</script>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('FORJA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in [320,390,430]:
        page=b.new_page(viewport={'width':width,'height':850},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_content(html);page.locator('[data-u-count]').wait_for()
        def no_overflow():
            assert page.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),width
            assert page.locator('.u-editor').bounding_box()['width'] <= width
        def field(side,name,value):page.locator(f'[data-u-fields="{side}"] [data-field="{name}"]').fill(value)
        def action(name,side=None):page.locator(f'[data-u-action="{name}"]'+(f'[data-side="{side}"]' if side else '')).click()
        def series(n):page.locator('[data-u-action="select"]').nth(n).click()
        def status(t):expect(page.locator('[data-u-status]')).to_contain_text(t)
        no_overflow();field('both','load','20,5');field('both','result','12');field('both','rir','2');no_overflow()
        expect(page.locator('[data-u-count]')).to_have_text('0 completas · 0 parciais')
        page.screenshot(path=str(base/f'preview-{width}-equal.png'),full_page=True)
        action('confirm','both');expect(page.locator('[data-u-count]')).to_have_text('1 completa · 0 parciais')
        series(1);action('split');field('left','load','20,5');field('left','result','12');field('left','rir','2');action('confirm','left');field('right','load','17,5');field('right','result','10');field('right','rir','2');no_overflow()
        page.screenshot(path=str(base/f'preview-{width}-split.png'),full_page=True)
        expect(page.locator('[data-u-count]')).to_have_text('1 completa · 1 parcial');action('review');status('valores ainda não confirmados')
        action('confirm','right');expect(page.locator('[data-u-count]')).to_have_text('2 completas · 0 parciais');series(2);action('split');field('left','load','20');field('left','result','10');action('confirm','left');action('review');expect(page.locator('#review')).to_contain_text('2 pares completos e 1 parcial')
        page.locator('#resume').click();expect(page.locator('[data-u-count]')).to_have_text('2 completas · 1 parcial');series(2);expect(page.locator('.u-values').first).to_contain_text('20 kg/halter × 10')
        page.locator('#fail').click();field('right','load','17,5');status('Não foi possível guardar');series(0);expect(page.locator('.u-title h3')).to_have_text('Série 3');page.locator('#resume').click();expect(page.locator('#review')).to_contain_text('entrada não guardada');expect(page.locator('[data-u-fields="right"] [data-field="load"]')).to_have_value('17,5');page.locator('#fail').click();field('right','result','9');action('confirm','right');expect(page.locator('[data-u-count]')).to_have_text('3 completas · 0 parciais');no_overflow();assert not errors,errors
        print(f'PASS {width}px: equal, split, partial, review, resume, failed write, retry; no horizontal overflow; no JS errors')
        page.close()
    b.close()
