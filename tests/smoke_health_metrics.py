"""HC2 browser regression using synthetic records, never real health data."""
import json
import os
import shutil
from datetime import timedelta
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, KEY, TODAY, NOW, open_app, snapshot

def stored(page):
    return json.loads(snapshot(page)[KEY])

with sync_playwright() as p:
    options={'headless':True,'args':['--no-sandbox']}
    binary=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    if binary:options['executable_path']=binary
    browser=p.chromium.launch(**options)
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo')
    errors=[]
    page=open_app(ctx,{},errors)
    page.locator('#home-step-count').fill('1000')
    page.locator('#home-steps-form button[type="submit"]').click()
    base=stored(page)
    day=TODAY.isoformat()
    epoch=int(NOW.timestamp()*1000)
    end=int((NOW-timedelta(hours=3)).timestamp()*1000)
    synthetic=page.evaluate("""({base,day,epoch,end})=>{
      const H=window.ForjaHealthImport;
      let state=structuredClone(base);
      const common={date:day,origin:'com.example.synthetic',measuredAt:end};
      for(const [kind,row] of [
        ['weight',{...common,recordId:'w',value:80.5}],
        ['bodyFat',{...common,recordId:'f',value:21.5}],
        ['basal',{...common,recordId:'b',value:1750}],
        ['sleep',{...common,recordId:'s',start:end-8*3600000,stages:{awake:3600000,light:3*3600000,deep:2*3600000,rem:2*3600000,sleeping:0,unknown:0}}]
      ]){
        const result=H.applyMetricBatch(state,{status:'ok',kind,day,epochMillis:epoch,rows:[row]},day);
        if(result.error)throw Error(result.error);
        state.weights=result.weights;state.healthReadings=result.healthReadings;
      }
      return state;
    }""",{'base':base,'day':day,'epoch':epoch,'end':end})
    assert len(synthetic['healthReadings'])==3
    assert synthetic['weights'][0]['source']=='health-connect'
    # Read through the real load/backup validation, not by injecting display HTML.
    loaded=open_app(ctx,{KEY:json.dumps(synthetic)},errors)
    loaded.on('dialog',lambda d:d.accept())
    assert '80,5 kg' in loaded.locator('.home-weight-current').inner_text()
    loaded.locator('.home-recovery-tile > summary').click()
    assert '7h 00min de sono' in loaded.locator('.health-sleep-context').inner_text()
    baseline=snapshot(loaded)
    loaded.locator('#nav [data-tab="progress"]').click()
    loaded.locator('#evo-tab-weight').click()
    card=loaded.locator('.health-readings-card')
    loaded.locator('details:has(> .health-readings-card) > summary').click()
    assert card.is_visible()
    assert 'Health Connect' in card.inner_text()
    assert card.locator('.health-reading-group').count()==3
    card.locator('.health-reading-group').last.locator('summary').click()
    assert 'REM: 120 min' in card.inner_text()
    for width in (320,390,430):
        loaded.set_viewport_size({'width':width,'height':844})
        assert loaded.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        shots=ROOT/'screenshots';shots.mkdir(exist_ok=True)
        loaded.screenshot(path=str(shots/f'health-metrics-{width}.png'),full_page=True)
    assert snapshot(loaded)==baseline
    # Existing editor changes only the selected observed weight, with confirmation.
    loaded.locator('#nav [data-tab="home"]').click()
    loaded.locator('[data-action="home-weight-open"]').click()
    loaded.locator('#new-weight').fill('81')
    loaded.locator('#weight-form button[type="submit"]').click()
    updated=stored(loaded)
    assert updated['weights'][0]['weight']==81 and updated['weights'][0]['source']=='manual'
    assert 'recordId' not in updated['weights'][0]
    assert updated['healthReadings']==synthetic['healthReadings']
    assert updated['nutrition']['settings']['targets']==base['nutrition']['settings']['targets']
    # Import through the actual JSON handler twice: same day manual weight wins,
    # health observations are not duplicated and goals stay intact.
    for _ in range(2):
        loaded.locator('#import-file').set_input_files({'name':'synthetic-health-backup.json','mimeType':'application/json','buffer':json.dumps(synthetic).encode()})
        loaded.get_by_text('Backup mesclado. Dados anteriores preservados.',exact=False).wait_for(timeout=10000)
        current=stored(loaded)
        assert len(current['weights'])==1 and current['weights'][0]['weight']==81
        assert len(current['healthReadings'])==3
        assert current['nutrition']['settings']['targets']==base['nutrition']['settings']['targets']
    assert not errors,errors
    browser.close()
print('PASS HC2 browser: history, source, sleep stages, manual correction and idempotent backup')
