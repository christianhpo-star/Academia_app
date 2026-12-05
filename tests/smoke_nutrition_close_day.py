"""Closing review: synthetic history, explicit confirmation, no duplicates."""
import json
from datetime import timedelta
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY,NOW,TODAY,ROOT,open_app,snapshot
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':320,'height':700},locale='pt-BR',timezone_id='America/Sao_Paulo')
    errors=[]
    page=open_app(ctx,{},errors)
    # A blank app intentionally has no persisted state until a normal save.
    page.locator('#home-step-count').fill('3200')
    page.locator('#home-steps-form button[type="submit"]').click()
    stored=snapshot(page)
    assert KEY in stored, 'Canonical state was not initialized by saving steps'
    stored[KEY]=page.evaluate("""() => {
      const s=JSON.parse(localStorage.getItem('forja.academia.v1'));
      const C=window.ForjaNutritionCatalog;
      s.nutrition.entries=[
        {id:'past-lunch',date:'2026-11-21',mealType:'lunch',items:[
          C.makeItem('taco:2011:346','custom',121,()=> 'past-food'),
          C.makeItem('photo:itambe-zero-morango-200g','pack',1,()=> 'past-extra')]},
        {id:'past-breakfast',date:'2026-11-21',mealType:'breakfast',items:[C.makeItem('photo:itambe-zero-morango-200g','pack',1,()=> 'past-yogurt')]}
      ];
      if(!window.ForjaNutrition.validArchive(s.nutrition))throw Error('Invalid fixture');
      return JSON.stringify(s);
    }""")
    page.close()
    page=open_app(ctx,stored,errors)
    assert page.locator('.home-day-close-card').count()==0
    page.clock.set_fixed_time(NOW+timedelta(hours=9))
    page.evaluate("window.dispatchEvent(new Event('pageshow'))")
    page.locator('[data-action="nutrition-close-day"]').click()
    form=page.locator('#nd-close-day')
    assert form.count()==1
    assert form.locator('button[type=submit]').is_disabled()
    assert not form.locator('[name="meal-lunch"]').is_checked()
    assert not form.locator('[name="meal-breakfast"]').is_checked()
    before=snapshot(page)
    form.locator('[name="meal-lunch"]').check()
    form.locator('[name="qty-lunch-0"]').fill('0')
    assert form.locator('button[type=submit]').is_disabled()
    form.locator('[name="qty-lunch-0"]').fill('123,5')
    form.locator('[name="item-lunch-1"]').uncheck()
    assert not form.locator('button[type=submit]').is_disabled()
    shots=ROOT/'screenshots'
    shots.mkdir(exist_ok=True)
    page.screenshot(path=str(shots/'nutrition-close-day-320.png'))
    assert snapshot(page)==before
    form.locator('button[type=submit]').click()
    assert page.locator('dialog[open]').count()==0
    entries=json.loads(snapshot(page)[KEY])['nutrition']['entries']
    today=[e for e in entries if e['date']==TODAY.isoformat()]
    assert len(today)==1 and today[0]['mealType']=='lunch'
    assert len(today[0]['items'])==1
    assert today[0]['items'][0]['quantity']==123.5
    past=[e for e in entries if e['date']!=TODAY.isoformat()]
    assert past==json.loads(stored[KEY])['nutrition']['entries']
    page.locator('[data-action="nutrition-close-day"]').click()
    assert page.locator('[name="meal-lunch"]').count()==0
    assert page.locator('[name="meal-breakfast"]').count()==1
    before_close=snapshot(page)
    page.locator('[data-nd="close"]').click()
    assert snapshot(page)==before_close
    page.locator('[data-action="nutrition-close-dismiss"]').click()
    assert page.locator('.home-day-close-card').count()==0
    assert not errors,errors
    browser.close()
print('PASS optional closing review')
