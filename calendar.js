(function installCalendar(root) {
  'use strict';
  const CARDIO=root.ForjaCardio||(typeof require==='function'?require('./cardio.js'):null);
  const MONTHS = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const WEEKDAYS = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  const LONG_WEEKDAYS = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  function validMonth(month) {
    return typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
      Number(month.slice(0,4)) >= 1900 && Number(month.slice(0,4)) <= 9999;
  }
  function validDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !validMonth(day.slice(0,7))) return false;
    const date = new Date(day + 'T12:00:00Z');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }
  function shiftMonth(month, direction) {
    if (!validMonth(month) || !Number.isInteger(direction) || Math.abs(direction) !== 1) return month;
    const date = new Date(Date.UTC(Number(month.slice(0,4)), Number(month.slice(5,7))-1 + direction, 1));
    const year = date.getUTCFullYear();
    return year < 1900 || year > 9999 ? month : year + '-' + String(date.getUTCMonth()+1).padStart(2,'0');
  }
  const BLOCK_GLYPHS = Object.freeze({
    A: '<path fill-rule="evenodd" d="M10.45 6.4h3.1l3.75 11.2h-2.8l-.7-2.25h-3.6l-.7 2.25H6.7L10.45 6.4Zm1.55 3.15-1.08 3.55h2.16L12 9.55Z"/>',
    B: '<path fill-rule="evenodd" d="M7.6 6.4h5.35c2.25 0 3.55 1.02 3.55 2.75 0 1.1-.55 1.9-1.5 2.32 1.2.38 1.9 1.3 1.9 2.68 0 2.08-1.45 3.45-3.95 3.45H7.6V6.4Zm2.6 2.1v2.25h2.35c.86 0 1.35-.42 1.35-1.12 0-.72-.49-1.13-1.35-1.13H10.2Zm0 4.3v2.7h2.65c.92 0 1.45-.48 1.45-1.35 0-.86-.53-1.35-1.45-1.35H10.2Z"/>',
    C: '<path d="M16.45 9.95h-2.7c-.24-.92-.82-1.42-1.7-1.42-1.26 0-1.95 1.18-1.95 3.47s.69 3.47 1.95 3.47c.9 0 1.48-.52 1.72-1.52h2.7c-.38 2.48-1.98 3.85-4.46 3.85-2.96 0-4.66-2.18-4.66-5.8s1.7-5.8 4.66-5.8c2.45 0 4.05 1.33 4.44 3.75Z"/>',
    D: '<path fill-rule="evenodd" d="M7.6 6.4h4.55c3.1 0 4.85 2.02 4.85 5.6s-1.75 5.6-4.85 5.6H7.6V6.4Zm2.65 2.3v6.6h1.65c1.55 0 2.35-1.1 2.35-3.3s-.8-3.3-2.35-3.3h-1.65Z"/>',
    E: '<path d="M7.9 6.4h8.35l-.4 2.28H10.5v2.15h4.35l-.38 2.22H10.5v2.27h5.75l-.4 2.28H7.9V6.4Z"/>',
  });
  function blockSvg(id) {
    const glyph = Object.prototype.hasOwnProperty.call(BLOCK_GLYPHS, id) ? BLOCK_GLYPHS[id] : '';
    if (!glyph) return freeSvg();
    return `<svg class="calendar-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.2" fill="currentColor" fill-opacity=".18" stroke="none"/><rect x="2" y="2" width="20" height="20" rx="5.2" stroke="currentColor" stroke-width="1.8"/><g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none">${glyph}</g></svg>`;
  }
  const muaySvg = () => '<svg class="calendar-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3c0 3.2-1.8 5.2-4 5.8V20H9v-3.2C7.8 16.2 7 14 7 11Z" fill="currentColor" fill-opacity=".2"/><path d="M7 10H5.5a1.5 1.5 0 0 0 0 3H7"/><path d="M9 17h4"/></svg>';
  const cardioSvg = () => '<svg class="calendar-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" fill="currentColor" fill-opacity=".18"/><path d="M4 12h4l1.5-3 2.5 6 1.5-3H18"/></svg>';
  const freeSvg = () => '<svg class="calendar-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>';
  function sessionIcon(kind, session) {
    if (kind === 'muay') return `<span class="calendar-ico calendar-ico--muay calendar-dot--muay" aria-hidden="true">${muaySvg()}</span>`;
    if (kind === 'cardio') return `<span class="calendar-ico calendar-ico--cardio calendar-dot--cardio" aria-hidden="true">${cardioSvg()}</span>`;
    const planId = String(session?.planId || '').toUpperCase();
    if (planId === 'FREE') {
      return `<span class="calendar-ico calendar-ico--free calendar-dot--strength" aria-hidden="true">${freeSvg()}</span>`;
    }
    if (!Object.prototype.hasOwnProperty.call(BLOCK_GLYPHS, planId)) {
      return `<span class="calendar-ico calendar-ico--strength calendar-dot--strength" aria-hidden="true">${freeSvg().replace('calendar-svg','calendar-svg calendar-svg--neutral')}</span>`;
    }
    return `<span class="calendar-ico calendar-ico--strength calendar-dot--strength" aria-hidden="true">${blockSvg(planId)}</span>`;
  }
  const fullDate = day => `${Number(day.slice(8,10))} de ${MONTHS[Number(day.slice(5,7))-1]} de ${day.slice(0,4)}`;
  function collect(strengthSessions, muaySessions, month) {
    const byDay = Object.create(null);
    let strengthCount=0, muayCount=0, cardioCount=0;
    function add(sessions, kind) {
      if (!Array.isArray(sessions)) return;
      for (const session of sessions) {
        if (!session || !validDay(session.day) || session.day.slice(0,7) !== month) continue;
        const modality=kind==='strength'&&CARDIO?.isStandalone?.(session)?'cardio':kind;
        (byDay[session.day] ||= []).push({ kind:modality, session });
        if (modality === 'strength') strengthCount++; else if(modality==='cardio')cardioCount++; else muayCount++;
      }
    }
    add(strengthSessions,'strength');
    add(muaySessions,'muay');
    const days = Object.keys(byDay).sort();
    for (const day of days) byDay[day].sort((a,b) => String(a.session.timestamp||'').localeCompare(String(b.session.timestamp||'')));
    return {byDay,days,daysActive:days.length,strengthCount,muayCount,cardioCount,total:strengthCount+muayCount+cardioCount};
  }
  function detailsForDay(day, activities, plans, exercises) {
    const heading = `<h3 class="calendar-detail-heading" id="calendar-selected-heading">${esc(fullDate(day))}</h3>`;
    if (!activities?.length) {
      return `<div class="calendar-selected" aria-live="polite">${heading}<p class="small muted">Nenhum treino concluído nesta data.</p></div>`;
    }
    const planLabels = Object.fromEntries((Array.isArray(plans)?plans:[]).map(p=>[p.id,p.title]));
    const exerciseLabels = Object.fromEntries((Array.isArray(exercises)?exercises:[]).map(e=>[e.id,e.name]));
    return `<div class="calendar-selected" aria-live="polite">${heading}<p class="small muted">${activities.length} ${activities.length===1?'sessão salva':'sessões salvas'} neste dia</p>` +
      activities.map(({kind,session})=>{
        const cardioOnly=kind==='cardio', strength = kind==='strength'||cardioOnly;
        const cardio=CARDIO?.summarize?.(session.cardio);
        const title = strength
          ? cardioOnly?'Treino livre · Cardio':session.planId==='FREE'?'Treino livre': 'Bloco '+String(session.planId||'?')+' · '+String(planLabels[session.planId]||'Musculação')
          : session.kind==='aula'?'Aula de Muay Thai':'Muay Thai individual';
        const label = cardioOnly?'Cardio':strength ? session.planId==='FREE'?'Treino livre':'Musculação' : 'Muay Thai';
        const names = strength
          ? (Array.isArray(session.entries)?session.entries:[]).map(en=>String(exerciseLabels[en.id]||en.id))
          : (Array.isArray(session.activities)?session.activities:[]).map(a=>String(a.name));
        const location = !strength ? (session.place==='casa'?'Em casa':session.place==='academia'?'Na academia':'Outro local') : '';
        const parts = strength ? [session.afterMuayId?'Após Muay Thai':'',session.energy||'Esforço não informado',cardio?.totalMinutes?'Cardio: '+cardio.entries.map(row=>CARDIO.label(row.type)+' '+row.minutes+' min'+(row.type==='esteira'&&CARDIO.paceLabel(row)?' · '+CARDIO.paceLabel(row):'')).join(' + '):''] : [
          location,session.duration == null ? '' : session.duration+' min',
          session.intensity == null ? '' : 'Esforço '+session.intensity+'/10',
        ];
        return `<article class="calendar-session calendar-session--${kind}">
          <div class="calendar-session-heading">${sessionIcon(kind,session)}<span class="calendar-modality calendar-modality--${kind}">${label}</span><strong>${esc(title)}</strong></div>
          <p class="small muted">${esc(parts.filter(Boolean).join(' · '))}</p>
          ${names.length ? `<details class="calendar-exercise-list"><summary>Ver ${names.length} ${names.length===1?'exercício':'exercícios'}</summary><ul>${names.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details>`:''}
        </article>`;
      }).join('')+'</div>';
  }
  function render({strengthSessions=[],muaySessions=[],month,selectedDay=null,today='',plans=[],exercises=[]}={}) {
    const currentMonth = validMonth(today.slice(0,7)) ? today.slice(0,7) : '2026-01';
    const chosen = validMonth(month) ? month : currentMonth;
    const overview = collect(strengthSessions,muaySessions,chosen);
    const day = validDay(selectedDay) && selectedDay.slice(0,7) === chosen ? selectedDay :
      (chosen===currentMonth && validDay(today) ? today : overview.days.at(-1) || null);
    const year=Number(chosen.slice(0,4)), monthN=Number(chosen.slice(5,7));
    const daysCount = new Date(Date.UTC(year,monthN,0)).getUTCDate();
    const offset = (new Date(Date.UTC(year,monthN-1,1)).getUTCDay()+6)%7;
    const cells = Array.from({length:offset},()=>'<span class="calendar-blank" aria-hidden="true"></span>');
    for(let n=1;n<=daysCount;n++){
      const date = chosen+'-'+String(n).padStart(2,'0');
      const sessions=overview.byDay[date]||[];
      const gym=sessions.filter(s=>s.kind==='strength').length;
      const muay=sessions.filter(s=>s.kind==='muay').length;
      const cardio=sessions.filter(s=>s.kind==='cardio').length;
      const weekday=LONG_WEEKDAYS[new Date(Date.UTC(year,monthN-1,n)).getUTCDay()];
      const amount = sessions.length ? `${sessions.length} ${sessions.length===1?'treino salvo':'treinos salvos'}: ${gym} de musculação, ${muay} de Muay Thai${cardio?', '+cardio+' de cardio':''}` : 'sem treinos salvos';
      const classes = ['calendar-day',sessions.length?'has-activity':'',date===today?'is-today':'',day===date?'is-selected':''].filter(Boolean).join(' ');
      const shownIcons = sessions.slice(0,2).map(s=>sessionIcon(s.kind,s.session)).join('');
      const extraCount = sessions.length>2 ? `<small>+${sessions.length-2}</small>` : '';
      cells.push(`<button type="button" class="${classes}" data-action="calendar-select" data-day="${date}" aria-label="${weekday}, ${esc(fullDate(date))}: ${amount}" aria-pressed="${date===day}">
        <span class="calendar-day-number">${n}</span><span class="calendar-day-marks" aria-hidden="true">${shownIcons}${extraCount}</span></button>`);
    }
    const thisMonth=chosen===currentMonth;
    return `<section class="card training-calendar" id="training-calendar" aria-labelledby="calendar-title">
      <div class="calendar-intro"><h2 id="calendar-title" class="section-title" hidden>Calendário de treinos</h2>
      <p class="small muted">Atividades concluídas e salvas neste aparelho. Dias sem registro não são considerados descanso.</p></div>
      <div class="calendar-toolbar">
        <button type="button" class="calendar-nav" data-action="calendar-shift" data-delta="-1" aria-label="Mês anterior">‹</button>
        <strong class="calendar-month" aria-live="polite">${MONTHS[monthN-1]} de ${year}</strong>
        <button type="button" class="calendar-nav" data-action="calendar-shift" data-delta="1" aria-label="Próximo mês">›</button>
        ${!thisMonth?'<button type="button" class="calendar-today" data-action="calendar-today">Mês atual</button>':''}
      </div>
      <div class="calendar-stats${overview.cardioCount?' calendar-stats-with-cardio':''}" aria-label="Resumo do mês">
        <div><strong>${overview.daysActive}</strong><span>dias ativos</span></div>
        <div><strong>${overview.strengthCount}</strong><span>musculação</span></div>
        <div><strong>${overview.muayCount}</strong><span>Muay Thai</span></div>
        ${overview.cardioCount?`<div><strong>${overview.cardioCount}</strong><span>Cardio</span></div>`:''}
      </div>
      <div class="calendar-weekdays" aria-hidden="true">${WEEKDAYS.map(w=>`<span>${w}</span>`).join('')}</div>
      <div class="calendar-days">${cells.join('')}</div>
      <div class="calendar-legend"><span><span class="calendar-ico calendar-ico--strength" aria-hidden="true">${blockSvg('A')}</span>Bloco A–E</span>
        <span><span class="calendar-ico calendar-ico--free" aria-hidden="true">${freeSvg()}</span>Livre</span>
        <span><span class="calendar-ico calendar-ico--muay" aria-hidden="true">${muaySvg()}</span>Muay Thai</span>${overview.cardioCount?`<span><span class="calendar-ico calendar-ico--cardio" aria-hidden="true">${cardioSvg()}</span>Cardio</span>`:''}</div>
      ${overview.total===0?'<p class="calendar-empty-note">Nenhum treino salvo neste mês.</p>':''}
      ${day ? detailsForDay(day,overview.byDay[day]||[],plans,exercises) :
        '<p class="small muted calendar-empty-note">Selecione uma data para consultar seus treinos.</p>'}
    </section>`;
  }
  root.ForjaCalendar = {validMonth,validDay,shiftMonth,collect,render};
  if (typeof module!=='undefined' && module.exports) module.exports=root.ForjaCalendar;
})(typeof globalThis !== 'undefined' ? globalThis : this);
