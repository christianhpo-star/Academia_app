/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v96-20261220-forja105';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261220-forja105', './body-measures.js?v=20261220-forja105', './activity.js?v=20261220-forja105', './health-import.js?v=20261220-forja105', './nutrition-goals.js?v=20261220-forja105', './goal-planner.js?v=20261220-forja105', './reminders.js?v=20261220-forja105', './daily-routine.js?v=20261220-forja105', './nutrition-plan-contract.js?v=20261220-forja105', './nutrition.js?v=20261220-forja105', './nutrition-catalog.js?v=20261220-forja105', './nutrition-photo.js?v=20261220-forja105', './nutrition-photo-ui.js?v=20261220-forja105', './nutrition-prescription.json?v=20261220-forja105', './nutrition-prescription-data.js?v=20261220-forja105', './nutrition-presets.js?v=20261220-forja105', './nutrition-balance.js?v=20261220-forja105', './nutrition-ui.js?v=20261220-forja105', './evolution-dashboard.js?v=20261220-forja105', './performance-trends.js?v=20261220-forja105', './exercise-anatomy.js?v=20261220-forja105', './muscle-history.js?v=20261220-forja105', './muscle-body.js?v=20261220-forja105', './muscle-map.js?v=20261220-forja105', './exercise-search.js?v=20261220-forja105', './training-balance.js?v=20261220-forja105', './catalog-recommendations.js?v=20261220-forja105', './share-summary.js?v=20261220-forja105', './share-sticker.js?v=20261220-forja105',  './evidence-library.js?v=20261220-forja105', './health-sessions.js?v=20261220-forja105', './health-session-review.js?v=20261220-forja105', './health-session-archive.js?v=20261220-forja105', './health-session-store.js?v=20261220-forja105', './health-session-runtime.js?v=20261220-forja105', './health-weekly-training.js?v=20261220-forja105', './health-weekly-connection.js?v=20261220-forja105', './health-session-host.js?v=20261220-forja105', './health-session-ui.js?v=20261220-forja105', './consultive-planner.js?v=20261220-forja105', './consultive-onboarding.js?v=20261220-forja105', './consultive-coverage.js?v=20261220-forja105', './consultive-history.js?v=20261220-forja105', './consultive-prescription.js?v=20261220-forja105', './consultive-ui.js?v=20261220-forja105', './unilateral-bootstrap.js?v=20261220-forja105', './unilateral-storage.js?v=20261220-forja105', './unilateral-editor.js?v=20261220-forja105', './unilateral-workout-ui.js?v=20261220-forja105', './unilateral-workout.css?v=20261220-forja105', './weekly-planner.js?v=20261220-forja105', './plan-store.js?v=20261220-forja105', './app.js?v=20261220-forja105', './data.js?v=20261220-forja105',
  './cardio.js?v=20261220-forja105', './training-sets.js?v=20261220-forja105', './unilateral-sets.js?v=20261220-forja105', './unilateral-entry.js?v=20261220-forja105', './engine.js?v=20261220-forja105', './muay-visuals.js?v=20261220-forja105', './muay.js?v=20261220-forja105', './calendar.js?v=20261220-forja105', './flex.js?v=20261220-forja105', './free-workout.js?v=20261220-forja105', './catalog-session.js?v=20261220-forja105', './dose.js?v=20261220-forja105', './focus.js?v=20261220-forja105', './catalog-advice.js?v=20261220-forja105', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261220-forja105",
  "./assets/muay/reverse-lunge-end.webp?v=20261220-forja105",
  "./assets/muay/rope-march-start.webp?v=20261220-forja105",
  "./assets/muay/rope-march-end.webp?v=20261220-forja105",
  "./assets/muay/thoracic-start.webp?v=20261220-forja105",
  "./assets/muay/thoracic-end.webp?v=20261220-forja105",
  "./assets/muay/leg-raise-start.webp?v=20261220-forja105",
  "./assets/muay/leg-raise-end.webp?v=20261220-forja105",
  "./assets/muay/adductors-start.webp?v=20261220-forja105",
  "./assets/muay/adductors-end.webp?v=20261220-forja105"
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
