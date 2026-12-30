/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v101-20261230-dvc';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261230-dvc', './body-measures.js?v=20261230-dvc', './activity.js?v=20261230-dvc', './health-import.js?v=20261230-dvc', './nutrition-goals.js?v=20261230-dvc', './goal-planner.js?v=20261230-dvc', './reminders.js?v=20261230-dvc', './daily-routine.js?v=20261230-dvc', './nutrition-plan-contract.js?v=20261230-dvc', './nutrition.js?v=20261230-dvc', './nutrition-catalog.js?v=20261230-dvc', './nutrition-photo.js?v=20261230-dvc', './nutrition-photo-ui.js?v=20261230-dvc', './nutrition-prescription.json?v=20261230-dvc', './nutrition-prescription-data.js?v=20261230-dvc', './nutrition-presets.js?v=20261230-dvc', './nutrition-balance.js?v=20261230-dvc', './nutrition-ui.js?v=20261230-dvc', './evolution-dashboard.js?v=20261230-dvc', './performance-trends.js?v=20261230-dvc', './exercise-anatomy.js?v=20261230-dvc', './muscle-history.js?v=20261230-dvc', './muscle-body.js?v=20261230-dvc', './muscle-map.js?v=20261230-dvc', './exercise-search.js?v=20261230-dvc', './training-balance.js?v=20261230-dvc', './catalog-recommendations.js?v=20261230-dvc', './share-summary.js?v=20261230-dvc', './share-sticker.js?v=20261230-dvc', './pr-engine.js?v=20261230-dvc', './plate-calculator.js?v=20261230-dvc', './muay-timer.js?v=20261230-dvc', './exercise-visuals.js?v=20261230-dvc',  './evidence-library.js?v=20261230-dvc', './health-sessions.js?v=20261230-dvc', './health-session-review.js?v=20261230-dvc', './health-session-archive.js?v=20261230-dvc', './health-session-store.js?v=20261230-dvc', './health-session-runtime.js?v=20261230-dvc', './health-weekly-training.js?v=20261230-dvc', './health-weekly-connection.js?v=20261230-dvc', './health-session-host.js?v=20261230-dvc', './health-enrichment.js?v=20261230-dvc', './health-enrichment-ui.js?v=20261230-dvc', './health-session-ui.js?v=20261230-dvc', './consultive-planner.js?v=20261230-dvc', './consultive-onboarding.js?v=20261230-dvc', './consultive-coverage.js?v=20261230-dvc', './consultive-history.js?v=20261230-dvc', './consultive-prescription.js?v=20261230-dvc', './consultive-ui.js?v=20261230-dvc', './unilateral-bootstrap.js?v=20261230-dvc', './unilateral-storage.js?v=20261230-dvc', './unilateral-editor.js?v=20261230-dvc', './unilateral-workout-ui.js?v=20261230-dvc', './unilateral-workout.css?v=20261230-dvc', './weekly-planner.js?v=20261230-dvc', './plan-store.js?v=20261230-dvc', './plan-templates.js?v=20261230-dvc', './firebase-config.js?v=20261230-dvc', './cloud-sync.js?v=20261230-dvc', './auth-ui.js?v=20261230-dvc', './coach-ui.js?v=20261230-dvc', './app.js?v=20261230-dvc', './data.js?v=20261230-dvc',
  './cardio.js?v=20261230-dvc', './training-sets.js?v=20261230-dvc', './unilateral-sets.js?v=20261230-dvc', './unilateral-entry.js?v=20261230-dvc', './engine.js?v=20261230-dvc', './muay-visuals.js?v=20261230-dvc', './muay.js?v=20261230-dvc', './calendar.js?v=20261230-dvc', './flex.js?v=20261230-dvc', './free-workout.js?v=20261230-dvc', './catalog-session.js?v=20261230-dvc', './dose.js?v=20261230-dvc', './focus.js?v=20261230-dvc', './catalog-advice.js?v=20261230-dvc', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261230-dvc",
  "./assets/muay/reverse-lunge-end.webp?v=20261230-dvc",
  "./assets/muay/rope-march-start.webp?v=20261230-dvc",
  "./assets/muay/rope-march-end.webp?v=20261230-dvc",
  "./assets/muay/thoracic-start.webp?v=20261230-dvc",
  "./assets/muay/thoracic-end.webp?v=20261230-dvc",
  "./assets/muay/leg-raise-start.webp?v=20261230-dvc",
  "./assets/muay/leg-raise-end.webp?v=20261230-dvc",
  "./assets/muay/adductors-start.webp?v=20261230-dvc",
  "./assets/muay/adductors-end.webp?v=20261230-dvc",
  "./assets/brand/forja-mascote-pr.webp",
  "./assets/brand/forja-mascote-alimentacao.webp",
  "./assets/brand/forja-mascote-convite.webp",
  "./assets/brand/forja-mascote-offline.webp",
  "./assets/brand/forja-mascote-recuperacao.webp",
  "./assets/brand/forja-mascote-muaythai.webp",
  "./assets/brand/forja-mascote-muaythai-f.webp",
  "./assets/exercises/forja_3d_agachamento.webp",
  "./assets/exercises/forja_3d_agachamento_start.webp",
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
  "./assets/exercises/forja_3d_stiff_end.webp",
  "./assets/exercises/forja_3d_stiff_start.webp",
  "./assets/exercises/forja_3d_supino.webp",
  "./assets/exercises/forja_3d_supino_start.webp",
  "./assets/exercises/forja_3d_supino_top.webp",
  "./assets/exercises/forja_3d_terra_end.webp",
  "./assets/exercises/forja_3d_terra_start.webp"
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
