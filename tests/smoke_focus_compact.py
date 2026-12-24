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
    tools = page.locator(".focus-exercise-tools")
    assert tools.count() == 1
    assert not tools.evaluate("el => el.open")
    assert page.locator('[data-action="add-set"]').is_visible()
    assert not tools.locator('[data-action="quick-current"]').is_visible()
    before = snapshot(page)
    tools.locator("summary").click()
    assert tools.evaluate("el => el.open")
    assert tools.locator('[data-action="quick-current"]').is_visible()
    assert snapshot(page) == before, "Opening options changed draft"
    tools.locator("summary").click()
    assert not tools.evaluate("el => el.open")
    assert snapshot(page) == before, "Closing options changed draft"
    for width in (320, 360, 390, 412, 768):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width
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
