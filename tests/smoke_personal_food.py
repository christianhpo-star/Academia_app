"""Use the real meal editor with an in-memory diary only."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MODULES = ['nutrition-goals','nutrition-plan-contract','nutrition','nutrition-catalog',
           'nutrition-prescription-data','nutrition-presets','nutrition-balance','nutrition-ui']
INIT = """()=>{
 const a=ForjaNutrition.archive(), state={nutrition:a};
 const nutrients={energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null};
 ['Bis','Esfiha de frango','Hambúrguer caseiro'].forEach((name,i)=>a.foods.push({
  id:'custom-'+i,name,preparation:'other',nutrientsPer100g:{...nutrients},
  source:{name:'Rótulo sintético',reference:'Somente fixture'}
 }));
 const initial=JSON.stringify(a.foods);
 const ui=ForjaNutritionUI.controller({get:()=>state,today:()=> '2026-12-19',
  commit:next=>{if(!ForjaNutrition.validArchive(next))throw Error('invalid archive');state.nutrition=next;return true},
  notify(){},refresh(){}});
 window.check=()=>({ids:state.nutrition.draft.entry.items.map(i=>i.foodId),
  preserved:initial===JSON.stringify(state.nutrition.foods)&&!state.nutrition.entries.length});
 ui.openTodayMeal('supper');
}"""

with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in (320,390,430):
        page=browser.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,locale='pt-BR')
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.abort())
        page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>')
        page.add_style_tag(content=(ROOT/'styles.css').read_text())
        for module in MODULES:
            page.add_script_tag(content=(ROOT/(module+'.js')).read_text())
        page.evaluate(INIT)
        for i,term in enumerate(['Bis','Esfirra','hamburger']):
            page.locator('#nd-search').fill(term)
            first=page.locator('#nd-results button').first
            assert first.get_attribute('data-id')=='custom-'+str(i),term
            assert page.locator('.nd-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            first.tap()
            assert page.evaluate('check()')=={'ids':['custom-'+str(n) for n in range(i+1)],'preserved':True}
        search=page.locator('#nd-search')
        search.fill('Esfirra especial XYZ')
        shortcut=page.locator('[data-nd="manual-search"]')
        shortcut.tap()
        label=page.locator('#nd-manual [name="label"]')
        assert label.input_value()=='Esfirra especial XYZ'
        quantity=page.locator('#nd-manual [name="quantity"]')
        quantity.fill('3')
        search.fill('Outro produto XYZ')
        shortcut.tap()
        assert label.input_value()=='Esfirra especial XYZ' and quantity.input_value()=='3'
        assert page.evaluate('check().preserved && check().ids.length===3')
        assert not errors,errors
        print('PASS personal food search and draft',width)
        page.close()
    browser.close()
