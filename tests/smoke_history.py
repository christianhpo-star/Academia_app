"""UX10: history short by default, progressive paging, accordion, Muay shortcuts."""
import json,os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
html=re.sub(r'<script defer src="./[^"]+"></script>','',(ROOT/'index.html').read_text())
html=re.sub(r'<link rel="stylesheet" href="./styles.css\\?v=[^"]+" />','',html)
scripts=['data.js','training-sets.js','engine.js','muay.js','calendar.js','flex.js','free-workout.js','dose.js','focus.js','catalog-advice.js','body-measures.js','activity.js','health-import.js','nutrition-goals.js','goal-planner.js','reminders.js','daily-routine.js','nutrition.js','nutrition-catalog.js','nutrition-balance.js','nutrition-ui.js','evolution-dashboard.js','cardio.js','unilateral-bootstrap.js','pr-engine.js','app.js']
with sync_playwright() as p:
    path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    opts={'headless':True,'args':['--no-sandbox']}
    if path:opts['executable_path']=path
    browser=p.chromium.launch(**opts)
    context=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.clock.set_fixed_time("2026-11-15T12:00:00Z")
    page.set_content(html)
    page.evaluate("""() => {
      window.__storage={};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__storage[k]??null},setItem(k,v){window.__storage[k]=String(v)},
        removeItem(k){delete window.__storage[k]}
      }});
    }""")
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for script in scripts:page.add_script_tag(path=str(ROOT/script))
    page.wait_for_selector('#screen h1')
    page.evaluate("""() => {
      const v=JSON.parse(window.__storage['forja.academia.v1']||'null')||{
        version:1,referenceDefaultsVersion:1,
        settings:{startWeight:88.3,targetWeight:82,goalDate:'2027-01-14'},
        weights:[{id:'w',date:'2026-10-30',weight:88.3}],
        exercises:window.AcademiaData.exercises, sessions:[],muay:{sessions:[],draft:null},
        bodyMeasurements:[]
      };
      for(let i=0;i<9;i++){
        const d='2026-11-'+String(14-i).padStart(2,'0');
        v.sessions.push({id:'synthetic-strength-'+i,planId:'B',day:d,timestamp:d+'T14:00:00Z',
          entries:[{id:'supino-halteres',pain:null,sets:[{load:20+i,reps:10,rir:2,warmup:false}]}],
          notes:'',energy:'normal',kneeNextDay:null});
      }
      for(let i=0;i<7;i++){
        const d='2026-11-'+String(14-i).padStart(2,'0');
        v.muay.sessions.push({id:'synthetic-muay-'+i,day:d,timestamp:d+'T15:00:00Z',
          place:'academia',kind:'aula',duration:50,intensity:7,fatigue:'moderada',kneePain:null,notes:'',
          activities:[{id:'synthetic-activity-'+i,name:'Jab + direto + chute',unit:'min',quantity:3,sets:3,category:'combination',side:'total'}]});
      }
      localStorage.setItem('forja.academia.v1',JSON.stringify(v));
    }""")
    snapshot=page.evaluate('structuredClone(window.__storage)')
    page.close()
    page=context.new_page()
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.clock.set_fixed_time("2026-11-15T12:00:00Z")
    page.set_content(html)
    page.evaluate("""seed => {
      window.__storage={...seed};
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem(k){return window.__storage[k]??null},setItem(k,v){window.__storage[k]=String(v)},
        removeItem(k){delete window.__storage[k]}
      }});
    }""",snapshot)
    page.add_style_tag(path=str(ROOT/'styles.css'))
    for script in scripts:page.add_script_tag(path=str(ROOT/script))
    page.get_by_role('button',name='Histórico',exact=True).click()
    assert page.locator('.history-card').count()==1
    first=page.locator('.history-card > summary').first
    assert first.locator('time').get_attribute('datetime')=='2026-11-14'
    assert first.locator('.block-glyph').get_attribute('aria-label')=='Bloco B'
    assert first.locator('.lift-stats > span').count()==5
    assert first.locator('.lift-stats > span').nth(2).get_attribute('aria-label')=='Séries efetivas: 1'
    assert '200 kg' in first.inner_text()
    first.locator('[data-action="history-volume"]').click()
    assert first.locator('.lift-explanation').is_visible()
    first.locator('[data-action="history-volume"]').click()
    assert page.locator('.history-record-wrap [data-action="history-repeat"]').count()==1
    assert first.locator('.lifting-preview').is_visible()
    assert page.locator('.muay-record').count()==1
    assert page.locator('.history-card[open]').count()==0
    assert page.locator('.muay-record[open]').count()==0
    assert page.locator('.history-calendar-fold').count()==1
    assert page.locator('.history-calendar-fold[open]').count()==1
    page.locator('.history-card > summary').first.click()
    assert page.locator('.history-card[open]').count()==1
    assert page.locator('.history-details summary').first.is_visible()
    page.locator('.history-details summary').first.click()
    assert page.locator('.lift-sets').first.is_visible()
    assert page.locator('.lift-sets tbody tr').first.locator('td').all_inner_texts()==['20 kg/halter','10','2']
    page.locator('.muay-record > summary').first.click()
    assert page.locator('.muay-record[open]').count()==1
    page.locator('[data-action="history-more"][data-kind="strength"]').click()
    assert page.locator('.history-card').count()==3
    assert page.locator('.muay-record,.volume-chart').count()==0
    page.locator('[data-action="history-more"][data-kind="strength"]').click()
    assert page.locator('.history-card').count()==8
    page.locator('[data-action="history-more"][data-kind="strength"]').click()
    assert page.locator('.history-card').count()==9
    assert page.locator('[data-action="history-more"][data-kind="strength"]').count()==0
    page.locator('[data-action="history-filter"][data-kind="all"]').click()
    assert page.locator('.volume-chart').count()==1
    page.locator('[data-action="history-more"][data-kind="muay"]').click()
    assert page.locator('.muay-record').count()==3
    assert page.locator('.history-card,.volume-chart').count()==0
    page.locator('[data-action="history-more"][data-kind="muay"]').click()
    assert page.locator('.muay-record').count()==7
    assert page.locator('[data-action="history-more"][data-kind="muay"]').count()==0
    page.locator('.history-calendar-fold > summary').click()
    assert page.locator('.history-calendar-fold[open]').count()==0
    page.locator('.history-calendar-fold > summary').click()
    assert page.locator('.history-calendar-fold[open]').count()==1
    page.set_viewport_size({'width':320,'height':700})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # The academy editor now provides three quick block modes, not old presets.
    page.get_by_role('button',name='Início',exact=True).click()
    page.locator('[data-action="open-muay"]').click()
    page.get_by_role('button',name='Aula na academia').click()
    start_btn=page.locator('[data-action="muay-start"]')
    if start_btn.count(): start_btn.click()
    page.locator('[data-action="muay-quick-add"]').click()
    assert page.locator('.muay-academy-record').count()==1
    assert '50 repetições por lado' in page.locator('.muay-academy-record').first.inner_text()
    assert page.locator('.muay-academy-modes button').count()==3
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    draft=json.loads(page.evaluate('window.__storage["forja.academia.v1"]'))['muay']['draft']
    assert draft['activities'][0]['side']=='each'
    assert errors==[],errors
    browser.close()
    print('PASS UX10: history 1+1 and 3+5, accordions, filters and fast Muay controls at 320px')
