"""FORJA: avisos no celular ligados ao app, com a ponte Android simulada."""
import functools,http.server,json,os,re,shutil,threading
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

def launch(context,errors,native=True,status='granted',answer='granted',route='',seed=None,gate=False):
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
 page.evaluate('value=>{window.__gate=value}',gate)
 page.add_style_tag(path=str(ROOT/'styles.css'))
 if native:
  page.evaluate(PLUGIN,{'status':status,'answer':answer,'route':route})
  page.add_script_tag(path=str(ROOT/BRIDGE))
 for script in SCRIPTS:
  # Guarda os ganchos que o app entrega à nuvem, para simular a saída da conta sem rede.
  if script=='app.js':page.evaluate("""()=>{const s=window.ForjaCloudSync,create=s.create;window.ForjaCloudSync={...s,create:o=>{
   window.__cloud=o;const real=create(o),snapshot=real.getSnapshot.bind(real);
   return {...real,getSnapshot:()=>window.__gate?{...snapshot(),ownerUid:'uid-sintetico',authResolved:false}:snapshot()}}}}""")
  page.add_script_tag(path=str(ROOT/script))
 page.wait_for_selector('#screen h1')
 return page

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def launch_served(context,url,errors,seed=None):
 page=context.new_page()
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.on('dialog',lambda d:d.accept())
 page.add_init_script('if(!sessionStorage.getItem("seeded")){sessionStorage.setItem("seeded","1");localStorage.clear();'
  'for(const [k,v] of Object.entries(%s))localStorage.setItem(k,v);localStorage.setItem("forja.first-access.v1","done");}'%json.dumps(seed or {}))
 page.add_init_script("""Object.defineProperty(window,'ForjaUnilateralWorkoutUI',{configurable:true,set(api){
  Object.defineProperty(window,'ForjaUnilateralWorkoutUI',{configurable:true,writable:true,value:{...api,create:o=>{
   const real=api.create(o);return {...real,hasUnsavedInput:()=>window.__unsaved===true||real.hasUnsavedInput()}}}})}})""")
 page.add_init_script('('+PLUGIN+')({status:"granted",answer:"granted"})')
 page.add_init_script(path=str(ROOT/BRIDGE))
 page.goto(url,wait_until='load')
 page.wait_for_selector('#screen h1')
 return page

def send_route(page,route):
 page.evaluate("value=>{window.__setRoute(value);window.__listener({})}",route)
 page.wait_for_timeout(300)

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

 # Conta ainda não confirmada: o toque espera, e abre assim que a confirmação chega.
 page=launch(context,errors,route='meal:dinner',seed=store,gate=True)
 page.wait_for_timeout(400)
 assert page.locator('dialog[open] #nd-meal').count()==0,'nada do diário antes de confirmar a conta'
 page.evaluate("()=>{window.__gate=false;window.__cloud.onStatus({user:null,authResolved:true,isolationBlocked:false})}")
 page.wait_for_selector('dialog[open] #nd-meal',state='attached',timeout=5000)
 page.close()

 # Se a confirmação mostrar que a conta mudou, o toque antigo é descartado.
 page=launch(context,errors,route='meal:dinner',seed={**store,'forja.cloud.owner.v1':'uid-sintetico'},gate=True)
 page.wait_for_timeout(400)
 page.evaluate("()=>{window.__gate=false;window.__cloud.onStatus({user:null,authResolved:true,isolationBlocked:false})}")
 page.wait_for_timeout(400)
 assert calls(page,'cancelPlan') and page.locator('dialog[open] #nd-meal').count()==0
 page.close()

 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/index.html'%server.server_address[1]
 served=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',service_workers='block')

 # Valores por lado ainda não confirmados: o toque não pode trocar de tela.
 page=launch_served(served,url,errors)
 page.locator('#nav [data-tab="progress"]').click()
 page.evaluate("()=>{window.__unsaved=true}")
 send_route(page,'meal:lunch')
 assert page.locator('dialog[open]').count()==0
 assert page.locator('#nav [data-tab="progress"]').get_attribute('aria-current')=='page'
 page.close()

 # Rotina ocultada nesta abertura: tocar no aviso dela mostra o cartão outra vez.
 page=launch_served(served,url,errors)
 page.locator('[data-action="routine-manage"]').first.click()
 page.locator('#daily-routine-form summary').nth(0).click()
 page.locator('#routine-medication-label').fill('Item sintetico')
 page.locator('#routine-medication-time').fill('08:00')
 page.locator('#daily-routine-form button[type="submit"]').click()
 page.locator('#nav [data-tab="home"]').click()
 assert 'Sem alertas externos' not in page.locator('.routine-info').text_content()
 page.locator('[data-action="routine-hide"]').click()
 page.locator('#nav [data-tab="progress"]').click()
 send_route(page,'routine')
 page.wait_for_selector('#routine-live .daily-routine',timeout=5000)
 page.close()

 # Backup em formato novo restaurado: os avisos são recalculados na hora.
 backup=json.loads(store['forja.academia.v1']);backup['version']=2
 page=launch_served(served,url,errors,seed={PREFS:store[PREFS]})
 page.wait_for_timeout(900)
 before=len(calls(page,'schedulePlan'))
 page.locator('.top-settings').click()
 page.set_input_files('#import-file',{'name':'sintetico.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
 page.wait_for_function("document.getElementById('import-file').value===''",timeout=10000)
 ids=plan_ids(page)
 assert json.loads(page.evaluate("localStorage.getItem('forja.academia.v1')"))['version']==2,'o restauro precisa passar pelo formato novo'
 assert len(calls(page,'schedulePlan'))>before,'restaurar deve recalcular os avisos'
 assert 'meal-%s-lunch'%today not in ids
 page.close()
 server.shutdown()

 assert not errors,errors
 browser.close()
print('PASS notifications: sem ponte, permissão, agendamento, herói, registro, rotas e descanso')
