/* H1B.3: health-session controls inside the existing FORJA screens.
 * Explicit actions only; no native reads on mount/render and no raw tokens in DOM. */
(function(root){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kinds={strength:'Musculação',martial_arts:'Artes marciais (Muay Thai)',running:'Corrida',walking:'Caminhada',cycling:'Ciclismo',swimming:'Natação',cardio:'Cardio',other:'Outra atividade',unknown:'Atividade'};
  const messages={partial:'Leitura incompleta. Sessões anteriormente salvas preservadas.',denied:'Permissão de treinos não concedida.',unavailable:'Integração de sessões indisponível neste aparelho.',busy:'Aguarde a operação em andamento.',blocked:'Salve ou descarte o rascunho em andamento para sincronizar. Os dados do dia já salvos permanecem visíveis.',interrupted:'Operação interrompida. Confira a conexão antes de tentar novamente.',recovery_required:'Sessões protegidas após uma falha. Não limpe o armazenamento; preserve seus backups.',restore_conflict:'Há registros diferentes na cópia. Nenhum deles foi substituído.',not_synced:'Nenhuma sessão sincronizada para exportar.',stale_or_invalid_review:'A revisão mudou. Consulte as pendências novamente.',invalid_backup:'Cópia de sessões incompatível.',archive_unavailable:'Arquivo de sessões não pôde ser lido.',unreadable:'Arquivo ilegível. Salve uma cópia de recuperação; não substitua os dados.',missing_archive:'O arquivo não foi encontrado. Preserve a cópia de recuperação.',unknown_marker:'Interrupção não reconhecida. Preserve os dados para revisão.',recovery_copy_conflict:'Já existe uma cópia de recuperação diferente. Preserve ambas; não substitua o arquivo.'};
  function create({host,today,allowed,render,notify,confirmAction,saveFile,getState=()=>null,steps=null,metrics=null,enrichment=null}){
    if(!host||![today,allowed,render,notify,confirmAction,saveFile].every(f=>typeof f==='function'))throw Error('health_ui_dependencies');
    const unified=typeof steps?.refresh==='function'&&typeof metrics?.refresh==='function'&&typeof steps?.getStatus==='function'&&typeof metrics?.getStates==='function';
    const sources={...(enrichment?{nutrition:'Alimentação'}:{}),steps:'Passos',weight:'Peso',bodyFat:'Gordura corporal',basal:'Metabolismo basal',sleep:'Sono',sessions:'Sessões de treino'};
    // Curated Lucide (ISC License) inline stroke icons — offline-safe, matches FORJA nav grammar.
    const iconPaths={
      clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
      heartPulse:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
      footprints:'<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/>',
      scale:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
      activity:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
      flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
      moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
      utensils:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
      dumbbell:'<path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>',
      refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
      shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
      body:'<circle cx="12" cy="5.5" r="2.5"/><path d="M7.5 11.5C7.5 9.8 9.2 9 12 9s4.5.8 4.5 2.5L15 20H9l-1.5-8.5Z"/>'
    };
    const sourceIcons={Calorias:'flame',nutrition:'utensils',steps:'footprints',weight:'scale',bodyFat:'body',basal:'flame',sleep:'moon',sessions:'dumbbell',Treinos:'dumbbell',Alimentação:'utensils',Passos:'footprints','Peso e medidas':'scale',Sono:'moon'};
    const ic=(name,cls='')=>iconPaths[name]?`<svg class="fi${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${iconPaths[name]}</svg>`:'';
    const receivedLabel=n=>(n===1?'1 sessão lida':n+' sessões lidas')+' no período.';
    const outcomes={ok:'Leitura concluída',empty:'Sem novos dados no período',denied:'Sem permissão',unavailable:'Indisponível',error:'Falha na leitura',conflict:'Registro manual preservado',partial:'Leitura incompleta (parcial)',observed:'Leitura concluída',not_updated:'Atualização não confirmada',recovery_required:'Recuperação necessária'};
    let busy=false,snapshot=null,epoch=0,version=0,status='',recoveryState=null,page=0,syncReport=null,lastAutoSyncAt=0;
    let pendingAuto=false;
    const AUTO_SYNC_COOLDOWN_MS=5*60*1000,AUTO_SYNC_KEY='forja_hc_autosync_v1';
    const isAutoSyncEnabled=()=>{try{return root.localStorage?.getItem(AUTO_SYNC_KEY)!=='0';}catch(_){return true;}};
    const setAutoSyncEnabled=v=>{try{root.localStorage?.setItem(AUTO_SYNC_KEY,v?'1':'0');}catch(_){}};
    const live=()=>allowed()===true;
    let filter='Todas',kind='',date='',later=new Set();
    const clear=(reset=true)=>{snapshot=null;version++;if(reset){page=0;filter='Todas';kind=date='';later.clear();}};
    const dayOf=d=>Number.isInteger(d.startOffset)&&Number.isFinite(d.start)?new Date(d.start+d.startOffset*60000).toISOString().slice(0,10):'';
    const sanitizeFilters=s=>{
      const availKinds=new Set(s.decisions.map(d=>d.kind));
      if(kind&&!availKinds.has(kind))kind='';
      const availDays=new Set(s.decisions.map(dayOf).filter(Boolean));
      if(date&&!availDays.has(date))date='';
    };
    const filtered=s=>{sanitizeFilters(s);return s.decisions.filter(d=>(!kind||kind===d.kind)&&(!date||date===dayOf(d))&&
      (filter==='Todas'||(filter==='Sugestões'?d.bulkEligible:filter==='Sem vínculo'?!d.candidates.length:later.has(d.key))));};
    function filters(s,data){
      sanitizeFilters(s);
      const control=(action,title,value,cls='')=>`<button type="button" class="${value?'primary':'secondary'} small-button${cls?' '+cls:''}" data-cp4-action="hc3-${action}" data-hc3-version="${data}" aria-pressed="${!!value}" ${busy?'disabled':''}>${esc(title)}</button>`;
      const kindOpts=['',...new Set(s.decisions.map(d=>d.kind))];
      const dayOpts=['',...new Set(s.decisions.map(dayOf).filter(Boolean).sort().reverse())];
      const picker=(action,label,current,options,format)=>
        `<details class="hc-subfold hc-filter-fold"><summary><span>${esc(label)} · <strong>${esc(current?format(current):'Todas')}</strong></span></summary><div class="hc-subfold-body"><div class="hc-picker-options">${options.map((x,i)=>control(action+'-'+i,x?format(x):'Todas',current===x)).join('')}</div></div></details>`;
      return '<div class="hc-filter-row" role="group" aria-label="Filtrar sessões">'+
        ['Todas','Sugestões','Sem vínculo','Depois'].map((x,i)=>control('filter-'+i,x==='Sem vínculo'?'Sem vínculo':x,x===filter,'hc-filter-chip')).join('')+
        '</div><div class="hc-picker-grid">'+
        picker('kind','Modalidade',kind,kindOpts,x=>kinds[x]||x)+
        picker('day','Data',date,dayOpts,x=>x.split('-').reverse().join('/'))+'</div>';
    }
    // Invalidation discards private daily totals. Allow the next enabled foreground
    // sync to rebuild them even when the previous read was less than five minutes ago.
    function invalidate(){
      pendingAuto=false;
      lastAutoSyncAt=0;
      epoch++;clear();status='';recoveryState=null;syncReport=null;enrichment?.invalidate();host.invalidate();root.document?.querySelectorAll('[data-hc3-private]').forEach(el=>el.remove());
      if(root.document?.querySelector?.('[data-hc5-diary]'))render();}
    const privateSnapshot=()=>live()&&snapshot&&snapshot.day===today()?snapshot:null;
    const button=(action,label,attrs='',primary=false,icon='')=>`<button type="button" class="${primary?'primary':'secondary'} small-button${icon?' btn-with-icon':''}" style="min-height:44px;max-width:100%;white-space:normal" data-cp4-action="hc3-${action}" ${busy?'disabled':''} ${attrs}>${icon?ic(icon,'fi-sm'):''}${esc(label)}</button>`;
    function candidateLabel(c,i){
      const state=getState(),namespace=c.id.startsWith('muay:')?'muay':'workout',id=c.id.slice(c.id.indexOf(':')+1);
      const row=(namespace==='workout'?state?.sessions:state?.muay?.sessions)?.find(x=>String(x.id)===id);
      const title=c.id.startsWith('cardio:')?'Cardio do treino '+(row?.planId||'')+' · '+(row?.cardio||[]).map(x=>x.type+' '+x.minutes+' min').join(', '):namespace==='muay'?'Vincular Muay Thai'+(row?.duration>0?' · '+row.duration+' min':'')+
        (row?.activities?.[0]?.name?' · '+String(row.activities[0].name).slice(0,50):''):namespace==='workout'&&row?.planId?`Treino ${row.planId}`:kinds[c.kind]||'Treino';
      const saved=row?.timestamp?new Date(row.timestamp):null;
      const time=saved&&Number.isFinite(saved.getTime())?' · salvo às '+saved.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
      return `${title} · ${c.day.split('-').reverse().join('/')}${time}${Number.isFinite(c.nearMinutes)?' · '+c.nearMinutes+' min do fim':' · opção '+(i+1)}`;
    }
    const reasonLabels={confirm_strength:'Treino genérico do Samsung. Confira horário e ficha de musculação.',same_day:'Mesma data e modalidade. Confira antes de vincular.',confirm_muay:'Atividade de artes marciais do Samsung. Confirme para vincular à sua aula de Muay Thai.',source_window_unconfirmed:'Fuso de origem não confirmado. Revise antes de vincular.',review_overlap:'Outra modalidade registrada no mesmo período.',review_external_overlap:'Sessões sobrepostas na origem.',review_match:'Escolha qual treino corresponde a esta sessão.',review_link:'O vínculo anterior precisa ser conferido.',suggest_link:'Correspondência de horário e modalidade encontrada.'};
    function observationLabel(d){
      if(!Number.isFinite(d.start)||!Number.isFinite(d.end))return 'Data e duração não disponíveis';
      const format=(t,offset)=>{
        const known=Number.isInteger(offset);
        return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',...(known?{timeZone:'UTC'}:{})}).format(new Date(t+(known?offset*60000:0)));
      };
      const zone=Number.isInteger(d.startOffset)&&Number.isInteger(d.endOffset)?'horário registrado':'horário do aparelho; fuso de origem desconhecido';
      return `${format(d.start,d.startOffset)} – ${format(d.end,d.endOffset)} · ${duration(d.end-d.start)} · ${zone}`;
    }
    const suggested=s=>filtered(s).filter(d=>!later.has(d.key)&&d.bulkEligible===true&&d.candidates.length===1);
    function reviewMarkup(s){
      if(!s)return '';
      const data=version, size=5, list=filtered(s).sort((a,b)=>Number(!!b.candidates.length)-Number(!!a.candidates.length)||b.start-a.start), count=list.length, pages=Math.max(1,Math.ceil(count/size));
      page=Math.min(page,pages-1); const start=page*size, safe=suggested(s);
      // Keep each suggested pair in the batch once, with individual actions available on demand.
      const rows=list.slice(start,start+size).map((d,n)=>{
        const index=s.decisions.indexOf(d), attrs=`data-hc3-version="${data}" data-hc3-index="${index}"`;
        const row=`<div class="callout cp4-hc3-card"><strong>${esc(kinds[d.kind]||'Atividade')}</strong><p class="small">${esc(observationLabel(d))}</p><p class="small muted">${esc(reasonLabels[d.reason||d.action]||'Confira a sessão antes de decidir.')}</p><div class="cp4-actions">${d.candidates.map((c,i)=>button('link',candidateLabel(c,i),`${attrs} data-hc3-choice="${i}"`,true)).join('')}${button('later',later.has(d.key)?'Retomar revisão':'Revisar depois',attrs)}${d.canIgnore?button('ignore','Ignorar',attrs):''}</div>${!d.candidates.length?'<p class="tiny muted">Mantida separada no Health Connect.</p>':''}</div>`;
        return '<details class="hc-subfold"><summary>'+esc(kinds[d.kind]||'Atividade')+' · '+esc(observationLabel(d).split(' – ')[0])+' · '+duration(d.end-d.start)+'</summary>'+row+'</details>';
      }).join('');
      return `<div data-hc3-private aria-label="Conciliação Health Connect">${s.decisions.length?filters(s,data):''}${count?`<h4 class="hc-review-count">${count} ${count===1?'sessão':'sessões'} · revisão opcional</h4>${safe.length>1&&typeof host.applySuggested==='function'? `<details class="hc-subfold mb-8"><summary><span>Revisar ${safe.length} vínculos sugeridos</span></summary><div class="hc-subfold-body"><p class="small muted">Confira cada par. A data e modalidade não comprovam que se trata do mesmo treino.</p><ul class="mini-list">${safe.map((d,i)=>`<li><label style="display:flex;align-items:center;gap:8px;min-height:44px"><input type="checkbox" style="width:auto" data-hc3-pair="${i}" checked><span>${esc(observationLabel(d))} → ${esc(candidateLabel(d.candidates[0],0))}</span></label></li>`).join('')}</ul>${button('bulk-link','Vincular selecionados',`data-hc3-version="${data}"`,true)}</div></details>`:''}${rows}<div class="cp4-actions">${start>0?button('previous','Anteriores',`data-hc3-version="${data}"`):''}<span class="small" role="status">${start+1}–${Math.min(start+size,count)} de ${count}</span>${start+size<count?button('next','Próximas',`data-hc3-version="${data}"`):''}</div>`:s.decisions.length?'<p class="small muted mt-8" role="status">Nenhuma sessão neste filtro.</p>':'<p class="small muted">Sem sessões pendentes de conciliação.</p>'}${s.undo.length?`<details class="hc-subfold mt-8"><summary><span>Revisões salvas (${s.undo.length})</span></summary><div class="hc-subfold-body">${s.undo.map((d,i)=>`<div class="cp4-alt-row"><span>${esc(kinds[d.kind]||'Atividade')} · ${esc(d.day||'Data não disponível')}</span>${button('undo',d.action==='unlink'?'Desvincular':'Reconsiderar',`data-hc3-version="${data}" data-hc3-choice="${i}"`)}</div>`).join('')}</div></details>`:''}</div>`;
    }
    function duration(ms){
      if(!Number.isFinite(ms)||ms<0)return 'Sem duração registrada';
      if(ms>0&&ms<60000)return 'Menos de 1 min';
      const m=Math.floor(ms/60000),h=Math.floor(m/60);return h?`${h} h ${m%60} min`:`${m} min`;
    }
    function renderWeekly(detail=false){
      const w=privateSnapshot()?.weekly;if(!w||!['recorded','unknown','not_synced','zero_recorded'].includes(w.status))return '';
      const labels={strength:'Musculação',martial_arts:'Artes marciais (Muay Thai)',cardio:'Cardio',other:'Outras atividades',overlap:'Sobreposição entre modalidades'};
      const names=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
      const max=Math.max(1,...(w.days||[]).map(d=>d.elapsedMs??0));
      const rows=(w.days||[]).map(d=>{const label=names[new Date(d.day+'T12:00:00Z').getUTCDay()]||'—';const known=Number.isFinite(d.elapsedMs);return `<div style="min-width:0;text-align:center"><div style="height:42px;display:flex;align-items:end;justify-content:center"><span style="display:block;width:60%;height:${known?Math.max(2,Math.round(40*d.elapsedMs/max)):2}px;background:${known?'var(--brand)':'var(--line)'};border-radius:4px" aria-hidden="true"></span></div><small>${label}</small><span class="tiny muted" style="display:block" aria-label="${esc(label+': '+(known?duration(d.elapsedMs):d.status==='future'?'dia futuro':'sem dado confirmado'))}">${known?Math.floor(d.elapsedMs/60000)+'m':d.status==='future'?'·':'—'}</span></div>`;}).join('');
      const energy=enrichment?.weeklyEnergy?.(w);
      const partial=energy?.count>0&&energy.count<w.recordCount;
      const stat=(icon,label,value)=>'<span class="training-stat">'+ic(icon,'fi-sm')+'<span><span class="training-stat-label">'+label+'</span><b>'+esc(value)+'</b></span></span>';
      const number=Number.isInteger(w.recordCount)&&(w.recordCount||w.status==='zero_recorded')?String(w.recordCount):'—';
      const total=energy?.kcal!=null?energy.kcal.toLocaleString('pt-BR')+' kcal':'—';
      return `<section class="card week-training" data-hc3-private aria-label="Treinos · últimos 7 dias"><details class="weekly-fold"><summary><h2 class="section-title">Treinos · últimos 7 dias</h2><span class="training-stats">${stat('dumbbell','Treinos',number)}${stat('clock','Duração',Number.isFinite(w.elapsedMs)?duration(w.elapsedMs):'—')}${stat('flame',partial?'Gasto parcial':'Gasto',total)}</span></summary><p class="small muted">${energy?.count?'Calorias de '+energy.count+' de '+w.recordCount+' treinos.':'Sem calorias de treino confirmadas.'} Hoje e os seis dias anteriores.</p><p class="small muted mt-8">Health Connect · tempo registrado · ${w.coverage==='complete_read'?'leitura concluída (7 dias)':'limites do período nos detalhes'}</p>${rows?`<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin-top:8px" aria-label="Duração registrada por dia">${rows}</div><p class="tiny muted">— sem dado confirmado</p>`:''}${w.byKind?`<ul class="mini-list">${Object.entries(w.byKind).filter(([,ms])=>ms>0).map(([kind,ms])=>`<li><span>${esc(labels[kind]||'Outra atividade')}</span><strong>${esc(duration(ms))}</strong></li>`).join('')}</ul>`:''}</details></section>`;
    }
    function recoveryMarkup(){
      const label={healthy:'Arquivo válido; nenhuma interrupção pendente.',valid_interrupted:'Arquivo legível. Você pode preservar uma cópia local e retomar sem modificá-lo.',unreadable:messages.unreadable,missing_archive:messages.missing_archive,unknown_marker:messages.unknown_marker};
      return `<details class="hc-subfold mt-8" ${recoveryState?'open':''}><summary><span>Recuperação de sessões</span></summary><div class="hc-subfold-body"><p class="tiny muted mb-8">Use somente se a sincronização ficar bloqueada.</p>${button('recovery-check','Verificar arquivo')}${recoveryState?`<p class="small mt-8" role="status">${esc(label[recoveryState]||'Confira a conexão.')}</p>${button('recovery-export','Salvar cópia de recuperação')}${recoveryState==='valid_interrupted'?button('recovery-resume','Preservar e retomar','',true):''}`:''}</div></details>`;
    }
    function reportMarkup(){
      if(!syncReport||!live()||syncReport.day!==today())return '';
      return '<details class="hc-subfold mt-8" data-hc3-private><summary><span>Resultado por fonte</span></summary><div class="hc-subfold-body"><ul class="mini-list" data-hc3-private aria-label="Resultado por fonte">'+Object.entries(sources).map(([key,label])=>'<li><span class="hc3-source-label">'+ic(sourceIcons[key],'fi-sm')+esc(label)+'</span><strong>'+esc(outcomes[syncReport.results[key]]||outcomes.not_updated)+'</strong></li>').join('')+'</ul></div></details>';
    }
    function hubSummaryMarkup(){
      if(!unified)return '';
      const r=syncReport&&live()&&syncReport.day===today()?syncReport.results:{};
      const meta=syncReport&&live()&&syncReport.day===today()?(syncReport.audit||{}):{};
      const periodNote={
        Treinos:'Período: últimos 28 dias · limites: itens ausentes não indicam exclusão.',
        Alimentação:'Período: últimos 28 dias · limites: depende da origem Samsung Health.',
        Passos:'Período: dia civil atual ('+today().split('-').reverse().join('/')+').',
        Calorias:'Período: dia civil atual · sem alteração automática da meta.',
        'Peso e medidas':'Período: leitura mais recente disponível.',
        Sono:'Período: última janela de sono registrada.'
      };
      const groups=[
        ['Treinos',['sessions']],
        ...(enrichment?[['Alimentação',['nutrition']]]:[]),
        ['Passos',['steps']],
        ...(enrichment?.dailyEnergySummary?[['Calorias',['energy']]]:[]),
        ['Peso e medidas',['weight','bodyFat','basal']],
        ['Sono',['sleep']]
      ];
      const icons={
        received:['#7cdda8','M6 12l4 4 8-8'],
        waiting:['#c6c2be','M12 6v6l4 2'],
        empty:['#c6c2be','M7 12h10'],
        warning:['#ffca75','M12 6v7m0 4v.1'],
        failed:['#ff8787','M8 8l8 8M16 8l-8 8']
      };
      const priority={error:4,recovery_required:4,denied:3,partial:3,conflict:3,unavailable:3,not_updated:2,empty:1,ok:0,observed:0};
      return '<div class="hc-readings" data-hc3-private>'+groups.map(([name,keys])=>{
        const energy=name==='Calorias'?enrichment.dailyEnergySummary(today()):null;
        const level=energy?0:Math.max(...keys.map(k=>priority[r[k]]??2));
        const state=['received','empty','waiting','warning','failed'][level];
        const [color,path]=icons[state];
        const info=name==='Calorias'?[energy?(energy.fullDay?'Gasto total: leitura concluída':'Calorias ativas: leitura concluída'):'Sem leitura disponível']:keys.map(k=>{
          const statusLabel=outcomes[r[k]]||'Aguardando leitura';
          const count=k==='sessions'&&Number.isInteger(meta.sessionsReceived)?` (${meta.sessionsReceived} ${meta.sessionsReceived===1?'registro':'registros'})`:'';
          return (keys.length>1?sources[k]+' · ':'')+statusLabel+count;
        });
        if(periodNote[name])info.push(periodNote[name]);
        return '<details class="hc-reading" data-state="'+state+'"><summary aria-label="'+esc(name+'. '+info.join('. '))+'">'+
          '<span class="hc3-source-label">'+ic(sourceIcons[name],'fi-sm')+esc(name)+'</span>'+
          '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="'+path+'"/></svg></summary>'+
          '<div class="small muted">'+info.map(esc).join('<br>')+'</div></details>';
      }).join('')+'</div>';
    }
    function renderSettings(legacy=''){
      const s=privateSnapshot();
      const picker=enrichment?.permissionPicker?.()||'';
      const tools=`<details class="hc-subfold" ${recoveryState?'open':''}><summary><span class="hc-subfold-title">${ic('shield','fi-sm')}<span>${picker?'Opções avançadas':'Permissões, backup e recuperação'}</span></span></summary><div class="hc-subfold-body">`+
        (picker?'':`<div class="hc-toggle-row"><span class="fi-label"><span>Sessões de treino</span></span>${button('connect','Verificar permissão','',false)}</div>`)+
        `${reportMarkup()}`+
        `<details class="hc-subfold mt-8"><summary><span>Cópia de sessões (opcional)</span></summary><div class="hc-subfold-body"><p class="tiny muted mb-8">Arquivo separado do backup habitual.</p><div class="hc-hub-actions">${button('export','Salvar cópia')}${button('restore','Mesclar cópia')}</div><input type="file" data-hc3-file accept="application/json,.json" hidden aria-label="Selecionar cópia de sessões" /></div></details>`+
        `${enrichment?.renderSettings(unified)||''}${legacy}${recoveryMarkup()}</div></details>`;
      const meta=syncSummary();
      const message=busy?'Sincronizando…':unified&&syncReport?.results.sessions==='observed'&&status===syncReport.message?'':status;
      return `<section class="card hc-hub-card" aria-label="Health Connect">
        ${meta?'<p class="hc-meta" data-hc3-private>'+esc(meta)+'</p>':''}
        <div class="hc-sync">${button('sync',unified?'Sincronizar agora':'Sincronizar sessões','',true,'refresh')}</div>
        ${message?`<p class="small hc-status-line" role="status" ${busy?'data-sync-active="true"':''} ${syncReport||s?'data-hc3-private':''}>${esc(message)}</p>`:''}
        ${hubSummaryMarkup()}
        <div class="hc-history">${button('review',s?.homeOpen?'Fechar histórico':'Histórico de vínculos',`aria-expanded="${!!s?.homeOpen}"`,false,'link')}</div>
        ${s?.homeOpen?reviewMarkup(s):''}
        ${picker}${tools}
      </section>`;
    }
    function syncSummary(){
      if(!unified||!live()||syncReport?.day!==today())return '';
      return 'Última tentativa · '+new Date(syncReport.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    }
    function renderHomePending(){return '';}
    async function refresh(token,homeOpen=false){
      const day=today(),p=await host.getPending(day);
      if(token!==epoch||!live()||day!==today())return false;
      const w=await host.getWeekly(day);
      if(token!==epoch||!live()||day!==today())return false;
      clear(false);
      if(w.ok&&(p.ok||p.status==='local_review_required')){
        snapshot={day,decisions:p.decisions||[],undo:p.undo||[],weekly:w.summary,homeOpen};
        if(!p.ok)status='Tempo registrado disponível. Revise o histórico local antes de conciliar.';
        return true;
      }
      status=messages[(w.ok?p:w).status]||'Não foi possível consultar as sessões.';return false;
    }
    async function syncAll(token){
      const day=today(),results={};
      const current=()=>token===epoch&&live()&&day===today();
      if(enrichment?.refreshEnergy){
        try{await enrichment.refreshEnergy();}catch(_){}
        if(!current())return;
        if(enrichment.dailyEnergySummary(day))render();
      }
      const readOptions={interactive:false,force:true};
      const outcome=(state,confirmed,before)=>Object.hasOwn(outcomes,state)&&(confirmed||(['denied','unavailable','error'].includes(state)&&state!==before))?state:'not_updated';
      try{
        const before=steps.getStatus(),ok=await steps.refresh(readOptions);
        if(!current())return;
        results.steps=outcome(steps.getStatus(),ok===true,before);
      }catch(_){results.steps='error';}
      if(!current())return;
      try{
        const before=metrics.getStates(),ok=await metrics.refresh(readOptions);
        if(!current())return;
        const after=metrics.getStates();
        for(const key of ['weight','bodyFat','basal','sleep'])results[key]=outcome(after[key],ok===true,before[key]);
      }catch(_){for(const key of ['weight','bodyFat','basal','sleep'])results[key]='error';}
      if(!current())return;
      let r;
      try{r=await host.sync(true);}catch(_){r={ok:false,status:'error'};}
      if(!current())return;
      results.sessions=r?.ok===true?'observed':Object.hasOwn(outcomes,r?.status)?r.status:'error';
      if(r?.ok===true&&host.linkNearby){
        try{await host.linkNearby(day);}catch(_){ /* Keep unmatched sessions available for review. */ }
        if(!current())return;
      }
      // A partial read never replaces the archive; attempt to show saved pending items.
      if(r?.ok===true||r?.status==='partial'){
        try{await refresh(token);}catch(_){clear();}
      }else clear();
      if(!current())return;
      if(enrichment){
        try{const nutrition=await enrichment.syncFromParent({reuseEnergy:true});if(!current())return;results.nutrition=nutrition?.ok?'observed':Object.hasOwn(outcomes,nutrition?.status)?nutrition.status:'error';}
        catch(_){if(!current())return;results.nutrition='error';}
      }
      syncReport={day,results,at:Date.now(),audit:{sessionsReceived:Number.isInteger(r?.received)?r.received:null}};
      status=r?.ok===true?(Number.isInteger(r.received)?receivedLabel(r.received):'Leitura concluída.'):(messages[r?.status]||'Sessões não atualizadas. Dados preservados.');
      syncReport.message=status;
      return null;
    }
    async function run(action,work){
      if(busy||!live())return;
      busy=true;status='';const token=epoch,day=today();render();
      try{
        const result=await work(token);
        if(token!==epoch||!live()||day!==today())return;
        if(result&&!result.ok){clear();recoveryState=null;status=messages[result.status]||'Não foi possível concluir a operação. Dados preservados.';notify(status);}
        else if(action==='connect')status='Conexão autorizada. Você pode sincronizar.';
        else if(action==='sync'&&!status)status='Leitura concluída. Confira as sessões registradas.';
        else if(action==='restore'&&!status)status='Cópia de sessões mesclada.';
      }catch(_){if(token===epoch&&live()&&day===today()){clear();status='Operação não concluída. Confira a conexão.';notify(status);}}
      finally{
        busy=false;
        if(live())render();
        resumePending();
      }
    }
    function handleAction(btn){
      const name=btn.dataset.cp4Action||'';
      if(name.startsWith('hc5-'))return busy?true:enrichment?.handleAction(btn)||false;
      if(!name.startsWith('hc3-'))return false;
      if((busy||enrichment?.isBusy())&&name!=='hc3-autosync-toggle')return true;
      if(!live()){notify(messages.blocked);return true;}
      const action=name.slice(4),s=privateSnapshot();
      if(action==='sync')enrichment?.invalidate();
      if(action==='recovery-check'){void run(action,async t=>{const result=await host.inspectRecovery();if(result.ok&&t===epoch&&live())recoveryState=result.status;return result;});return true;}
      if(action==='recovery-export'){if(confirmAction('Salvar cópia local de recuperação? O arquivo contém dados de saúde.'))void run(action,async t=>{const r=await host.exportRecovery(true);if(!r.ok||t!==epoch||!live())return r;const saved=await saveFile(`forja-recuperacao-sessoes-${today()}.json`,JSON.stringify(r.payload,null,2),'application/json;charset=utf-8');if(saved===true&&t===epoch&&live())notify('Cópia de recuperação salva e conferida.');return null;});return true;}
      if(action==='recovery-resume'){if(recoveryState==='valid_interrupted'&&confirmAction('Preservar uma cópia local e retomar? O arquivo atual não será substituído.'))void run(action,async t=>{const r=await host.resumeRecovery(true);if(r.ok&&t===epoch&&live()){recoveryState='healthy';status='Sessões desbloqueadas. Consulte ou sincronize novamente.';}return r;});return true;}
      if(action==='autosync-toggle'){const next=!isAutoSyncEnabled();setAutoSyncEnabled(next);notify(next?'Sincronização automática ativada.':'Sincronização automática pausada.');render();if(next)void syncOnLaunch();return true;}
      if(action==='restore'){btn.closest('section')?.querySelector('[data-hc3-file]')?.click();return true;}
      if(action==='connect'){if(confirmAction('Autorizar leitura de sessões de exercício pelo Health Connect?'))void run(action,()=>host.connect(true));return true;}
      if(action==='sync'){clear();syncReport=null;void run(action,async t=>{if(unified)return syncAll(t);const r=await host.sync(true);if(r.ok&&t===epoch&&live()&&await refresh(t))status=Number.isInteger(r.received)?receivedLabel(r.received):'Leitura recebida. Cobertura integral não confirmada.';return r;});return true;}
      if(action==='review'){if(s){s.homeOpen=!s.homeOpen;version++;render();return true;}clear();void run(action,async t=>{await refresh(t,true);return null;});return true;}
      if(action==='export'){if(confirmAction('Salvar uma cópia local contendo suas sessões de saúde?'))void run(action,async t=>{const r=await host.exportHealth(true);if(!r.ok||t!==epoch||!live())return r;const saved=await saveFile(`forja-sessoes-${today()}.json`,JSON.stringify(r.payload,null,2),'application/json;charset=utf-8');if(saved===true&&t===epoch&&live())notify('Cópia de sessões salva e conferida.');return null;});return true;}
      if(!s||String(version)!==btn.dataset.hc3Version)return true;
      if(action.startsWith('filter-')||action.startsWith('kind-')||action.startsWith('day-')||action==='later'){
        const choice=Number(action.split('-')[1]);
        if(action.startsWith('kind-'))kind=['',...new Set(s.decisions.map(d=>d.kind))][choice]||'';
        else if(action.startsWith('day-'))date=['',...new Set(s.decisions.map(dayOf).filter(Boolean).sort().reverse())][choice]||'';
        else if(action==='later'){
          const d=s.decisions[Number(btn.dataset.hc3Index)];if(!d)return true;
          if(later.has(d.key))later.delete(d.key);else later.add(d.key);
          notify('Filtro Depois atualizado para esta consulta.');
        }else filter=['Todas','Sugestões','Sem vínculo','Depois'][Number(action.slice(7))]||'Todas';
        if(action!=='later')page=0;
        version++;render();return true;
      }
      if(action==='previous'||action==='next'){
        page=Math.max(0,Math.min(Math.ceil(filtered(s).length/5)-1,page+(action==='next'?1:-1)));version++;render();return true;
      }
      if(action==='bulk-link'&&typeof host.applySuggested==='function'){
        const boxes=btn.closest?.('details')?.querySelectorAll('[data-hc3-pair]');
        if(!boxes)return true;
        const rows=suggested(s).filter((_,i)=>boxes[i]?.checked);
        if(!rows.length){notify('Selecione pelo menos um vínculo.');return true;}
        if(!confirmAction(`Vincular ${rows.length} pares revisados? As outras sessões continuam pendentes.`))return true;
        const commands=rows.map(d=>({key:d.key,token:d.token,localId:d.candidates[0].id}));
        enrichment?.invalidate();clear(false);void run(action,async t=>{const r=await host.applySuggested(today(),commands,true);if(r.ok&&t===epoch&&live()){await refresh(t,true);if(t===epoch&&live())await enrichment?.syncFromParent?.();notify('Correspondências vinculadas.');}return r;});return true;
      }
      const i=Number(btn.dataset.hc3Choice),index=Number(btn.dataset.hc3Index??0),d=action==='undo'?s.undo[i]:s.decisions[index];
      if(!d||!['link','ignore','undo'].includes(action))return true;
      if(action==='link'&&!d.candidates[i]||action==='ignore'&&!d.canIgnore)return true;
      const cmd={key:d.key,token:d.token,action:action==='undo'?d.action:action,localId:action==='link'?d.candidates[i].id:undefined,confirmed:true};
      if(cmd.action==='unlink')cmd.skipRelink=true;
      if(action==='link'&&d.reason==='confirm_muay')cmd.confirmMuay=true;
      if(action==='link'&&d.reason==='confirm_strength')cmd.confirmStrength=true;
      if(!confirmAction(action==='link'?(cmd.confirmMuay?'Confirmar que esta atividade do Samsung foi de Muay Thai? ':'Vincular como '+(cmd.confirmStrength?'musculação':d.kind==='martial_arts'?'Muay Thai':kinds[d.kind]||'treino')+'? ')+observationLabel(d)+' → '+candidateLabel(d.candidates[i],i):action==='ignore'?'Ignorar esta observação? Você pode reconsiderá-la.':cmd.skipRelink?'Desvincular e pausar novas sugestões para esta sessão? Use Reconsiderar para reativar.':'Desfazer esta decisão de conciliação?'))return true;
      enrichment?.invalidate();clear(false);void run(action,async t=>{const r=await host.applyReview(today(),cmd);if(r.ok&&t===epoch&&live()){await refresh(t,true);if(t===epoch&&live())await enrichment?.syncFromParent?.();notify('Revisão atualizada.');}return r;});return true;
    }
    function handleFile(input){
      if(input.hasAttribute?.('data-hc5-file'))return !busy&&enrichment?.handleFile(input);
      const file=input.files?.[0];input.value='';if(!file||busy||!live())return false;
      if(file.size>5*1024*1024){notify('Cópia muito grande (limite de 5 MB).');return true;}
      if(!confirmAction('Mesclar a cópia de sessões? Registros conflitantes serão preservados.'))return true;
      enrichment?.invalidate();clear();void run('restore',async t=>{let payload;try{payload=JSON.parse(await file.text());}catch(_){return {ok:false,status:'invalid_backup'};}
        if(t!==epoch||!live())return {ok:false,status:'interrupted'};const r=await host.restoreHealth(payload,true);if(r.ok&&t===epoch&&live())await refresh(t);return r;});return true;
    }
    // Cold WebView launches may miss pageshow. Run once after the screen is
    // mounted. A completed sync already covers startup, even with no records.
    function syncOnLaunch(){
      if(syncReport?.day===today()||!isAutoSyncEnabled())return;
      lastAutoSyncAt=0;
      return autoSync();
    }
    function resumePending(){
      if(pendingAuto&&!busy&&live())return autoSync();
    }
    async function autoSync(force=false){
      if(!unified)return {ok:false,status:'skipped'};
      pendingAuto=false;
      if(!force&&!isAutoSyncEnabled())return {ok:false,status:'disabled'};
      if(busy||!live()){
        pendingAuto=!force;
        return {ok:false,status:'skipped'};
      }
      const now=Date.now();
      if(!force&&now-lastAutoSyncAt<AUTO_SYNC_COOLDOWN_MS)return {ok:false,status:'recent'};
      lastAutoSyncAt=now;
      clear(false);
      const token=epoch,previous=syncReport;
      await run('sync',async t=>{await syncAll(t);return null;});
      if(token===epoch&&syncReport===previous&&!live()){
        lastAutoSyncAt=0;
        pendingAuto=!force;
      }
    }
    // Reuse the existing versioned, confirmed link operation from the Home drawer.
    function watchLink(key){
      const s=privateSnapshot(),index=s?.decisions.findIndex(d=>d.key===key)??-1;
      if(index<0)return '';
      const d=s.decisions[index],c=d.candidates[0];
      if(!c||(!Number.isFinite(c.nearMinutes)&&d.candidates.length>1))return '';
      const type=c.kind==='strength'?'Musculação':c.kind==='cardio'?'Cardio':'Muay Thai';
      return button('link',type+' · '+candidateLabel(c,0),'data-hc3-version="'+version+'" data-hc3-index="'+index+'" data-hc3-choice="0"');
    }
    const isStepsAutoConnected=()=>{try{const st=steps?.getStatus?.();return st==='ok'||st==='empty'||st==='synced';}catch(_){return false;}};
    return Object.freeze({sessionSummary:(id,day)=>enrichment?.sessionSummary?.(id,day)||null,renderTrainingTotals:(day,stats)=>enrichment?.renderTrainingTotals?.(day,watchLink,stats)||'',diaryProjection:rows=>enrichment?.diaryProjection(rows),historyMetrics:(id,day)=>enrichment?.historyMetrics(id,day)||'',dailyEnergySummary:day=>enrichment?.dailyEnergySummary?.(day)||null,renderDailyEnergy:day=>enrichment?.renderDailyEnergy?.(day)||'',isStepsAutoConnected,isAutoSyncEnabled:unified?isAutoSyncEnabled:null,syncSummary,renderSettings,renderHomePending,renderWeekly,handleAction,handleFile,invalidate,autoSync,syncOnLaunch,resumePending});
  }
  let instance;
  function install(options){
    if(instance)return instance;
    // Fail closed on Web and on Android without the verified native bridge.
    const H=root.ForjaHealthSessionHost,bridge=root.ForjaHealthSessionsBridge;
    if(root.Capacitor?.getPlatform?.()!=='android'||!H||!bridge)return null;
    try{
      const ls=root.localStorage,exclusive=H.webLock(root.navigator?.locks);
      if(!ls||!exclusive)return null;
      const host=H.installHost({storage:{get:k=>ls.getItem(k),set:(k,v)=>ls.setItem(k,v),remove:k=>ls.removeItem(k)},bridge,exclusive,allowed:options.allowed,getState:options.getState});
      // Optional extensions must never disable the established HC3 reader.
      let enrichment=null;
      try {
        const native=root.Capacitor?.isPluginAvailable?.('ForjaHealthEnrichment')?root.Capacitor.Plugins.ForjaHealthEnrichment:null;
        if(native)enrichment=root.ForjaHealthEnrichmentUI?.create({...options,host,plugin:native,
          storage:{get:k=>ls.getItem(k),set:(k,v)=>ls.setItem(k,v)},exclusive})||null;
      } catch (_) { enrichment=null; }
      instance=create({...options,host,steps:root.ForjaHealth,metrics:root.ForjaHealthMetrics,enrichment});
      root.document.addEventListener('close',()=>instance.resumePending(),true);
      root.setTimeout(()=>{if(root.document?.visibilityState==='visible')void instance.syncOnLaunch();},1200);
      root.addEventListener('pagehide',instance.invalidate);root.addEventListener('blur',instance.invalidate);
      root.addEventListener('focus',()=>{if(root.document.visibilityState==='visible')void instance.autoSync();});
      root.document.addEventListener('visibilitychange',()=>{if(root.document.visibilityState!=='visible')instance.invalidate();else void instance.autoSync();});
      return instance;
    }catch(_){return null;}
  }
  const api=Object.freeze({create,install,get:()=>instance});root.ForjaHealthSessionUI=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
