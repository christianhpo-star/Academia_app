"""Share a workout as a local transparent PNG, with only synthetic sessions."""
from workout_test_helpers import confirm_workout_finish
import json
import os
import shutil
import struct
from pathlib import Path
from playwright.sync_api import sync_playwright
from smoke_muscle_history import open_app, snapshot, KEY, DRAFT_KEY, ROOT
from smoke_abdomen import make_seed, start_plan, state_of

def saved_share(context, seed, errors, folder):
    page=open_app(context,seed,errors)
    page.add_style_tag(path=str(ROOT/'muay.css'))
    start_plan(page,'A')
    exercise=page.locator('[data-exercise="pulley-aberto"]')
    exercise.locator('[data-field="load"]').first.fill('43')
    exercise.locator('[data-field="reps"]').first.fill('10')
    exercise.locator('[data-field="rir"]').first.fill('2')
    exercise.locator('[data-action="complete-series"]').click()
    page.route('https://forja.test/assets/**',lambda r:r.fulfill(headers={'Access-Control-Allow-Origin':'*'},path=ROOT/r.request.url.split('forja.test/')[1]))
    page.evaluate("document.head.insertAdjacentHTML('afterbegin','<base href=\"https://forja.test/\">')")
    page.get_by_role('button',name='Salvar treino',exact=True).click()
    confirm_workout_finish(page)
    assert len(state_of(page)['sessions'])==1
    assert 'postWorkout' not in state_of(page)['sessions'][0]
    dialog=page.locator('.post-checkin')
    assert dialog.is_visible()
    assert dialog.locator('.post-hero').count()==1
    dialog.screenshot(path=str(folder/'post-strength.png'))
    assert dialog.locator('input[type=range][min="0"][max="10"]').count()==3
    dialog.locator('#post-fatigueScore').press('End')
    dialog.locator('#post-kneePain').press('Home')
    assert dialog.locator('output').all_inner_texts()==['10/10','0/10','—']
    page.set_viewport_size({'width':320,'height':640})
    assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    dialog.screenshot(path=str(folder/'post-strength-320.png'))
    page.set_viewport_size({'width':390,'height':844})
    dialog.locator('[type="submit"]').click()
    assert state_of(page)['sessions'][0]['postWorkout']=={'fatigueScore':10,'kneePain':0}
    state=state_of(page)
    assert len(state['sessions']) == 1
    assert len(state['sessions'][0]['entries']) == 1
    assert DRAFT_KEY not in snapshot(page)
    assert page.locator('.history-share-quick [data-action="share-open"]').count()==1
    baseline=snapshot(page)
    page.evaluate('window.__storageWrites=[]')
    page.locator('.history-share-quick [data-action="share-open"]').click()
    assert page.locator('.share-screen').count()==1
    assert page.locator('#share-canvas').count()==1
    page.get_by_text('Figurinha pronta: PNG transparente',exact=False).wait_for(timeout=15000)
    assert page.evaluate("""() => {
      const c=document.getElementById('share-canvas'),ctx=c.getContext('2d');
      if(c.width!==1080||c.height!==880)return false;
      const corner=ctx.getImageData(0,0,1,1).data[3];
      const top=ctx.getImageData(970,75,1,1).data[3];
      const body=ctx.getImageData(960,270,1,1).data[3];
      return corner===0&&top===0&&body===0&&ctx.getImageData(0,0,1080,880).data.some((x,i)=>i%4===3&&x>0);
    }"""),'Canvas must have a truly transparent border'
    assert page.locator('[data-action="share-download"]').is_enabled()
    for reply in ('false','undefined','{ok:false}', 'JSON.stringify({ok:false})','{ok:true}'):
        page.evaluate("document.querySelector('#toast').textContent=''; window.ForjaShareBridge={savePng:()=>("+reply+")}")
        page.locator('[data-action="share-download"]').click()
        page.wait_for_function("document.querySelector('#toast').textContent.length>0")
        assert ('PNG salvo' in page.locator('#toast').text_content())==(reply=='{ok:true}')
    page.evaluate('delete window.ForjaShareBridge')
    assert page.locator('input[type="file"]').count()>=2
    assert page.locator('#share-mode').input_value()=='volume'
    page.locator('.share-preview').screenshot(path=str(folder/'sticker-strength.png'))
    page.locator('[data-action="share-density"][data-value="full"]').click()
    page.locator('#share-mode').select_option('load')
    assert 'Maior carga' in page.locator('#share-canvas').get_attribute('aria-label')
    page.locator('[data-action="share-format"][data-value="story"]').click()
    page.get_by_text('Story pronto',exact=False).wait_for(timeout=10000)
    assert page.evaluate("() => {const c=document.querySelector('canvas#share-canvas');return c.height===1920 && c.getContext('2d').getImageData(0,0,1,1).data[3]===255}")
    assert page.locator('#share-hero').input_value()=='auto'
    for mode in ('m','f','both'):
        page.locator('#share-hero').select_option(mode)
        page.get_by_text('Story pronto',exact=False).wait_for(timeout=10000)
        assert page.evaluate("document.getElementById('share-canvas').getContext('2d').getImageData(1068,330,1,1).data[0]===166")
        page.locator('.share-preview').screenshot(path=str(folder/f'story-strength-{mode}.png'))
    page.locator('#share-hero').select_option('none')
    page.get_by_text('Story pronto',exact=False).wait_for(timeout=10000)
    page.locator('.share-preview').screenshot(path=str(folder/'story-strength.png'))
    page.locator('[data-action="share-format"][data-value="sticker"]').click()
    page.locator('[data-action="share-tone"][data-value="dark"]').click()
    page.get_by_text('Figurinha pronta',exact=False).wait_for(timeout=15000)
    assert page.evaluate('window.__storageWrites.length')==0
    assert snapshot(page)==baseline
    for width in (320,390,412,768):
        page.set_viewport_size({'width':width,'height':880})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),f'overflow {width}'
        preview=page.locator('#share-canvas').bounding_box()
        assert preview and preview['x']>=-1 and preview['x']+preview['width']<=width+1,preview
        if width in (320,390,412):
            page.locator('.share-preview').screenshot(path=str(folder/f'share-preview-{width}.png'))
    with page.expect_download() as download_info:
        page.locator('[data-action="share-download"]').click()
    transfer=download_info.value
    assert transfer.suggested_filename.startswith('forja-conquista-')
    data=Path(transfer.path()).read_bytes()
    assert data[:8]==b'\x89PNG\r\n\x1a\n'
    width,height,depth,color=struct.unpack('>IIBB',data[16:26])
    assert (width,height,depth,color)==(1080,880,8,6), (width,height,depth,color)
    assert snapshot(page)==baseline
    page.locator('[data-action="share-back"]').click()
    assert page.locator('.history-card').count()==1
    assert snapshot(page)==baseline
    # Latest session has exactly one sharing action, even when expanded.
    page.locator('.history-card > summary').first.click()
    assert page.locator('.history-record-wrap [data-action="share-open"]').count()==1
    page.locator('.history-record-wrap [data-action="share-open"]').click()
    assert page.locator('.share-screen').count()==1
    page.get_by_text('Figurinha pronta: PNG transparente',exact=False).wait_for(timeout=15000)
    page.locator('[data-action="share-back"]').click()
    assert state_of(page)==state
    assert not errors, errors
    page.close()

def no_leak_or_fake_stats(context, seed, errors):
    state=json.loads(seed[KEY])
    state['sessions']=[{
      'id':'empty-stats','day':'2026-11-22','timestamp':'2026-11-22T15:00:00Z',
      'planId':'A','entries':[],'notes':'SEGREDO NÃO PUBLICAR',
      'cardio':[{'type':'escada','minutes':8,'avgSpeed':7,'speedUnit':'machine_level'}],
    }]
    seed={**seed,KEY:json.dumps(state,ensure_ascii=False)}
    page=open_app(context,seed,errors)
    baseline=snapshot(page)
    page.locator('#nav [data-tab="history"]').click()
    page.locator('[data-action="share-open"]').first.click()
    page.get_by_text('Figurinha pronta: PNG transparente',exact=False).wait_for(timeout=15000)
    assert page.locator('#share-mode option[value="load"]').count()==0
    assert page.locator('#share-mode option[value="duration"]').count()==1
    assert page.evaluate('ForjaShareSummary.build(JSON.parse(window.__testStorage["forja.academia.v1"]),"empty-stats").largest === null')
    assert 'SEGREDO NÃO PUBLICAR' not in page.locator('.share-screen').inner_text()
    page.locator('#share-mode').select_option('duration')
    page.get_by_text('Figurinha pronta: PNG transparente',exact=False).wait_for(timeout=15000)
    assert snapshot(page)==baseline
    page.close()

def profile_heroes(context, seed, errors):
    page=open_app(context,seed,errors)
    page.set_default_timeout(5000)
    page.locator('[data-action="top-settings"]').first.click()
    page.locator('[data-pref="goal"]').first.click()
    page.locator('#profile-gender').select_option('feminino')
    assert state_of(page)['settings']['gender']=='feminino'
    for mode,count in [('m',1),('both',2),('none',0),('auto',1)]:
        page.locator(f'[data-action="hero-mascot-select"][data-value="{mode}"]').click()
        assert state_of(page)['settings']['heroMascot']==mode
        assert page.locator('.auth-mascot-badge').count()==count
    stored=snapshot(page)
    page.close()
    page=open_app(context,stored,errors)
    page.locator('#nav [data-tab="history"]').click()
    for name in ('pr-f','muaythai-f'):
        assert page.locator(f'.forja-empty-hero img[src$="mascote-{name}.webp"]').count()==1,name
    page.close()

def main():
    folder=ROOT/'screenshots'
    folder.mkdir(exist_ok=True)
    errors=[]
    with sync_playwright() as playwright:
        executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        options={'headless':True,'args':['--no-sandbox']}
        if executable:options['executable_path']=executable
        browser=playwright.chromium.launch(**options)
        context=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo',accept_downloads=True)
        seed=make_seed(context,errors)
        saved_share(context,seed,errors,folder)
        no_leak_or_fake_stats(context,seed,errors)
        profile_heroes(context,seed,errors)
        assert not errors, errors
        browser.close()
    print('PASS share: saved session and history, real alpha PNG, privacy, local read-only editor, formats, 320/390/412/768px')

if __name__=='__main__':main()
