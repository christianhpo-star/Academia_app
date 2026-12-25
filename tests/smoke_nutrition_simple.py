"""Simplified meal diary: optional diet, three-tap recent and one review editor.

Synthetic browser data only. Viewport shrinking exercises an obstructed mobile
layout; it is not a physical Android keyboard or screen-reader audit.
"""
import copy
import json
import os
import shutil

from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, ROOT, open_app, snapshot


def state(page):
    return json.loads(snapshot(page)[KEY])


def entries(page):
    return state(page)['nutrition']['entries']


def open_diary(page):
    page.locator('#nav [data-tab="nutrition"]').click()


def one_editor(page):
    assert page.locator('dialog[open]').count() == 1
    assert page.locator('dialog.nd-editor').count() == 1
    assert page.locator('#nd-meal').count() == 1
    assert page.locator('#nd-search').count() == 1


def save(page):
    page.locator('.nd-save-sticky button[form="nd-meal"]').click()


def discard(page):
    btn = page.locator('[data-nd="discard"]')
    if not btn.is_visible():
        page.locator('details:has([data-nd="discard"]) > summary').click()
    btn.click()
    assert page.locator('dialog[open]').count() == 0


def draft_recovery(context, stored, errors):
    """Incomplete work survives a blocked action and an intentional restart."""
    baseline = json.loads(stored[KEY])['nutrition']['entries']

    def launch(seed):
        page = open_app(context, seed, errors)
        page.on('dialog', lambda dialog: dialog.accept())
        open_diary(page)
        return page

    # An edited portion must survive closing, removing another selected item,
    # or submitting a manual food. These actions stay blocked until the user
    # adds the pending portion or explicitly cancels its selection.
    for portion_kind in ('catalog', 'shared'):
        page = launch(stored)
        page.locator('.nd-meal-top [data-nd="add"][data-meal="dinner"]').click()
        page.locator('[data-nd="recent"]').first.click()
        selected = copy.deepcopy(state(page)['nutrition']['draft']['entry']['items'])
        if portion_kind == 'catalog':
            page.locator('#nd-search').fill('bife de boi')
            page.locator('[data-nd="pick"][data-id="taco:2011:346"]').click()
            values = {'#nd-count': '121,5'}
            cancel = 'cancel-pick'
        else:
            page.locator('.nd-editor-more > summary').click()
            page.locator('[data-nd="mode"][data-mode="portions"]').click()
            page.locator('[data-nd="pick-shared"][data-id="trono-dos-reis"]').click()
            values = {'#nd-total-0': '300', '#nd-share-0': '60'}
            cancel = 'cancel-shared'
        for selector, value in values.items():
            page.locator(selector).fill(value)
        for action in ('[data-nd="close"]', '#nd-items [data-nd="remove"]'):
            page.locator(action).first.click()
            one_editor(page)
            assert page.locator('#nd-items .nd-item').count() == 1
            assert state(page)['nutrition']['draft']['entry']['items'] == selected
            for selector, value in values.items():
                assert page.locator(selector).input_value() == value
            assert entries(page) == baseline
        page.locator('.nd-manual-details > summary').click()
        page.locator('#nd-label').fill('Molho manual em preparo')
        page.locator('#nd-quantity').fill('0,5')
        page.locator('#nd-manual button[type="submit"]').click()
        assert page.locator('#nd-items .nd-item').count() == 1
        assert state(page)['nutrition']['draft']['entry']['items'] == selected
        assert state(page)['nutrition']['draft']['pending']['label'] == 'Molho manual em preparo'
        assert page.locator('#nd-label').input_value() == 'Molho manual em preparo'
        assert page.locator('#nd-quantity').input_value() == '0,5'
        for selector, value in values.items():
            assert page.locator(selector).input_value() == value
        assert entries(page) == baseline
        page.locator('[data-nd="' + cancel + '"]').click()
        page.locator('#nd-manual button[type="submit"]').click()
        assert page.locator('#nd-items .nd-item').count() == 2
        assert not state(page)['nutrition']['draft'].get('pending')
        page.locator('#nd-items [data-nd="remove"]').first.click()
        assert page.locator('#nd-items .nd-item').count() == 1
        assert state(page)['nutrition']['draft']['entry']['items'][0]['label'] == 'Molho manual em preparo'
        assert entries(page) == baseline
        discard(page)
        page.close()

    # Optional notes survive without asking for a time.
    page = launch(stored)
    page.locator('.nd-meal-top [data-nd="add"][data-meal="dinner"]').click()
    assert page.locator('#nd-time').count() == 0
    page.locator('.nd-entry-options > summary').click()
    page.locator('#nd-notes').fill('Jantar depois do treino')
    page.locator('[data-nd="close"]').click()
    assert page.locator('dialog[open]').count() == 0
    assert entries(page) == baseline
    saved = snapshot(page)
    page.close()
    page = launch(saved)
    page.locator('[data-nd="resume"]').click()
    page.locator('.nd-entry-options > summary').click()
    assert page.locator('#nd-notes').input_value() == 'Jantar depois do treino'
    assert page.locator('#nd-items .nd-item').count() == 0
    assert page.locator('.nd-save-sticky button[form="nd-meal"]').is_disabled()
    discard(page)
    page.close()

    # Rejected additions preserve the manual form while the user fixes the
    # other item or frees a slot; they must not erase the pending food silently.
    for blocked_by in ('invalid-quantity', 'item-limit'):
        seed = copy.deepcopy(stored)
        if blocked_by == 'item-limit':
            data = json.loads(seed[KEY])
            item = data['nutrition']['entries'][0]['items'][0]
            items = [{**copy.deepcopy(item), 'id': f'limit-item-{i}'} for i in range(30)]
            data['nutrition']['draft'] = {'editId': None, 'entry': {
                'id': 'limit-draft', 'date': data['nutrition']['entries'][-1]['date'],
                'mealType': 'supper', 'time': None, 'notes': '', 'items': items}}
            seed[KEY] = json.dumps(data)
        page = launch(seed)
        if blocked_by == 'item-limit':
            page.locator('[data-nd="resume"]').click()
        else:
            page.locator('.nd-meal-top [data-nd="add"][data-meal="supper"]').click()
            page.locator('[data-nd="recent"]').first.click()
            page.locator('#nd-qty-0').fill('0')
        page.locator('.nd-manual-details > summary').click()
        page.locator('#nd-label').fill('Ceia manual em preparo')
        page.locator('#nd-quantity').fill('0,5')
        page.locator('#nd-manual button[type="submit"]').click()
        assert entries(page) == baseline
        if blocked_by == 'item-limit':
            assert page.locator('#nd-items .nd-item').count() == 30
            page.locator('#nd-items [data-nd="remove"]').first.click()
        else:
            assert page.locator('#nd-items .nd-item').count() == 1
            page.locator('#nd-qty-0').fill('1')
        assert state(page)['nutrition']['draft']['pending']['label'] == 'Ceia manual em preparo'
        page.locator('[data-nd="close"]').click()
        saved = snapshot(page)
        page.close()
        page = launch(saved)
        page.locator('[data-nd="resume"]').click()
        page.locator('.nd-manual-details > summary').click()
        assert page.locator('#nd-label').input_value() == 'Ceia manual em preparo'
        assert page.locator('#nd-quantity').input_value() == '0,5'
        page.locator('#nd-manual button[type="submit"]').click()
        assert page.locator('#nd-items .nd-item').count() == (30 if blocked_by == 'item-limit' else 2)
        assert not state(page)['nutrition']['draft'].get('pending')
        assert entries(page) == baseline
        discard(page)
        page.close()


def main():
    with sync_playwright() as p:
        binary = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        options = {'headless': True, 'args': ['--no-sandbox']}
        if binary:
            options['executable_path'] = binary
        browser = p.chromium.launch(**options)
        context = browser.new_context(viewport={'width': 390, 'height': 844},
            locale='pt-BR', timezone_id='America/Sao_Paulo')
        errors = []
        screenshots = ROOT / 'screenshots'
        screenshots.mkdir(exist_ok=True)
        fixture=json.loads((ROOT/'tests/fixtures/synthetic-meal-plan.json').read_text(encoding='utf-8'))
        page = open_app(context, {}, errors, prescription=fixture)
        page.on('dialog', lambda dialog: dialog.accept())
        # The first-run defaults live in memory until an ordinary save. Persist
        # the canonical fixture through a non-meal action, as the shared helper
        # does, without inventing consumption or changing the configured goals.
        page.locator('#home-step-count').fill('3200')
        page.locator('#home-steps-form button[type="submit"]').click()
        assert KEY in snapshot(page), 'The fixture must be persisted before reading saved state'
        open_diary(page)
        today = page.locator('#nd-date').input_value()

        # Empty means unrecorded, and opening optional information records no food.
        before = copy.deepcopy(entries(page))
        targets = copy.deepcopy(state(page)['nutrition']['settings']['targets'])
        assert before == []
        assert page.locator('.nd-meal').count() == 5
        assert page.locator('#screen [data-plan-choice]').count() == 0
        assert page.locator('#screen .nd-metabolism, #screen .nd-balance').count() == 0
        assert 'Sem registros' in page.locator('#screen').inner_text()
        assert 'Comeu algo?' in page.locator('#screen').inner_text()
        assert targets == []
        assert not page.locator('#screen .nd-meal-details[open]').count()
        for width in (320, 390):
            page.set_viewport_size({'width': width, 'height': 844})
            page.evaluate('window.scrollTo(0,0)')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), width
            visible = page.evaluate("""() => {
              const bottom = document.querySelector('.bottom-nav').getBoundingClientRect().top;
              return [...document.querySelectorAll('.nd-meal')].filter(node => {
                const box = node.getBoundingClientRect();
                return box.top >= 0 && box.bottom <= bottom;
              }).length;
            }""")
            assert visible >= 3, (width, visible)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.locator('#toast').wait_for(state='hidden')
        page.screenshot(path=str(screenshots / 'nutrition-simple-empty-390.png'))
        page.locator('[data-nd="diet"]').click()
        assert page.locator('dialog[open]').count() == 1
        assert page.locator('[data-plan-choice]').count() > 0
        assert entries(page) == before
        assert not state(page)['nutrition'].get('draft')
        assert state(page)['nutrition']['settings']['targets'] == targets
        recipe = page.locator('[data-recipe-card="fixture-shake"]')
        recipe.locator('summary').first.click()
        assert recipe.locator('[data-plan-choice][data-group="3"] option').count() == 52
        recipe.locator('[data-nd="plan-adjust"]').click()
        one_editor(page)
        assert page.locator('#nd-items .nd-item').count() == 4
        assert entries(page) == before, 'Selecting a prescribed option must only create a draft'
        assert state(page)['nutrition']['settings']['targets'] == targets
        page.screenshot(path=str(screenshots / 'nutrition-simple-editor-390.png'))
        page.set_viewport_size({'width': 320, 'height': 844})
        page.screenshot(path=str(screenshots / 'nutrition-simple-editor-320.png'))
        page.set_viewport_size({'width': 390, 'height': 844})
        discard(page)
        assert entries(page) == before

        # Use actual historic snapshots, including a gram amount, as the source
        # for recents and repetition. The fixture does not rewrite the targets.
        stored = snapshot(page)
        stored[KEY] = page.evaluate("""() => {
          const state = JSON.parse(localStorage.getItem('forja.academia.v1'));
          const today = document.querySelector('#nd-date').value;
          const previous = window.ForjaEnergyBalance.shift(today, -1);
          const CAT = window.ForjaNutritionCatalog;
          state.nutrition.entries = [
            {id:'historic-breakfast',date:previous,mealType:'breakfast',items:[
              CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,()=>'historic-yogurt')]},
            {id:'historic-lunch',date:previous,mealType:'lunch',items:[
              CAT.makeItem('taco:2011:346','custom',121,()=>'historic-beef')]}
          ];
          delete state.nutrition.draft;
          if (!window.ForjaNutrition.validArchive(state.nutrition)) throw Error('Invalid synthetic nutrition fixture');
          return JSON.stringify(state);
        }""")
        page.close()
        page = open_app(context, stored, errors)
        page.on('dialog', lambda dialog: dialog.accept())
        open_diary(page)
        initial = copy.deepcopy(state(page))
        historic = copy.deepcopy(entries(page))

        # Start -> recent -> save: no category or portion dialog is necessary.
        page.evaluate("""() => {
          window.__nutritionClicks = 0;
          document.addEventListener('click', () => window.__nutritionClicks++, true);
        }""")
        page.locator('.nd-meal-top [data-nd="add"][data-meal="breakfast"]').click()
        one_editor(page)
        assert entries(page) == historic
        page.locator('[data-nd="recent"][data-id="historic-yogurt"]').click()
        one_editor(page)
        assert page.locator('#nd-qty-0').input_value() == '1'
        assert entries(page) == historic
        save(page)
        assert page.evaluate('window.__nutritionClicks') == 3
        breakfast = entries(page)[-1]
        assert breakfast['date'] == today and breakfast['mealType'] == 'breakfast'
        assert breakfast['items'][0]['foodId'] == 'photo:itambe-zero-morango-200g'
        assert breakfast['items'][0]['quantity'] == 1
        assert entries(page)[:2] == historic

        # Search is exhaustive and ranks personal history before new foods.
        current = copy.deepcopy(entries(page))
        page.locator('.nd-meal-top [data-nd="add"][data-meal="lunch"]').click()
        page.locator('#nd-search').fill('a')
        expected = page.evaluate("window.ForjaNutritionCatalog.search('a').map(f=>f.id)")
        actual = page.locator('#nd-results [data-nd="pick"]').evaluate_all("nodes => nodes.map(node=>node.dataset.id)")
        assert len(expected)>6
        assert set(actual)==set(expected) and len(actual)==len(expected)
        assert page.locator('#nd-results [data-nd="all"]').count()==0
        page.locator('#nd-search').fill('bife de boi')
        shortcut = page.locator('#nd-results .nd-recent-search[data-id="historic-beef"]')
        assert shortcut.count() == 1
        assert '121' in shortcut.inner_text()
        assert page.locator('[data-nd="pick"][data-id="taco:2011:346"]').count() == 1
        shortcut.click()
        assert shortcut.get_attribute('aria-pressed') == 'true'
        shortcut.click()
        assert page.locator('#nd-items .nd-item').count() == 0
        assert page.locator('.nd-save-sticky button[form="nd-meal"]').is_disabled()
        shortcut.click()
        page.locator('#nd-preview').click()
        one_editor(page)
        assert page.locator('#nd-qty-0').input_value() == '121'
        page.locator('#nd-qty-0').fill('123,5')
        assert entries(page) == current
        discard(page)
        assert entries(page) == current

        # Repeating yesterday is reviewable and preserves the historic entry.
        current = copy.deepcopy(entries(page))
        page.locator('.nd-meal-top [data-nd="add"][data-meal="lunch"]').click()
        page.locator('[data-nd="repeat-last"]').click()
        one_editor(page)
        assert page.locator('#nd-qty-0').input_value() == '121'
        assert entries(page) == current
        assert page.locator('#nd-mealDate').input_value() == today
        quantity = page.locator('#nd-qty-0')
        for invalid in ('0', '-1', 'abc', '1,2,3'):
            quantity.fill(invalid)
            assert page.locator('.nd-save-sticky button[form="nd-meal"]').is_disabled(), invalid
            assert entries(page) == current, invalid
            assert page.locator('dialog[open]').count() == 1
        quantity.fill('121,5')
        save(page)
        lunch = entries(page)[-1]
        assert lunch['date'] == today and lunch['mealType'] == 'lunch'
        assert lunch['id'] != historic[1]['id']
        assert lunch['items'][0]['id'] != historic[1]['items'][0]['id']
        assert lunch['items'][0]['quantity'] == 121.5
        assert entries(page)[:2] == historic

        # A new catalog item still supports exact 121 g and rejects bad input.
        current = copy.deepcopy(entries(page))
        page.locator('.nd-meal-top [data-nd="add"][data-meal="snack"]').click()
        page.locator('#nd-search').fill('bife de boi')
        page.locator('[data-nd="pick"][data-id="taco:2011:346"]').click()
        one_editor(page)
        assert page.locator('#nd-portion').input_value() == 'custom'
        for invalid in ('0', '-1', 'abc', '1,2,3'):
            page.locator('#nd-count').fill(invalid)
            assert page.locator('#nd-catalog button[type="submit"]').is_disabled(), invalid
            assert page.locator('#nd-items .nd-item').count() == 0, invalid
            assert entries(page) == current
        page.locator('#nd-count').fill('111')
        page.locator('#nd-catalog [data-step="1"]').click()
        assert page.locator('#nd-count').input_value() == '121'
        assert '234,7 kcal' in page.locator('#nd-food-preview').inner_text()
        page.locator('#nd-catalog button[type="submit"]').click()
        assert page.locator('#nd-items .nd-item').count() == 1
        assert entries(page) == current

        # A smaller visual area approximates the space left by a virtual keyboard.
        page.set_viewport_size({'width': 320, 'height': 420})
        page.locator('#nd-qty-0').focus()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        button = page.locator('.nd-save-sticky button[form="nd-meal"]')
        box = button.bounding_box()
        assert box and box['y'] >= 0 and box['y'] + box['height'] <= 421, box
        page.screenshot(path=str(screenshots / 'nutrition-simple-editor-low-320.png'))
        save(page)
        snack = entries(page)[-1]
        assert snack['items'][0]['quantity'] == 121
        page.set_viewport_size({'width': 390, 'height': 844})

        # Editing is an update, not an extra entry, and accepts a decimal comma.
        card = page.locator('.nd-meal').filter(has=page.get_by_role('heading', name='Lanche', exact=True))
        assert not card.locator('.nd-food-line').first.is_visible()
        card.locator('.nd-meal-details > summary').click()
        card.locator('.nd-food-line[data-nd="edit"]').click()
        one_editor(page)
        page.locator('#nd-qty-0').fill('121,5')
        assert entries(page)[-1] == snack
        save(page)
        changed = entries(page)[-1]
        assert changed['id'] == snack['id']
        assert changed['items'][0]['id'] == snack['items'][0]['id']
        assert changed['items'][0]['quantity'] == 121.5
        card.locator('.nd-meal-details > summary').click()
        card.locator('.nd-entry-actions summary').first.click()
        card.locator('[data-nd="repeat"]').first.click()
        save(page)
        assert len(entries(page)) == 6
        card.locator('[data-nd="undo-copy"]').click()
        assert entries(page)[-1] == changed
        assert len(entries(page)) == 5

        persisted = copy.deepcopy(state(page))
        page.locator('[data-nd="previous"]').click()
        assert page.locator('#nd-date').input_value() == historic[0]['date']
        assert '234,7 kcal' in page.locator('.nd-meals').inner_text()
        assert entries(page) == persisted['nutrition']['entries']
        page.locator('[data-nd="today"]').click()
        assert page.locator('#nd-date').input_value() == today
        assert entries(page) == persisted['nutrition']['entries']
        assert state(page)['nutrition']['settings'] == initial['nutrition']['settings']
        for key in ('sessions', 'weights', 'bodyMeasurements', 'activitySteps', 'muay'):
            assert state(page).get(key) == initial.get(key), key

        stored = snapshot(page)
        page.close()
        page = open_app(context, stored, errors)
        open_diary(page)
        assert entries(page) == persisted['nutrition']['entries']
        assert state(page)['nutrition']['settings'] == initial['nutrition']['settings']
        assert not state(page)['nutrition'].get('draft')
        for width in (320, 390):
            page.set_viewport_size({'width': width, 'height': 844})
            page.evaluate('window.scrollTo(0,0)')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), width
        page.locator('#toast').wait_for(state='hidden')
        page.screenshot(path=str(screenshots / 'nutrition-simple-recorded-390.png'), full_page=True)
        draft_recovery(context, snapshot(page), errors)
        assert errors == [], errors
        browser.close()
    print('PASS simple nutrition: compact diary, optional diet, three-tap recent, repeat review, '
          '121/121.5 g, invalid quantities, one editor, explicit save, edit, dates, persistence, '
          'pending choices/notes/manual draft recovery, unchanged goals/history and '
          '320/390px with reduced viewport')


if __name__ == '__main__':
    main()
