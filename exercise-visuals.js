/* FORJA LAB 3D Exercise Visuals Registry (lightweight WebP renders). */
(function installExerciseVisuals(root) {
  'use strict';

  const MAP = Object.freeze({
    'supino-barra': [
      { label: 'Início', src: './assets/exercises/forja_3d_supino_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_supino.webp' }
    ],
    'supino-halteres': [
      { label: 'Execução', src: './assets/exercises/forja_3d_supino.webp' },
      { label: 'Topo', src: './assets/exercises/forja_3d_supino_top.webp' }
    ],
    'supino-inclinado': [
      { label: 'Início', src: './assets/exercises/forja_3d_supino_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_supino.webp' }
    ],
    'agachamento-livre': [
      { label: 'Início', src: './assets/exercises/forja_3d_agachamento_start.webp' },
      { label: 'Base', src: './assets/exercises/forja_3d_agachamento.webp' }
    ],
    'agachamento-hack': [
      { label: 'Início', src: './assets/exercises/forja_3d_agachamento_start.webp' },
      { label: 'Base', src: './assets/exercises/forja_3d_agachamento.webp' }
    ],
    'stiff': [
      { label: 'Início', src: './assets/exercises/forja_3d_stiff_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_stiff_end.webp' }
    ],
    'terra': [
      { label: 'Início', src: './assets/exercises/forja_3d_terra_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_terra_end.webp' }
    ],
    'muay-jab': [{ label: 'Execução', src: './assets/exercises/forja_3d_muay_jab.webp' }],
    'muay-cruzado': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_cruzado_start.webp' },
      { label: 'Impacto', src: './assets/exercises/forja_3d_muay_cruzado.webp' }
    ],
    'muay-gancho': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_gancho_start.webp' },
      { label: 'Impacto', src: './assets/exercises/forja_3d_muay_gancho.webp' }
    ],
    'muay-upper': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_upper_start.webp' },
      { label: 'Impacto', src: './assets/exercises/forja_3d_muay_upper.webp' }
    ],
    'muay-chute': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_chute_start.webp' },
      { label: 'Impacto', src: './assets/exercises/forja_3d_muay_chute.webp' }
    ],
    'muay-clinch': [{ label: 'Clinch', src: './assets/exercises/forja_3d_muay_clinch.webp' }],
    'muay-joelhada': [{ label: 'Joelhada', src: './assets/exercises/forja_3d_muay_joelhada.webp' }],
    'muay-bloqueio': [{ label: 'Bloqueio', src: './assets/exercises/forja_3d_muay_bloqueio.webp' }],
    'muay-guarda': [{ label: 'Guarda', src: './assets/exercises/forja_3d_muay_guarda.webp' }],
    'muay-saco': [{ label: 'Saco', src: './assets/exercises/forja_3d_muay_saco.webp' }]
  });

  function framesFor(exerciseId) {
    return MAP[String(exerciseId || '')] || null;
  }

  function renderFold(exerciseId, exerciseName, escFn) {
    const frames = framesFor(exerciseId);
    if (!frames || !frames.length) return '';
    const esc = escFn || (v => String(v ?? ''));
    return `<details class="ex-visual-fold">
      <summary><span class="ex-visual-summary-lead"><svg class="fi fi-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3.25H16L20.75 8V16L16 20.75H8L3.25 16V8L8 3.25Z" fill="currentColor" fill-opacity="0.26"/><path d="M9.45 9.25C9.7 7.85 10.75 7 12.1 7C13.6 7 14.7 7.95 14.7 9.25C14.7 10.35 13.95 11 12.95 11.55C12.25 11.95 12 12.35 12 13.35"/><path d="M12 16.75H12.01"/></svg><span>Como executar</span></span><small>${frames.length > 1 ? 'Início → Execução' : 'Referência'}</small></summary>
      <div class="ex-visual-grid">${frames.map(f => `<figure class="ex-visual-frame"><img src="${esc(f.src)}" alt="${esc((exerciseName || exerciseId) + ' — ' + f.label)}" width="180" height="180" loading="lazy" decoding="async"/><figcaption>${esc(f.label)}</figcaption></figure>`).join('')}</div>
    </details>`;
  }

  const api = Object.freeze({ MAP, framesFor, renderFold });
  root.ForjaExerciseVisuals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
