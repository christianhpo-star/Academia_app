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


def open_app(context, stored, errors, legacy=True):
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
            doc = document('Plano sintético inicial','legacy-fixture') if legacy else {'schemaVersion': 2, 'meals': {}}
            page.add_script_tag(content='window.ForjaPrescription='+json.dumps(doc)+';')
        else:
            page.add_script_tag(path=str(ROOT/script))
    page.locator('#screen h1').wait_for()
    return page


def state(page):
    return json.loads(snapshot(page)[KEY])


def backup_file(value):
    return {'name': 'synthetic-backup.json', 'mimeType': 'application/json',
            'buffer': json.dumps(value, ensure_ascii=False).encode('utf-8')}


def export_backup(page, action='export-json'):
    page.locator('.top-settings').click()
    page.locator('[data-pref="data"]:visible' if action=='export-json' else '[data-pref="export"]:visible').click()
    with page.expect_download() as download:
        page.locator('[data-action="' + action + '"]').click()
    return json.loads(download.value.path().read_text(encoding='utf-8'))


def import_backup(page, value, accept=True):
    page.locator('.top-settings').click()
    decisions=[]
    def answer(dialog):
        decisions.append(dialog.message)
        if accept:
            dialog.accept()
        else:
            dialog.dismiss()
    page.once('dialog', answer)
    with page.expect_event('dialog') as event:
        page.locator('#import-file').set_input_files(backup_file(value))
    assert event.value.type == 'confirm'
    assert len(decisions)==1
    return decisions[0]


def backup_roundtrip(context, stored, errors, raw):
    # Use a synthetic archive with explicitly different goals, to catch
    # accidental merges against defaults in a clean installation.
    seed=json.loads(stored[KEY])
    seed['settings'].update(startWeight=72,targetWeight=75,goalDate='2027-04-01')
    seed['weights']=[{'id':'synthetic-baseline','date':'2026-11-01','weight':72,'initial':True}]
    # Reference loads on existing exercises are owner data and must survive.
    local_ex=next(e for e in seed['exercises'] if e['id']=='supino-halteres')
    local_ex['example']=[{'load':v,'reps':'','rir':'','warmup':i==0} for i,v in enumerate([11,13,15,15])]
    seed['nutrition']['settings']['priorPrescriptionTarget']={
        'id':'synthetic-prior-reference','from':'2026-10-10','source':'professional',
        'formula':'synthetic-reference','profile':None,
        'values':{'energyKcal':1900,'proteinG':110,'carbsG':190,'fatG':50,'fiberG':None}}
    seed['nutrition']['settings']['targets']=[{
        'id':'synthetic-manual-goal','from':'2026-11-22','source':'manual','formula':'manual-v1',
        'profile':None,'values':{'energyKcal':2300,'proteinG':120,'carbsG':275,'fatG':80,'fiberG':25}}]
    # A saved meal and an unfinished meal must both survive the trip.
    meal=json.loads(json.dumps(seed['nutrition']['draft']['entry']))
    meal['id']='synthetic-saved-meal'
    for i, item in enumerate(meal['items']):
        item['id']='synthetic-saved-item-'+str(i)
    seed['nutrition']['entries']=[meal]
    source=open_app(context,{KEY:json.dumps(seed)},errors,legacy=False)
    before=state(source)
    assert before['nutrition']['settings']==seed['nutrition']['settings']
    assert before['exercises']==seed['exercises']
    source.locator('#nav [data-tab="nutrition"]').click()
    source.locator('.nd-head-goals').click()
    assert source.locator('[data-nd="apply-professional"]').count()==1
    reference=source.locator('.nd-professional-recipe')
    assert '1.900' in reference.inner_text() and 'Referência profissional salva' in reference.inner_text()
    assert state(source)==before
    source.once('dialog', lambda d: d.accept())
    source.locator('[data-nd="close"]').click()
    assert source.locator('dialog[open]').count()==0
    exported=export_backup(source)
    assert exported==before
    assert exported['nutrition']['localMealPlan']==raw
    assert state(source)==before
    analysis_export=export_backup(source,'export-ai')
    assert 'localMealPlan' not in analysis_export['state']['nutrition']
    assert state(source)==before
    source.close()

    # Legacy plan export embeds the whole document, without writing storage.
    legacy=open_app(context,{},errors)
    assert KEY not in snapshot(legacy)
    legacy_backup=export_backup(legacy)
    assert json.loads(legacy_backup['nutrition']['localMealPlan'])==document('Plano sintético inicial','legacy-fixture')
    assert KEY not in snapshot(legacy)
    legacy.close()

    # Fresh runtime without a bundled prescription: no fictional options.
    target=open_app(context,{},errors,legacy=False)
    assert KEY not in snapshot(target)
    target.locator('.top-settings').click()
    target.locator('[data-pref="goal"]:visible').click()
    for selector in ('#initial-weight','#target-weight','#goal-date'):
        assert target.locator(selector).input_value()==''
    assert 'Não informado' in target.locator('#goal-form').inner_text()
    pristine=export_backup(target)
    assert pristine['weights']==[]
    assert all(pristine['settings'][k] is None for k in ('startWeight','targetWeight','goalDate'))
    assert not any(e.get('example') for e in pristine['exercises'])
    assert pristine['nutrition']['settings']['targets']==[]
    assert KEY not in snapshot(target)
    target.locator('#nav [data-tab="nutrition"]').click()
    target.get_by_text('Toque em uma refeição abaixo',exact=True).wait_for()
    target.locator('.nd-head-goals').click()
    assert target.locator('[data-nd="apply-professional"]').count()==0
    target.once('dialog', lambda d: d.accept())
    target.locator('[data-nd="close"]').click()
    assert target.locator('dialog[open]').count()==0
    target.locator('[data-nd="diet"]').click()
    target.get_by_text('Nenhum plano disponível.',exact=False).wait_for()
    assert target.locator('[data-nd="plan-export"]').count()==0
    target.locator('[data-nd="close"]').click()
    cancelled=import_backup(target,exported,accept=False)
    assert 'carregados neste aparelho' in cancelled
    assert KEY not in snapshot(target)
    accepted=import_backup(target,exported)
    assert 'carregados neste aparelho' in accepted
    target.locator('#toast').get_by_text('Backup importado com sucesso.',exact=True).wait_for()
    assert state(target)==exported
    saved=snapshot(target)
    target.close()

    target=open_app(context,saved,errors,legacy=False)
    assert state(target)==exported
    target.locator('#nav [data-tab="nutrition"]').click()
    target.locator('[data-nd="diet"]').click()
    target.get_by_text('Plano sintético importado',exact=True).wait_for()
    target.locator('[data-nd="close"]').click()

    # Existing selections and goals take priority, even if a different backup
    # has the same meal ID. An older backup without the field still merges.
    incoming=json.loads(json.dumps(exported))
    incoming['nutrition']['localMealPlan']=json.dumps(document('Outro plano sintético','other-fixture'))
    incoming['settings']['targetWeight']=80
    incoming['nutrition']['settings']['targets'][0]['values']['energyKcal']=2500
    incoming['nutrition']['entries'][0]['notes']='Não sobrescrever'
    message=import_backup(target,incoming)
    assert 'mesclados aos atuais' in message and 'plano local atual será mantido' in message
    target.locator('#toast').get_by_text('Backup mesclado.',exact=False).wait_for()
    merged=state(target)
    assert merged['nutrition']['localMealPlan']==raw
    assert merged['settings']==exported['settings']
    assert merged['nutrition']['settings']==exported['nutrition']['settings']
    assert merged['nutrition']['entries']==exported['nutrition']['entries']
    assert merged['nutrition']['draft']==exported['nutrition']['draft']

    old=json.loads(json.dumps(incoming))
    del old['nutrition']['localMealPlan']
    import_backup(target,old)
    target.locator('#toast').get_by_text('Backup mesclado.',exact=False).wait_for()
    assert state(target)['nutrition']['localMealPlan']==raw

    invalid=json.loads(json.dumps(exported))
    invalid['nutrition']['localMealPlan']='{bad'
    primary=snapshot(target)[KEY]
    target.locator('.top-settings').click()
    target.locator('#import-file').set_input_files(backup_file(invalid))
    target.locator('#toast').get_by_text('Não foi possível importar:',exact=False).wait_for()
    assert snapshot(target)[KEY]==primary

    # A quota/storage error must leave both stored and live state intact.
    target.evaluate("""() => {
      const setter=localStorage.setItem.bind(localStorage);
      localStorage.setItem=(k,v)=>{if(k==='forja.academia.v1')throw Error('synthetic quota');setter(k,v);};
    }""")
    changed=json.loads(json.dumps(exported))
    changed['weights'].append({'id':'synthetic-extra','date':'2026-11-19','weight':73})
    import_backup(target,changed)
    target.locator('#toast').get_by_text('Importação não concluída.',exact=False).wait_for()
    assert snapshot(target)[KEY]==primary
    assert export_backup(target)==json.loads(primary)
    target.close()

    # An older archive without any plan remains usable on an empty bundle.
    old_target=open_app(context,{},errors,legacy=False)
    import_backup(old_target,old)
    old_target.locator('#toast').get_by_text('Backup importado com sucesso.',exact=True).wait_for()
    assert 'localMealPlan' not in state(old_target)['nutrition']
    old_target.locator('#nav [data-tab="nutrition"]').click()
    old_target.locator('[data-nd="diet"]').click()
    old_target.get_by_text('Nenhum plano disponível.',exact=False).wait_for()
    old_target.close()
    print('PASS synthetic backup: full restore, older format, cancel, merge, invalid plan, storage failure and excluded AI document')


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
        stored=snapshot(page)
        page.close()
        backup_roundtrip(context,stored,errors,raw)
        assert not errors
        browser.close()
    print('PASS local meal plan: invalid/cancel, explicit selection, no mutation of historical data, full document export, reopen, editable meal, 320/390px')


if __name__=='__main__':
    main()
