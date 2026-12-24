/* FORJA LAB Plate Calculator (Barbell schematic + per-side plate breakdown). */
(function installPlateCalculator(root) {
  'use strict';
  const STANDARD_PLATES = [20, 15, 10, 5, 2.5, 1.25];
  const BAR_OPTIONS = [20, 12, 10, 0];

  function calculatePlates(totalKg, barKg = 20) {
    const total = Number(totalKg);
    const bar = Number(barKg);
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(bar) || bar < 0 || total < bar) {
      return { ok: false, perSide: [], remainder: 0, totalKg: Number.isFinite(total) ? total : 0, barKg: Number.isFinite(bar) ? bar : 20 };
    }
    let each = Math.round(((total - bar) / 2) * 100) / 100;
    const perSide = [];
    for (const plate of STANDARD_PLATES) {
      let count = 0;
      while (each + 1e-6 >= plate) {
        each = Math.round((each - plate) * 100) / 100;
        count += 1;
      }
      if (count > 0) perSide.push({ weight: plate, count });
    }
    return { ok: true, perSide, remainder: each, totalKg: total, barKg: bar };
  }

  function plateHeight(w) {
    if (w >= 20) return 44;
    if (w >= 15) return 38;
    if (w >= 10) return 32;
    if (w >= 5) return 25;
    if (w >= 2.5) return 20;
    return 16;
  }

  function renderPanel(exId, totalKg, barKg = 20, escFn) {
    const esc = escFn || (v => String(v ?? ''));
    const res = calculatePlates(totalKg, barKg);
    const discs = [];
    for (const item of res.perSide) {
      for (let i = 0; i < item.count; i += 1) discs.push(item.weight);
    }
    const leftSvg = discs.slice(0, 6).map((w, idx) => {
      const h = plateHeight(w), y = (64 - h) / 2, x = 56 - idx * 8;
      return `<rect x="${x}" y="${y}" width="6" height="${h}" rx="2" fill="${w >= 20 ? '#A61E22' : w >= 10 ? '#F2797D' : '#C7BEB7'}"/>`;
    }).join('');
    const rightSvg = discs.slice(0, 6).map((w, idx) => {
      const h = plateHeight(w), y = (64 - h) / 2, x = 158 + idx * 8;
      return `<rect x="${x}" y="${y}" width="6" height="${h}" rx="2" fill="${w >= 20 ? '#A61E22' : w >= 10 ? '#F2797D' : '#C7BEB7'}"/>`;
    }).join('');
    const summary = res.perSide.length
      ? res.perSide.map(p => `${p.count}× ${String(p.weight).replace('.', ',')} kg`).join(' + ') + ' por lado'
      : (res.ok ? 'Somente barra' : 'Informe uma carga maior que a barra');

    return `<div class="plate-calc-panel" role="region" aria-label="Calculadora de anilhas">
      <div class="plate-calc-head">
        <strong>Anilhas · ${res.totalKg ? esc(String(res.totalKg).replace('.', ',')) + ' kg' : '—'}</strong>
        <div class="plate-bar-choices" role="group" aria-label="Peso da barra">${BAR_OPTIONS.map(b => `<button type="button" class="secondary small-button ${Number(barKg) === b ? 'is-selected' : ''}" data-action="plate-bar" data-ex="${esc(exId)}" data-bar="${b}">${b === 0 ? 'Sem barra' : b + ' kg'}</button>`).join('')}</div>
      </div>
      <svg class="plate-calc-svg" viewBox="0 0 220 64" width="220" height="64" aria-hidden="true">
        <rect x="8" y="29" width="204" height="6" rx="3" fill="#938A84"/>
        <rect x="64" y="26" width="92" height="12" rx="2" fill="#494040"/>
        ${leftSvg}${rightSvg}
      </svg>
      <p class="small mb-0">${esc(summary)}${res.remainder > 0 ? ` · <span class="muted">resto ${String(res.remainder).replace('.', ',')} kg/lado</span>` : ''}</p>
    </div>`;
  }

  const api = Object.freeze({ STANDARD_PLATES, BAR_OPTIONS, calculatePlates, renderPanel });
  root.ForjaPlateCalculator = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
