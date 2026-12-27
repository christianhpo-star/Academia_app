"""Synthetic strength history: fixed metric slots, mixed sets and read-only disclosure."""
import base64
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from smoke_muscle_history import ROOT, KEY, open_app, snapshot
from smoke_abdomen import make_seed


def exercise(name, load, reps, count):
    return dict(id=name, pain=0, sets=[
        dict(load=load, reps=reps, rir=1, warmup=False) for _ in range(count)])


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    context = browser.new_context(locale='pt-BR', viewport={'width':390,'height':1500})
    errors = []
    data = make_seed(context, errors)
    state = json.loads(data[KEY])
    rows = [exercise('agachamento-hack',1,1,1),exercise('leg-press',220,10,4),
            exercise('extensora',65,11,3),exercise('agachamento-livre',90,12,3)]
    rows[1]['sets'][2].update(reps=6,drops=[dict(load=170,reps=6,rir=1)])
    rows[2]['note']='Ajuste do banco'
    state['sessions'] = [
        dict(id='demo-'+str(n),day=day,timestamp=day+'T10:00:00Z',planId='C',energy='intenso',notes='',
             kneeNextDay=0,entries=entries)
        for n,(day,entries) in enumerate([('2026-11-21',rows),('2026-11-18',[exercise('leg-press',180,10,4)])])]
    data[KEY]=json.dumps(state)
    page=open_app(context,data,errors)
    page.set_default_timeout(5000)
    for sheet in ['muay.css','unilateral-workout.css']:
        page.add_style_tag(path=str(ROOT/sheet))
    page.evaluate("""() => {
      window.ForjaHealthSessionUI={get:()=>({sessionSummary:id=>id==='workout:demo-0'?{minutes:65,kcal:442}:null})};
    }""")
    page.locator('#nav [data-tab="history"]').click()
    home=page.locator('.history-record-wrap').first
    stats=home.locator('.lift-stats')
    assert stats.evaluate("el=>[...el.children].map(c=>(c.querySelector('[data-hc3-private]')||c.lastChild).textContent)")==['65 min','4','11','442 kcal','1'], (errors,stats.inner_text())
    assert page.locator('.lift-stats').count()==1
    page.locator('[data-action="history-more"][data-kind="strength"]').click()
    assert page.locator('.history-filter[data-kind="strength"][aria-pressed="true"]').is_visible()
    assert page.locator('.lift-stats').nth(1).locator('span').nth(3).inner_text()=='—'
    before=snapshot(page)
    folder=os.getenv('HOME_PREVIEW')
    if folder:
        for image in home.locator('.lift-thumb img').all():
            name=Path(image.get_attribute('src')).name
            encoded=base64.b64encode((ROOT/'assets/exercises'/name).read_bytes()).decode()
            image.evaluate('(img,url)=>{img.loading="eager";img.src=url;return img.decode()}', 'data:image/webp;base64,'+encoded)
    page.emulate_media(reduced_motion='reduce')
    for theme in ('light','dark'):
        page.evaluate('v=>document.documentElement.dataset.theme=v',theme)
        for width in (320,390,768):
            page.set_viewport_size({'width':width,'height':1500})
            assert stats.evaluate("""el=>el.scrollWidth<=el.clientWidth+1 && [...el.children].every(c=>Math.abs(c.getBoundingClientRect().top+c.offsetHeight/2-el.getBoundingClientRect().top-el.offsetHeight/2)<2)"""), (theme,width)
            for mode in ('closed','open'):
                if mode=='open':
                    home.locator('.lift-heading').click()
                    home.locator('.lift-exercise > summary').nth(1).click()
                    assert home.locator('.lift-drop').first.is_visible()
                    assert '170 kg' in home.locator('.lift-drop').inner_text()
                assert home.evaluate('el=>el.scrollWidth<=el.clientWidth+1'),(theme,width,mode)
                if folder:
                    home.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                    home.screenshot(path=str(Path(folder)/f'lift-{theme}-{width}-{mode}.png'))
            home.locator('.lift-exercise > summary').nth(1).click()
            home.locator('.lift-heading').click()
    page.evaluate("document.querySelectorAll('[data-hc3-private]').forEach(el=>el.remove())")
    assert stats.locator('.metric-placeholder:visible').count()==2
    assert snapshot(page)[KEY]==before[KEY]
    assert not errors,errors
    browser.close()
print('PASS fixed strength summary and expanded history in both themes')
