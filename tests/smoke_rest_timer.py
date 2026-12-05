"""Optional manual rest timer: time, persistence boundaries and responsive UI."""
from datetime import timedelta
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, NOW, open_app, snapshot

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width":390,"height":844}, locale="pt-BR")
    errors = []
    page = open_app(context, {}, errors)
    page.locator('#nav [data-tab="plans"]').click()
    page.locator('[data-action="start"][data-plan="A"]').click()
    page.locator('[data-action="focus-toggle"]').click()
    panel = page.locator("#focus-rest")
    time = panel.locator("#focus-rest-time")
    button = panel.locator('[data-action="rest-toggle"]')
    duration = panel.locator("#focus-rest-duration")
    assert panel.count() == 1
    assert time.inner_text() == "--:--"
    assert duration.input_value() == "90"
    before = snapshot(page)
    duration.select_option("60")
    button.click()
    assert time.inner_text() == "01:00"
    assert duration.is_disabled()
    assert button.inner_text() == "Parar"
    assert snapshot(page) == before
    page.clock.set_fixed_time(NOW + timedelta(seconds=23))
    page.evaluate("window.dispatchEvent(new Event('pageshow'))")
    assert time.inner_text() == "00:37"
    page.locator('[data-action="focus-next"]').click()
    assert time.inner_text() == "00:37"
    page.locator('[data-action="focus-toggle"]').click()
    assert panel.count() == 0
    page.locator('[data-action="focus-toggle"]').click()
    assert time.inner_text() == "00:37"
    assert snapshot(page) == before
    page.clock.set_fixed_time(NOW + timedelta(seconds=80))
    page.evaluate("window.dispatchEvent(new Event('pageshow'))")
    assert time.inner_text() == "00:00"
    assert panel.locator("#focus-rest-status").inner_text() == "Descanso concluído."
    assert duration.is_enabled()
    assert button.inner_text() == "Iniciar"
    duration.select_option("120")
    button.click()
    assert time.inner_text() == "02:00"
    button.click()
    assert time.inner_text() == "--:--"
    assert snapshot(page) == before
    for width in (320,360,390,412,768):
        page.set_viewport_size({"width":width,"height":844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), width
        assert button.bounding_box()["height"] >= 44
        assert duration.bounding_box()["height"] >= 44
    shots = ROOT / "screenshots"
    shots.mkdir(exist_ok=True)
    page.set_viewport_size({"width":390,"height":844})
    button.click()
    page.screenshot(path=str(shots / "focus-v89-rest.png"), full_page=True)
    assert snapshot(page) == before
    assert not errors, errors
    browser.close()
print("PASS optional rest timer.")
