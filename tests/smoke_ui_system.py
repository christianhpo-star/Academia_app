"""v88 shared UI primitives; synthetic state and Chromium viewport only."""
import os
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, open_app, snapshot

WIDTHS = (320, 360, 390, 412, 768)

def no_overflow(page, width):
    assert page.evaluate("document.documentElement.scrollWidth") <= width + 1, width

def touch(locator):
    assert locator.is_visible()
    bounds = locator.bounding_box()
    # Chromium may subtract fractional screen coordinates as 43.999969 for
    # a 44px layout box. Still reject any real subpixel layout step (1/64px).
    assert bounds and bounds["height"] >= 44 - 0.0001, bounds
    assert locator.evaluate("el => el.offsetHeight >= 44"), bounds

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=os.getenv('CHROMIUM_PATH'), args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR")
    errors = []
    page = open_app(context, {}, errors)
    shots = ROOT / "screenshots"
    shots.mkdir(exist_ok=True)
    assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--forja-radius-control').trim()") == "12px"
    assert page.locator(".home-primary").evaluate("el => getComputedStyle(el).borderRadius") == "16px"
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 844})
        no_overflow(page, width)
        for nav in page.locator("#nav .nav-link").all():
            touch(nav)
    page.set_viewport_size({"width": 390, "height": 844})
    page.screenshot(path=str(shots / "navigation-ui-system-home.png"), full_page=True)
    # Separate pages isolate the two workflows and avoid abandoning a draft.
    page.close()
    page = open_app(context, {}, errors)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="start"][data-plan="A"]').click()
    page.locator('[data-action="focus-toggle"]').click()
    # The first exercise may use bilateral/alternating inputs instead of the scalar editor.
    if page.locator('.execution-series').count():
        for key in ('load','reps'):
            touch(page.locator(f'.execution-series input[data-field="{key}"]').first)
        page.locator('.focus-exercise-list summary').click()
        scalar=page.evaluate("""()=>[...document.querySelectorAll('[data-action="focus-select"]')]
            .find(el=>!ForjaTrainingSets.flexible.has(el.dataset.ex))?.dataset.ex""")
        assert scalar
        page.locator(f'[data-action="focus-select"][data-ex="{scalar}"]').click()
    fields = page.locator(".execution-series.is-open > .execution-fields input")
    assert fields.count() == 3
    before = snapshot(page)
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 844})
        no_overflow(page, width)
        for field in fields.all():
            touch(field)
            assert field.evaluate("el => parseFloat(getComputedStyle(el).fontSize) >= 16")
            bounds = field.bounding_box()
            assert bounds["x"] >= 0 and bounds["x"] + bounds["width"] <= width + 1
        assert snapshot(page) == before, "Resize changed stored workout"
    page.set_viewport_size({"width": 390, "height": 844})
    page.screenshot(path=str(shots / "navigation-ui-system-training.png"), full_page=True)
    page.close()
    page = open_app(context, {}, errors)
    page.locator('#nav [data-tab="nutrition"]').click()
    page.locator('.nd-meal-top [data-nd="add"]').first.click()
    editor = page.locator("dialog.nd-editor[open]")
    assert editor.count() == 1
    before = snapshot(page)
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 660})
        no_overflow(page, width)
        touch(editor.locator("#nd-search"))
        touch(editor.locator(".nd-save-sticky button"))
        assert editor.locator("#nd-search").evaluate("el => getComputedStyle(el).fontSize") == "16px"
        assert snapshot(page) == before, "Resize changed meal draft"
    page.set_viewport_size({"width": 390, "height": 844})
    page.screenshot(path=str(shots / "navigation-ui-system-nutrition.png"), full_page=True)
    assert not errors, errors
    browser.close()
print("FORJA UI System responsive smoke passed.")
