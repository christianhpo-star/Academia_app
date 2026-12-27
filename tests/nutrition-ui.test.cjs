const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../nutrition.js'),CAT=require('../nutrition-catalog.js'),UI=require('../nutrition-ui.js');
test('diário vazio tem cinco refeições, sem metas inventadas',()=>{
 const html=UI.render({archive:N.archive(),date:'2026-11-15'});
 for(const label of ['Café da manhã','Almoço','Lanche','Jantar','Ceia','Configurar metas','Não representa o consumo total do dia'])assert.ok(html.includes(label));
 assert.equal((html.match(/class="card nd-meal"/g)||[]).length,5);assert.doesNotMatch(html,/id="nd-manual"/);
});
test('snapshot estimado segue separado e editável; textos são escapados',()=>{
 const item=CAT.makeItem('local:doce-cascao-acai-trufado-branco-500ml','whole',1,p=>p+'1');item.label='<script>alert(1)</script>';
 const e={id:'meal1',date:'2026-11-15',mealType:'snack',items:[item]};
 const html=UI.render({archive:{...N.archive(),entries:[e]},date:e.date});
 assert.match(html,/814,4/);assert.match(html,/615,4/);assert.match(html,/confiança baixa/);assert.match(html,/data-nd="edit"/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
 assert.equal(N.observedTotals([e],e.date).totals.energyKcal,null);
});

test('café da manhã mantém alimentos e porções editáveis em lista recolhida',()=>{
 const id=prefix=>prefix+'-synthetic';
 const yogurt=CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,id);
 const banana=CAT.makeItem('ref:generic-173944','medium',1,id);
 const meal={id:'breakfast-synth',date:'2026-11-15',mealType:'breakfast',items:[
   {...yogurt,id:'yogurt-synth'},{...banana,id:'banana-synth'}
 ]};
 const archive=N.archive();
 archive.entries.push(meal);
 const html=UI.render({archive,date:meal.date});
 assert.doesNotMatch(html,/class="nd-meal-macro/);
 assert.equal((html.match(/class="nd-food-line"/g)||[]).length,2);
 assert.match(html,/data-item-index="0" aria-label="Editar Itambé/);
 assert.match(html,/data-item-index="1" aria-label="Editar Banana/);
 assert.match(html,/class="nd-meal-details"/);
 assert.doesNotMatch(html,/<details class="nd-meal-details" open/);
 assert.match(html,/Ver 2 alimentos/);
 assert.match(html,/2 itens/);
 assert.match(html,/1 porção\(ões\)/);
 assert.match(html,/118 g/);
 assert.match(html,/Itambé morango/);
 assert.match(html,/Banana crua/);
 assert.equal(yogurt.nutrientsPerServing.proteinG,6);
 assert.ok(yogurt.nutrientsPerServing.fiberG==null);
 assert.equal(yogurt.grams,200);
 assert.doesNotMatch(html,/Anéis = parcela da meta diária/);
 assert.doesNotMatch(html,/Itambé zero lactose morango, pote 200 g · Banana crua/);
});
test('no empty-ring cards, no invented macros or meal targets, escaping still applied',()=>{
 const archive=N.archive();
 const html=UI.render({archive,date:'2026-11-15'});
 assert.equal((html.match(/class="nd-meal-macro"/g)||[]).length,0);
 const item={...CAT.makeItem('growth:whey-unknown','dose',1,p=>p+'-unknown'),id:'whey-unknown'};
 item.label='<img src=x onerror=alert(1)>';
 const meal={id:'unknown-breakfast',date:'2026-11-15',mealType:'breakfast',items:[item]};
 archive.entries.push(meal);
 const rendered=UI.render({archive,date:meal.date});
 assert.doesNotMatch(rendered,/nd-meal-macro-ring|class="nd-daily-track"/);
 assert.match(rendered,/<strong>—<\/strong>/);
 for(const key of ['energyKcal','proteinG','carbsG','fatG','fiberG']){
  assert.match(rendered,new RegExp('data-nutrient="'+key+'"><span>[^<]+</span><strong>—</strong>'));
  assert.equal((rendered.match(new RegExp('data-nutrient="'+key+'"','g'))||[]).length,1);
 }
 assert.equal((rendered.match(/<strong>—<\/strong>/g)||[]).length,5);
 assert.doesNotMatch(rendered,/<img\s+src="(?!\.\/assets\/foods\/)|<img\s+src=[^"]/i);
 assert.match(rendered,/&lt;img/);
 assert.match(rendered,/sem calorias disponíveis/);
 assert.match(rendered,/não zero/);
});


test('energia e nutrientes registrados ficam claros quando ainda não há meta',()=>{
 const archive=N.archive();
 const item=CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,p=>p+'-sample');
 archive.entries.push({id:'m-ux19',date:'2026-11-15',mealType:'breakfast',items:[item]});
 const html=UI.render({archive,date:'2026-11-15'});
 assert.match(html,/data-nutrient="energyKcal"><span>Calorias<\/span><strong>52 kcal<\/strong><small class="nd-quick-goal">Sem meta/);
 assert.match(html,/data-nutrient="proteinG"><span>Proteínas<\/span><strong>6 g<\/strong>/);
 assert.match(html,/<details class="nd-nutrients"><summary>/);
 assert.doesNotMatch(html,/class="nd-ring|class="nd-daily-track"/);
 assert.doesNotMatch(html,/<small>\/ — kcal<\/small>/);
 assert.match(html,/nd-food-thumb/);
 assert.match(html,/data-food-icon="yogurt"/);
 assert.match(html,/class="nd-food-line"/);
 assert.match(html,/aria-label="Editar Itambé zero lactose morango, pote 200 g, 1 porção\(ões\) · 200 g"/);
});
test('renderização de alimentos antigos mantém nutrientes e usa ilustrações offline',()=>{
 const item=CAT.makeItem('ref:generic-173944','medium',1,p=>p+'-sample');
 const meal={id:'m-ux19-banana',date:'2026-11-15',mealType:'breakfast',items:[item]};
 const original=structuredClone(meal);
 const html=UI.render({archive:{...N.archive(),entries:[meal]},date:meal.date});
 assert.match(html,/data-food-icon="banana"/);
 assert.match(html,/class="nd-meal-details"/);
 assert.deepEqual(meal,original);
});


test('tela diária soma almoço conhecido e brigadeiro estimado com sinalização',()=>{
  let n=0;const id=k=>k+'-'+(++n),date='2026-11-15';
  const a=CAT.makeItem('taco:2011:346','custom',121,id);
  const b=CAT.makeItem('recipe:brigadeiro-morango','custom',80,id);
  const archive=N.archive();archive.entries=[
    {id:'meal-lunch-approx',date,mealType:'lunch',items:[a]},
    {id:'meal-snack-approx',date,mealType:'snack',items:[b]},
  ];
  const html=UI.render({archive,date});
  assert.match(html,/Não representa o consumo total do dia/);
  assert.match(html,/nd-data-quality/);
  assert.match(html,/valores aproximados ou incompletos/i);
  assert.match(html,/486,7 kcal/);
  assert.match(html,/is-approx/);
  assert.match(html,/Inclui estimativa/);
  assert.match(html,/252 kcal/);
  assert.match(html,/nd-quality-chip is-estimated">Estimado</);
  assert.doesNotMatch(html,/≈486,7|≈252 kcal/);
  assert.match(html,/234,7 kcal/);
  assert.match(html,/Detalhes e incerteza/);
  assert.match(html,/Estimativa de confiança baixa: 252/);
  assert.equal(N.observedTotals(archive.entries,date).totals.energyKcal,null);
});
test('dados desconhecidos mantêm subtotais por nutriente sem assumir ingestão zero',()=>{
 const date='2026-11-15';let i=0;const id=k=>k+'-test-'+(++i);
 const archive=N.archive();
 const yogurt=CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,id);
 const whey=CAT.makeItem('growth:whey-unknown','dose',1,id);
 archive.entries.push({id:'mix-unknown',date,mealType:'breakfast',items:[yogurt,whey]});
 const html=UI.render({archive,date});
 assert.match(html,/<strong>52 kcal<\/strong>/);
 assert.match(html,/data-approx="partial"/);
 assert.match(html,/Subtotal parcial/);
 assert.doesNotMatch(html,/≈52/);
 assert.match(html,/1 alimento\(s\) sem calorias disponíveis/);
 assert.match(html,/Energia com composição informada: 52 kcal/);
 assert.match(html,/não zero/);
});


test('dividir porção exige contexto de refeição; diário não assume jantar nem lança consumo',()=>{
 const archive=N.archive();
 const html=UI.render({archive,date:'2026-11-15'});
 assert.doesNotMatch(html,/data-nd="shared"/);
 assert.match(html,/<details class="nd-more-options"><summary>Mais opções/);
 for(const meal of ['breakfast','lunch','snack','dinner','supper'])assert.match(html,new RegExp('data-nd="add"[^>]*data-meal="'+meal+'"'));
 assert.doesNotMatch(html,/<details class="nd-more-options" open/);
 assert.equal(archive.entries.length,0);
});


test('diário compacto apresenta data, resumo, cinco refeições e dieta opcional',()=>{
 const a=N.archive();
 const html=UI.render({archive:a,date:'2026-11-16',balanceDate:'2026-11-16'});
 assert.match(html,/class="nd-daily-summary(?: is-empty)?"/);
 assert.match(html,/class="nd-date-stick"/);
 assert.match(html,/class="nd-daily-energy nd-daily-empty"/);
 assert.match(html,/data-nd="diet"[^>]*>Minha dieta<\/button>/);
 assert.doesNotMatch(html,/data-plan-choice|data-plan-qty|nd-metabolism|class="nd-balance"|nd-collapse/);
 assert.ok(html.indexOf('class="nd-date-stick"')<html.indexOf('class="nd-daily-summary'));
 assert.equal((html.match(/class="nd-meal-symbol"/g)||[]).length,5);
 for(const type of ['breakfast','lunch','snack','dinner','supper'])
   assert.match(html,new RegExp('data-meal-kind="'+type+'"'));
 assert.equal((html.match(/class="nd-meal-top"/g)||[]).length,5);
 assert.match(html,/Comeu algo\?/);
 assert.ok(html.includes('assets/brand/forja-mascote-alimentacao.webp'));
 assert.doesNotMatch(html,/0 kcal registradas|class="nd-daily-track"/);
 assert.match(html,/Não representa o consumo total do dia/);
 assert.doesNotMatch(html,/data-nd="shared"/);
 assert.doesNotMatch(html,/aria-label="Calorias gastas"/);
});
test('energia registrada continua um subtotal dos lançamentos',()=>{
 const a=N.archive(),date='2026-11-16';
 const item=CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,p=>p+'-ux41');
 a.entries.push({id:'m-ux41',date,mealType:'breakfast',items:[item]});
 const html=UI.render({archive:a,date,balanceDate:date});
 assert.match(html,/registradas/);
 assert.match(html,/data-meal-kind="breakfast"/);
 assert.match(html,/nd-meal-preview/);
 assert.match(html,/Itambé morango/);
 assert.match(html,/1 item<\/span>/);
 assert.match(html,/Ver 1 alimento e editar/);
 assert.doesNotMatch(html,/1 itens/);
 assert.doesNotMatch(html,/N[Aa]o registrad[ao].*0 kcal/);
});

test('diário identifica a data selecionada; voltar para hoje é uma ação separada',()=>{
  const archive=N.archive(),balanceDate='2026-11-26';
  const yesterday=UI.render({archive,date:'2026-11-25',balanceDate});
  assert.match(yesterday,/<strong>25\/11\/2026<\/strong><span>Ontem · quarta-feira<\/span>/);
  assert.match(yesterday,/class="nd-date-context"><span>Histórico alimentar<\/span>/);
  assert.match(yesterday,/data-nd="today"[^>]*>Voltar para hoje<\/button>/);
  assert.ok(yesterday.indexOf('class="nd-date-context"')<yesterday.indexOf('class="nd-date">'));
  const older=UI.render({archive,date:'2026-11-23',balanceDate});
  assert.match(older,/<strong>23\/11\/2026<\/strong><span>segunda-feira<\/span>/);
  const current=UI.render({archive,date:balanceDate,balanceDate});
  assert.match(current,/<strong>26\/11\/2026<\/strong><span>Hoje · quinta-feira<\/span>/);
  assert.match(current,/aria-current="date"/);
  assert.doesNotMatch(current,/data-nd="today"/);
  assert.match(current,/data-nd="next"[^>]*disabled/);
  assert.equal(archive.entries.length,0);
});


test('v92: resumo expõe os três macros, sem converter ausência em zero',()=>{
 const archive=N.archive(),date='2026-11-16';
 const empty=UI.render({archive,date,balanceDate:date});
 for(const key of ['proteinG','carbsG','fatG']){
  assert.match(empty,new RegExp('data-nutrient="'+key+'"><span>[^<]+</span><strong>—</strong>'));
 }
 const item=CAT.makeItem('photo:itambe-zero-morango-200g','pack',1,p=>p+'-v92');
 archive.entries.push({id:'m-v92',date,mealType:'breakfast',items:[item]});
 const html=UI.render({archive,date,balanceDate:date});
 assert.ok(html.indexOf('class="nd-quick-macros"')<html.indexOf('class="nd-nutrients"'));
 assert.match(html,/data-nutrient="proteinG"><span>Proteínas<\/span><strong>6 g<\/strong>/);
 assert.match(html,/Detalhes dos registros/);
 assert.equal((html.match(/class="nd-quick-macro"/g)||[]).length,3);
 assert.equal((html.match(/class="nd-quick-goal"/g)||[]).length,5);
 assert.equal((html.match(/class="nd-fiber-tile"/g)||[]).length,1);
 assert.match(html,/Não representa o consumo total do dia/);
 assert.doesNotMatch(html,/<details class="nd-nutrients" open/);
});

test('estimativa de foto parcial não exibe faixa inventada nem macros desconhecidos como zero',()=>{
  const empty={energyKcal:null,proteinG:null,carbsG:null,fatG:null};
  const date='2026-12-08';
  const item={id:'photo-example',label:'Exemplo sintético',quantity:100,unit:'g',grams:null,source:{name:'Fonte de teste'},
    nutrientsPer100g:{...empty},estimate:{confidence:'low',servingLabel:'1 g',assumptions:'Peso visual',
      low:{...empty},central:{...empty,energyKcal:1.5,proteinG:0.25},high:{...empty}}};
  const e={id:'meal-photo',date,mealType:'lunch',items:[item]};
  const html=UI.render({archive:{...N.archive(),entries:[e]},date});
  assert.match(html,/sem faixa completa confiável/);
  assert.match(html,/150/);
  assert.equal(N.recordedBreakdown([e],date).totals.carbsG,null);
});

test('indicadores por refeição somam os itens uma vez, sem misturar dias, metas e estimativas',()=>{
 const date='2026-11-15',archive=N.archive();
 const make=(id,quantity)=>({id,label:'Exemplo',foodId:'example',quantity,unit:'g',grams:null,
   nutrientsPer100g:{energyKcal:120,proteinG:10,carbsG:18,fatG:2},
   source:{name:'Synthetic',reference:'test',license:'CC0'}});
 archive.entries=[
   {id:'a',date,mealType:'lunch',items:[make('i1',150)]},
   {id:'b',date,mealType:'lunch',items:[make('i2',25)]},
   {id:'c',date,mealType:'dinner',items:[make('i3',50)]},
   {id:'d',date:'2026-11-14',mealType:'lunch',items:[make('i4',250)]}
 ];
 const html=UI.render({archive,date});
 const cards=html.split('class="meal-metrics"').slice(1).map(x=>x.split('</summary>')[0]);
 assert.equal(cards.length,2);
 assert.match(cards[0],/17,5 g.*210 kcal.*31,5 g/);
 assert.match(cards[1],/5 g.*60 kcal.*9 g/);
 assert.equal(UI.diaryView(archive,date).totals.totals.proteinG,22.5);
 const extra={date,mealType:'lunch',nutrients:{energyKcal:30,proteinG:3,carbsG:4}};
 assert.equal(UI.diaryTotals(archive.entries,date,[extra]).totals.proteinG,25.5);
 archive.entries[0].items[0].nutrientsPer100g.proteinG=null;
 const partialHtml=UI.render({archive,date});
 assert.match(partialHtml,/data-approx="partial"/);
 assert.match(partialHtml,/nd-quality-chip is-partial">Parcial</);
 assert.match(partialHtml,/2,5 g/);
 assert.doesNotMatch(partialHtml,/2,5 g[*]/);
});

test('a próxima refeição lidera só hoje e as registradas mantêm a ordem do dia',()=>{
 const archive=N.archive(),date='2026-11-15';
 const slots=(balanceDate=date)=>[...UI.render({archive,date,balanceDate}).matchAll(/data-slot="([^"]+)"/g)].map(m=>m[1]);
 const order=['breakfast','lunch','snack','dinner','supper'];
 for(const [i,mealType] of order.entries()){
   assert.deepEqual(slots(),[mealType,...order.filter(t=>t!==mealType)]);
   archive.entries.push({id:'row'+i,date,mealType,items:[{id:'food'+i,label:'Exemplo',foodId:'example',quantity:50,unit:'g',grams:null,
     nutrientsPer100g:{energyKcal:120,proteinG:10,carbsG:18,fatG:2},source:{name:'Synthetic',reference:'test',license:'CC0'}}]});
   assert.deepEqual(slots('2026-11-16'),order);
 }
 assert.deepEqual(slots(),order);
 assert.doesNotMatch(UI.render({archive,date,balanceDate:date}),/data-next-meal/);
});

test('painel de metas limita o arco sem esconder excesso ou inventar valores',()=>{
 const archive=N.archive(),date='2026-11-16';
 archive.entries=[{id:'test',date,mealType:'lunch',items:[{id:'i',foodId:'sample',label:'Exemplo',unit:'g',quantity:100,grams:null,
   nutrientsPer100g:{energyKcal:200,proteinG:20,carbsG:30,fatG:null},source:{name:'Synthetic',reference:'test',license:'CC0'}}]}];
 archive.settings.targets=[{from:date,values:{energyKcal:400,proteinG:20,carbsG:25,fatG:12}}];
 const html=UI.render({archive,date,balanceDate:date});
 assert.match(html,/data-percent="50%" data-balance="Faltam 200 kcal"/);
 assert.match(html,/stroke="rgb\(224,206,112\)"/);
 assert.match(html,/data-percent="100%" data-balance="Meta atingida"/);
 assert.match(html,/data-percent="120%" data-balance="\+5 g"/);
 assert.equal((html.match(/stroke-dashoffset="0"/g)||[]).length,2);
 assert.match(html,/disabled data-nutrient="fatG"><span>Gorduras<\/span><strong>—/);
});
