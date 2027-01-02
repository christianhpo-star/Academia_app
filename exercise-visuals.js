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
    'supino-declinado-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_supino_declinado_maquina.webp' }],
    'supino-canadense': [
      { label: 'Início', src: './assets/exercises/forja_3d_supino_canadense_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_supino_canadense_end.webp' }
    ],
    'crucifixo-inclinado-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_crucifixo_inclinado_halter_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inclinado_halter_end.webp' }
    ],
    'voador': [{ label: 'Execução', src: './assets/exercises/forja_3d_voador.webp' }],
    'crossover-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_crossover_polia.webp' }],
    'crucifixo-cabo': [
      { label: 'Início', src: './assets/exercises/forja_3d_crucifixo_cabo_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_crucifixo_cabo_end.webp' },
    ],
    // Costas
    'pulley-aberto': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'pulley-fechado': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'puxada-neutra': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'puxada-estribo': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_alta.webp' }],
    'puxada-unilateral-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_puxada_unilateral_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_puxada_unilateral_end.webp' }
    ],
    'puxada-articulada': [{ label: 'Execução', src: './assets/exercises/forja_3d_puxada_articulada.webp' }],
    'pullover-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_pullover_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_pullover_maquina_end.webp' }
    ],
    'pullover-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_pullover_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_pullover_polia_end.webp' }
    ],
    'remada-articulada': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_articulada.webp' }],
    'remada-peito-apoiado': [
      { label: 'Início', src: './assets/exercises/forja_3d_remada_peito_apoiado_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_remada_peito_apoiado_end.webp' }
    ],
    'remada-baixa': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_baixa_polia.webp' }],
    'remada-baixa-triangulo': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_baixa_polia.webp' }],
    'remada-cavalinho': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_cavalinho.webp' }],
    'remada-curvada-pronada': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_curvada.webp' }],
    'remada-unilateral-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_remada_serrote.webp' }],
    'graviton-barra': [{ label: 'Execução', src: './assets/exercises/forja_3d_barra_fixa.webp' }],
    'graviton-paralelas': [{ label: 'Execução', src: './assets/exercises/forja_3d_paralelas_dips.webp' }],
    'encolhimento-halteres': [{ label: 'Execução', src: './assets/exercises/forja_3d_encolhimento_trapezio.webp' }],
    'encolhimento-barra': [{ label: 'Execução', src: './assets/exercises/forja_3d_encolhimento_trapezio.webp' }],
    'encolhimento-smith': [{ label: 'Execução', src: './assets/exercises/forja_3d_encolhimento_trapezio.webp' }],
    'encolhimento-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_encolhimento_trapezio.webp' }],
    // Ombros
    'voador-inverso': [{ label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso.webp' }],
    'crucifixo-inverso-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_crucifixo_inverso_banco_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso_banco_end.webp' }
    ],
    'crucifixo-inverso-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_crucifixo_inverso_polia_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_crucifixo_inverso_polia_end.webp' },
    ],
    'crucifixo-inverso-banco': [
      { label: 'Início', src: './assets/exercises/forja_3d_crucifixo_inverso_banco_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso_banco_end.webp' }
    ],
    'crucifixo-inverso-elastico': [{ label: 'Execução', src: './assets/exercises/forja_3d_crucifixo_inverso_elastico.webp' }],
    'elevacao-y-inclinada': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_y_inclinada.webp' }],
    'elevacao-y-elastico': [
      { label: 'Início', src: './assets/exercises/forja_3d_elevacao_y_elastico_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_elevacao_y_elastico_end.webp' },
    ],
    'face-pull': [{ label: 'Execução', src: './assets/exercises/forja_3d_face_pull.webp' }],
    'face-pull-alto': [{ label: 'Execução', src: './assets/exercises/forja_3d_face_pull.webp' }],
    'face-pull-elastico': [{ label: 'Execução', src: './assets/exercises/forja_3d_face_pull.webp' }],
    'elevacao-lateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'elevacao-lateral-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_elevacao_lateral_polia_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_elevacao_lateral_polia_end.webp' },
    ],
    'elevacao-lateral-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'elevacao-lateral-sentado': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'elevacao-lateral-unilateral-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_lateral.webp' }],
    'elevacao-frontal-halteres': [
      { label: 'Início', src: './assets/exercises/forja_3d_elevacao_frontal_halteres_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_elevacao_frontal_halteres_end.webp' }
    ],
    'elevacao-frontal-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_elevacao_frontal_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_elevacao_frontal_polia_end.webp' }
    ],
    'remada-alta': [
      { label: 'Início', src: './assets/exercises/forja_3d_remada_alta_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_remada_alta_end.webp' }
    ],
    'remada-alta-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_remada_alta_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_remada_alta_polia_end.webp' }
    ],
    'desenvolvimento-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    'desenvolvimento-halter-sentado': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    'desenvolvimento-barra': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    'desenvolvimento-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    'desenvolvimento-maquina-neutro': [{ label: 'Execução', src: './assets/exercises/forja_3d_desenvolvimento.webp' }],
    // Bíceps e Tríceps
    'rosca-w': [
      { label: 'Início', src: './assets/exercises/forja_3d_rosca_w_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_rosca_w_end.webp' },
    ],
    'rosca-inclinada-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_rosca_inclinada_halter_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_rosca_inclinada_halter_end.webp' }
    ],
    'rosca-polia-baixa': [
      { label: 'Início', src: './assets/exercises/forja_3d_rosca_polia_baixa_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_rosca_polia_baixa_end.webp' }
    ],
    'rosca-martelo': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_martelo.webp' }],
    'rosca-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_rosca_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_rosca_maquina_end.webp' }
    ],
    'rosca-scott': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_scott.webp' }],
    'rosca-inversa': [{ label: 'Execução', src: './assets/exercises/forja_3d_rosca_inversa.webp' }],
    'triceps-corda': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_corda.webp' }],
    'triceps-testa': [
      { label: 'Barra W · Início', src: './assets/exercises/forja_3d_triceps_testa_polia_w_start.webp' },
      { label: 'Barra W · Execução', src: './assets/exercises/forja_3d_triceps_testa_polia_w_end.webp' },
      { label: 'Corda · Início', src: './assets/exercises/forja_3d_triceps_testa_polia_corda_start.webp' },
      { label: 'Corda · Execução', src: './assets/exercises/forja_3d_triceps_testa_polia_corda_end.webp' }
    ],
    'triceps-frances': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_testa_polia.webp' }],
    'triceps-polia-w': [{ label: 'Execução', src: './assets/exercises/forja_3d_triceps_corda.webp' }],
    'triceps-coice-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_triceps_coice_halter_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_triceps_coice_halter_end.webp' }
    ],
    'mergulho-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_mergulho_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_mergulho_maquina_end.webp' }
    ],
    'triceps-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_triceps_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_triceps_maquina_end.webp' }
    ],
    'triceps-unilateral-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_triceps_unilateral_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_triceps_unilateral_polia_end.webp' }
    ],
    // Abdômen
    'abdominal-solo': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal.webp' }],
    'abdominal-inverso': [
      { label: 'Início', src: './assets/exercises/forja_3d_abdominal_inverso_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_abdominal_inverso_end.webp' },
    ],
    'abdominal-inclinado': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal_maquina.webp' }],
    'abdominal-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal_maquina.webp' }],
    'abdominal-bicicleta': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal_bicicleta.webp' }],
    'abdominal-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_abdominal_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_abdominal_polia_end.webp' }
    ],
    'flexao-lateral-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_flexao_lateral_polia.webp' }],
    'pallof-press': [
      { label: 'Início', src: './assets/exercises/forja_3d_pallof_press_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_pallof_press_end.webp' }
    ],
    'woodchop-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_woodchop_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_woodchop_polia_end.webp' }
    ],
    'elevacao-joelhos-suspenso': [{ label: 'Execução', src: './assets/exercises/forja_3d_abdominal_infra.webp' }],
    'prancha-frontal': [{ label: 'Execução', src: './assets/exercises/forja_3d_prancha.webp' }],
    'prancha-joelhos': [{ label: 'Execução', src: './assets/exercises/forja_3d_prancha_joelhos.webp' }],
    'prancha-lateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_muay_side_plank.webp' }],
    'dead-bug': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_dead_bug_start.webp' },
      { label: 'Extensão', src: './assets/exercises/forja_3d_muay_dead_bug_end.webp' }
    ],
    'bird-dog': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_bird_dog_start.webp' },
      { label: 'Extensão', src: './assets/exercises/forja_3d_muay_bird_dog_end.webp' }
    ],
    // Pernas e Glúteos
    'agachamento-livre': [
      { label: 'Início', src: './assets/exercises/forja_3d_agachamento_start.webp' },
      { label: 'Base', src: './assets/exercises/forja_3d_agachamento.webp' }
    ],
    'agachamento-goblet': [{ label: 'Execução', src: './assets/exercises/forja_3d_agachamento_goblet.webp' }],
    'agachamento-smith': [{ label: 'Execução', src: './assets/exercises/forja_3d_agachamento_smith.webp' }],
    'agachamento-hack': [{ label: 'Execução', src: './assets/exercises/forja_3d_hack_squat.webp' }],
    'agachamento-pendulo': [
      { label: 'Início', src: './assets/exercises/forja_3d_agachamento_pendulo_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_agachamento_pendulo_end.webp' }
    ],
    'belt-squat': [
      { label: 'Início', src: './assets/exercises/forja_3d_belt_squat_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_belt_squat_end.webp' }
    ],
    'agachamento-sumo-halter': [{ label: 'Execução', src: './assets/exercises/forja_3d_agachamento_sumo.webp' }],
    'sumo-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_sumo_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_sumo_maquina_end.webp' }
    ],
    'afundo-estatico': [{ label: 'Execução', src: './assets/exercises/forja_3d_afundo_estatico.webp' }],
    'avanco-halteres': [
      { label: 'Início', src: './assets/exercises/forja_3d_avanco_halteres_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_avanco_halteres_end.webp' }
    ],
    'passada-lateral-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_passada_lateral_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_passada_lateral_end.webp' }
    ],
    'step-up-baixo': [{ label: 'Execução', src: './assets/exercises/forja_3d_step_up_baixo.webp' }],
    'bulgaro': [{ label: 'Execução', src: './assets/exercises/forja_3d_bulgaro.webp' }],
    'passada-reversa': [
      { label: 'Início', src: './assets/exercises/forja_3d_passada_reversa_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_passada_reversa_end.webp' }
    ],
    'leg-press': [{ label: 'Execução', src: './assets/exercises/forja_3d_leg_press_45.webp' }],
    'leg-press-horizontal': [{ label: 'Execução', src: './assets/exercises/forja_3d_leg_press_linear.webp' }],
    'extensora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'extensora-d': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'extensora-unilateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_extensora.webp' }],
    'flexora-c': [{ label: 'Execução', src: './assets/exercises/forja_3d_mesa_flexora.webp' }],
    'flexora-d': [{ label: 'Execução', src: './assets/exercises/forja_3d_mesa_flexora.webp' }],
    'flexora-unilateral': [{ label: 'Execução', src: './assets/exercises/forja_3d_flexora_unilateral.webp' }],
    'flexora-sentada': [{ label: 'Execução', src: './assets/exercises/forja_3d_flexora_sentada.webp' }],
    'flexora-em-pe': [{ label: 'Execução', src: './assets/exercises/forja_3d_flexora_em_pe.webp' }],
    'elevacao-pelvica': [{ label: 'Execução', src: './assets/exercises/forja_3d_elevacao_pelvica.webp' }],
    'hip-thrust-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_hip_thrust_maquina.webp' }],
    'ponte-gluteo': [
      { label: 'Início', src: './assets/exercises/forja_3d_ponte_gluteo_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_ponte_gluteo_end.webp' }
    ],
    'gluteo-cabo': [{ label: 'Execução', src: './assets/exercises/forja_3d_gluteo_coice_polia.webp' }],
    'gluteo-coice-maquina': [
      { label: 'Início', src: './assets/exercises/forja_3d_gluteo_coice_maquina_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_gluteo_coice_maquina_end.webp' }
    ],
    'pull-through-polia': [{ label: 'Execução', src: './assets/exercises/forja_3d_pull_through_polia.webp' }],
    'extensao-lombar-45': [{ label: 'Execução', src: './assets/exercises/forja_3d_extensao_lombar_45.webp' }],
    'extensao-lombar-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_extensao_lombar_maquina.webp' }],
    'extensao-lombar-horizontal': [{ label: 'Execução', src: './assets/exercises/forja_3d_extensao_lombar_horizontal.webp' }],
    'abdutora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_abdutora.webp' }],
    'abdutora-inclinada': [
      { label: 'Início', src: './assets/exercises/forja_3d_abdutora_inclinada_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_abdutora_inclinada_end.webp' },
    ],
    'abducao-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_abducao_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_abducao_polia_end.webp' }
    ],
    'cadeira-adutora': [{ label: 'Execução', src: './assets/exercises/forja_3d_cadeira_adutora.webp' }],
    'aducao-polia': [
      { label: 'Início', src: './assets/exercises/forja_3d_aducao_polia_start.webp' },
      { label: 'Execução', src: './assets/exercises/forja_3d_aducao_polia_end.webp' }
    ],
    'panturrilha-leg': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'panturrilha-banco': [
      { label: 'Início', src: './assets/exercises/forja_3d_panturrilha_banco_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_panturrilha_banco_end.webp' },
    ],
    'panturrilha-em-pe': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'panturrilha-smith': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'panturrilha-sentada-maquina': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha_sentado.webp' }],
    'panturrilha-unilateral-pe': [
      { label: 'Início', src: './assets/exercises/forja_3d_muay_calf_start.webp' },
      { label: 'Elevação', src: './assets/exercises/forja_3d_muay_calf_end.webp' }
    ],
    'panturrilha-hack': [{ label: 'Execução', src: './assets/exercises/forja_3d_panturrilha.webp' }],
    'stiff': [
      { label: 'Início', src: './assets/exercises/forja_3d_stiff_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_stiff_end.webp' }
    ],
    'terra-romeno-halter': [
      { label: 'Início', src: './assets/exercises/forja_3d_terra_romeno_halter_start.webp' },
      { label: 'Final', src: './assets/exercises/forja_3d_terra_romeno_halter_end.webp' }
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
