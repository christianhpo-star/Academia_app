/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v104-20261220-forja110-cardio1-drop1-evo1';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261220-forja110', './muay.css?v=20261220-forja110', './body-measures.js?v=20261220-forja110', './activity.js?v=20261220-forja110', './health-import.js?v=20261220-forja110', './nutrition-goals.js?v=20261220-forja110', './goal-planner.js?v=20261220-forja110', './reminders.js?v=20261220-forja110', './daily-routine.js?v=20261220-forja110', './nutrition-plan-contract.js?v=20261220-forja110', './nutrition.js?v=20261220-forja110', './nutrition-catalog.js?v=20261220-forja110', './nutrition-photo.js?v=20261220-forja110', './nutrition-photo-ui.js?v=20261220-forja110', './nutrition-prescription.json?v=20261220-forja110', './nutrition-prescription-data.js?v=20261220-forja110', './nutrition-presets.js?v=20261220-forja110', './nutrition-balance.js?v=20261220-forja110', './nutrition-ui.js?v=20261220-forja110', './evolution-dashboard.js?v=20261220-forja110', './performance-trends.js?v=20261220-forja110', './exercise-anatomy.js?v=20261220-forja110', './muscle-history.js?v=20261220-forja110', './muscle-body.js?v=20261220-forja110', './muscle-map.js?v=20261220-forja110', './exercise-search.js?v=20261220-forja110', './training-balance.js?v=20261220-forja110', './catalog-recommendations.js?v=20261220-forja110', './share-summary.js?v=20261220-forja110', './share-sticker.js?v=20261220-forja110', './pr-engine.js?v=20261220-forja110', './plate-calculator.js?v=20261220-forja110', './muay-timer.js?v=20261220-forja110', './exercise-visuals.js?v=20261220-forja110',  './evidence-library.js?v=20261220-forja110', './health-sessions.js?v=20261220-forja110', './health-session-review.js?v=20261220-forja110', './health-session-archive.js?v=20261220-forja110', './health-session-store.js?v=20261220-forja110', './health-session-runtime.js?v=20261220-forja110', './health-weekly-training.js?v=20261220-forja110', './health-weekly-connection.js?v=20261220-forja110', './health-session-host.js?v=20261220-forja110', './health-enrichment.js?v=20261220-forja110', './health-enrichment-ui.js?v=20261220-forja110', './health-session-ui.js?v=20261220-forja110', './consultive-planner.js?v=20261220-forja110', './consultive-onboarding.js?v=20261220-forja110', './consultive-coverage.js?v=20261220-forja110', './consultive-history.js?v=20261220-forja110', './consultive-prescription.js?v=20261220-forja110', './consultive-ui.js?v=20261220-forja110', './unilateral-bootstrap.js?v=20261220-forja110', './unilateral-storage.js?v=20261220-forja110', './unilateral-editor.js?v=20261220-forja110', './unilateral-workout-ui.js?v=20261220-forja110', './unilateral-workout.css?v=20261220-forja110', './weekly-planner.js?v=20261220-forja110', './plan-store.js?v=20261220-forja110', './plan-templates.js?v=20261220-forja110', './firebase-config.js?v=20261220-forja110', './cloud-sync.js?v=20261220-forja110', './auth-ui.js?v=20261220-forja110', './coach-ui.js?v=20261220-forja110', './app.js?v=20261220-forja110', './data.js?v=20261220-forja110',
  './cardio.js?v=20261220-forja110', './training-sets.js?v=20261220-forja110', './unilateral-sets.js?v=20261220-forja110', './unilateral-entry.js?v=20261220-forja110', './engine.js?v=20261220-forja110', './muay-visuals.js?v=20261220-forja110', './muay.js?v=20261220-forja110', './calendar.js?v=20261220-forja110', './flex.js?v=20261220-forja110', './free-workout.js?v=20261220-forja110', './catalog-session.js?v=20261220-forja110', './dose.js?v=20261220-forja110', './focus.js?v=20261220-forja110', './catalog-advice.js?v=20261220-forja110', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261220-forja110",
  "./assets/muay/reverse-lunge-end.webp?v=20261220-forja110",
  "./assets/muay/rope-march-start.webp?v=20261220-forja110",
  "./assets/muay/rope-march-end.webp?v=20261220-forja110",
  "./assets/muay/thoracic-start.webp?v=20261220-forja110",
  "./assets/muay/thoracic-end.webp?v=20261220-forja110",
  "./assets/muay/leg-raise-start.webp?v=20261220-forja110",
  "./assets/muay/leg-raise-end.webp?v=20261220-forja110",
  "./assets/muay/adductors-start.webp?v=20261220-forja110",
  "./assets/muay/adductors-end.webp?v=20261220-forja110",
  "./assets/brand/forja-mascote-pr.webp",
  "./assets/brand/forja-mascote-pr-f.webp",
  "./assets/brand/forja-mascote-pr-dupla.webp",
  "./assets/brand/forja-mascote-alimentacao-m.webp",
  "./assets/brand/forja-mascote-convite-m.webp",
  "./assets/brand/forja-mascote-recuperacao-m.webp",
  "./assets/brand/forja-mascote-offline-f.webp",
  "./assets/brand/forja-mascote-alimentacao.webp",
  "./assets/brand/forja-mascote-convite.webp",
  "./assets/brand/forja-mascote-offline.webp",
  "./assets/brand/forja-mascote-recuperacao.webp",
  "./assets/brand/forja-mascote-muaythai.webp",
  "./assets/brand/forja-mascote-muaythai-f.webp",
  "./assets/brand/ui-base-cientifica.webp",
  "./assets/brand/ui-calorias-metas.webp",
  "./assets/brand/ui-forca-exercicio.webp",
  "./assets/brand/ui-lembretes.webp",
  "./assets/brand/ui-mapa-muscular.webp",
  "./assets/brand/ui-meu-corpo.webp",
  "./assets/brand/ui-historico-peso.png",
  "./assets/brand/ui-macros.png",
  "./assets/brand/ui-movimento-diario.webp",
  "./assets/brand/ui-rotina-diaria.webp",
  "./assets/brand/ui-sobre-privacidade.webp",
  "./assets/brand/ui-conta-nuvem.webp",
  "./assets/brand/ui-health-connect.webp",
  "./assets/brand/ui-perfil-objetivos.webp",
  "./assets/brand/ui-sincronizacao-automatica.webp",
  "./assets/brand/ui-sugestoes-treino.webp",
  "./assets/brand/ui-troca-exercicio.webp",
  "./assets/brand/ui-alivio-fadiga.webp",
  "./assets/brand/ui-equilibrio-muscular.webp",
  "./assets/brand/ui-cardio.webp",
  "./assets/brand/ui-drop-dark.png",
  "./assets/brand/ui-drop-light.png",
  "./assets/exercises/forja_3d_agachamento.webp",
  "./assets/exercises/forja_3d_agachamento_start.webp",
  "./assets/exercises/forja_3d_abdominal_infra.webp",
  "./assets/exercises/forja_3d_agachamento_sumo.webp",
  "./assets/exercises/forja_3d_barra_fixa.webp",
  "./assets/exercises/forja_3d_encolhimento_trapezio.webp",
  "./assets/exercises/forja_3d_gluteo_coice_polia.webp",
  "./assets/exercises/forja_3d_leg_press_linear.webp",
  "./assets/exercises/forja_3d_panturrilha_sentado.webp",
  "./assets/exercises/forja_3d_paralelas_dips.webp",
  "./assets/exercises/forja_3d_remada_serrote.webp",
  "./assets/exercises/forja_3d_rosca_scott.webp",
  "./assets/exercises/forja_3d_abdominal.webp",
  "./assets/exercises/forja_3d_abdominal_maquina.webp",
  "./assets/exercises/forja_3d_bulgaro.webp",
  "./assets/exercises/forja_3d_cadeira_abdutora.webp",
  "./assets/exercises/forja_3d_cadeira_adutora.webp",
  "./assets/exercises/forja_3d_cadeira_extensora.webp",
  "./assets/exercises/forja_3d_crossover_polia.webp",
  "./assets/exercises/forja_3d_crucifixo_inverso.webp",
  "./assets/exercises/forja_3d_desenvolvimento.webp",
  "./assets/exercises/forja_3d_elevacao_lateral.webp",
  "./assets/exercises/forja_3d_hack_squat.webp",
  "./assets/exercises/forja_3d_leg_press_45.webp",
  "./assets/exercises/forja_3d_mesa_flexora.webp",
  "./assets/exercises/forja_3d_panturrilha.webp",
  "./assets/exercises/forja_3d_prancha.webp",
  "./assets/exercises/forja_3d_cardio_corrida.webp",
  "./assets/exercises/forja_3d_cardio_inclinada.webp",
  "./assets/exercises/forja_3d_cardio_bike.webp",
  "./assets/exercises/forja_3d_cardio_escada.webp",
  "./assets/exercises/forja_3d_puxada_alta.webp",
  "./assets/exercises/forja_3d_remada_baixa_polia.webp",
  "./assets/exercises/forja_3d_remada_cavalinho.webp",
  "./assets/exercises/forja_3d_remada_curvada.webp",
  "./assets/exercises/forja_3d_rosca_direta_halteres.webp",
  "./assets/exercises/forja_3d_rosca_martelo.webp",
  "./assets/exercises/forja_3d_supino_inclinado_barra.webp",
  "./assets/exercises/forja_3d_supino_inclinado_halteres.webp",
  "./assets/exercises/forja_3d_supino_inclinado_maquina.webp",
  "./assets/exercises/forja_3d_supino_reto_halteres.webp",
  "./assets/exercises/forja_3d_supino_reto_maquina.webp",
  "./assets/exercises/forja_3d_triceps_corda.webp",
  "./assets/exercises/forja_3d_triceps_testa.webp",
  "./assets/exercises/forja_3d_triceps_testa_polia.webp",
  "./assets/exercises/forja_3d_voador.webp",
  "./assets/exercises/forja_3d_abducao_polia_start.webp",
  "./assets/exercises/forja_3d_abducao_polia_end.webp",
  "./assets/exercises/forja_3d_aducao_polia_start.webp",
  "./assets/exercises/forja_3d_aducao_polia_end.webp",
  "./assets/exercises/forja_3d_afundo_estatico.webp",
  "./assets/exercises/forja_3d_agachamento_goblet.webp",
  "./assets/exercises/forja_3d_agachamento_smith.webp",
  "./assets/exercises/forja_3d_avanco_halteres_start.webp",
  "./assets/exercises/forja_3d_avanco_halteres_end.webp",
  "./assets/exercises/forja_3d_extensao_lombar_45.webp",
  "./assets/exercises/forja_3d_extensao_lombar_horizontal.webp",
  "./assets/exercises/forja_3d_flexora_em_pe.webp",
  "./assets/exercises/forja_3d_flexora_sentada.webp",
  "./assets/exercises/forja_3d_flexora_unilateral.webp",
  "./assets/exercises/forja_3d_hip_thrust_maquina.webp",
  "./assets/exercises/forja_3d_passada_lateral_start.webp",
  "./assets/exercises/forja_3d_passada_lateral_end.webp",
  "./assets/exercises/forja_3d_pull_through_polia.webp",
  "./assets/exercises/forja_3d_step_up_baixo.webp",
  "./assets/exercises/forja_3d_abdominal_bicicleta.webp",
  "./assets/exercises/forja_3d_abdominal_polia_start.webp",
  "./assets/exercises/forja_3d_abdominal_polia_end.webp",
  "./assets/exercises/forja_3d_crucifixo_inverso_elastico.webp",
  "./assets/exercises/forja_3d_elevacao_y_inclinada.webp",
  "./assets/exercises/forja_3d_face_pull.webp",
  "./assets/exercises/forja_3d_flexao_lateral_polia.webp",
  "./assets/exercises/forja_3d_pullover_polia_start.webp",
  "./assets/exercises/forja_3d_pullover_polia_end.webp",
  "./assets/exercises/forja_3d_puxada_unilateral_start.webp",
  "./assets/exercises/forja_3d_puxada_unilateral_end.webp",
  "./assets/exercises/forja_3d_remada_articulada.webp",
  "./assets/exercises/forja_3d_rosca_inversa.webp",
  "./assets/exercises/forja_3d_crucifixo_inclinado_halter_start.webp",
  "./assets/exercises/forja_3d_crucifixo_inclinado_halter_end.webp",
  "./assets/exercises/forja_3d_elevacao_frontal_halteres_start.webp",
  "./assets/exercises/forja_3d_elevacao_frontal_halteres_end.webp",
  "./assets/exercises/forja_3d_elevacao_frontal_polia_start.webp",
  "./assets/exercises/forja_3d_elevacao_frontal_polia_end.webp",
  "./assets/exercises/forja_3d_pallof_press_start.webp",
  "./assets/exercises/forja_3d_pallof_press_end.webp",
  "./assets/exercises/forja_3d_remada_alta_start.webp",
  "./assets/exercises/forja_3d_remada_alta_end.webp",
  "./assets/exercises/forja_3d_remada_alta_polia_start.webp",
  "./assets/exercises/forja_3d_remada_alta_polia_end.webp",
  "./assets/exercises/forja_3d_supino_canadense_start.webp",
  "./assets/exercises/forja_3d_supino_canadense_end.webp",
  "./assets/exercises/forja_3d_triceps_coice_halter_start.webp",
  "./assets/exercises/forja_3d_triceps_coice_halter_end.webp",
  "./assets/exercises/forja_3d_triceps_maquina_start.webp",
  "./assets/exercises/forja_3d_triceps_maquina_end.webp",
  "./assets/exercises/forja_3d_triceps_unilateral_polia_start.webp",
  "./assets/exercises/forja_3d_triceps_unilateral_polia_end.webp",
  "./assets/exercises/forja_3d_woodchop_polia_start.webp",
  "./assets/exercises/forja_3d_woodchop_polia_end.webp",
  "./assets/foods/cat-bebidas.webp",
  "./assets/foods/cat-carboidratos.webp",
  "./assets/foods/cat-doces.webp",
  "./assets/foods/cat-frutas.webp",
  "./assets/foods/cat-gorduras.webp",
  "./assets/foods/cat-laticinios.webp",
  "./assets/foods/cat-paes-massas.webp",
  "./assets/foods/cat-peixes.webp",
  "./assets/foods/cat-proteinas.webp",
  "./assets/foods/cat-refeicoes.webp",
  "./assets/foods/cat-suplementos.webp",
  "./assets/foods/cat-vegetais.webp",
  "./assets/exercises/forja_3d_muay_bloqueio.webp",
  "./assets/exercises/forja_3d_muay_chute.webp",
  "./assets/exercises/forja_3d_muay_chute_start.webp",
  "./assets/exercises/forja_3d_muay_clinch.webp",
  "./assets/exercises/forja_3d_muay_cruzado.webp",
  "./assets/exercises/forja_3d_muay_cruzado_longo.webp",
  "./assets/exercises/forja_3d_muay_cruzado_longo_start.webp",
  "./assets/exercises/forja_3d_muay_cruzado_start.webp",
  "./assets/exercises/forja_3d_muay_gancho.webp",
  "./assets/exercises/forja_3d_muay_gancho_start.webp",
  "./assets/exercises/forja_3d_muay_guarda.webp",
  "./assets/exercises/forja_3d_muay_jab.webp",
  "./assets/exercises/forja_3d_muay_joelhada.webp",
  "./assets/exercises/forja_3d_muay_saco.webp",
  "./assets/exercises/forja_3d_muay_soco.webp",
  "./assets/exercises/forja_3d_muay_upper.webp",
  "./assets/exercises/forja_3d_muay_upper_start.webp",
  "./assets/exercises/forja_3d_muay_warmup.webp",
  "./assets/exercises/forja_3d_muay_teep_start.webp",
  "./assets/exercises/forja_3d_muay_teep_end.webp",
  "./assets/exercises/forja_3d_muay_footwork.webp",
  "./assets/exercises/forja_3d_muay_pivot.webp",
  "./assets/exercises/forja_3d_muay_single_leg.webp",
  "./assets/exercises/forja_3d_muay_knee_hold.webp",
  "./assets/exercises/forja_3d_muay_calf_start.webp",
  "./assets/exercises/forja_3d_muay_calf_end.webp",
  "./assets/exercises/forja_3d_muay_plank.webp",
  "./assets/exercises/forja_3d_muay_side_plank.webp",
  "./assets/exercises/forja_3d_muay_dead_bug_start.webp",
  "./assets/exercises/forja_3d_muay_dead_bug_end.webp",
  "./assets/exercises/forja_3d_muay_bird_dog_start.webp",
  "./assets/exercises/forja_3d_muay_bird_dog_end.webp",
  "./assets/exercises/forja_3d_muay_hip_noventa_start.webp",
  "./assets/exercises/forja_3d_muay_hip_noventa_end.webp",
  "./assets/exercises/forja_3d_muay_ankle_start.webp",
  "./assets/exercises/forja_3d_muay_ankle_end.webp",
  "./assets/exercises/forja_3d_muay_bag_teep.webp",
  "./assets/exercises/forja_3d_muay_cooldown.webp",
  "./assets/exercises/forja_3d_elevacao_pelvica.webp",
  "./assets/exercises/forja_3d_stiff_end.webp",
  "./assets/exercises/forja_3d_stiff_start.webp",
  "./assets/exercises/forja_3d_supino.webp",
  "./assets/exercises/forja_3d_supino_start.webp",
  "./assets/exercises/forja_3d_supino_top.webp",
  "./assets/exercises/forja_3d_terra_end.webp",
  "./assets/exercises/forja_3d_terra_start.webp",
  "./assets/muay/strikes/muay-bloqueio.webp",
  "./assets/muay/strikes/muay-chute.webp",
  "./assets/muay/strikes/muay-cotovelo.webp",
  "./assets/muay/strikes/muay-cruzado.webp",
  "./assets/muay/strikes/muay-direto.webp",
  "./assets/muay/strikes/muay-jab.webp",
  "./assets/muay/strikes/muay-joelho.webp",
  "./assets/muay/strikes/muay-teep.webp",
  "./assets/muay/strikes/muay-upper.webp",
  "./assets/muay/subtabs/muay-base-trocada.webp",
  "./assets/muay/subtabs/muay-sub-bag.webp",
  "./assets/muay/subtabs/muay-sub-balance.webp",
  "./assets/muay/subtabs/muay-sub-core.webp",
  "./assets/muay/subtabs/muay-sub-endurance.webp",
  "./assets/muay/subtabs/muay-sub-footwork.webp",
  "./assets/muay/subtabs/muay-sub-mechanics.webp",
  "./assets/muay/subtabs/muay-sub-mobility.webp",
  "./assets/muay/subtabs/muay-sub-posture.webp",
  "./assets/muay/strikes/muay-soco.webp",
  "./assets/muay/strikes/muay-agachamento.webp",
  "./assets/muay/subtabs/muay-soco-light.webp",
  "./assets/muay/subtabs/muay-soco-dark.webp",
  "./assets/muay/subtabs/muay-chute-light.webp",
  "./assets/muay/subtabs/muay-chute-dark.webp",
  "./assets/muay/subtabs/muay-agachamento-light.webp",
  "./assets/muay/subtabs/muay-agachamento-dark.webp",
  "./assets/muay/subtabs/muay-joelho-light.webp",
  "./assets/muay/subtabs/muay-joelho-dark.webp",
  "./assets/muay/subtabs/muay-lado-ambos-dark.webp",
  "./assets/muay/subtabs/muay-lado-ambos-light.webp",
  "./assets/muay/subtabs/muay-lado-esquerdo-dark.webp",
  "./assets/muay/subtabs/muay-lado-esquerdo-light.webp",
  "./assets/muay/subtabs/muay-lado-direito-dark.webp",
  "./assets/muay/subtabs/muay-lado-direito-light.webp"
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async cache => {
        await cache.addAll(APP_FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
        await Promise.allSettled(VISUAL_FILES.map(path=>cache.add(new Request(new URL(path,self.registration.scope),{cache:'reload'}))));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('forja-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .catch(err=>console.warn('FORJA: limpeza de cache adiada',err))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const isVisual=VISUAL_FILES.some(path=>new URL(path,scope).href===url.href);
  const rootNavigation=event.request.mode==='navigate' &&
    (url.pathname===scope.pathname || url.pathname===new URL('index.html',scope).pathname);
  async function fallback(){
    try{
      const hit=await caches.match(event.request);
      if(hit)return hit;
      if(rootNavigation)return (await caches.match(scope.href)) ||
        (await caches.match(new URL('index.html',scope).href));
    }catch(_){}
    return undefined;
  }
  // Media are versioned and immutable. Online core requests stay network-first.
  // Cache write errors must never discard a successful network response.
  let fromCache=false;
  const network=(isVisual?fallback():Promise.resolve()).then(hit=>{
    if(hit){fromCache=true;return hit;}
    return fetch(event.request);
  });
  const known=rootNavigation || isVisual || APP_FILES.some(path=>new URL(path,scope).href===url.href);
  event.waitUntil(network.then(response=>{
    if(fromCache || !known || !response.ok || response.type!=='basic')return;
    const snapshot=response.clone();
    return caches.open(CACHE).then(cache=>cache.put(event.request,snapshot));
  }).catch(()=>{}));
  event.respondWith(network.then(async response=>response.ok?response:(await fallback())||response)
    .catch(async ()=>(await fallback())||Response.error()));
});
