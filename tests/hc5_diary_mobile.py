"""Synthetic browser check for the HC5 diary. No device or external resources."""
from pathlib import Path
import shutil, subprocess, tempfile
root=Path(__file__).resolve().parents[1]
chrome=shutil.which('google-chrome') or shutil.which('chromium')
assert chrome
with tempfile.TemporaryDirectory() as folder:
    path=Path(folder)/'hc5.html'
    js=['nutrition-goals','nutrition-plan-contract','nutrition','nutrition-catalog','nutrition-balance','nutrition-ui','health-sessions','health-session-review','health-enrichment','health-enrichment-ui']
    scripts=''.join('<script src="'+(root/(name+'.js')).as_uri()+'"></script>' for name in js)
    page="""<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="STYLE"><body><div class="app-shell"><main id="screen"></main></div>SCRIPTS<script>
    onload=async()=>{
      const a=ForjaNutrition.archive(),day='2026-12-20',t=Date.parse(day+'T15:00:00Z'),storage=new Map(),screen=document.getElementById('screen');
      const meal={recordId:'hidden-identity',origin:'com.sec.android.app.shealth',mealType:'lunch',start:t,end:t+1000,modifiedAt:t+1000,startOffset:-180,endOffset:-180,name:'Esfiha de frango',nutrients:{energyKcal:400,proteinG:30,carbsG:40,fatG:10,fiberG:null}};
      const plugin={status:async()=>({status:'available',nutrition:true}),read:async()=>({status:'ok',items:[meal],readAt:t+2000,windowStart:t-86400000,windowEnd:t+2000})};
      const ui=ForjaHealthEnrichmentUI.create({plugin,host:{getEnrichmentContext:async()=>null},storage:{get:k=>storage.get(k),set:(k,v)=>storage.set(k,v)},exclusive:f=>f(),allowed:()=>true,today:()=>day,getState:()=>({nutrition:a}),render(){},confirmAction:()=>true});
      window.ForjaHealthSessionUI={get:()=>ui};
      if(!(await ui.syncFromParent()).ok)throw Error('sync');
      const initial=ui.renderSettings(),diary=ForjaNutritionUI.render({archive:a,date:day});
      const local={id:'manual',date:'2026-12-20',mealType:'lunch',time:'12:00',items:[{id:'i',label:'Manual',quantity:1,unit:'portion',grams:null,nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},source:null}]};
      a.entries.push(local,{...local,id:'another'});
      if(!(await ui.syncFromParent()).ok)throw Error('group sync');
      const group=ui.renderSettings();
      if(!group.includes('Confirmar seleção'))throw Error('missing group');
      for(const width of [320,390,430]){
        const frame=document.createElement('iframe');frame.style.width=width+'px';frame.style.height='860px';screen.replaceChildren(frame);
        const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><meta charset="utf-8"><style>'+Array.from(document.styleSheets[0].cssRules).map(x=>x.cssText).join('')+'</style><div class="app-shell"><main id="screen"></main></div>');doc.close();
        const main=doc.querySelector('main');
        for(const html of [initial,diary,group]){
          main.innerHTML=html;main.querySelectorAll('details').forEach(x=>x.open=true);
          if(html===group&&(main.querySelectorAll('input[data-choice="local"]:checked').length!==2||main.querySelector('input[data-choice="external"]:checked')))throw Error('unsafe selection');
          if(!main.textContent.includes('Esfiha de frango')||!main.textContent.includes('400')||main.innerHTML.includes('hidden-identity')||doc.documentElement.scrollWidth>doc.documentElement.clientWidth+1)throw Error('layout '+width);
        }
      }
      document.body.setAttribute('data-proof','passed');
    };</script></body></html>"""
    page=page.replace('STYLE',(root/'styles.css').as_uri()).replace('SCRIPTS',scripts)
    path.write_text(page)
    result=subprocess.run([chrome,'--headless','--disable-gpu','--disable-background-networking','--allow-file-access-from-files','--user-data-dir='+folder+'/profile','--virtual-time-budget=5000','--dump-dom',path.as_uri()],capture_output=True,timeout=40,check=True)
    assert b'<body data-proof="passed">' in result.stdout, result.stderr[-900:]
    print('PASS HC5 Android synthetic web interface 320, 390, 430')
