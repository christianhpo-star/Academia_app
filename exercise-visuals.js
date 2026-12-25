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
      <summary><span class="ex-visual-summary-lead"><svg class="fi fi-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg><span>Como executar</span></span><small>${frames.length > 1 ? 'Início → Execução' : 'Referência'}</small></summary>
      <div class="ex-visual-grid">${frames.map(f => `<figure class="ex-visual-frame"><img src="${esc(f.src)}" alt="${esc((exerciseName || exerciseId) + ' — ' + f.label)}" width="180" height="180" loading="lazy" decoding="async"/><figcaption>${esc(f.label)}</figcaption></figure>`).join('')}</div>
    </details>`;
  }

  const api = Object.freeze({ MAP, framesFor, renderFold });
  root.ForjaExerciseVisuals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
