/* FORJA LAB Personal Records (PR) & Estimated 1RM Engine.
 * Pure, read-only calculations over saved sessions (never mutates state or storage).
 */
(function installPrEngine(root) {
  'use strict';

  function num(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  /** Epley 1RM estimate for 1..20 reps with positive load. */
  function estimated1RM(load, reps) {
    const l = num(load), r = num(reps);
    if (l === null || r === null || l <= 0 || r <= 0 || r > 20) return null;
    if (r === 1) return Math.round(l * 10) / 10;
    return Math.round(l * (1 + r / 30) * 10) / 10;
  }

  function extractSets(entry) {
    if (!entry || entry.skipped || entry.status === 'skipped') return [];
    if (entry.sideSeries && typeof entry.sideSeries === 'object') {
      const out = [];
      for (const side of ['left', 'right']) {
        const list = entry.sideSeries[side]?.sets;
        if (Array.isArray(list)) out.push(...list);
      }
      return out;
    }
    return Array.isArray(entry.sets) ? entry.sets : [];
  }

  function entryMetrics(entry, exercise) {
    const sets = extractSets(entry);
    const timed = Boolean(exercise?.timed);
    let topLoad = null;
    let best1RM = null;
    let bestSetVolume = null;
    let totalVolume = 0;
    let workSets = 0;
    let totalReps = 0;

    for (const s of sets) {
      if (!s || s.warmup) continue;
      const reps = num(s.reps);
      if (reps === null || reps <= 0) continue;
      workSets += 1;
      totalReps += reps;
      const load = num(s.load);
      if (!timed && load !== null && load > 0) {
        const vol = load * reps;
        totalVolume += vol;
        if (topLoad === null || load > topLoad) topLoad = load;
        if (bestSetVolume === null || vol > bestSetVolume) bestSetVolume = vol;
        const e1rm = estimated1RM(load, reps);
        if (e1rm !== null && (best1RM === null || e1rm > best1RM)) best1RM = e1rm;
      }
    }

    return {
      topLoad,
      best1RM,
      bestSetVolume: bestSetVolume !== null ? Math.round(bestSetVolume) : null,
      totalVolume: Math.round(totalVolume),
      workSets,
      totalReps
    };
  }

  function detectSessionPRs(sessions, sessionId, exercises) {
    const list = Array.isArray(sessions) ? sessions : [];
    const target = list.find(s => s && s.id === sessionId);
    if (!target || !Array.isArray(target.entries)) return null;

    const catalog = new Map((Array.isArray(exercises) ? exercises : []).map(ex => [ex.id, ex]));
    const prior = list.filter(s => {
      if (!s || s.id === sessionId || !Array.isArray(s.entries)) return false;
      if (s.timestamp && target.timestamp) return s.timestamp < target.timestamp;
      return String(s.day || '') < String(target.day || '');
    });

    const baseline = new Map();
    for (const prev of prior) {
      for (const entry of prev.entries) {
        if (!entry?.id) continue;
        const m = entryMetrics(entry, catalog.get(entry.id));
        if (!m.workSets) continue;
        const cur = baseline.get(entry.id) || { topLoad: null, best1RM: null, totalVolume: 0, count: 0 };
        cur.count += 1;
        if (m.topLoad !== null && (cur.topLoad === null || m.topLoad > cur.topLoad)) cur.topLoad = m.topLoad;
        if (m.best1RM !== null && (cur.best1RM === null || m.best1RM > cur.best1RM)) cur.best1RM = m.best1RM;
        if (m.totalVolume > cur.totalVolume) cur.totalVolume = m.totalVolume;
        baseline.set(entry.id, cur);
      }
    }

    let totalVolume = 0;
    let totalSets = 0;
    let totalReps = 0;
    const prs = [];

    for (const entry of target.entries) {
      if (!entry?.id) continue;
      const ex = catalog.get(entry.id);
      const m = entryMetrics(entry, ex);
      totalVolume += m.totalVolume;
      totalSets += m.workSets;
      totalReps += m.totalReps;
      const prev = baseline.get(entry.id);
      if (!prev || prev.count === 0) continue;

      const name = ex?.name || entry.id;
      const unit = ex?.unit || 'kg';
      if (m.topLoad !== null && prev.topLoad !== null && m.topLoad > prev.topLoad) {
        prs.push({ exerciseId: entry.id, exerciseName: name, kind: 'load', value: m.topLoad, previous: prev.topLoad, unit });
      } else if (m.best1RM !== null && prev.best1RM !== null && m.best1RM > prev.best1RM) {
        prs.push({ exerciseId: entry.id, exerciseName: name, kind: '1rm', value: m.best1RM, previous: prev.best1RM, unit });
      } else if (m.totalVolume > 0 && prev.totalVolume > 0 && m.totalVolume > prev.totalVolume) {
        prs.push({ exerciseId: entry.id, exerciseName: name, kind: 'volume', value: m.totalVolume, previous: prev.totalVolume, unit });
      }
    }

    return {
      sessionId,
      totalVolume: Math.round(totalVolume),
      totalSets,
      totalReps,
      durationSec: Number.isFinite(Number(target.blockTiming?.elapsed)) ? Number(target.blockTiming.elapsed) : null,
      prs
    };
  }

  // Six Monday-based weeks. The last bucket ends today, never in the future.
  // Compare only common, loaded exercises in the same block and recording format.
  function comparableSession(target, sessions, exercises) {
    if (!target.planId) return null;
    const catalog = new Map(exercises.map(ex=>[ex.id,ex]));
    function rows(session) {
      const result = new Map();
      for (const entry of session.entries || []) {
        const ex = catalog.get(entry.id);
        if (!ex || ex.timed || entry.skipped) continue;
        const m = entryMetrics(entry,ex);
        if (!m.totalVolume) continue;
        const key = JSON.stringify([entry.id,!!entry.sideSeries,entry.unit || ex.unit]);
        const row = result.get(key) || {name:ex.name,volume:0};
        row.volume += m.totalVolume;
        result.set(key,row);
      }
      return result;
    }
    const current = rows(target);
    if (!current.size) return null;
    const earlier = sessions.filter(s=>s.planId===target.planId && s.day<target.day)
      .sort((a,b)=>b.day.localeCompare(a.day)||String(b.timestamp).localeCompare(String(a.timestamp)));
    for (const session of earlier) {
      const previous = rows(session);
      const common = [...current.keys()].filter(key=>previous.has(key));
      if (!common.length) continue;
      const sum = map=>common.reduce((n,key)=>n+map.get(key).volume,0);
      return {day:session.day,days:(Date.parse(target.day)-Date.parse(session.day))/86400000,
        names:common.map(key=>current.get(key).name),before:sum(previous),after:sum(current)};
    }
    return null;
  }

  function weeklyProgress(sessions,exercises,day){
    const end=Date.parse(day+'T12:00:00Z');
    const iso=n=>new Date(end-n*86400000).toISOString().slice(0,10);
    const elapsed=(new Date(end).getUTCDay()+6)%7;
    const catalog=new Map(exercises.map(ex=>[ex.id,ex]));
    return [7,0].map(offset=>{
      const start=iso(offset+elapsed),until=iso(offset);
      const muscles=new Map(),strength=new Map();
      let count=0,records=0,volume=0;
      for(const s of sessions){
        if(!s.day||s.day<start||s.day>until)continue;
        let active=false;
        for(const entry of s.entries||[]){
          const ex=catalog.get(entry.id);
          const m=entryMetrics(entry,ex);
          if(!m.workSets)continue;
          active=true;
          volume+=m.totalVolume;
          const muscle=ex?.muscle||'Sem classificação';
          muscles.set(muscle,(muscles.get(muscle)||0)+m.workSets);
          if(m.best1RM&&!entry.sideSeries)strength.set(entry.id,Math.max(strength.get(entry.id)||0,m.best1RM));
        }
        if(!active)continue;
        count++;
        records+=detectSessionPRs(sessions,s.id,exercises)?.prs.length||0;
      }
      return {start,until,count,volume,records,muscles,strength};
    });
  }

  function weeklyVolume(sessions, exercises, day) {
    const end = new Date(day + 'T12:00:00Z');
    if (!Number.isFinite(end.getTime()) || end.toISOString().slice(0,10) !== day) return [];
    const start = end.getTime() - (35 + (end.getUTCDay()+6)%7)*86400000;
    const catalog = new Map(exercises.map(ex=>[ex.id,ex]));
    const weeks = Array.from({length:6},(_,i)=>({
      start:new Date(start+i*604800000).toISOString().slice(0,10), sessions:0, volume:0
    }));
    for (const session of sessions) {
      if (!session?.day || session.day>day || !Array.isArray(session.entries)) continue;
      const bucket=weeks[Math.floor((Date.parse(session.day+'T12:00:00Z')-start)/604800000)];
      if (!bucket) continue;
      let sets=0;
      for (const entry of session.entries) {
        const metrics=entryMetrics(entry,catalog.get(entry.id));
        sets+=metrics.workSets;
        bucket.volume+=metrics.totalVolume;
      }
      if (sets) bucket.sessions++;
    }
    return weeks;
  }

  function fmtNum(v) {
    return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  }

  function prBadgeLabel(pr) {
    if (pr.kind === 'load') return `PR de carga · ${fmtNum(pr.value)} ${pr.unit} (antes ${fmtNum(pr.previous)})`;
    if (pr.kind === '1rm') return `PR de 1RM est. · ${fmtNum(pr.value)} ${pr.unit} (antes ${fmtNum(pr.previous)})`;
    return `PR de volume · ${fmtNum(pr.value)} ${pr.unit} (antes ${fmtNum(pr.previous)})`;
  }

  function renderCelebrationCard(summary, sessionTitle, escFn, heroBadge) {
    if (!summary) return '';
    const esc = escFn || (v => String(v ?? ''));
    const mins = summary.durationSec ? Math.max(1, Math.round(summary.durationSec / 60)) : null;
    const prs = summary.prs || [];
    const mascot = prs.length ? './assets/brand/forja-mascote-pr.webp' : './assets/brand/forja-mascote-recuperacao.webp';
    return `<section class="card pr-celebration-card" aria-label="Resumo da sessão concluída">
      <div class="row-between">
        <div class="pr-hero-head">
          ${heroBadge?heroBadge(prs.length?'pr':'recuperacao','pr-mascot-badge',52):`<img class="pr-mascot-badge" src="${mascot}" alt="" width="52" height="52" loading="lazy" decoding="async"/>`}
          <div>
            <span class="eyebrow">${prs.length ? 'Novo recorde pessoal' : 'Treino concluído'}</span>
            <h2 class="section-title">${esc(sessionTitle || 'Sessão salva')}</h2>
          </div>
        </div>
        <button type="button" class="button-inline" data-action="dismiss-celebration" aria-label="Fechar resumo">Fechar</button>
      </div>
      <div class="kpi-row pr-kpis">
        <div class="kpi"><strong>${summary.totalVolume ? esc(fmtNum(summary.totalVolume)) + ' kg' : '—'}</strong><span>Volume total</span></div>
        <div class="kpi"><strong>${summary.totalSets}</strong><span>Séries efetivas</span></div>
        <div class="kpi"><strong>${mins ? mins + ' min' : summary.totalReps + ' reps'}</strong><span>${mins ? 'Duração' : 'Repetições'}</span></div>
      </div>
      ${prs.length ? `<ul class="pr-list" aria-label="Recordes batidos">${prs.slice(0, 5).map(pr => `<li><span class="pill green">PR</span><div><strong>${esc(pr.exerciseName)}</strong><small>${esc(prBadgeLabel(pr))}</small></div></li>`).join('')}</ul>` :
        '<p class="small muted mb-0">Sessão registrada no histórico. Continue progredindo para destravar novos recordes pessoais.</p>'}
      <div class="btnrow mt-12">
        <button type="button" class="primary full" data-action="share-open" data-id="${esc(summary.sessionId)}">Compartilhar resumo</button>
      </div>
    </section>`;
  }

  function exerciseStats(sessions, exerciseId, exercise) {
    const list = Array.isArray(sessions) ? sessions : [];
    let bestLoad = null, best1RM = null, bestVolume = 0;
    const recent = [];
    const sorted = list
      .filter(s => s && Array.isArray(s.entries) && s.entries.some(e => e && e.id === exerciseId))
      .sort((a, b) => String(b.timestamp || b.day || '').localeCompare(String(a.timestamp || a.day || '')));

    for (const s of sorted) {
      const entry = s.entries.find(e => e && e.id === exerciseId);
      const m = entryMetrics(entry, exercise);
      if (!m.workSets) continue;
      if (m.topLoad !== null && (bestLoad === null || m.topLoad > bestLoad)) bestLoad = m.topLoad;
      if (m.best1RM !== null && (best1RM === null || m.best1RM > best1RM)) best1RM = m.best1RM;
      if (m.totalVolume > bestVolume) bestVolume = m.totalVolume;
      if (recent.length < 6) {
        recent.push({ day: s.day, topLoad: m.topLoad, best1RM: m.best1RM, workSets: m.workSets, totalVolume: m.totalVolume });
      }
    }
    return { bestLoad, best1RM, bestVolume, totalSessions: sorted.length, recent };
  }

  function renderHistoryChart(recent, unit) {
    const pts = (Array.isArray(recent) ? recent : [])
      .filter(r => Number.isFinite(r?.best1RM) && r.best1RM > 0)
      .slice(0, 6)
      .reverse();
    if (pts.length < 2) return '';
    const values = pts.map(p => p.best1RM);
    const maxV = Math.max(...values, 1);
    const minV = Math.min(...values);
    const span = Math.max(1, maxV - minV * 0.85);
    const w = 240, h = 64, padX = 10, barGap = 8;
    const barW = Math.floor((w - padX * 2 - barGap * (pts.length - 1)) / pts.length);
    const bars = pts.map((p, i) => {
      const val = values[i];
      const barH = Math.max(10, Math.round(((val - minV * 0.85) / span) * 40) + 8);
      const x = padX + i * (barW + barGap);
      const y = h - 16 - barH;
      const isLast = i === pts.length - 1;
      const label = String(p.day || '').slice(5).split('-').reverse().join('/');
      return `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${isLast ? '#A61E22' : 'currentColor'}" opacity="${isLast ? '1' : '0.35'}"/>` +
        `<text x="${x + barW / 2}" y="${h - 3}" text-anchor="middle" font-size="8" fill="currentColor" opacity="0.72">${label}</text>`;
    }).join('');
    const lastVal = fmtNum(values[values.length - 1]);
    return `<div class="ex-history-chart" aria-label="Evolução de 1RM estimado nas últimas ${pts.length} sessões, último ${lastVal} ${unit || 'kg'}">` +
      `<div class="ex-history-chart-head"><span>Tendência 1RM est.</span><strong>${lastVal} ${unit || 'kg'}</strong></div>` +
      `<svg viewBox="0 0 ${w} ${h}" width="100%" height="64" role="img" aria-hidden="true">${bars}</svg></div>`;
  }

  const api = Object.freeze({
    estimated1RM,
    weeklyVolume, weeklyProgress, comparableSession,
    entryMetrics,
    detectSessionPRs,
    exerciseStats,
    prBadgeLabel,
    renderCelebrationCard,
    renderHistoryChart
  });

  root.ForjaPrEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
