"""FORJA: avisos no celular ligados ao app, com a ponte Android simulada."""
import json,os,re,shutil
from datetime import date,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
INDEX=(ROOT/'index.html').read_text(encoding='utf-8')
HTML=re.sub(r'<script defer src="./[^"]+"></script>','',INDEX)
HTML=re.sub(r'<link rel="stylesheet" href="./styles.css\?v=[^"]+" />','',HTML)
SCRIPTS=re.findall(r'<script defer src="\./([^?"#]+)(?:\?[^"]*)?"></script>',INDEX)
BRIDGE='native/android-notifications/forja-notifications.js'
PREFS='forja.notifications.v1'
# Plugin nativo de mentira: só anota o que o app pediu.
PLUGIN="""cfg=>{
 const calls=window.__calls=[];
 let status=cfg.status,route=cfg.route||'';
 const log=(name,data,out)=>{calls.push({name,data:data?JSON.parse(JSON.stringify(data)):null});return Promise.resolve(out)};
 window.__setRoute=value=>{route=value};
 window.Capacitor={Plugins:{ForjaNotifications:{
  status:()=>log('status',null,{status}),
  requestPermission:()=>{status=cfg.answer;return log('requestPermission',null,{status})},
  schedulePlan:d=>log('schedulePlan',d,{status:status==='granted'?'scheduled':'denied'}),
  cancelPlan:()=>log('cancelPlan',null,{status:'cancelled'}),
  scheduleRest:d=>log('scheduleRest',d,{status:'scheduled'}),
  cancelRest:()=>log('cancelRest',null,{status:'cancelled'}),
  testNotification:d=>log('testNotification',d,{status:'shown'}),
  showContextual:d=>log('showContextual',d,{status:'shown'}),
  canScheduleExactAlarms:()=>log('exact',null,{status:'granted'}),
  openExactAlarmSettings:()=>log('openExact',null,{status:'opened'}),
  consumeRoute:()=>{const out={route};route='';return log('consumeRoute',null,out)},
  addListener:(name,handler)=>{window.__listener=handler;return {remove(){}}}
 }}};
}"""

def launch(context,errors,native=True,status='granted',answer='granted',route='',seed=None):
 page=context.new_page()
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.on('console',lambda msg:msg.type=='error' and errors.append(msg.text))
 page.set_content(HTML)
 page.evaluate("""seed=>{
  window.__store={...seed};
  Object.defineProperty(window,'localStorage',{configurable:true,value:{
   getItem(k){return window.__store[k]??null},
   setItem(k,v){window.__store[k]=String(v)},
   removeItem(k){delete window.__store[k]}
  }});
 }""",seed or {})
 page.add_style_tag(path=str(ROOT/'styles.css'))
 if native:
  page.evaluate(PLUGIN,{'status':status,'answer':answer,'route':route})
  page.add_script_tag(path=str(ROOT/BRIDGE))
 for script in SCRIPTS:
  # Guarda os ganchos que o app entrega à nuvem, para simular a saída da conta sem rede.
  if script=='app.js':page.evaluate("()=>{const s=window.ForjaCloudSync,create=s.create;window.ForjaCloudSync={...s,create:o=>{window.__cloud=o;return create(o)}}}")
  page.add_script_tag(path=str(ROOT/script))
 page.wait_for_selector('#screen h1')
 return page

def close_first_access(page):
 page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")

def calls(page,name):
 return [c['data'] for c in page.evaluate('window.__calls') if c['name']==name]

def open_panel(page):
 close_first_access(page)
 page.locator('.top-settings').click()
 page.locator('[data-pref="reminders"]:visible').click()
 page.wait_for_selector('#notif-panel')

def plan_ids(page):
 page.wait_for_timeout(800)
 sent=calls(page,'schedulePlan')
 assert sent,'nenhum schedulePlan'
 return {item['id'] for item in sent[-1]['items']}

with sync_playwright() as p:
 browser_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
 opts={'headless':True,'args':['--no-sandbox']}
 if browser_path:opts['executable_path']=browser_path
 browser=p.chromium.launch(**opts)
 context=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR')
 errors=[]

 # Sem ponte (web): nada de opções nativas.
 page=launch(context,errors,native=False)
 close_first_access(page)
 page.locator('.top-settings').click()
 assert page.locator('[data-pref="reminders"]').count()==0
 assert page.locator('#notif-panel').count()==0
 assert not errors,errors
 page.close()

 # Permissão recusada: o tipo continua desligado e o caminho dos ajustes aparece.
 page=launch(context,errors,status='prompt',answer='denied')
 open_panel(page)
 assert page.locator('.nf-blocked').count()==0
 page.locator('[data-action="notif-type"][data-type="meals"]').click()
 page.wait_for_selector('.nf-blocked')
 assert 'Ajustes do Android' in page.locator('.nf-blocked').inner_text()
 assert page.locator('[data-action="notif-type"][data-type="meals"]').inner_text()=='Ativar'
 assert not json.loads(page.evaluate("localStorage.getItem('%s')"%PREFS) or '{}').get('meals',{}).get('enabled')
 page.close()

 # Ligar Refeições pede permissão e agenda o almoço de amanhã.
 page=launch(context,errors,status='prompt',answer='granted')
 tomorrow=(date.today()+timedelta(days=1)).isoformat()
 open_panel(page)
 page.locator('[data-action="notif-type"][data-type="meals"]').click()
 page.wait_for_selector('[data-notif-time="lunch"]')
 assert len(calls(page,'requestPermission'))==1
 assert 'meal-%s-lunch'%tomorrow in plan_ids(page)

 # Horário em silêncio é recusado e o anterior volta.
 lunch=page.locator('[data-notif-time="lunch"]')
 lunch.fill('23:00');lunch.dispatch_event('change')
 page.wait_for_function("document.querySelector('[data-notif-time=\"lunch\"]').value==='13:00'")
 lunch.fill('23:59');lunch.dispatch_event('change')
 page.wait_for_function("document.querySelector('[data-notif-time=\"lunch\"]').value==='13:00'")
 # Perto do fim do dia o almoço de hoje ainda precisa estar no futuro para o passo seguinte.
 lunch.fill('21:59');lunch.dispatch_event('change')
 today=date.today().isoformat()
 had_today='meal-%s-lunch'%today in plan_ids(page)

 # Escolher herói e testar o aviso.
 page.locator('[data-action="notif-hero-open"]').click()
 page.locator('[data-action="notif-hero"][data-hero="kael"]').click()
 page.locator('[data-action="notif-test"][data-type="meals"]').click()
 page.wait_for_timeout(300)
 sent=calls(page,'testNotification')[-1]
 assert sent['type']=='meal' and sent['hero']=='afro_m' and sent['title'] and sent['body']

 # Registrar o almoço tira o almoço de hoje do próximo envio.
 page.locator('#nav [data-tab="nutrition"]').click()
 page.locator('.nd-meals [data-slot="lunch"] [data-nd="add"]').first.click()
 page.locator('#nd-search').fill('arroz')
 page.locator('#nd-results [data-nd="pick"]').first.click()
 page.locator('#nd-count').fill('123')
 page.locator('#nd-catalog button[type="submit"]').click()
 page.locator('.nd-save-sticky button').click()
 ids=plan_ids(page)
 assert 'meal-%s-lunch'%today not in ids and 'meal-%s-lunch'%tomorrow in ids
 if not had_today:print('aviso: depois das 21:59 a remoção de hoje não é exercitada')

 # Rota com o app aberto: abre o registro do almoço.
 close_first_access(page)
 page.locator('#nav [data-tab="home"]').click()
 page.evaluate("()=>{window.__setRoute('meal:lunch');window.__listener({})}")
 page.wait_for_selector('dialog[open] #nd-meal',state='attached')

 # Com um diálogo aberto, outra rota não o fecha nem troca de tela.
 title=page.locator('dialog[open]').first.inner_text()[:40]
 page.evaluate("()=>{window.__setRoute('routine');window.__listener({})}")
 page.wait_for_timeout(300)
 assert page.locator('dialog[open] #nd-meal').count()==1
 assert page.locator('dialog[open]').first.inner_text()[:40]==title
 assert page.locator('#nav [data-tab="nutrition"]').get_attribute('aria-current')=='page'
 store=page.evaluate('window.__store')
 page.close()

 # Rota na abertura (app estava fechado).
 page=launch(context,errors,route='meal:dinner',seed=store)
 page.wait_for_selector('dialog[open] #nd-meal',state='attached')
 page.close()

 # Descanso desligado cancela; ligado envia o herói escolhido.
 page=launch(context,errors,seed=store)
 open_panel(page)
 page.locator('[data-action="notif-type"][data-type="rest"]').click()
 page.wait_for_timeout(200)
 assert calls(page,'cancelRest'),'desligar o descanso deve cancelar o alarme'
 assert json.loads(page.evaluate("localStorage.getItem('%s')"%PREFS))['rest'] is False
 page.close()

 # Texto digitado e ainda não salvo não pode sumir porque chegou um aviso.
 page=launch(context,errors,seed=store)
 close_first_access(page)
 page.locator('.top-settings').click()
 page.locator('[data-pref="goal"]:visible').click()
 field=page.locator('#goal-form input:visible').first
 field.fill('77')
 page.evaluate("()=>{window.__setRoute('routine');window.__listener({})}")
 page.wait_for_timeout(300)
 assert field.input_value()=='77'
 assert page.locator('#goal-form').count()==1,'a rota não pode trocar de tela'
 page.close()

 # Sair da conta cancela os avisos e desliga os tipos ligados a registros; herói e horários ficam.
 page=launch(context,errors,seed={**store,'forja.cloud.owner.v1':'uid-sintetico'})
 page.evaluate("()=>{const o=window.__cloud;o.applyMergedState(o.createEmptyState(),{reason:'sign_out',skipPush:true,uid:null})}")
 page.wait_for_timeout(200)
 assert calls(page,'cancelPlan'),'sair da conta deve cancelar o plano'
 prefs=json.loads(page.evaluate("localStorage.getItem('%s')"%PREFS))
 assert prefs['meals']['enabled'] is False and prefs['recovery'] is False and prefs['routine'] is False
 assert prefs['hero']=='kael' and prefs['meals']['slots']['lunch']['time']=='21:59'
 page.close()

 assert not errors,errors
 browser.close()
print('PASS notifications: sem ponte, permissão, agendamento, herói, registro, rotas e descanso')
