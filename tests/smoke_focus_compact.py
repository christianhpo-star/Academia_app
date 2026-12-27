"""v89 first slice: focused toolbar, series priority and preservation."""
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, open_app, snapshot

with sync_playwright() as p:
    import os
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR")
    errors = []
    page = open_app(context, {}, errors)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="start"][data-plan="A"]').click()
    page.locator('[data-action="focus-toggle"]').click()
    toolbar = page.locator(".focus-compact-toolbar")
    assert toolbar.count() == 1
    assert "Exercício 1 de" in toolbar.locator(".focus-mode-row strong").inner_text()
    assert toolbar.locator(".focus-step [data-action='focus-cardio']").count() == 1
    assert page.locator("[data-action='focus-cardio']").count() == 1
    active = page.locator(".execution-series:has([aria-expanded=true].series-heading)")
    assert active.count() == 1
    assert active.locator("[data-field=load],[data-field=reps]").count() == 2
    assert active.locator("[data-field=rir]").is_visible()
    assert active.locator(".expand-sec-ico.is-open svg").is_visible()
    page.emulate_media(reduced_motion="reduce")
    picker = page.locator(".focus-exercise-list > summary")
    for opened in (True, False):
        picker.click()
        arrow = picker.evaluate("""el => {
            const css = getComputedStyle(el, '::after')
            return [el.parentElement.open, css.maskImage !== 'none',
                    new DOMMatrix(css.transform).a < 0, css.transitionDuration]
        }""")
        assert arrow == [opened, True, opened, "0s"], arrow
    page.emulate_media(reduced_motion="no-preference")
    tools = page.locator(".t1-exercise-actions")
    assert tools.count() == 1
    assert tools.locator('[data-action="add-set"]').is_visible()
    before = snapshot(page)
    memo = tools.locator('[data-action="exercise-memo"]')
    memo.click()
    assert tools.locator('[data-ex-note]').is_visible()
    memo.click()
    assert not tools.locator('[data-ex-note]').is_visible()
    prompts = []
    def cancel(dialog):
        prompts.append(dialog.message)
        dialog.dismiss()
    page.once("dialog", cancel)
    tools.locator('[data-action="flex-withdraw"]').click()
    assert prompts and 'retirar' in prompts[0]
    assert snapshot(page) == before
    for width in (320, 360, 390, 412, 768):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width
        actions = tools.locator(".focus-inline-action-group .icon-action-btn")
        assert actions.evaluate_all("els => els.map(el => el.dataset.action)") == [
            "add-set", "remove-set", "exercise-memo", "inline-swap-toggle", "flex-withdraw"]
        boxes = [el.bounding_box() for el in actions.all()]
        assert all(box and min(box["width"], box["height"]) >= 44 for box in boxes), boxes
        assert max(box["y"] for box in boxes) - min(box["y"] for box in boxes) < 2, boxes
        buttons = toolbar.locator(".focus-step button").all()
        assert len(buttons) == 3
        boxes = [button.bounding_box() for button in buttons]
        assert all(box and box["height"] >= 44 for box in boxes), boxes
        assert max(box["y"] for box in boxes) - min(box["y"] for box in boxes) < 2, boxes
        assert snapshot(page) == before
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator('[data-action="focus-next"]').click()
    assert "Exercício 2 de" in toolbar.locator(".focus-mode-row strong").inner_text()
    page.locator('[data-action="focus-prev"]').click()
    assert "Exercício 1 de" in toolbar.locator(".focus-mode-row strong").inner_text()
    assert snapshot(page) == before
    shots = ROOT / "screenshots"
    shots.mkdir(exist_ok=True)
    page.screenshot(path=str(shots / "focus-v89-compact.png"), full_page=True)
    assert not errors, errors
    browser.close()
print("PASS v89 compact focus toolbar.")
