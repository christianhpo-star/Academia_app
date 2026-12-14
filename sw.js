/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v94-20261214-u1c2b';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261214-u1c2b', './body-measures.js?v=20261214-u1c2b', './activity.js?v=20261214-u1c2b', './health-import.js?v=20261214-u1c2b', './nutrition-goals.js?v=20261214-u1c2b', './goal-planner.js?v=20261214-u1c2b', './reminders.js?v=20261214-u1c2b', './daily-routine.js?v=20261214-u1c2b', './nutrition-plan-contract.js?v=20261214-u1c2b', './nutrition.js?v=20261214-u1c2b', './nutrition-catalog.js?v=20261214-u1c2b', './nutrition-photo.js?v=20261214-u1c2b', './nutrition-photo-ui.js?v=20261214-u1c2b', './nutrition-prescription.json?v=20261214-u1c2b', './nutrition-prescription-data.js?v=20261214-u1c2b', './nutrition-presets.js?v=20261214-u1c2b', './nutrition-balance.js?v=20261214-u1c2b', './nutrition-ui.js?v=20261214-u1c2b', './evolution-dashboard.js?v=20261214-u1c2b', './performance-trends.js?v=20261214-u1c2b', './exercise-anatomy.js?v=20261214-u1c2b', './muscle-history.js?v=20261214-u1c2b', './muscle-body.js?v=20261214-u1c2b', './muscle-map.js?v=20261214-u1c2b', './training-balance.js?v=20261214-u1c2b', './catalog-recommendations.js?v=20261214-u1c2b', './share-summary.js?v=20261214-u1c2b', './share-sticker.js?v=20261214-u1c2b',  './evidence-library.js?v=20261214-u1c2b', './health-sessions.js?v=20261214-u1c2b', './health-session-review.js?v=20261214-u1c2b', './health-session-archive.js?v=20261214-u1c2b', './health-session-store.js?v=20261214-u1c2b', './health-session-runtime.js?v=20261214-u1c2b', './health-weekly-training.js?v=20261214-u1c2b', './health-weekly-connection.js?v=20261214-u1c2b', './health-session-host.js?v=20261214-u1c2b', './health-session-ui.js?v=20261214-u1c2b', './consultive-planner.js?v=20261214-u1c2b', './consultive-onboarding.js?v=20261214-u1c2b', './consultive-coverage.js?v=20261214-u1c2b', './consultive-history.js?v=20261214-u1c2b', './consultive-prescription.js?v=20261214-u1c2b', './consultive-ui.js?v=20261214-u1c2b', './app.js?v=20261214-u1c2b', './data.js?v=20261214-u1c2b',
  './cardio.js?v=20261214-u1c2b', './training-sets.js?v=20261214-u1c2b', './unilateral-sets.js?v=20261214-u1c2b', './unilateral-entry.js?v=20261214-u1c2b', './engine.js?v=20261214-u1c2b', './muay-visuals.js?v=20261214-u1c2b', './muay.js?v=20261214-u1c2b', './calendar.js?v=20261214-u1c2b', './flex.js?v=20261214-u1c2b', './free-workout.js?v=20261214-u1c2b', './catalog-session.js?v=20261214-u1c2b', './dose.js?v=20261214-u1c2b', './focus.js?v=20261214-u1c2b', './catalog-advice.js?v=20261214-u1c2b', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261214-u1c2b",
  "./assets/muay/reverse-lunge-end.webp?v=20261214-u1c2b",
  "./assets/muay/rope-march-start.webp?v=20261214-u1c2b",
  "./assets/muay/rope-march-end.webp?v=20261214-u1c2b",
  "./assets/muay/thoracic-start.webp?v=20261214-u1c2b",
  "./assets/muay/thoracic-end.webp?v=20261214-u1c2b",
  "./assets/muay/leg-raise-start.webp?v=20261214-u1c2b",
  "./assets/muay/leg-raise-end.webp?v=20261214-u1c2b",
  "./assets/muay/adductors-start.webp?v=20261214-u1c2b",
  "./assets/muay/adductors-end.webp?v=20261214-u1c2b"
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
