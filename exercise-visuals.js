/* FORJA LAB 3D Exercise Visuals Registry (lightweight WebP renders). */
(function installExerciseVisuals(root) {
  'use strict';

  const MAP = Object.freeze({
    // Peito
    'supino-barra': [
      { label: 'Início', src: './assets/exercises/forja_3d_supino_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_supino.webp' }
    ],
    'supino-halteres': [
      { label: 'Execução', src: './assets/exercises/forja_3d_supino_reto_halteres.webp' },
      { label: 'Topo', src: './assets/exercises/forja_3d_supino_top.webp' }
    ],
    'supino-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_supino_reto_maquina.webp' }],
    'supino-inclinado': [
      { label: 'Halteres', src: './assets/exercises/forja_3d_supino_inclinado_halteres.webp' },
      { label: 'Barra', src: './assets/exercises/forja_3d_supino_inclinado_barra.webp' }
    ],
    'supino-inclinado-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_supino_inclinado_maquina.webp' }],
    'voador': [{ label: 'Execução', src: './assets/exercises/forja_3d_voador.webp' }],
    'crossover-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_crossover_polia.webp' }],
    'crucifixo-cabo': [{ label: 'Execução', src: './assets/exercises/forja_3d_crossover_polia.webp' }],
    // Costas
    'pulley-aberto': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'pulley-fechado': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'puxada-neutra': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'puxada-estribo': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'remada-baixa': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_baixa_polia.webp' }],
    'remada-baixa-triangulo': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_baixa_polia.webp' }],
    'remada-cavalinho': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_cavalinho.webp' }],
    'remada-curvada-pronada': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_curvada.webp' }],
    // Ombros
    'voador-inverso': [{ label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso.webp' }],
    'crucifixo-inverso-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso.webp' }],
    'crucifixo-inverso-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso.webp' }],
    'elevacao-lateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'elevacao-lateral-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'desenvolvimento-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    'desenvolvimento-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    // Bíceps e Tríceps
    'rosca-w': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_direta_halteres.webp' }],
    'rosca-inclinada-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_direta_halteres.webp' }],
    'rosca-polia-baixa': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_direta_halteres.webp' }],
    'rosca-martelo': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_martelo.webp' }],
    'triceps-corda': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_corda.webp' }],
    'triceps-testa': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_testa.webp' }],
    'triceps-frances': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_testa_polia.webp' }],
    'triceps-polia-w': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_corda.webp' }],
    // Abdômen
    'abdominal-solo': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal.webp' }],
    'abdominal-inverso': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal.webp' }],
    'abdominal-inclinado': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal_maquina.webp' }],
    'prancha-frontal': [{ label: 'Execução', src: './assets/exercises/forja_3d_prancha.webp' }],
    // Pernas e Glúteos
    'agachamento-livre': [
      { label: 'Início', src: './assets/exercises/forja_3d_agachamento_start.webp' },
      { label: 'Base', src: './assets/exercises/forja_3d_agachamento.webp' }
    ],
    'agachamento-hack': [{ label: 'Execução', src: './assets/exercises/forja_3d_hack_squat.webp' }],
    'bulgaro': [{ label: 'Execução', src: './assets/exercises/forja_3d_bulgaro.webp' }],
    'leg-press': [{ label: 'Execução', src: './assets/exercises/forja_3d_leg_press_45.webp' }],
    'extensora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'extensora-d': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'extensora-unilateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'flexora-c': [{ label: 'Execução', src: './assets/exercises/forja_3d_mesa_flexora.webp' }],
    'flexora-d': [{ label: 'Execução', src: './assets/exercises/forja_3d_mesa_flexora.webp' }],
    'elevacao-pelvica': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_pelvica.webp' }],
    'abdutora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_abdutora.webp' }],
    'abdutora-inclinada': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_abdutora.webp' }],
    'cadeira-adutora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_adutora.webp' }],
    'panturrilha-leg': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'panturrilha-banco': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'panturrilha-hack': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'stiff': [
      { label: 'Início', src: './assets/exercises/forja_3d_stiff_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_stiff_end.webp' }
    ],
    'terra': [
      { label: 'Início', src: './assets/exercises/forja_3d_terra_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_terra_end.webp' }
    ],
    // Muay Thai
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
