"""FORJA DVC theme checks on synthetic home data."""
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, open_app

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, args=["--no-sandbox"])
    errors = []
    page = open_app(browser.new_context(viewport={"width":390,"height":844}, locale="pt-BR"), {}, errors)
    shots = ROOT / "screenshots"
    shots.mkdir(exist_ok=True)
    for theme in ("dark", "light"):
        page.evaluate("t => {if(t==='light') document.documentElement.dataset.theme=t; else delete document.documentElement.dataset.theme}", theme)
        for width in (320,390,412):
            page.set_viewport_size({"width":width,"height":844})
            page.screenshot(path=str(shots/f"home-dvc-{theme}-{width}.png"), animations="disabled")
            assert page.evaluate("document.documentElement.scrollWidth") <= width+1
            mark = page.locator(".brandmark").first
            assert mark.is_visible()
            assert mark.evaluate("el=>getComputedStyle(el).backgroundColor") == "rgb(153, 0, 0)"
            print("DVC", theme, width, page.evaluate("getComputedStyle(document.body).backgroundColor"))
    assert not errors, errors
    browser.close()
