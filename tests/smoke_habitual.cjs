// Run from the repository root with Playwright for Node. Synthetic browser context only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');

async function check(browser,width){
  const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:true,hasTouch:true});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(url.pathname.slice(1)||'index.html');
    if(url.origin!=='http://localhost'||!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await page.clock.setFixedTime(new Date('2026-12-24T20:30:00'));
  await page.goto('http://localhost/');
  const click=s=>page.locator(s).first().click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage['forja.academia.v1']).nutrition.entries);
  await click('[data-tab="nutrition"]');
  await click('.nd-meal-top [data-nd="add"][data-meal="breakfast"]');
  assert.equal(await page.locator('#nd-time').count(),0);
  for(const query of ['banana','café','ovo']){
    await page.fill('#nd-search',query);
    await click('[data-nd="pick"]');
    await click('#nd-catalog button[type=submit]');
    assert.equal(await page.inputValue('#nd-search'),'');
  }
  await click('.nd-save-sticky button[form=nd-meal]');
  assert.equal((await read())[0].estimatedPeriod,'05:00–11:00');
  await page.evaluate(()=>{
    const key='forja.academia.v1',state=JSON.parse(localStorage[key]),entry=state.nutrition.entries[0];
    state.nutrition.entries=[17,18,21,22,23].flatMap(day=>['breakfast','dinner'].map(type=>({
      ...entry,date:'2026-12-'+day,id:type+day,mealType:type,estimatedPeriod:null,
      time:type==='breakfast'?'08:15':'20:30',items:entry.items.map(i=>({...i,id:i.id+type+day}))
    })));
    localStorage[key]=JSON.stringify(state);
  });
  await page.reload();
  await click('[data-tab="nutrition"]');
  assert.equal(await page.locator('[data-next-meal] [data-nd=add]').getAttribute('data-meal'),'dinner');
  const before=await read(),box=page.locator('.nd-usual').first();
  const fields=box.locator('input'),toggles=box.locator('[data-nd=toggle-usual]');
  const save=page.locator('[data-nd=save-usual][data-meal=breakfast]');
  assert(!/taco/i.test(await box.innerText()));
  assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await fields.first().fill('0');
  assert(await save.isDisabled());
  await fields.first().fill('85,5');
  await toggles.nth(2).click();
  await toggles.nth(2).click();
  await toggles.nth(1).click();
  await save.click();
  const after=await read(),meal=after.at(-1);
  assert.equal(after.length,before.length+1);
  assert.equal(meal.items.length,2);
  assert.equal(meal.estimatedPeriod,'07:15–09:15');
  assert.equal(meal.items[0].grams,85.5);
  await fields.first().fill('75');
  await toggles.nth(1).click();
  await click('[data-nd=update-usual]');
  const edited=(await read()).at(-1);
  assert.equal(edited.items.length,1);
  assert.equal(edited.id,meal.id);
  assert.equal(edited.items[0].quantity,75);
  await click('[data-nd=undo-usual]');
  assert.deepEqual(await read(),before);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS habitual',width);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{for(const width of [320,390,430])await check(browser,width);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
