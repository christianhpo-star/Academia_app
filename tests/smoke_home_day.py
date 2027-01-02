"""Daily hub: recorded nutrition, today shortcut and non-destructive navigation."""
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, open_app, snapshot, TODAY

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"],**({"executable_path":__import__("os").environ["CHROMIUM_PATH"]} if __import__("os").environ.get("CHROMIUM_PATH") else {}))
    context=browser.new_context(viewport={"width":390,"height":844},locale="pt-BR")
    errors=[]
    page=open_app(context,{},errors)
    assert page.locator(".home-day-heading time").get_attribute("datetime")==TODAY.isoformat()
    assert page.locator(".home-primary").count()==1
    assert "Comeu algo?" in page.locator(".home-nutrition-link").inner_text()
    assert "Alimentação de hoje" not in page.locator(".home-nutrition-link").inner_text()
    assert "Toque para registrar" not in page.locator(".home-nutrition-link").inner_text()
    assert page.locator(".home-nutrition-track").count()==0
    before=snapshot(page)
    page.locator('[data-home-today="true"]').click()
    assert page.locator("#nd-date").input_value()==TODAY.isoformat()
    page.locator('[data-nd="previous"]').click()
    assert page.locator("#nd-date").input_value()!=TODAY.isoformat()
    page.locator('#nav [data-tab="home"]').click()
    page.locator('[data-home-today="true"]').click()
    assert page.locator("#nd-date").input_value()==TODAY.isoformat()
    page.locator('#nav [data-tab="home"]').click()
    assert snapshot(page)==before
    for width in (320,360,390,412,768):
        page.set_viewport_size({"width":width,"height":844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
        assert page.locator(".home-nutrition-link").bounding_box()["height"]>=44
    page.locator("#home-step-count").fill("8500")
    page.locator("#home-steps-form button[type=submit]").click()
    assert "8500" in page.locator("#home-step-count").input_value()
    assert page.locator(".home-steps-total").inner_text()!="Sem registro"
    shots=ROOT/"screenshots"
    shots.mkdir(exist_ok=True)
    page.set_viewport_size({"width":390,"height":844})
    page.screenshot(path=str(shots/"navigation-home-v90.png"),full_page=True)
    assert not errors,errors
    browser.close()
print("PASS daily hub and today navigation.")
