"""Synthetic meal plan import / export / reopen. No personal fixtures."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, ROOT, HTML, SCRIPTS, NOW, snapshot


def document(name, id_):
    return {'schemaVersion': 2, 'source': {'description': 'Synthetic document'},
            'meals': {'lunch': [{'id': id_, 'label': name, 'page': None,
              'groups': [{'label': 'Alimento', 'choices': [{'name': 'Item de teste', 'qty': 100, 'unit': 'g'}]}]}]}}


def open_app(context, stored, errors):
    page = context.new_page()
    page.on('pageerror', lambda _: errors.append('page error'))
    page.clock.set_fixed_time(NOW)
    page.set_content(HTML)
    page.evaluate("""seed => {
      window.__testStorage = {...seed};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__testStorage[k]??null;},
        setItem(k,v){window.__testStorage[k]=String(v);},
        removeItem(k){delete window.__testStorage[k];}
      }});
    }""", stored)
    page.add_style_tag(path=str(ROOT / 'styles.css'))
    for script in SCRIPTS:
        if script == 'nutrition-prescription-data.js':
            page.add_script_tag(content='window.ForjaPrescription='+json.dumps(document('Plano sintético inicial','legacy-fixture'))+';')
        else:
            page.add_script_tag(path=str(ROOT/script))
    page.locator('#screen h1').wait_for()
    return page


def state(page):
    return json.loads(snapshot(page)[KEY])


def main():
    errors=[]
    with sync_playwright() as p:
        opt={'headless':True}
        executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
        if executable: opt['executable_path']=executable
        browser=p.chromium.launch(**opt)
        context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
        page=open_app(context,{},errors)
        page.locator('#home-step-count').fill('1234')
        page.locator('#home-steps-form button[type="submit"]').click()
        baseline=state(page)
        page.locator('#nav [data-tab="nutrition"]').click()
        page.locator('[data-nd="diet"]').click()
        panel=page.locator('dialog[open]')
        assert panel.count()==1
        assert 'Plano sintético inicial' in panel.inner_text()
        raw=json.dumps(document('Plano sintético importado','local-fixture'),ensure_ascii=False,indent=2)
        file={'name':'synthetic.json','mimeType':'application/json','buffer':raw.encode()}
        inp=page.locator('#nd-local-plan-file')
        inp.set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{bad'})
        panel.get_by_text('Plano incompatível.',exact=False).wait_for()
        assert snapshot(page)[KEY]==json.dumps(baseline,separators=(',',':'),ensure_ascii=False) or state(page)==baseline
        inp.set_input_files(file)
        page.locator('#nd-local-plan-preview').wait_for(state='visible')
        assert state(page)==baseline
        page.locator('[data-nd="plan-cancel"]').click()
        assert state(page)==baseline
        inp.set_input_files(file)
        page.locator('#nd-local-plan-preview').wait_for(state='visible')
        for width in (320,390):
            page.set_viewport_size({'width':width,'height':844})
            assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        page.locator('[data-nd="plan-use"]').click()
        page.get_by_text('Plano sintético importado',exact=True).wait_for()
        after=state(page)
        assert after['nutrition']['localMealPlan']==raw
        restored=json.loads(json.dumps(after))
        del restored['nutrition']['localMealPlan']
        assert restored==baseline
        with page.expect_download() as download:
            page.locator('[data-nd="plan-export"]').click()
        assert download.value.path().read_text()==raw
        stored=snapshot(page)
        page.close()
        page=open_app(context,stored,errors)
        page.locator('#nav [data-tab="nutrition"]').click()
        page.locator('[data-nd="diet"]').click()
        page.get_by_text('Plano sintético importado',exact=True).wait_for()
        page.locator('[data-recipe-card="local-fixture"] summary').click()
        page.locator('[data-nd="plan-adjust"][data-recipe="local-fixture"]').click()
        assert page.locator('dialog.nd-editor[open]').count()==1
        assert state(page)['nutrition']['entries']==baseline['nutrition']['entries']
        assert state(page)['nutrition']['draft']['entry']['items'][0]['label']=='Item de teste'
        assert not errors
        browser.close()
    print('PASS local meal plan: invalid/cancel, explicit selection, no mutation of historical data, full document export, reopen, editable meal, 320/390px')


if __name__=='__main__':
    main()
