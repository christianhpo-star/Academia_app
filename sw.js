/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v94-20261214-u1c2c';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261214-u1c2c', './body-measures.js?v=20261214-u1c2c', './activity.js?v=20261214-u1c2c', './health-import.js?v=20261214-u1c2c', './nutrition-goals.js?v=20261214-u1c2c', './goal-planner.js?v=20261214-u1c2c', './reminders.js?v=20261214-u1c2c', './daily-routine.js?v=20261214-u1c2c', './nutrition-plan-contract.js?v=20261214-u1c2c', './nutrition.js?v=20261214-u1c2c', './nutrition-catalog.js?v=20261214-u1c2c', './nutrition-photo.js?v=20261214-u1c2c', './nutrition-photo-ui.js?v=20261214-u1c2c', './nutrition-prescription.json?v=20261214-u1c2c', './nutrition-prescription-data.js?v=20261214-u1c2c', './nutrition-presets.js?v=20261214-u1c2c', './nutrition-balance.js?v=20261214-u1c2c', './nutrition-ui.js?v=20261214-u1c2c', './evolution-dashboard.js?v=20261214-u1c2c', './performance-trends.js?v=20261214-u1c2c', './exercise-anatomy.js?v=20261214-u1c2c', './muscle-history.js?v=20261214-u1c2c', './muscle-body.js?v=20261214-u1c2c', './muscle-map.js?v=20261214-u1c2c', './training-balance.js?v=20261214-u1c2c', './catalog-recommendations.js?v=20261214-u1c2c', './share-summary.js?v=20261214-u1c2c', './share-sticker.js?v=20261214-u1c2c',  './evidence-library.js?v=20261214-u1c2c', './health-sessions.js?v=20261214-u1c2c', './health-session-review.js?v=20261214-u1c2c', './health-session-archive.js?v=20261214-u1c2c', './health-session-store.js?v=20261214-u1c2c', './health-session-runtime.js?v=20261214-u1c2c', './health-weekly-training.js?v=20261214-u1c2c', './health-weekly-connection.js?v=20261214-u1c2c', './health-session-host.js?v=20261214-u1c2c', './health-session-ui.js?v=20261214-u1c2c', './consultive-planner.js?v=20261214-u1c2c', './consultive-onboarding.js?v=20261214-u1c2c', './consultive-coverage.js?v=20261214-u1c2c', './consultive-history.js?v=20261214-u1c2c', './consultive-prescription.js?v=20261214-u1c2c', './consultive-ui.js?v=20261214-u1c2c', './app.js?v=20261214-u1c2c', './data.js?v=20261214-u1c2c',
  './cardio.js?v=20261214-u1c2c', './training-sets.js?v=20261214-u1c2c', './unilateral-sets.js?v=20261214-u1c2c', './unilateral-entry.js?v=20261214-u1c2c', './engine.js?v=20261214-u1c2c', './muay-visuals.js?v=20261214-u1c2c', './muay.js?v=20261214-u1c2c', './calendar.js?v=20261214-u1c2c', './flex.js?v=20261214-u1c2c', './free-workout.js?v=20261214-u1c2c', './catalog-session.js?v=20261214-u1c2c', './dose.js?v=20261214-u1c2c', './focus.js?v=20261214-u1c2c', './catalog-advice.js?v=20261214-u1c2c', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261214-u1c2c",
  "./assets/muay/reverse-lunge-end.webp?v=20261214-u1c2c",
  "./assets/muay/rope-march-start.webp?v=20261214-u1c2c",
  "./assets/muay/rope-march-end.webp?v=20261214-u1c2c",
  "./assets/muay/thoracic-start.webp?v=20261214-u1c2c",
  "./assets/muay/thoracic-end.webp?v=20261214-u1c2c",
  "./assets/muay/leg-raise-start.webp?v=20261214-u1c2c",
  "./assets/muay/leg-raise-end.webp?v=20261214-u1c2c",
  "./assets/muay/adductors-start.webp?v=20261214-u1c2c",
  "./assets/muay/adductors-end.webp?v=20261214-u1c2c"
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
