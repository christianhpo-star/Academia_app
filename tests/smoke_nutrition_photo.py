"""Photo capture/review: synthetic image only, no provider/network, no auto-save."""
import base64
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, ROOT, open_app, snapshot


def state(page):
    return json.loads(snapshot(page)[KEY])


def main():
    screenshots = ROOT / 'screenshots'
    screenshots.mkdir(exist_ok=True)
    errors = []
    with sync_playwright() as p:
        options = {'headless': True}
        executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('chromium-browser')
        if executable:
            options['executable_path'] = executable
        browser = p.chromium.launch(**options)
        context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page = open_app(context, {}, errors)
        page.on('dialog', lambda d: d.accept())
        # First-run defaults are in memory until an ordinary save. Use the
        # same synthetic fixture initialization as smoke_nutrition_simple.py.
        page.locator('#home-step-count').fill('3200')
        page.locator('#home-steps-form button[type="submit"]').click()
        assert KEY in snapshot(page), 'Persist the fixture before reading the saved archive'
        page.locator('#nav [data-tab="nutrition"]').click()
        initial = state(page)
        baseline = initial['nutrition']['entries']
        requests = []
        page.on('request', lambda req: requests.append(req.url) if req.url.startswith(('http://','https://')) else None)
        page.locator('[data-nd="photo-start"][data-meal="lunch"]').click()
        assert page.locator('dialog[open]').count() == 1
        assert page.locator('#nd-photo-camera').get_attribute('capture') == 'environment'
        assert not page.locator('#nd-normal-editor').is_visible()
        assert not page.locator('.nd-save-sticky').is_visible()
        # Create a tiny synthetic image in the browser, never a personal photo.
        png = page.evaluate("""() => {
          const c = document.createElement('canvas'); c.width=240;c.height=160;
          const ctx=c.getContext('2d');ctx.fillStyle='#ddb377';ctx.fillRect(0,0,240,160);
          return c.toDataURL('image/png').split(',')[1];
        }""")
        payload = {'name':'synthetic.png','mimeType':'image/png','buffer':base64.b64decode(png)}
        page.locator('#nd-photo-gallery').set_input_files({'name':'invalid.png','mimeType':'image/png','buffer':b'invalid'})
        page.get_by_text('Imagem inválida ou não suportada.',exact=True).wait_for()
        assert state(page)['nutrition']['entries'] == baseline
        page.locator('#nd-photo-gallery').set_input_files(payload)
        image = page.locator('#nd-photo-image')
        image.wait_for()
        page.wait_for_function("document.querySelector('#nd-photo-image')?.naturalWidth > 0")
        assert image.get_attribute('src').startswith('blob:')
        assert 'Reconhecimento automático ainda não conectado' in page.locator('#nd-photo-panel').inner_text()
        assert page.locator('[data-photo-action="apply"]').is_disabled()
        page.locator('#nd-photo-search').fill('bife de boi')
        page.locator('[data-photo-action="pick"][data-food="taco:2011:346"]').click()
        page.locator('#nd-photo-amount').fill('121')
        page.locator('[data-photo-action="add"]').click()
        assert page.locator('#nd-photo-kcal').inner_text().startswith('≈')
        assert page.locator('#nd-photo-protein').inner_text().startswith('≈')
        before = page.locator('#nd-photo-kcal').inner_text()
        page.locator('#nd-photo-grams-0').fill('0')
        assert page.locator('[data-photo-action="apply"]').is_disabled()
        page.locator('#nd-photo-grams-0').fill('100')
        assert page.locator('#nd-photo-kcal').inner_text() != before
        assert state(page)['nutrition']['entries'] == baseline
        assert state(page)['nutrition']['draft']['entry']['items'] == []
        for width in (320,390):
            page.set_viewport_size({'width':width,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            assert page.locator('#nd-photo-panel').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
            page.screenshot(path=str(screenshots / f'nutrition-photo-review-{width}.png'))
        page.locator('[data-photo-action="apply"]').click()
        assert page.locator('dialog[open]').count() == 1
        assert page.locator('#nd-normal-editor').is_visible()
        assert page.locator('#nd-photo-panel').is_hidden()
        draft = state(page)['nutrition']['draft']
        assert len(draft['entry']['items']) == 1
        item = draft['entry']['items'][0]
        assert item['quantity'] == 100 and item['estimate']['confidence'] == 'low'
        assert state(page)['nutrition']['entries'] == baseline
        assert 'synthetic.png' not in json.dumps(state(page))
        assert 'blob:' not in json.dumps(state(page))
        # Cancel a second review without changing the existing draft.
        page.locator('[data-nd="photo-open"]').click()
        page.locator('#nd-photo-camera').set_input_files(payload)
        page.locator('#nd-photo-image').wait_for()
        page.locator('[data-photo-action="close"]').click()
        assert state(page)['nutrition']['draft'] == draft
        page.locator('.nd-save-sticky button[form="nd-meal"]').click()
        assert page.locator('dialog[open]').count() == 0
        after = state(page)
        assert len(after['nutrition']['entries']) == len(baseline)+1
        assert after['nutrition']['entries'][-1]['items'] == draft['entry']['items']
        assert not after['nutrition'].get('draft')
        assert after['nutrition']['settings'] == initial['nutrition']['settings']
        for k in ('sessions','weights','muay','bodyMeasurements','activitySteps'):
            assert after.get(k) == initial.get(k), k
        assert not requests, requests
        assert not errors, errors
        browser.close()
    print('PASS photo: local capture/preview, invalid file, editable estimates, draft/save/cancel, no upload, 320/390px')


if __name__ == '__main__':
    main()
