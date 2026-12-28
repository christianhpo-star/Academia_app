// First access is optional. Capture the empty origin before app boot can seed storage.
// Unknown storage, existing settings, recovery records or a cloud session must never be treated as new.
(function () {
  'use strict';
  const marker = 'forja.first-access.v1';
  let fresh = false;
  try {
    fresh = localStorage.length === 0 && !localStorage.getItem('forja.academia.v1');
  } catch {}
  const validList = (v, max) =>
    Array.isArray(v) &&
    v.length <= max &&
    new Set(v).size === v.length &&
    v.every((i) => Number.isInteger(i) && i >= 0 && i < max);
  const validWeek = (v) => Array.isArray(v) && v.length === 7 && v.every((i) => i === 0 || i === 1);
  function valid(x) {
    return (
      x?.version === 1 &&
      typeof x.nameValue === 'string' &&
      x.nameValue.length <= 24 &&
      ['goal', 'level', 'mins', 'site', 'tech'].every(
        (k, i) => Number.isInteger(x[k]) && x[k] >= 0 && x[k] < [6, 5, 4, 4, 2][i],
      ) &&
      validWeek(x.days) &&
      x.days.includes(1) &&
      validWeek(x.other) &&
      typeof x.mt === 'boolean' &&
      (!x.mt || x.other.includes(1)) &&
      validList(x.gear, 6) &&
      validList(x.prefs, 8)
    );
  }
  function open(host, automatic = false) {
    if (document.querySelector('dialog[open]') || (automatic && !fresh)) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'first-access';
    dialog.style.cssText = 'padding:0;border:0;margin:auto;max-width:100%;max-height:100%;width:min(100%,460px);background:var(--bg);overflow:auto;overscroll-behavior:contain';
    dialog.setAttribute('aria-label', 'Primeiro acesso ao FORJA');
    const mount = document.createElement('div');
    dialog.append(mount);
    const shadow = mount.attachShadow({ mode: 'open' });
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = './first-access.css';
    style.onerror = () => dialog.remove();
    const app = document.createElement('div');
    app.id = 'app';
    shadow.append(style, app);
    const logo = document.querySelector('.topbar .brandmark svg')?.outerHTML || '';
    const profile = host.settings.trainingProfile;
    const saved = valid(profile);
    const genders = ['Não informar', 'Feminino', 'Masculino', 'Outro'];
    const genderIds = ['', 'feminino', 'masculino', 'outro'];
    const modes = ['m', 'f', 'none', 'auto', 'both'];
    let tech = 0,

      light = false,
      step = automatic ? 0 : 1,
      nameValue = '',
      gender = genders[genderIds.indexOf(host.settings.gender)] || genders[0],
      hero = automatic ? 1 : modes.indexOf(host.settings.heroMascot || 'auto'),
      goal = 0,
      level = 1,
      mins = 1,
      site = 0,
      days = [1, 0, 1, 0, 1, 0, 0],
      prefs = [],
      safe = -1;
    let mt = false,
      other = [0, 0, 0, 0, 0, 0, 0];
    if (hero < 0) hero = 3;
    if (saved)
      ({ tech, nameValue, goal, level, mins, site, days, prefs, mt, other } = structuredClone(profile));
    let actions = [],
      backAction,
      closed = false;
    function leave(route) {
      if (closed) return;
      try {
        if (automatic) localStorage.setItem(marker, 'done');
      } catch {}
      closed = true;
      dialog.close();
      dialog.remove();
      host.route(route);
    }
    function commit() {
      const data = {
        version: 1,
        tech,
        gear: legacyGear(),
        context: savedContext(),
        nameValue: nameValue.trim(),
        goal,
        level,
        mins,
        site,
        days,
        prefs,
        mt,
        other: mt ? other : Array(7).fill(0),
      };
      if (!valid(data) || !host.save(data, genderIds[genders.indexOf(gender)], modes[hero])) {
        const alertEl = app.querySelector('[role=alert]');
        if (alertEl) alertEl.textContent = 'Não foi possível salvar. Confira os dados e tente novamente.';
        return false;
      }
      prefsSaved = true;
      if (step === 17) leave(automatic ? 'plans' : 'return');
      return true;
    }
    function btn(t, fn, c = '', on) {
      const id = actions.push(fn) - 1;
      return (
        '<button type="button" class="' +
        c +
        (on ? ' on' : '') +
        '" ' +
        (on === undefined ? '' : 'aria-pressed="' + on + '"') +
        ' data-choice="' +
        id +
        '">' +
        t +
        '</button>'
      );
    }
    const img = (k) => '<img alt="" src="./assets/brand/' + k + '.webp">';
    const ui = (k) =>
      img(
        'ui-' +
          k +
          (['identidade-visual', 'personal-coach', 'ajuste-manual', 'guias-visuais'].includes(k)
            ? light
              ? '-light'
              : '-dark'
            : ''),
      );
    const goals = [
        'Ganhar massa',
        'Ganhar força',
        'Reduzir gordura',
        'Recomposição',
        'Melhorar o cardio',
        'Manter a forma',
      ],
      icons = [
        'mapa-muscular',
        'forca-exercicio',
        'calorias-metas',
        'equilibrio-muscular',
        'cardio',
        'meu-corpo',
      ],
      week = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const head = (t, p = '') => '<h1>' + t + '</h1>' + (p ? '<p>' + p + '</p>' : ''),
      sub = (t) => '<h3>' + t + '</h3>',
      opts = (arr, v, key) =>
        '<div class=row>' + arr.map((t, i) => btn(t, () => key(i), 'box pill', i === v)).join('') + '</div>';
    function box(t, d, k, a, on) {
      return btn(
        (k ? ui(k) : '') +
          '<span>' +
          t +
          (d ? '<small>' + d + '</small>' : '') +
          '</span><i aria-hidden=true>' +
          (on === undefined ? arrow : on ? '✓' : '○') +
          '</i>',
        a,
        'box',
        on,
      );
    }
    const art = {
      seed: '<path d="M21 34V21M21 26Q6 27 6 13Q21 12 21 26Z"/><path class="a" d="M21 21Q20 5 36 6Q36 21 21 21Z"/><path d="M10 35H32"/>',
      stairs: '<path d="M4 35V27H14V19H24V11H36V35Z"/><path class="a" d="M5 17L17 5M8 5H17V14"/>',
      repeat: '<path d="M35 15A15 15 0 1 0 35 27M35 6V15H26"/><path class="a" d="M13 21L19 27L29 16"/>',
      medal:
        '<path d="M15 20L6 4H16L21 13L26 4H36L27 20"/><circle cx="21" cy="27" r="11" class="a"/><path d="M17 27L20 30L25 24"/>',
      return: '<path d="M6 15A15 15 0 1 1 6 28M6 6V15H15"/><path class="a" d="M21 13V22L28 26"/>',
      gym: '<path d="M4 36H38M7 36V7H35V36M14 36V27H28V36"/><path class="a" d="M10 16H32M13 12V20M29 12V20M16 10V22M26 10V22"/>',
      condo:
        '<path d="M4 36H38M7 35V5H24V35M24 15H35V35M13 35V28H18V35"/><path class="a" d="M12 11H14M18 11H20M12 17H14M18 17H20M12 23H14M18 23H20M29 21H31M29 27H31"/>',
      home: '<path d="M4 19L21 5L38 19M8 16V35H34V16"/><path class="a" d="M12 25H30M14 22V28M17 20V30M28 22V28M25 20V30"/>',
      pin: '<path class="a" d="M21 31Q10 19 10 14A11 11 0 1 1 32 14Q32 19 21 31Z"/><circle cx="21" cy="14" r="4"/><path d="M11 26L7 27L3 37H39L35 27L31 26"/>',
      db: '<g transform="rotate(-35 21 21)"><path d="M2 21H40M5 15V27M37 15V27"/><rect class="a" x="9" y="11" width="5" height="20" rx="2"/><rect class="a" x="28" y="11" width="5" height="20" rx="2"/></g>',
      bar: '<path d="M2 21H40M5 15V27M37 15V27"/><path class="a" d="M9 9V33M33 9V33M13 16V26M29 16V26"/>',
      machine:
        '<path d="M4 37H38M8 36V5H34V36M14 6V17M10 17H18M27 6V34M22 34V22H32V34Z"/><path class="a" d="M23 26H31M23 30H31"/>',
      band: '<g transform="rotate(34 21 21)"><rect x="10" y="3" width="22" height="36" rx="11"/><rect class="a" x="15" y="8" width="12" height="26" rx="6"/></g>',
      bell: '<path d="M13 17Q5 3 21 4Q37 3 29 17M17 15Q12 8 21 8Q30 8 25 15"/><path class="a" d="M12 36C2 24 9 15 21 15S40 24 30 36Z"/>',
      bench:
        '<rect class="a" x="4" y="14" width="34" height="7" rx="3"/><path d="M11 21L7 34M31 21L35 34M4 34H11M31 34H38M10 27H32"/>',
      glove:
        '<path d="M11 30Q4 23 5 16Q5 11 10 13L12 17V10Q15 1 28 5Q41 9 31 26L29 30"/><path class="a" d="M11 29H30V37H11Z"/><path d="M18 33H23M12 17L17 22"/>',
      run: '<circle cx="28" cy="7" r="4"/><path d="M9 18L15 12L24 14L19 24L27 28L25 38M19 24L12 33H4"/><path class="a" d="M24 14L29 21L38 16"/>',
      dance:
        '<circle cx="21" cy="8" r="4"/><path d="M4 8L12 15L21 16L30 13L36 4M21 16V24L11 36M21 24L31 36"/><path class="a" d="M13 26L21 20L29 26Q21 31 13 26Z"/>',
      jump: '<ellipse cx="21" cy="27" rx="17" ry="6"/><path d="M7 30V36M35 30V36M21 33V39"/><path class="a" d="M21 21V4M14 11L21 4L28 11"/>',
    };
    function pic(k) {
      return '<svg aria-hidden="true" viewBox="0 0 42 42" class=pic>' + art[k] + '</svg>';
    }
    const poses = [
      'boas-vindas',
      'apresentacao',
      'objetivo',
      'experiencia',
      'disponibilidade',
      'equipamentos',
      'escuta',
      'celebracao',
    ];
    function actor(i, s) {
      return img('forja-hero-' + poses[i] + (s ? '-f' : '-m'));
    }

    function ask(q) {
      const pose = step === 17 || step === 19 ? 7 : step === 7 || step === 18 ? 6 : step;
      const variant = hero === 3 ? (gender === 'Feminino' ? 1 : 0) : hero === 4 ? step % 2 : hero;
      return hero === 2
        ? head(q)
        : '<div class=talk>' + actor(pose, variant) + '<h1><em>FORJA</em>' + q + '</h1></div>';
    }
    const pick = (t, k, d, a, on, c = 'box') =>
      btn(
        pic(k) +
          '<span>' +
          t +
          (d ? '<small>' + d + '</small>' : '') +
          '</span><i aria-hidden=true>' +
          (on ? '✓' : '○') +
          '</i>',
        a,
        c,
        on,
      );
    const calendar = (v, key) =>
      '<div class=week>' +
      week
        .map((d, i) => btn(d + '<b>' + (v[i] ? '✓' : '–') + '</b>', () => (v[i] = 1 - v[i]), '', !!v[i]))
        .join('') +
      '</div>';
    const daysN = (a) => a.reduce((x, y) => x + y, 0);
    const showName = () =>
      nameValue
        .trim()
        .split(/\s+/)[0]
        .replace(/[^\p{L}-]/gu, '')
        .slice(0, 13);
    const arrow =
      '<svg class="arr" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="22" height="22" rx="7" stroke="none" fill="currentColor" fill-opacity=".16"/><path d="M12 6.5v11m-5-5 5 5 5-5"/></svg>';
    const pen =
      '<svg class="pen" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    let backup = null,
      editAt = 0,
      changed = 0,
      reviewScroll = 0,
      restore = false;
    const E = window.ForjaTrainingEquipment;
    const catalog = Array.from(new Map([...window.ForjaFlex.catalog, ...window.AcademiaData.exercises]
      .map(x => [x.id, {id:x.id, name:x.name}])).values()).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    const groups = [
      ['Halteres','db','dumbbell pair',0],
      ['Bancos e apoios','bench','bench incline seated decline absBench roman45 roman scottBench support step',5],
      ['Barras e cargas','bar','bar ez plates rack landmine tHandle hang captain',2],
      ['Elásticos','band','band anchor',3],
      ['Polias','machine','low mid high face twinHigh twinMid lat row',1],
      ['Pegadores','pin','rope ankle handle handles triangle cableBar cableEZ wide neutral',1],
      ['Máquinas · pernas','machine','smith hack hackCalf leg legHorizontal legCalf abductor adductor sumo ext extOne prone proneOne flexSeated flexStanding calfStanding calfSeated hip',1],
      ['Máquinas · tronco','gym','press inclinePress shoulder neutralShoulder lateral pec rear assistedPull assistedDip leverRow tRow scott triceps',1],
    ].map(([title,icon,keys,legacy])=>({title,icon,keys:keys.split(' '),legacy}));
    const regions=['Pernas','Costas','Peito','Ombros','Abdômen','Panturrilhas','Glúteos','Braços'];
    const sports=['Cardio','Corrida','Ciclismo','Outra atividade'];
    const efforts=['Leve','Moderado','Intenso'];
    const pauses=['Até 1 mês','1 a 3 meses','Mais de 3 meses'];
    const places=['Academia','Condomínio','Em casa','Vários locais'];
    const newSite=()=>({items:[],confirmed:false,confirmedIds:[],unavailableIds:[]});
    const list=(a,keys)=>Array.isArray(a) ? [...new Set(a.filter(k=>keys.includes(k)))] : [];
    // Restored answers are suggestions. Equipment, access and screening need a fresh confirmation.
    const old=saved ? profile.context : null;
    let context={gym:newSite(),home:newSite(),pause:Number.isInteger(old?.pause)&&pauses[old.pause]?old.pause:null,
      extra:list(old?.extra,[0,1,2,3]), intensity:{},avoid:[],adult:null,ready:null,onlyStrength:false};
    for(const key of ['gym','home']) context[key].items=list(old?.[key]?.items,Object.keys(E.labels));
    for(const key of ['mt',0,1,2,3]) if(efforts[old?.intensity?.[key]]!==undefined &&
        Number.isInteger(old.intensity[key])) context.intensity[key]=old.intensity[key];
    const sites=()=>site===3?['gym','home']:[site===2?'home':'gym'];
    const siteName=k=>k==='home'?'Em casa':site===1?'Condomínio':'Academia';
    const location=()=>site===3?'mixed':site!==2?'gym':
      context.home.items.length===1 && context.home.items[0]==='floor'?'home_none':'home_equipment';
    const sportKeys=()=>[...(mt?['mt']:[]),...context.extra];
    const sportName=k=>k==='mt'?'Muay Thai':sports[k];
    const sportsText=()=>sportKeys().map(k=>sportName(k)+' · '+(k==='mt'?joinDays(other)+' · ':'')+
      (efforts[context.intensity[k]]||'Esforço pendente')).join('<br>');
    const equipmentText=()=>sites().map(k=>siteName(k)+' · '+(context[k].confirmed?
      context[k].confirmedIds.length+' exercícios confirmados':'A confirmar')).join('<br>');
    const legacyGear=()=>[...new Set(groups.filter(g=>sites().some(k=>g.keys.some(i=>context[k].items.includes(i))))
      .map(g=>g.legacy))];
    function savedContext(){
      // No age, symptoms, readiness, avoided exercises or permission to train in storage.
      return {pause:level===4?context.pause:null,extra:context.extra,
        intensity:Object.fromEntries(sportKeys().filter(k=>context.intensity[k]!=null).map(k=>[k,context.intensity[k]])),
        ...Object.fromEntries(sites().map(k=>[k,{items:context[k].items}]))};
    }
    let editedPlan=null, previousInputs='', reviewConfirmed=false;
    let savedTemplate=null, templateName='', templateError='', templateBusy=false, templateActiveConfirm=false, prefsSaved=false, allowDuplicateCopy=false;
    function fullProposal(plan){
      return Boolean(plan && typeof plan !== 'string' && plan.status === 'review_draft' && plan.range && plan.requiresConfirmation === true);
    }
    function buildTemplateCheck(nameOverride){
      const plan=proposal();
      if(!fullProposal(plan))return {ok:false,error:'proposal_incomplete',message:'Proposta parcial ou triagem pendente não pode ser salva como ficha pronta.'};
      const T=window.ForjaTemplates;
      if(!T?.fromProposal)return {ok:false,error:'unavailable',message:'Minhas fichas indisponível.'};
      return T.fromProposal(plan,{
        name:nameOverride??templateName,
        existing:host.exercises?.()||[],
        saved:host.templates?.()||[],
        avoid:context.avoid,
      });
    }
    function startSaveTemplate(){
      const plan=proposal();
      if(!fullProposal(plan))return;
      const T=window.ForjaTemplates;
      templateName=T.defaultName(goals[goal],host.templates?.()||[]);
      templateError='';templateBusy=false;allowDuplicateCopy=false;
      go(18);
    }
    function confirmSaveTemplate(){
      if(templateBusy)return;
      templateBusy=true;templateError='';
      const check=buildTemplateCheck(templateName);
      if(!check.ok){
        templateBusy=false;templateError=check.message;
        draw();app.querySelector('[data-tpl-name]')?.focus({preventScroll:true});
        return;
      }
      if(check.duplicateOf && !allowDuplicateCopy){
        templateBusy=false;
        savedTemplate=check.duplicateOf;
        templateError='';
        go(19);
        draw();
        return;
      }
      const res=host.saveTemplate?.(check.template,proposal(),context.avoid);
      templateBusy=false;
      if(!res?.ok){
        templateError=res?.message||'Não foi possível salvar a ficha neste aparelho. Seus ajustes continuam abertos.';
        draw();
        return;
      }
      savedTemplate=res.template||check.template;
      templateActiveConfirm=false;
      allowDuplicateCopy=false;
      go(19);
      draw();
    }
    function confirmActivateSaved(){
      if(templateBusy||!savedTemplate)return;
      if(host.hasDraft?.()){templateError='Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.';draw();return;}
      templateBusy=true;
      const res=host.activateTemplate?.(savedTemplate.id);
      templateBusy=false;
      if(!res?.ok){templateError=res?.message||'Não foi possível ativar a ficha.';draw();return;}
      templateActiveConfirm=false;templateError='';
      draw();
    }
    function startSavedBlock(blockIndex=0){
      if(templateBusy||!savedTemplate)return;
      if(host.hasDraft?.()){templateError='Conclua ou descarte o treino em andamento antes de iniciar outro.';draw();return;}
      const blk=savedTemplate.blocks?.[blockIndex]||savedTemplate.blocks?.[0];
      if(!blk)return;
      if(automatic){try{localStorage.setItem(marker,'done');}catch{}}
      templateBusy=true;
      const res=host.startTemplate?.(savedTemplate,blk);
      templateBusy=false;
      if(res && res.ok===false){templateError=res.message||'Não foi possível iniciar o treino.';draw();return;}
      closed=true;dialog.close();dialog.remove();
    }
    function openSavedInLibrary(){
      if(!savedTemplate)return;
      if(automatic){try{localStorage.setItem(marker,'done');}catch{}}
      const targetId=savedTemplate.id;
      closed=true;dialog.close();dialog.remove();
      host.openTemplates?.(targetId);
    }
    function proposal(){
      if(safe!==0 || context.adult!==0 || context.ready!==0)
        return 'Somente rotina · revise a triagem antes de solicitar uma ficha.';
      if(!sportKeys().length && !context.onlyStrength)
        return 'Somente rotina · confirme se pratica outras atividades.';
      const activities=sportKeys().map(k=>k==='mt'?'martial_arts':['sport','running','cycling','other'][k]);
      const answers={adult:'adult',safety:['none_reported'],readiness:'ready',contextConfirmed:reviewConfirmed,
        goal:['hypertrophy','strength','fat_loss','recomposition','conditioning','maintenance'][goal],
        experience:['starting','starting','months','years','unknown'][level],
        continuity:level===4?'returning':level>=2?'regular':'unknown',technique:tech?'adequate':'learning',
        days:daysN(days),minutes:[30,45,60,75][mins],
        activities:activities.length?activities:['none'],
        effortByActivity:Object.fromEntries(activities.map((a,i)=>[a,['low','moderate','hard'][context.intensity[sportKeys()[i]]]]))};
      const request={answers,sites:context,location:location(),
        avoid:context.avoid,days,other:mt?other:Array(7).fill(0),prefs};
      const key=JSON.stringify(request);
      if(key===previousInputs && editedPlan)return editedPlan;
      previousInputs=key;
      editedPlan=null;
      const plan=window.ForjaTrainingProposal?.generate({...request,catalog});
      if(plan?.sessions.length && plan.range){editedPlan=plan;return plan;}
      if(plan?.status==='modality_review')return 'Cardio · a modalidade precisa de uma avaliação própria.';
      if(plan?.status==='concurrent_review')return 'Atividade intensa · revise a distribuição da semana.';
      if(plan?.status==='equipment_pending')return 'Somente rotina · confira os equipamentos e os exercícios disponíveis.';
      return 'Somente rotina · revise as respostas antes de montar a ficha.';
    }
    function stat(icon,value,label){
      return '<span class="draft-stat" aria-label="'+label+'" role="img">'+host.icon(icon)+value+'</span>';
    }
    function exerciseArt(ex){
      const frames=window.ForjaExerciseVisuals.framesFor(ex.id)||[];
      const usable=frames.filter(frame=>ex.id!=='triceps-testa'||sites().every(k=>
        context[k].items.includes(frame.label.startsWith('Corda')?'rope':'cableEZ')));
      const shared=usable.length===1 && catalog.some(x=>x.id!==ex.id &&
        window.ForjaExerciseVisuals.framesFor(x.id)?.[0]?.src===usable[0].src);
      if(shared||!usable.length)return '<span class="draft-thumb anatomy" aria-hidden="true">'+
        window.ForjaExerciseAnatomy.thumbnail(ex.id)+'</span>';
      return '<span class="draft-thumb"><img alt="" src="'+usable[0].src+'"></span>';
    }
    function doseEditor(plan,session,ex,index){
      const d=ex.dose, bounds=window.ForjaTrainingProposal.limits(plan,ex);
      const key=session.day+'-'+index;
      const attrs=field=>' data-slot="'+key+'" data-field="'+field+'"';
      const field=(id,title)=>{
        const [min,max]=bounds[id], step=id==='rest'?15:d.timed && id==='target'?5:1;
        const values=Array.from({length:Math.floor((max-min)/step)+1},(_,i)=>min+i*step);
        if(!values.includes(max))values.push(max);
        return '<label>'+title+'<select'+attrs(id)+'>'+values.map(n=>
          '<option'+(n===d[id]?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
      };
      const choices=ex.alternatives.filter(id=>!session.exercises.some(y=>y.id===id));
      const swap=choices.length?'<label class="swap">Substituir exercício<select'+attrs('replace')+'>'+
        '<option value="">Escolher alternativa</option>'+choices.map(id=>
          '<option value="'+id+'">'+clean(catalog.find(x=>x.id===id).name)+'</option>').join('')+
          '</select></label>':'<small>Sem alternativa confirmada para este movimento.</small>';
      const description=stat('seriesFeitas',d.sets,d.sets+' séries')+
        stat(d.timed?'clock':'repeat',d.target+(d.timed?'s':''),d.target+(d.timed?' segundos':' repetições'))+
        (d.timed?'':stat('rirReserva',d.rir,'RIR '+d.rir))+stat('clock',d.rest+'s',d.rest+' segundos de descanso');
      return '<details class="proposal-ex" data-fold="exercise-'+key+'"><summary>'+exerciseArt(ex)+
        '<span class="draft-name">'+clean(ex.name)+(ex.priority?' · Prioridade':'')+
        (d.side?' · por lado':'')+'</span>'+pen+'<span class="draft-stats">'+description+'</span></summary>'+
        '<div class="dose-grid">'+field('sets','Séries')+field('target',d.timed?'Tempo (s)':'Reps')+
        (d.timed?'':field('rir','RIR'))+field('rest','Pausa (s)')+'</div>'+
        '<small>'+clean(window.ForjaExerciseAnatomy.describe(ex.id).primary)+'</small>'+swap+
        '<button type="button" class="undo-dose"'+attrs('reset')+'>Restaurar sugestão</button></details>';
    }
    function muscleSummary(plan){
      const body=window.ForjaMuscleBody;
      const labels=new Map(body.regions.map(x=>[x.id,x.label]));
      const list=plan.muscles.slice().sort((x,y)=>y.total-x.total).map(x=>
        '<li><span>'+clean(labels.get(x.id))+'</span><b>'+x.total+'</b></li>').join('');
      return fold('weekly-muscles',img('ui-mapa-muscular-'+(light?'light':'dark'))+'<span>Mapa muscular<small>Séries diretas na semana</small></span>',
        '<div class="draft-map" inert aria-hidden="true">'+['front','back'].map(view=>
          body.PALETTE.reduce((svg,color,i)=>i?svg.replaceAll('fill="'+color+'"','data-level="'+i+'"'):svg,
            body.figure({view,rows:plan.muscles,planned:true}))).join('')+'</div>'+
        '<small>Mais séries em vermelho. Uma série pode contar para mais de uma região principal.</small>'+
        '<ul class="direct-sets">'+list+'</ul>');
    }
    function draftHTML(plan){
      const pattern={push:'empurrar',pull:'puxar',knee:'joelhos',hip:'quadril',trunk:'tronco',calf:'panturrilhas'};
      const focus=['Variedade de movimentos','Repetição para praticar a técnica','Montagens simples',
        'Variedade de movimentos','','Regularidade dos movimentos'][goal];
      const reason=plan.returning?'Retorno gradual':plan.foundation?'Aprendizagem técnica':focus;
      const names={upper:'Superiores',lower:'Inferiores',full_body_candidate:'Corpo inteiro'};
      const partial=plan.status==='partial_draft';
      const rows=days.map((d,i)=>{
        const n=plan.sessions.findIndex(s=>s.day===i), session=plan.sessions[n];
        const thai=mt && other[i];
        if(!session)return d||thai?'<div class="free-day">'+(thai?pic('glove'):host.icon('clock'))+week[i]+' · '+(thai?'Muay Thai':'Disponível')+'</div>':'';
        const title='<b class=letter>'+String.fromCharCode(65+n)+'</b><span>'+week[i]+' · '+
          (partial?'Bloco parcial':names[session.structure])+'<small class="draft-stats">'+
          stat('seriesFeitas',session.exercises.reduce((sum,x)=>sum+x.dose.sets,0),session.exercises.reduce((sum,x)=>sum+x.dose.sets,0)+' séries no bloco')+
          stat('clock',session.minutes+' min','Duração estimada de '+session.minutes+' minutos')+
          session.exercises.length+(session.exercises.length===1?' exercício':' exercícios')+(thai?' + Muay Thai':'')+'</small></span>';
        return fold('proposal'+i,title,(session.overBudget?'<p class=gap>Acima dos '+plan.budget+' min disponíveis.</p>':'')+
          session.exercises.map((ex,index)=>doseEditor(plan,session,ex,index)).join(''));
      }).join('');
      return '<section class="proposal panel"><div class="draft-heading">'+img('ui-forca-exercicio-'+(light?'light':'dark'))+
        '<div>'+sub(partial?'Proposta parcial':'Ficha sugerida')+'<small>'+reason+' · '+plan.sessions.length+' de '+plan.availableDays+' dias</small></div></div>'+rows+'</section>'+
        muscleSummary(plan)+fold('legend','<span>Como ajustar</span>','<p>Toque no lápis para editar. Trocar o exercício restaura os valores sugeridos.</p>'+
          ['Séries','Repetições','RIR · repetições em reserva','Tempo ou descanso em segundos'].map((text,i)=>
            '<p class="free-day">'+host.icon(['seriesFeitas','repeat','rirReserva','clock'][i])+text+'</p>').join(''))+
        (partial?'<p class=gap>Sem cobertura para '+plan.gaps.map(k=>pattern[k]).join(', ')+'. Revise o tempo e os equipamentos.</p>':'')+
        (plan.unmet.length?'<p>Sem foco direto em '+plan.unmet.map(i=>regions[i]).join(', ')+'.</p>':'')+
        (plan.consecutive?'<p>Há dias consecutivos. Confira a distribuição.</p>':'')+
        (plan.sessions.some(s=>s.overlap)?'<p>Há musculação e Muay Thai no mesmo dia.</p>':'')+
        '<p class=short>'+plan.confirmedCount+(plan.confirmedCount===1?' exercício com equipamento confirmado':' exercícios com equipamento confirmado')+
        (site===3?' nos dois locais':'')+'.</p>';
    }
    function fold(key,title,content){
      return '<details class="context-fold" data-fold="'+key+'"><summary>'+title+arrow+'</summary>'+content+'</details>';
    }
    function movement(x,items){
      const frames=window.ForjaExerciseVisuals?.framesFor(x.id) || [];
      if(frames.length<2)return '';
      const visible=frames.filter(frame=>{
        if(x.id!=='triceps-testa')return true;
        return (frame.label.startsWith('Corda') && items.includes('rope')) ||
          (frame.label.startsWith('Barra W') && items.includes('cableEZ'));
      });
      if(!visible.length)return '';
      return '<details class="movement"><summary aria-label="Ver movimento de '+clean(x.name).replaceAll('"','&quot;')+
        '"><svg class="pic" aria-hidden="true" viewBox="0 0 42 42"><rect x="4" y="7" width="34" height="28" rx="6"/><path class="a" d="M17 14L28 21L17 28Z"/></svg></summary><div>'+visible.map(frame=>
          '<figure><img loading="lazy" src="'+frame.src+'" alt="'+clean(frame.label)+'"><figcaption>'+
          clean(frame.label)+'</figcaption></figure>').join('')+'</div></details>';
    }
    function eligibleAt(k){
      const s=context[k];
      return catalog.filter(x=>!s.unavailableIds.includes(x.id) && E.assess(x.id,s.items).status==='compatible').map(x=>x.id);
    }
    function equipmentPanel(k){
      const s=context[k];
      function toggle(key){
        choose(s.items,key);
        s.confirmed=false;
        s.confirmedIds=[];
      }
      const item=key=>btn((s.items.includes(key)?'✓ ':'')+E.labels[key],()=>toggle(key),'kit-item',s.items.includes(key));
      const ids=catalog.filter(x=>E.assess(x.id,s.items).status==='compatible').map(x=>x.id);
      const available=ids.filter(id=>!s.unavailableIds.includes(id));
      return sub(siteName(k)) + item('floor') + '<div class="kit">'+groups.map(g=>
        fold(k+g.icon+g.title,pic(g.icon)+'<span>'+g.title+'</span><b>'+g.keys.filter(i=>s.items.includes(i)).length+'</b>',
          g.keys.map(item).join(''))).join('')+'</div>'+
        (ids.length?fold(k+'check','<span>Conferir exercícios ('+available.length+')</span>',
          '<p>Desmarque os que não consegue executar neste local.</p>'+
          catalog.filter(x=>ids.includes(x.id)).map(x=>'<div class="movement-row">'+btn((available.includes(x.id)?'✓ ':'')+clean(x.name),()=>{
            choose(s.unavailableIds,x.id);s.confirmed=false;s.confirmedIds=[];
          },'kit-item',available.includes(x.id))+movement(x,s.items)+'</div>').join('')):'<p>Selecione os recursos disponíveis ou confirme depois.</p>')+
        (s.confirmed?'<small class=verified>✓ Lista confirmada</small>':'');
    }
    const snapshot = () =>
      structuredClone({
        tech,
        context,
        nameValue,
        gender,
        hero,
        goal,
        level,
        mins,
        site,
        days,
        prefs,
        safe,
        mt,
        other,
      });
    function edit(n) {
      reviewScroll = app.querySelector('main').scrollTop;
      backup = snapshot();
      editAt = n;
      changed = 0;
      go(n);
    }
    function finishEdit(save) {
      if (!save)
        ({ tech, context, nameValue, gender, hero, goal, level, mins, site, days, prefs, safe, mt, other } =
          backup);
      changed = save ? editAt : 0;
      restore = true;
      backup = null;
      editAt = 0;
      go(7);
    }
    const clean = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const joinDays = (v) => week.filter((_, i) => v[i]).join(', ');
    const review = () => {
      const lines = [
        [
          'Perfil',
          clean(nameValue.trim() || 'Sem apelido') +
            ' · ' +
            gender +
            ' · ' +
            ['Hero', 'Heroína', 'Sem Hero', 'Hero automático', 'Ambos'][hero],
          ui('identidade-visual'),
        ],
        ['Objetivo', goals[goal], ui(icons[goal])],
        [
          'Experiência',
          [
            'Nunca treinei',
            'Estou começando',
            'Treino regularmente',
            'Nível avançado',
            'Voltando de uma pausa',
          ][level] +
            ' · ' +
            ['Aprendendo', 'Tenho prática'][tech] + (level===4 ? '<br>Pausa · '+(pauses[context.pause]||'Não informada') : ''),
          pic(['seed', 'stairs', 'repeat', 'medal', 'return'][level]),
        ],
        [
          'Semana · ' + [30, 45, 60, 75][mins] + ' min',
          joinDays(days) + (sportKeys().length?'<br>'+sportsText():context.onlyStrength?'<br>Só musculação':''),
          ui('rotina-diaria'),
        ],
        [
          'Local e equipamentos',
          equipmentText(),
          pic(['gym', 'condo', 'home', 'pin'][site]),
        ],
        [
          'Preferências e restrições',
          (prefs.map((i) => regions[i]).join(', ') || 'Sem prioridade') +
            ' · ' +
            (['Sem restrições conhecidas', 'Com restrição', 'Avaliar depois'][safe] || 'Pendente') +
            (context.avoid.length?'<br>Evitar · '+catalog.filter(x=>context.avoid.includes(x.id)).map(x=>clean(x.name)).join(', '):'') +
            (safe===0?'<br>'+['Adulto','Menor de 18','Idade pendente'][context.adult ?? 2]+(context.adult===0?' · '+['Pronto','Rever disposição','Pendente'][context.ready ?? 2]:''):''),
          ui('ajuste-manual'),
        ],
      ];
      return (
        '<div class="review">' +
        ask('Quer mudar alguma resposta?') +
        '<section>' +
        lines
          .map(([k, v, icon], i) =>
            btn(
              icon +
                '<span><small>' +
                k +
                (changed === i + 1 ? ' · ✓ Atualizado' : '') +
                '</small><b>' +
                v +
                '</b></span>' +
                pen,
              () => edit(i + 1),
              'answer' + (changed === i + 1 ? ' updated' : ''),
            ),
          )
          .join('') +
        '</section></div>'
      );
    };

    let prev = -1,
      lastHero = -1;
    function draw() {
      light = document.documentElement.dataset.theme === 'light';
      const filterText=app.querySelector('.filter-ex')?.value||'';
      actions = [];
      const entering = step !== prev || hero !== lastHero;
      const expanded = new Set([...app.querySelectorAll('details[data-fold][open]')].map(el=>el.dataset.fold));
      const scroll = step === prev ? app.querySelector('main').scrollTop : 0;
      prev = step;
      lastHero = hero;
      app.className = (light ? 'light' : '') + (entering ? ' enter' : '');
      let checkSite = '';
      let html = '',
        cta = 'Continuar',
        next = () => go(step + 1),
        alt = '',
        back = () => go(step - 1);
      if (step > 0 && step <= 7)
        html =
          '<div class=track>' +
          Array.from({ length: 7 }, (_, i) => '<b class="' + (i < step ? 'done' : '') + '"></b>').join('') +
          '</div><div class=deck><em>' +
          [
            '',
            'Seu perfil',
            'Objetivo',
            'Experiência',
            'Sua semana',
            'Onde treinar',
            'Preferências',
            'Revisão',
          ][step] +
          '</em>' +
          step +
          ' de 7</div>';
      if (editAt === step && step) html = '<div class=editTitle>' + pen + 'Editar resposta</div>';

      if (!step) {
        html =
          '<div class="art duo">' +
          actor(0, 0) +
          actor(0, 1) +
          '</div>' +
          head('Vamos treinar juntos?', 'Você pode treinar sem criar uma conta.') +
          box('Montar meu treino', 'Definir meu perfil e organizar a semana', 'sugestoes-treino', () =>
            go(1),
          ) +
          box('Já tenho uma ficha', 'Escolher ou criar uma ficha', 'personal-coach', () => leave('models')) +
          box('Treinar Muay Thai', 'Em casa ou na academia', 'cardio', () => leave('muay'));
        cta = 'Explorar o FORJA';
        next = () => leave('home');
        alt = btn('Já tenho conta · Entrar', () => leave('cloud'));
      }
      if (step === 18) {
        const input = app.querySelector('[data-tpl-name]');
        if (input) {
          input.value = templateName;
          input.oninput = () => { templateName = input.value; };
        }
        const dupChk = app.querySelector('[data-allow-dup]');
        if (dupChk) {
          dupChk.onchange = () => { allowDuplicateCopy = dupChk.checked; draw(); };
        }
        if (templateError) {
          const alertEl = app.querySelector('[role=alert]');
          if (alertEl) alertEl.textContent = templateError;
        }
      }
      if (step === 19) {
        if (templateError) {
          const alertEl = app.querySelector('[role=alert]');
          if (alertEl) alertEl.textContent = templateError;
        }
      }
      if (step === 1) {
        html +=
          ask('Como posso chamar você?') +
          '<input aria-label="Nome ou apelido" placeholder="Nome ou apelido · opcional" maxlength=24>' +
          sub('Gênero · opcional') +
          '<select aria-label="Gênero">' +
          genders.map((x) => '<option ' + (gender === x ? 'selected' : '') + '>' + x + '</option>').join('') +
          '</select>' +
          sub('Quem vai acompanhar você?') +
          '<div class=row>' +
          ['pr', 'pr-f', '']
            .map((x, i) =>
              btn(
                (x ? actor(1, i) : ui('identidade-visual')) + ['Hero', 'Heroína', 'Sem Hero'][i],
                () => (hero = i),
                'tile hero',
                hero === i,
              ),
            )
            .join('') +
          '</div><p>O visual é independente do gênero. Você pode mudar depois nos Ajustes.</p>';
        if (hero > 2) html += '<small>Seleção atual: ' + (hero === 3 ? 'Automática' : 'Ambos') + '</small>';
        if (automatic)
          alt = btn('Pular por enquanto', () => {
            nameValue = '';
            gender = genders[0];
            hero = 3;
            go(2);
          });
      }

      if (step === 2) {
        html +=
          ask((showName() ? showName() + ', qual' : 'Qual') + ' é a sua meta principal?', 'pr') +
          '<div class=grid>' +
          goals
            .map((t, i) =>
              btn(
                ui(icons[i]) + t + '<i>' + (goal === i ? '✓' : '○') + '</i>',
                () => (goal = i),
                'tile',
                goal === i,
              ),
            )
            .join('') +
          '</div><small class=note>Você pode mudar essa prioridade depois.</small>';
      }
      if (step === 3) {
        html +=
          ask('Como anda sua rotina de musculação?') +
          [
            'Nunca treinei',
            'Estou começando',
            'Treino regularmente',
            'Tenho experiência avançada',
            'Estou voltando de uma pausa',
          ]
            .map((t, i) =>
              pick(t, ['seed', 'stairs', 'repeat', 'medal', 'return'][i], '', () => (level = i), level === i),
            )
            .join('') +
          sub('Como se sente nos exercícios?') +
          opts(['Aprendendo', 'Tenho prática'], tech, (i) => (tech = i));
      }
      if (step===3 && level===4) html+=sub('Quanto tempo durou a pausa?')+
        opts(pauses,context.pause,i=>context.pause=i);
      if (step === 4) {
        html +=
          ask(
            mt ? 'Quando você treina cada modalidade?' : 'Em quais dias vamos treinar?',
            mt ? 'muaythai' : 'convite',
          ) +
          '<div class=mini>' +
          pic('db') +
          'Musculação<small>' +
          daysN(days) +
          ' dias</small></div>' +
          calendar(days, 'days') +
          sub('Tempo por sessão') +
          opts(['30 min', '45 min', '60 min', '75 min'], mins, (i) => (mins = i)) +
          (mt
            ? '<div class=extra><div class=mini>' +
              pic('glove') +
              'Muay Thai<small>' +
              daysN(other) +
              ' dias</small></div>' +
              calendar(other, 'other') +
              '<small class=note>Você pode marcar o mesmo dia nos dois treinos.</small>' +
              btn('Remover Muay Thai', () => {mt=false;context.onlyStrength=false;}, 'red') +
              '</div>'
            : btn(
                pic('glove')+'<span>Adicionar Muay Thai</span>'+arrow,
                () => {mt=true;context.onlyStrength=false;},
                'box',
              ));
        html+=fold('sports','<span>Outras atividades · '+context.extra.length+'</span>',
          sports.map((label,i)=>box(label,'','',()=>{context.onlyStrength=false;choose(context.extra,i);},context.extra.includes(i))).join(''));
        if (!sportKeys().length) html+=box('Só musculação','','',()=>context.onlyStrength=!context.onlyStrength,context.onlyStrength);
        for(const k of sportKeys()) html+=sub(sportName(k)+' · esforço')+
          opts(efforts,context.intensity[k],i=>context.intensity[k]=i);
        if (sportKeys().some(k=>context.intensity[k]==null)){
          next='';cta='Informe o esforço';
        }
        if (!daysN(days) || (mt && !daysN(other))) {
          next = '';
          cta = 'Marque os dias de treino';
        }
      }
      if (step === 5) {
        html +=
          ask('Onde você costuma treinar?') +
          '<div class=grid>' +
          places.map((t,i)=>pick(t,['gym','condo','home','pin'][i],'',()=>{
            if(site!==i){
              if(site===1 || i===1) context.gym=newSite();
              site=i;
              for(const k of sites()){context[k].confirmed=false;context[k].confirmedIds=[];}
            }
          },site===i,'tile')).join('')+'</div>'+
          '<p>Marque os recursos e confirme os exercícios em cada local.</p>'+
          sites().map(equipmentPanel).join('');
        if (sites().some(k=>!context[k].confirmed)){
          const pending=sites().find(k=>!context[k].confirmed && eligibleAt(k).length);
          if(pending){
            checkSite=pending;
            cta='Conferir · '+siteName(pending);
            next=()=>{
              const panel=app.querySelector('[data-fold="'+pending+'check"]');
              if(panel.open) {
                context[pending].confirmedIds=eligibleAt(pending);
                context[pending].confirmed=true;
                draw();
                app.querySelector('.cta').focus({preventScroll:true});
                return;
              }
              panel.open=true;
              panel.querySelector('summary').focus();
              panel.scrollIntoView({block:'start'});
            };
            alt=btn('Confirmar depois',()=>editAt===5?finishEdit(true):go(6),'subtle');
          } else cta='Confirmar depois';
        }
      }
      if (step === 6) {
        html +=
          ask('O que devo levar em conta?') +
          sub('Regiões que quer priorizar') +
          '<div class=grid>' +
          regions
            .map((t, i) =>
              btn(
                t + ' ' + (prefs.includes(i) ? '✓' : '＋'),
                () => choose(prefs, i),
                'box',
                prefs.includes(i),
              ),
            )
            .join('') +
          '</div>' +
          fold('avoid','<span>Exercícios a evitar · '+context.avoid.length+'</span>',
            '<input class="filter-ex" type="search" aria-label="Buscar exercício" placeholder="Buscar exercício">'+
            '<div class="avoid-list">'+catalog.map(x=>btn((context.avoid.includes(x.id)?'✓ ':'')+clean(x.name),
              ()=>choose(context.avoid,x.id),'kit-item',context.avoid.includes(x.id))).join('')+'</div>')+
          sub('Há dor ou restrição de movimento?') +
          ['Não tenho restrições conhecidas', 'Tenho dor ou restrição', 'Prefiro avaliar depois']
            .map((t, i) => box(t, '', '', () => (safe = i), safe === i))
            .join('') +
          (safe===0?sub('Você tem 18 anos ou mais?')+opts(['Sim','Não','Pular'],context.adult,i=>context.adult=i):'')+
          (safe===0 && context.adult===0?sub('Como está hoje?')+opts(['Com disposição','Com fadiga','Pular'],context.ready,i=>context.ready=i):'')+
          '<p>Triagem e exercícios a evitar valem só nesta consulta.</p>';
        cta = 'Revisar respostas';
        next = () => go(7);
      }

      if (step === 7) {
        html += review();
        cta = 'Confirmar e ver prévia';
        next = () => {reviewConfirmed=true;go(17);};
      }
      if (step === 17) {
        back = () => go(7);
        html +=
          ask('Vamos conferir sua semana?') +
          '<div class=deck>' +
          goals[goal] +
          '<small>' +
          daysN(days) +
          (daysN(days)===1?' dia disponível · ':' dias disponíveis · ') +
          [30, 45, 60, 75][mins] +
          ' min</small></div>';
        const result=proposal();
        const canSaveCopy=fullProposal(result) && typeof host.saveTemplate==='function';
        html+=typeof result==='string'?'<div class=panel>'+days.map((d,i)=>{
          const thai=mt && other[i];
          if(!d&&!thai)return '';
          return '<div class="line planrow"><small>'+week[i]+'</small><span class=tag>'+
            (d?'M':'T')+'</span><span>'+(d?'Musculação':'Muay Thai')+(d&&thai?' + Muay Thai':'')+'</span></div>';
        }).join('')+'</div><p class=short>'+result+'</p>':draftHTML(result);
        if(canSaveCopy){
          html+='<div class="panel save-copy-card"><div class="save-copy-head">'+img('ui-forca-exercicio-'+(light?'light':'dark'))+
            '<div><strong>Guardar como cópia em Minhas fichas</strong><small>Nomeie e salve esta proposta sem alterar sua ficha atual ou cargas.</small></div></div>'+
            btn('Salvar cópia em Minhas fichas',startSaveTemplate,'save-copy-btn')+'</div>';
        }else if(typeof result!=='string' && result?.status==='partial_draft'){
          html+='<small class="note">Proposta parcial não pode ser salva como ficha pronta. Revise equipamentos ou tempo para completar os padrões.</small>';
        }
        html+='<small>Prévia temporária. "Salvar preferências" não cria nem ativa ficha. Sua ficha e suas cargas continuam iguais.</small>';
        cta = 'Salvar preferências';
        next = commit;
        alt = btn('Revisar respostas', () => go(7));
      }
      if (step === 18) {
        back = () => {templateError='';go(17);};
        const plan = proposal();
        const check = fullProposal(plan) ? buildTemplateCheck(templateName) : null;
        const dup = check?.duplicateOf || null;
        const blockCount = plan?.sessions?.length || 0;
        const exCount = plan?.sessions?.reduce((n,s)=>n+s.exercises.length,0) || 0;
        const setCount = plan?.sessions?.reduce((n,s)=>n+s.exercises.reduce((a,x)=>a+x.dose.sets,0),0) || 0;
        html += ask('Qual nome você quer dar à sua ficha?')+
          '<label class="tpl-name-label">Nome da ficha<input data-tpl-name maxlength="48" placeholder="Ex.: Minha rotina" value="'+clean(templateName).replaceAll('"','&quot;')+'"></label>'+
          '<div class="panel tpl-summary-panel"><div class="tpl-summary-kpis">'+
            '<span><b>'+blockCount+'</b> '+(blockCount===1?'treino':'treinos')+'</span>'+
            '<span><b>'+exCount+'</b> exercícios</span>'+
            '<span><b>'+setCount+'</b> séries</span>'+
          '</div><div class="tpl-summary-blocks">'+
          (plan?.sessions||[]).map((s,i)=>'<span class="tpl-day-chip"><b class="letter">'+String.fromCharCode(65+i)+'</b>'+week[s.day]+'</span>').join('')+
          '</div></div>'+
          (dup?'<div class="panel tpl-dup-notice"><strong>Cópia já salva</strong><p>Uma ficha com esta mesma estrutura já existe como «'+clean(dup.name)+'».</p>'+
            btn('Usar «'+clean(dup.name)+'»',()=>{savedTemplate=dup;templateError='';go(19);},'box')+
            '<label class="tpl-check-row"><input type="checkbox" data-allow-dup'+(allowDuplicateCopy?' checked':'')+'>Salvar outra cópia independente com novo nome</label></div>':'')+
          '<p class="short">Sua ficha habitual, a ficha do Personal, a temporária, cargas, histórico, PRs e rascunhos ficam preservados. Nenhuma informação de triagem ou sintoma é salva na ficha.</p>';
        cta = dup && !allowDuplicateCopy ? 'Ver ficha já salva' : 'Confirmar e salvar ficha';
        next = templateBusy ? '' : confirmSaveTemplate;
        alt = btn('Voltar para a prévia', back, 'subtle');
      }
      if (step === 19 && savedTemplate) {
        back = () => {templateActiveConfirm=false;templateError='';go(17);};
        const isAct = host.activeTemplateId?.() === savedTemplate.id;
        const blocked = Boolean(host.hasDraft?.());
        html += ask('«'+clean(savedTemplate.name)+'» está salva!')+
          '<div class="panel tpl-saved-card"><div class="tpl-saved-head">'+
            '<span class="tpl-saved-badge'+(isAct?' is-active':'')+'">'+(isAct?'Ficha ativa':'Salva em Minhas fichas')+'</span>'+
            '<small>'+savedTemplate.blocks.length+(savedTemplate.blocks.length===1?' treino':' treinos')+'</small></div>'+
            '<div class="tpl-start-grid">'+savedTemplate.blocks.map((b,i)=>
              btn('<b class="letter">'+b.id+'</b><span>Iniciar treino '+b.id+'<small>'+(Number.isInteger(b.day)?week[b.day]+' · ':'')+clean(b.name)+'</small></span>'+arrow,
                ()=>startSavedBlock(i),'box tpl-start-btn',false)
            ).join('')+'</div>'+
            (blocked?'<p class="gap">Há um treino em andamento. Conclua ou descarte antes de ativar ou iniciar outro treino.</p>':'')+
          '</div>'+
          (templateActiveConfirm?
            '<div class="panel tpl-confirm-box"><h3>Ativar «'+clean(savedTemplate.name)+'»?</h3>'+
            '<p>Ela passará a aparecer em destaque na aba Treinos. Sua ficha habitual, a ficha do Personal, a temporária, cargas, histórico e PRs continuam preservados.</p>'+
            '<div class="row">'+btn('Cancelar',()=>{templateActiveConfirm=false;},'box pill')+btn('Confirmar ativação',confirmActivateSaved,'cta pill')+'</div></div>':
            (!isAct && typeof host.activateTemplate==='function'?
              btn('Ativar esta ficha na aba Treinos',()=>{templateError='';templateActiveConfirm=true;},'save-copy-btn'+(blocked?' is-disabled':'')):'')
          )+
          btn('Abrir em Minhas fichas',openSavedInLibrary,'box')+
          (prefsSaved?'<small class="note">Suas preferências de perfil já foram salvas.</small>':'');
        cta = prefsSaved ? 'Concluir' : 'Salvar preferências e concluir';
        next = () => {
          if(!prefsSaved){
            const ok = commit();
            if(!ok)return;
          }
          leave(automatic ? 'plans' : 'return');
        };
        alt = btn('Voltar para a prévia', back, 'subtle');
      }
      if (step === 0 || (!automatic && step === 1)) back = () => leave('return');
      const editing = editAt === step && step !== 0;
      const checking = !!checkSite;
      if (editing) {
        if (next && !checking) {
          cta = 'Salvar e voltar à revisão';
          next = () => finishEdit(true);
        }
        back = () => finishEdit(false);
        if(!alt) alt = btn('Cancelar edição', back, 'subtle');
      }
      backAction = back;
      app.innerHTML =
        '<header>' +
        (step ? btn(arrow, back, 'square') : '') +
        logo +
        '<div><strong>FORJA</strong><small>FORÇA EM CONSTRUÇÃO</small></div>' +
        btn(light ? '☾' : '☼', host.toggleTheme, 'square theme') +
        '</header><main tabindex="-1">' +
        html +
        '</main><footer><span role="alert"></span>' +
        btn(cta, next, checking?'cta checking':'cta') +
        alt +
        '</footer>';
      if (step)
        app
          .querySelector('header button')
          .setAttribute('aria-label', editing ? 'Voltar sem salvar' : 'Voltar');
      app.querySelector('.theme').setAttribute('aria-label', 'Alternar tema');
      const main = app.querySelector('main');
      if(!entering) for(const el of main.querySelectorAll('details[data-fold]')) el.open=expanded.has(el.dataset.fold);
      if (checkSite) {
        const panel=main.querySelector('[data-fold="'+checkSite+'check"]');
        const update=()=>{app.querySelector('.cta').textContent=panel.open?'Confirmar · '+siteName(checkSite):cta;};
        panel.ontoggle=()=>{if(panel.isConnected)update();};
        update();
      }
      const search=main.querySelector('.filter-ex');
      if(search){
        const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
        search.oninput=()=>{
          const query=normalize(search.value.trim());
          for(const button of main.querySelectorAll('.avoid-list button'))
            button.hidden=!normalize(button.textContent).includes(query);
        };
        if(!entering){search.value=filterText; search.oninput();}
      }
      if (entering) main.focus({ preventScroll: true });
      main.scrollTop = restore && step === 7 ? reviewScroll : scroll;
      restore = false;
      if (!next) app.querySelector('.cta').disabled = true;
      if (step === 18) {
        const input = app.querySelector('[data-tpl-name]');
        if (input) {
          input.value = templateName;
          input.oninput = () => { templateName = input.value; };
        }
        const dupChk = app.querySelector('[data-allow-dup]');
        if (dupChk) {
          dupChk.onchange = () => { allowDuplicateCopy = dupChk.checked; draw(); };
        }
        if (templateError) {
          const alertEl = app.querySelector('[role=alert]');
          if (alertEl) alertEl.textContent = templateError;
        }
      }
      if (step === 19) {
        if (templateError) {
          const alertEl = app.querySelector('[role=alert]');
          if (alertEl) alertEl.textContent = templateError;
        }
      }
      if (step === 1) {
        const input = app.querySelector('input');
        input.value = nameValue;
        input.oninput = () => {
          nameValue = input.value;
        };
        const select = app.querySelector('select');
        select.onchange = () => {
          gender = select.value;
        };
      }
    }
    function go(n) {
      if(n!==17 && n!==18 && n!==19)reviewConfirmed=false;
      if (n !== 7) changed = 0;
      step = n;
    }
    function choose(a, i) {
      a.includes(i) ? a.splice(a.indexOf(i), 1) : a.push(i);
    }
    function updateDraft(control){
      if(step!==17 || !editedPlan)return;
      const {slot,field}=control.dataset;
      const [day,index]=slot.split('-').map(Number);
      const value=field==='replace'?control.value:Number(control.value);
      editedPlan=window.ForjaTrainingProposal.edit(editedPlan,day,index,field,value);
      draw();
      app.querySelector('[data-slot="'+slot+'"][data-field="'+field+'"]')?.focus({preventScroll:true});
    }
    app.addEventListener('change',event=>{
      if(event.target.matches('select[data-slot]'))updateDraft(event.target);
    });
    app.addEventListener('click', (event) => {
      if(event.target.matches('button.undo-dose'))return updateDraft(event.target);
      const button = event.target.closest('button[data-choice]');
      if (!button || closed) return;
      const fn = actions[Number(button.dataset.choice)];
      if (!fn) return;
      const start = step;
      const focused = shadow.activeElement === button;
      fn();
      if(button.classList.contains('checking')) return;
      if (!closed && fn !== commit) {
        draw();
        if (focused && start === step)
          app
            .querySelector('button[data-choice="' + button.dataset.choice + '"]')
            ?.focus({ preventScroll: true });
      }
    });
    dialog.oncancel = (e) => {
      e.preventDefault();
      backAction();
      if (!closed) draw();
    };
    document.body.append(dialog);
    try {
      draw();
      dialog.showModal();
      app.querySelector('main').focus({ preventScroll: true });
    } catch (error) {
      dialog.remove();
      throw error;
    }
  }
  window.ForjaFirstAccess = Object.freeze({ open });
})();
