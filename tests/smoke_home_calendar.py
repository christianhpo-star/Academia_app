"""Home calendar and Health Connect disclosure, synthetic data only."""
import json
import os
from datetime import timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
from smoke_muscle_history import KEY, TODAY, NOW, ROOT, open_app
from smoke_abdomen import make_seed

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo')
    errors = []
    seed = make_seed(context, errors)
    state = json.loads(seed[KEY])
    day = TODAY.isoformat()
    yesterday = (TODAY-timedelta(days=1)).isoformat()
    exercise = next(e for e in state['exercises'] if e['group']=='A' and e.get('active'))
    cardio = [{'type':'esteira','minutes':10,'distanceKm':1.2}]
    session = dict(id='qa-gym',planId='A',day=day,timestamp=day+'T10:00:00Z',notes='',energy='normal',
                   kneeNextDay=None,cardio=cardio,entries=[dict(id=exercise['id'],pain=None,sets=[dict(load=20,reps=10,rir=2,warmup=False)])])
    state['sessions'] = [session,dict(session,id='qa-cardio',planId='FREE',entries=[],day=yesterday,timestamp=yesterday+'T10:00:00Z')]
    state['muay']['sessions'] = [dict(id='qa-muay',day=day,timestamp=day+'T15:00:00Z',place='academia',kind='aula',duration=50,
        intensity=7,fatigue='moderada',kneePain=None,notes='',activities=[dict(id='qa-jab',name='Jab',unit='min',quantity=3,sets=3,category='combination',side='total')])]
    end = int(NOW.timestamp()*1000)
    state['healthReadings'] = [dict(id='hc-sleep-'+day,kind='sleep',date=day,source='health-connect',origin='com.sec.android.app.shealth',
        recordId='sleep-demo',start=end-315*60000,measuredAt=end,syncedAt=end,
        stages=dict(awake=0,light=315*60000,deep=0,rem=0,sleeping=0,unknown=0))]
    state['weights'] = [dict(id='w',date=day,weight=88.5)]
    state['nutrition']['entries'] = [dict(id='meal',date=day,mealType='lunch',items=[
        open_app(context,seed,errors).evaluate("ForjaNutritionCatalog.makeItem('taco:2011:346','custom',121,()=> 'item')")])]
    state['sessions'].append(dict(session,id='qa-strength',day='2026-11-17',timestamp='2026-11-17T11:00:00Z',cardio=[]))
    state['muay']['sessions'].append(dict(state['muay']['sessions'][0],id='qa-other',day='2026-11-17',timestamp='2026-11-17T15:00:00Z'))
    if os.getenv('HOME_PREVIEW_EMPTY'):
        state['nutrition']['entries'] = []
    seed[KEY] = json.dumps(state)
    page = open_app(context,seed,errors)
    page.set_default_timeout(3500)
    page.add_style_tag(path=str(ROOT/'muay.css'))
    page.add_style_tag(path=str(ROOT/'unilateral-workout.css'))
    page.evaluate("""() => {
      window.ForjaAuthUI={renderHomeBanner:()=>''};
      window.ForjaHealthSessionUI={get:()=>({isStepsAutoConnected:()=>true,renderHomePending:()=>'',dailyEnergySummary:()=>({
        fullDay:true,totalKcal:959.2,activeKcal:210,readAt:Date.now(),items:[{label:'Gasto total · Health Connect',kcal:959.2}]
      })})};
    }""")
    page.locator('[data-action="home-energy-toggle"]').click()
    detail = page.locator('#home-energy-info')
    assert '210 kcal' in detail.inner_text() and 'Leitura' in detail.inner_text()
    page.locator('[data-action="home-energy-toggle"]').click()
    assert detail.is_hidden()
    today = page.locator('.active-week [aria-current]')
    assert 'Passos' not in page.locator('.home-activity-strip').inner_text()
    assert 'Gasto de hoje' not in page.locator('.home-activity-strip').inner_text()
    assert today.locator('b svg').count()==1 and today.locator('.week-more').inner_text()=='+'
    assert today.get_attribute('aria-label').endswith('Musculação e Muay Thai e Cardio')
    assert page.locator('.active-week button').nth(1).locator('b svg').count()==2
    assert page.locator('.active-week .week-more').count()==1
    assert page.locator('.active-week button').nth(5).locator('b svg').count()==1
    assert 'Musculação' not in page.locator('.active-week button').nth(5).get_attribute('aria-label')
    if os.getenv('HOME_PREVIEW_EMPTY'):
        import base64
        mascot = (ROOT/'assets/brand/forja-mascote-alimentacao.webp').read_bytes()
        page.locator('.home-nutrition-mascot').evaluate('(el,src)=>{el.src=src;return el.decode()}', 'data:image/webp;base64,'+base64.b64encode(mascot).decode())
    for theme in ('light','dark'):
        page.evaluate('v=>document.documentElement.dataset.theme=v',theme)
        for width in (320,390,768):
            page.set_viewport_size({'width':width,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert today.evaluate('b=>[...b.querySelectorAll("b > *")].every(s=>s.getBoundingClientRect().right<=b.getBoundingClientRect().right+1)')
            assert today.evaluate('b=>b.querySelector("b").offsetHeight===b.parentElement.children[1].querySelector("b").offsetHeight')
            if os.getenv('HOME_PREVIEW'):
                page.set_viewport_size({'width':width,'height':1200})
                page.set_viewport_size({'width':width,'height':page.locator('#screen').evaluate('el=>Math.ceil(el.lastElementChild.getBoundingClientRect().bottom)+85')})
                page.screenshot(path=str(Path(os.environ['HOME_PREVIEW'])/('home-'+('empty-' if os.getenv('HOME_PREVIEW_EMPTY') else '')+f'{theme}-{width}.png')),full_page=True)
    today.click()
    assert page.locator('#calendar-selected-heading').is_visible(),errors
    assert page.locator('.calendar-session').count()==0
    page.locator('.history-card > summary').first.click()
    assert 'Cardio' in page.locator('.cardio-history').inner_text()
    assert page.locator('.muay-record').is_visible()
    assert not errors,errors
    browser.close()
print('PASS home calendar and energy')
