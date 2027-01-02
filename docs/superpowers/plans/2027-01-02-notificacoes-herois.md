# Notificações com heróis — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No APK Android, avisos agendados de refeição, descanso, recuperação e rotina, com som, vibração e a voz de um herói do FORJA.

**Architecture:** O JavaScript decide *o que* avisar (módulos puros, testados em Node) e entrega uma lista de 14 dias à ponte Android própria. O Java decide só *quando disparar*: um único alarme encadeado, reagendado após reinício, atualização e mudança de relógio. O descanso mantém o alarme exato que já existe.

**Tech Stack:** JavaScript sem framework, Java (plugin Capacitor próprio), `node:test`, testes Java com `javac` (JDK 21), smokes Python com Playwright/Edge. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2027-01-02-notificacoes-herois-design.md` (ler junto; a tabela das 48 mensagens está lá).

## Global Constraints

- Preservar registros, chaves de armazenamento, assinatura e o APK em uso. Merge e publicação exigem autorização específica (`AGENTS.md`).
- Sem dependência nova e sem push por servidor. Web/PWA não mostra as opções nativas.
- Preferências só neste aparelho, chave `forja.notifications.v1`, fora de backup e sincronização.
- Nenhum sintoma, dado de saúde, nome de remédio ou item de rotina no texto de notificação.
- Silêncio 22:00–07:00 para Refeições e Recuperação; Rotina respeita o horário da pessoa; Descanso sempre.
- Refeições, Recuperação e Rotina começam desligadas. Horizonte: 14 dias.
- Validação proporcional ao risco (`docs/AI_WORKFLOW.md`); não alterar asserções existentes para fazer teste passar.
- `app.js` já é muito grande: lógica nova vai em arquivos próprios; em `app.js` só a ligação.

## Review Focus

1. Celular desligado por horas ou relógio alterado: não despejar avisos atrasados (tolerância de 2 h). Tarefa 4.
2. Recalcular várias vezes perto do horário: não repetir nem ressuscitar aviso já disparado. Tarefas 2 e 4.
3. Preferências corrompidas ou herói desconhecido: voltar ao padrão sem quebrar o app. Tarefa 2.
4. Tocar na notificação com registro em edição ou diálogo aberto: não descartar o que foi digitado. Tarefa 7.
5. Reabrir o app pelos recentes: não repetir a navegação de uma notificação antiga. Tarefa 5.

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `notification-heroes.js` (novo) | Heróis, mensagens, sorteio |
| `notification-plan.js` (novo) | Preferências, cálculo dos avisos, filtro de tela bloqueada |
| `notification-settings.js` (novo) | Painel de ajustes |
| `native/android-notifications/NotificationPolicy.java` (novo) | Horários e atrasos, sem API Android |
| `native/android-notifications/ForjaScheduler.java`, `ForjaPlanReceiver.java` (novos) | Alarme, canais, exibição, reagendamento |
| `native/android-notifications/res/` (novo) | Sons e ícone |
| `ForjaNotificationsPlugin.java`, `forja-notifications.js` | Novos métodos da ponte |
| `app.js`, `reminders.js` | Ligação e correção do joelho |
| `index.html`, `sw.js`, `scripts/stage_android_web.py`, `scripts/android_candidate.py`, `tests/check_assets.py` | Empacotamento |

---

### Task 0: Base limpa (depende do responsável)

A branch `feat/forja-1031-treino-evolucao` @ `564e424` tem cerca de 78 entradas não commitadas de outros lotes, inclusive em `app.js`. Commitar esta função em cima delas misturaria os lotes.

- [ ] **Step 1:** Ler `02 - Registro.md` e `01 - Projetos/Forja.md` da central; só seguir com `Em andamento por: Livre`, e assumir a titularidade.
- [ ] **Step 2:** Obter do responsável a decisão e autorização para commitar os lotes pendentes (a ordem produto → bump da receita já está anotada na central).
- [ ] **Step 3:** Criar a branch `feat/notificacoes-herois` a partir desse commit, em worktree própria (skill `superpowers:using-git-worktrees`). Levar spec e plano e commitá-los.
- [ ] **Step 4:** Registrar a linha de base: `node --test tests/*.test.cjs` e `py -B tests/check_assets.py`. Esperado: tudo PASS (última referência: 1.080/1.080).

### Task 1: Heróis e mensagens

**Files:** Create `notification-heroes.js`, `tests/notification-heroes.test.cjs`.

**Interfaces — Produces** (global `ForjaNotificationHeroes` e `module.exports`):
- `HEROES: {id, file, name, profile, tone, messages:{rest, meal, recovery, routine}}[]`, ids `caua freya dante rafael kenji hana luana maya kael zuri amara thiago`; `file` é o sufixo de `forja_hero_<file>.webp`; textos copiados da tabela da spec.
- `SURPRISE = 'surprise'`
- `render(heroId: string, kind: 'rest'|'meal'|'recovery'|'routine', mealType?: string): {title: string, body: string}` — `title` é o nome.
- `pick(pref: string, key: string, previousId?: string): string` — favorito, ou escolha determinística por `key` diferente de `previousId`.
- Formas das refeições: `breakfast` "Café da manhã" / "o café da manhã" / "do café da manhã"; `lunch` "Almoço"; `snack` "Lanche"; `dinner` "Jantar" (masculinas); `supper` "Ceia" / "a ceia" / "da ceia".

- [ ] **Step 1: Write the failing test**

```js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../notification-heroes.js');
const MEALS=['breakfast','lunch','snack','dinner','supper'];

test('12 heróis, sem marcador sobrando, com imagem no repositório',()=>{
  assert.equal(H.HEROES.length,12);
  for(const h of H.HEROES){
    assert.ok(fs.existsSync(path.join(__dirname,'..','assets/brand/heroes',`forja_hero_${h.file}.webp`)),h.id);
    for(const kind of ['rest','meal','recovery','routine'])for(const m of MEALS){
      const r=H.render(h.id,kind,m);
      assert.equal(r.title,h.name);
      assert.ok(r.body.length>0);
      assert.doesNotMatch(r.body,/[{}]/);
    }
    for(const kind of ['recovery','routine'])
      assert.doesNotMatch(H.render(h.id,kind).body,/\b(joelho|sono|dor|rem[eé]dio|medicamento|suplemento|peso)\b/i);
  }
});
test('preposição concorda com a refeição',()=>{
  assert.equal(H.render('dante','meal','lunch').body,'E o registro do almoço? Está no banco de reservas!');
  assert.equal(H.render('dante','meal','supper').body,'E o registro da ceia? Está no banco de reservas!');
});
test('favorito fixo; surpresa não repete o anterior',()=>{
  assert.equal(H.pick('kael','x','kael'),'kael');
  let prev='';
  for(let i=0;i<200;i++){const id=H.pick(H.SURPRISE,'k'+i,prev);assert.notEqual(id,prev);prev=id;}
});
```

- [ ] **Step 2:** `node --test tests/notification-heroes.test.cjs` → FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar `notification-heroes.js` no padrão IIFE de `reminders.js`.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** `git add notification-heroes.js tests/notification-heroes.test.cjs; git commit -m "feat(notificacoes): herois e mensagens"`

### Task 2: Cálculo dos avisos

**Files:** Create `notification-plan.js`, `tests/notification-plan.test.cjs`.

**Interfaces — Consumes:** `ForjaNotificationHeroes`, `ForjaDailyRoutine.status(archive, day)`.
**Produces** (global `ForjaNotificationPlan`):
- `KEY='forja.notifications.v1'`, `HORIZON_DAYS=14`
- `defaults(): Prefs` = `{version:1, hero:'surprise', rest:true, meals:{enabled:false, slots:{breakfast:{on:true,time:'09:00'}, lunch:{on:true,time:'13:00'}, snack:{on:false,time:'16:30'}, dinner:{on:true,time:'20:00'}, supper:{on:false,time:'21:30'}}}, recovery:false, routine:false}`
- `normalize(raw: any): Prefs` (campo inválido volta ao padrão; horário de refeição em silêncio também), `load(storage): Prefs`, `store(storage, prefs): boolean`
- `isQuiet(hhmm: string): boolean`, `recoveryAt(timestampMs: number): number`
- `build({state, prefs, now, kneePending}): Item[]`, ordenado no tempo. `kneePending: {id, timestamp}[]`.
- `Item = {id, type:'meal'|'recovery'|'routine', when?: 'YYYY-MM-DDTHH:mm', at?: number, title, body, hero, route}`. Refeição e rotina usam `when` (hora local); recuperação usa `at` (24 h absolutas). `hero` é o `file` do herói.
- Ids: `meal-<dia>-<tipo>`, `recovery-<sessionId>`, `routine-<dia>-<HHmm>`. Rotas: `meal:<tipo>`, `knee:<sessionId>`, `routine`, `workout`.

- [ ] **Step 1: Write the failing test**

```js
const test=require('node:test'),assert=require('node:assert/strict');
global.ForjaDailyRoutine=require('../daily-routine.js');
global.ForjaNotificationHeroes=require('../notification-heroes.js');
const P=require('../notification-plan.js'),R=global.ForjaDailyRoutine;
const at=(d,h=0,m=0)=>new Date(2027,0,d,h,m).getTime();
const prefs=change=>{const p=P.defaults();change(p);return p;};
const build=(state,p,now,kneePending=[])=>P.build({state,prefs:p,now,kneePending});

test('tudo desligado não gera avisos',()=>assert.deepEqual(build({},P.defaults(),at(2,10)),[]));

test('refeições: 14 dias, pula horário passado e refeição registrada',()=>{
  const state={nutrition:{entries:[{date:'2027-01-02',mealType:'dinner'}]}};
  const items=build(state,prefs(p=>p.meals.enabled=true),at(2,10));
  assert.deepEqual(items.filter(i=>i.when.startsWith('2027-01-02')).map(i=>i.id),['meal-2027-01-02-lunch']);
  assert.equal(items.length,1+13*3);
  assert.equal(items.at(-1).when,'2027-01-15T20:00');
  assert.equal(items[0].route,'meal:lunch');
});

test('no minuto do aviso ele não volta para a lista',()=>{
  const items=build({},prefs(p=>p.meals.enabled=true),at(2,13));
  assert.ok(!items.some(i=>i.id==='meal-2027-01-02-lunch'));
});

test('recuperação: 24 h, fora do silêncio, um aviso só',()=>{
  assert.equal(P.recoveryAt(at(1,18)),at(2,18));
  assert.equal(P.recoveryAt(at(1,23)),at(3,7));
  assert.equal(P.recoveryAt(at(1,5)),at(2,7));
  const pend=[{id:'velha',timestamp:new Date(at(0,10)).toISOString()},
    {id:'b',timestamp:new Date(at(2,9)).toISOString()},{id:'a',timestamp:new Date(at(1,18)).toISOString()}];
  const items=build({},prefs(p=>p.recovery=true),at(2,10),pend);
  assert.deepEqual(items.map(i=>[i.id,i.route]),[['recovery-a','knee:a']]);
});

test('rotina: um aviso por horário, mesmo em silêncio, sem nome do item',()=>{
  let a=R.addCustom(R.defaults(),'Losartana','23:00').archive;
  a=R.addCustom(a,'Vitamina D','23:00').archive;
  a=R.addCustom(a,'Água').archive;
  const p=prefs(x=>x.routine=true);
  const items=build({dailyRoutine:a},p,at(2,10));
  assert.equal(items.length,14);
  assert.equal(items[0].id,'routine-2027-01-02-2300');
  assert.doesNotMatch(items[0].title+items[0].body,/Losartana|Vitamina/);
  for(const s of a.customItems.filter(s=>s.time))a=R.toggleRecord(a,s.id,'2027-01-02').archive;
  assert.equal(build({dailyRoutine:a},p,at(2,10)).length,13);
});

test('armazenamento corrompido volta ao padrão',()=>{
  assert.deepEqual(P.normalize('x'),P.defaults());
  assert.equal(P.normalize({version:1,hero:'ninguem'}).hero,'surprise');
  assert.equal(P.load({getItem:()=>'{quebrado'}).recovery,false);
  const p=prefs(x=>x.meals.slots.supper.time='22:30');
  assert.equal(P.normalize(p).meals.slots.supper.time,'21:30');
});
```

- [ ] **Step 2:** `node --test tests/notification-plan.test.cjs` → FAIL.
- [ ] **Step 3:** Implementar. Datas sempre por `new Date(ano, mês, dia, h, min)`; só entram horários estritamente maiores que `now`. Com a lista já ordenada, o herói de cada item é `pick(prefs.hero, item.id, heróiDoItemAnterior)`.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** Commit `feat(notificacoes): calculo dos avisos`.

### Task 3: Joelho e texto seguro ao abrir o app

**Files:** Modify `reminders.js`, `app.js` (`dueKnee` ~l.1033; chamadas de `REM.assess`/`smartSchedulePreview` ~l.1411–1490), `notification-plan.js`; tests `tests/reminders.test.cjs`, `tests/smart-notifications.test.cjs`, `tests/notification-plan.test.cjs`, `tests/smoke_reminders.py`.

**Interfaces — Produces:**
- `REM.assess(state, day, context?)`, `REM.smartSchedulePreview(state, day, nowHour, context?)` com `context = {kneePending: Session[]}`; `reminders.js` deixa de ler `s.date`/`s.knee`.
- Em `app.js`: `kneeAwaiting()` (sessões sem resposta com trabalho confirmado em exercício de joelho); `dueKnee()` = `kneeAwaiting()` filtrado pela regra de 24 h atual; `remContext()` = `{kneePending: dueKnee()}`.
- `ForjaNotificationPlan.lockSafe(preview, prefs): preview`

- [ ] **Step 1:** Nos testes existentes, trocar só a montagem: sessões sintéticas passam a ser entregues em `context.kneePending`; asserções intactas. Adicionar em `notification-plan.test.cjs`:

```js
test('aviso ao abrir o app nunca leva dado de saúde',()=>{
  const preview={disabled:false,quietHours:false,items:[
    {id:'knee-pending',title:'Avaliação do joelho pendente',body:'joelho',signature:'1'},
    {id:'recovery-sleep',title:'Sono curto',body:'5h10 de sono',signature:'2'},
    {id:'weight-check',title:'Variação de peso',body:'pesagens',signature:'3'}]};
  const off=P.lockSafe(preview,P.defaults());
  for(const i of off.items){assert.equal(i.title,'FORJA');assert.equal(i.body,'Há uma sugestão de revisão esperando.');}
  const on=P.lockSafe(preview,prefs(p=>{p.recovery=true;p.hero='maya';}));
  assert.deepEqual(on.items.map(i=>i.id),['recovery-sleep','weight-check']);
  assert.equal(on.items[0].title,'Maya');
  assert.equal(on.items[1].title,'FORJA');
});
```

- [ ] **Step 2:** Em `smoke_reminders.py`, caso novo: sessão de 2 dias atrás, exercício com `knee:true`, série confirmada, `kneeNextDay:null` → o painel contém "Avaliação do joelho pendente".
- [ ] **Step 3:** Rodar os três testes Node e o smoke → os casos novos FALHAM.
- [ ] **Step 4:** Implementar; `syncNativeReminders()` passa o preview por `lockSafe`.
- [ ] **Step 5:** `node --test tests/*.test.cjs; py -B tests/smoke_reminders.py` → PASS. Commit `fix(lembretes): joelho e texto sem dado de saude`.

### Task 4: Política de horários em Java

**Files:** Create `native/android-notifications/NotificationPolicy.java`, `tests/native/NotificationPolicyTest.java`.

**Interfaces — Produces** (pacote `br.com.forja.app`, só `java.util`):
- `static final long MAX_LATE_MS = 7_200_000L`
- `static final class Item { final String id; final long at; Item(String id, long at) }`
- `static long localToEpoch(String when, TimeZone zone)` → `-1` se inválido
- `static List<Item> due(List<Item> items, long lastFired, long now)` → `lastFired < at <= now` e atraso até `MAX_LATE_MS`
- `static Item next(List<Item> items, long now)` → menor `at > now`, ou `null`

- [ ] **Step 1: Write the failing test**

```java
package br.com.forja.app;
import java.util.*;
public class NotificationPolicyTest {
    static int checks;
    static void ok(boolean yes){checks++;if(!yes)throw new AssertionError("case "+checks);}
    public static void main(String[] args){
        TimeZone sp=TimeZone.getTimeZone("America/Sao_Paulo"), manaus=TimeZone.getTimeZone("America/Manaus");
        long t=NotificationPolicy.localToEpoch("2027-01-02T13:00",sp);
        ok(t==1798905600000L);
        ok(NotificationPolicy.localToEpoch("2027-01-02T13:00",manaus)==t+3_600_000L);
        ok(NotificationPolicy.localToEpoch("2027-13-40T99:99",sp)==-1);
        ok(NotificationPolicy.localToEpoch(null,sp)==-1);
        List<NotificationPolicy.Item> l=Arrays.asList(new NotificationPolicy.Item("c",5000),
            new NotificationPolicy.Item("a",1000),new NotificationPolicy.Item("b",2000));
        ok(NotificationPolicy.due(l,0,2500).size()==2);
        ok(NotificationPolicy.due(l,2000,2500).isEmpty());
        ok(NotificationPolicy.due(l,0,5000+NotificationPolicy.MAX_LATE_MS+1).isEmpty());
        ok(NotificationPolicy.next(l,0).id.equals("a"));
        ok(NotificationPolicy.next(l,2000).id.equals("c"));
        ok(NotificationPolicy.next(l,5000)==null);
        System.out.println("PASS notification policy: "+checks+" assertions");
    }
}
```

- [ ] **Step 2:** Rodar (PowerShell) → falha de compilação:

```powershell
javac -d "$env:TEMP\forja-policy" native/android-notifications/NotificationPolicy.java tests/native/NotificationPolicyTest.java; if ($?) { java -cp "$env:TEMP\forja-policy" br.com.forja.app.NotificationPolicyTest }
```

- [ ] **Step 3:** Implementar (`Calendar` com `setLenient(false)`).
- [ ] **Step 4:** Mesmo comando → `PASS notification policy: 10 assertions`. Commit.

### Task 5: Parte Android e ponte

**Files:** Create `ForjaScheduler.java`, `ForjaPlanReceiver.java`, `res/drawable/ic_stat_forja.xml`, `res/raw/forja_{rest,meal,recovery,routine}.wav` (em `native/android-notifications/`), `scripts/make_notification_sounds.py`, `tests/notification-bridge.test.cjs`. Modify `ForjaNotificationsPlugin.java`, `forja-notifications.js`.

**Interfaces — Produces** (`ForjaNotificationsBridge`, todas resolvem `{status:'unavailable'}` fora do app):
- `schedulePlan(items)` → `{status:'scheduled'|'empty'|'denied', count}`; substitui o plano anterior
- `cancelPlan()` → cancela o alarme e apaga o plano guardado
- `testNotification({type, title, body, hero, route})` → `{status:'shown'|'denied'|'blocked'}`
- `consumeRoute()` → `{route}` (`''` se não houver)
- `scheduleRest(endAt, {title, body, hero}?)` — compatível com a chamada atual

Valores fixos:

| Canal | Importância | Som | Vibração (ms) |
| --- | --- | --- | --- |
| `forja-rest-v2` | alta | `forja_rest`: 3 bipes 880→1320 Hz, 0,9 s | 0,400,150,400,150,400 |
| `forja-meals` | padrão | `forja_meal`: 2 toques 660 Hz, 0,35 s | 0,120 |
| `forja-recovery` | padrão | `forja_recovery`: subida 440→550 Hz, 0,6 s | 0,200,200,200 |
| `forja-routine` | padrão | `forja_routine`: 1 toque 784 Hz, 0,25 s | 0,120,120,120 |
| `forja-suggestions` | padrão | do sistema | do sistema |

WAV 44,1 kHz mono 16 bits gerado pelo script (só biblioteca padrão); os três suaves a −12 dB. Remover os canais `forja-rest` e `forja-contextual`. Ícone pequeno: vetor branco de marreta, no lugar do ícone do app.

Regras do nativo: guardar o plano em `SharedPreferences` (`forja-plan`); **um** alarme por vez (`setAndAllowWhileIdle`, `RTC_WAKEUP`); ao disparar, exibir `due(...)`, gravar `lastFired` e armar `next(...)`. `ForjaPlanReceiver` trata o alarme, `BOOT_COMPLETED`, `MY_PACKAGE_REPLACED`, `TIME_SET` e `TIMEZONE_CHANGED`. Ícone grande lido de `public/assets/brand/heroes/forja_hero_<hero>.webp`; se faltar, notificar sem imagem. Validar: id `^[a-z0-9-]{1,60}$`, até 300 itens, título ≤120, corpo ≤300, `hero` `^[a-z_]{1,30}$`, rota `^(workout|routine|meal:[a-z]+|knee:[A-Za-z0-9-]{1,60})$`. A rota viaja como extra `forja_route`, com `requestCode` próprio por rota; é lida no `load()` e no `handleOnNewIntent`, removida após consumo e ignorada quando o app abre pelos recentes (`FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY`).

- [ ] **Step 1:** `notification-bridge.test.cjs` com `global.Capacitor` simulado: sem plugin, os quatro métodos novos devolvem `unavailable`; `schedulePlan` repassa `{items}`; `consumeRoute` com rota fora do padrão devolve `''`; `scheduleRest(endAt,{title:'Kael',body:'x',hero:'afro_m'})` repassa os campos. → FAIL.
- [ ] **Step 2:** Implementar a ponte → `node --test tests/notification-bridge.test.cjs tests/smart-notifications.test.cjs` PASS.
- [ ] **Step 3:** Implementar Java, script de sons e ícone. Gerar os WAV com `py -B scripts/make_notification_sounds.py`.
- [ ] **Step 4:** Repetir o comando da Tarefa 4 → PASS. A compilação Android é verificada na Tarefa 8.
- [ ] **Step 5:** Commit `feat(android): agendamento, canais, sons e rotas`.

### Task 6: Painel de ajustes (com aprovação da prévia)

**Files:** Create `previews/notificacoes-ajustes/index.html`, `notification-settings.js`, `tests/notification-settings.test.cjs`.

**Interfaces — Produces** (`ForjaNotificationSettings`):
- `render(prefs, {granted: boolean}): string` — uma linha por tipo (ligar, horários, "Testar aviso") e seletor "Herói dos avisos" com "Surpresa" + 12 imagens com nome
- `apply(prefs, action, data): {prefs}|{error}` — ações `notif-type` (`data.type`: `rest|meals|recovery|routine`), `notif-meal` (`data.meal`), `notif-time` (`data.meal`, `data.time`), `notif-hero` (`data.hero`)

- [ ] **Step 1:** Seguir a competência UX/DESIGN - WEB MOBILE (`AGENTS.md`) e montar a prévia com dados sintéticos: tudo desligado, refeições ligadas, permissão negada e seletor de herói, em 320/390/430 px, claro e escuro.
- [ ] **Step 2:** **Parar e obter aprovação do responsável.**
- [ ] **Step 3:** Teste: `apply` liga/desliga cada tipo sem mutar a entrada; `notif-time` com `'22:30'` devolve `{error}`; herói desconhecido devolve `{error}`; `render` com `granted:false` contém o caminho para os ajustes do Android. → FAIL.
- [ ] **Step 4:** Implementar conforme a prévia aprovada → PASS. Commit.

### Task 7: Ligação no app

**Files:** Modify `app.js`, `index.html` (três scripts novos após `daily-routine.js`), `styles.css`; Create `tests/smoke_notifications.py`.

**Interfaces — Consumes:** tarefas 1, 2, 5, 6.

Ligações:
- `queueNotificationSync()` (espera de 500 ms): sai cedo sem ponte, com `authGateState()` ou `loadFailure`; senão `schedulePlan(build(...))`, com `kneePending: kneeAwaiting()`. Chamar após cada `save()` bem-sucedido (caminhos v1 e v2), após as gravações que não passam por `save()` (`uniStorage.saveOtherState` ~l.2484 e ~l.2683, `uniStorage.finish` ~l.5478), na mudança de preferência, na inicialização, em `visibilitychange` e `pageshow`.
- Painel dentro de `renderReminderPreferences()`, só quando há ponte; ligar o primeiro tipo pede permissão.
- `applyMergedState`: se havia titular e ele mudou (`account_switch`/`sign_out`), `cancelPlan()` e desligar Refeições, Recuperação e Rotina (herói e horários ficam).
- `scheduleRestNotice`: com `prefs.rest` desligado, `cancelRest()` e sair; senão enviar herói e mensagem.
- `openNotificationRoute(route)`, após `consumeRoute()` na inicialização e ao voltar a ficar visível: com diálogo aberto ou entrada unilateral não salva, não navegar e avisar; `meal:x` → `diary.openTodayMeal(x)` (que retoma rascunho existente); `knee:id` → histórico, abrir e rolar até `details[data-history-id=id]`; `routine` → início; `workout` → treinos.
- Texto da rotina (~l.1599) passa a: "No aplicativo Android, você pode ligar avisos nos horários definidos. Não há indicação de doses perdidas. Você pode remover registros de hoje com Desfazer." Atualizar o comentário de `daily-routine.js`.

- [ ] **Step 1:** `smoke_notifications.py` com plugin simulado que registra chamadas: (a) ligar Refeições gera `schedulePlan` com `meal-<hoje+1>-lunch`; (b) registrar o almoço remove o almoço de hoje do próximo envio; (c) sair da conta chama `cancelPlan`; (d) rota `meal:lunch` abre o registro do almoço; (e) com um diálogo aberto, a rota não fecha o diálogo; (f) sem ponte, o painel não aparece e não há erro de console. → FAIL.
- [ ] **Step 2:** Implementar.
- [ ] **Step 3:** `py -B tests/smoke_notifications.py; py -B tests/smoke_daily_routine.py; py -B tests/smoke_reminders.py; node --test tests/*.test.cjs` → PASS. Commit.

### Task 8: Empacotamento e APK candidato

**Files:** Modify `sw.js`, `index.html`, `tests/check_assets.py`, `scripts/stage_android_web.py`, `scripts/android_candidate.py`, `tests/smoke_muay_media_pwa.py` (fixa o nome do cache `v108`).

- [ ] **Step 1:** Incluir os três JS (versionados, lista `APP_FILES`) e as 12 imagens `assets/brand/heroes/forja_hero_*.webp` (`VISUAL_FILES`) em `sw.js`, `ALLOWED` e `check_assets.py`. Subir a versão de `20270101-forja111` para `20270103-forja112` e o cache de `v108` para `v109`.
- [ ] **Step 2:** `py -B tests/check_assets.py; node --test tests/*.test.cjs` e os smokes completos (mudança estrutural) → PASS. Commit; este SHA é o novo `WEB`.
- [ ] **Step 3:** `py -B scripts/stage_android_web.py --ref HEAD --out "$env:TEMP\forja-stage"` → anotar a contagem (esperado 516 se a base tiver 501).
- [ ] **Step 4:** Na receita: `WEB`, `WEB_FILES`, `CODE, VERSION = 32, '1.0.32'`; trocar o destino `20261220-forja110` da reescrita do `index.html` pela versão nova (senão falha com "Missing or ambiguous pinned anchor"); permissões `VIBRATE` e `RECEIVE_BOOT_COMPLETED` nas duas verificações; receiver `.ForjaPlanReceiver` (`exported=false`, com as quatro ações do sistema); copiar os três Java novos e a pasta `res/` a partir de `WEB`. Conferir que as âncoras de `patches.json` em `app.js` continuam únicas.
- [ ] **Step 5:** Com autorização para baixar as dependências travadas: `py scripts/android_candidate.py --out "$env:TEMP\forja-rc-112"` → termina em `PASS FORJA RC br.com.forja.app 1.0.32 32`. Commit da receita separado.

### Task 9: Aceite no Samsung e registro

Instalar exige APK assinado pelo responsável e autorização. Não desinstalar nem limpar o app em uso.

- [ ] **Step 1:** Confirmar backup recuperável; instalar por cima da 1.0.31 (`adb -s <serial> install -r`) e conferir que treinos, refeições e rotina continuam.
- [ ] **Step 2:** Com o app fechado, um aviso de cada tipo: som, vibração, herói, texto na tela bloqueada e tela aberta ao tocar. Responsável aprova os sons de ouvido.
- [ ] **Step 3:** Doze, reinício do aparelho, mudança de fuso, permissão negada e revogada, canal silenciado, reabrir pelos recentes, "Vibrar na troca de fase".
- [ ] **Step 4:** Registrar o resultado na central e liberar a titularidade.
