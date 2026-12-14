/* FORJA offline shell: prefer current network assets; use cache only when offline. */
const CACHE = 'forja-shell-v93-20261214-hc3-cp4';
const APP_FILES = [
  './', './index.html', './styles.css?v=20261214-hc3-cp4', './body-measures.js?v=20261214-hc3-cp4', './activity.js?v=20261214-hc3-cp4', './health-import.js?v=20261214-hc3-cp4', './nutrition-goals.js?v=20261214-hc3-cp4', './goal-planner.js?v=20261214-hc3-cp4', './reminders.js?v=20261214-hc3-cp4', './daily-routine.js?v=20261214-hc3-cp4', './nutrition-plan-contract.js?v=20261214-hc3-cp4', './nutrition.js?v=20261214-hc3-cp4', './nutrition-catalog.js?v=20261214-hc3-cp4', './nutrition-photo.js?v=20261214-hc3-cp4', './nutrition-photo-ui.js?v=20261214-hc3-cp4', './nutrition-prescription.json?v=20261214-hc3-cp4', './nutrition-prescription-data.js?v=20261214-hc3-cp4', './nutrition-presets.js?v=20261214-hc3-cp4', './nutrition-balance.js?v=20261214-hc3-cp4', './nutrition-ui.js?v=20261214-hc3-cp4', './evolution-dashboard.js?v=20261214-hc3-cp4', './performance-trends.js?v=20261214-hc3-cp4', './exercise-anatomy.js?v=20261214-hc3-cp4', './muscle-history.js?v=20261214-hc3-cp4', './muscle-body.js?v=20261214-hc3-cp4', './muscle-map.js?v=20261214-hc3-cp4', './training-balance.js?v=20261214-hc3-cp4', './catalog-recommendations.js?v=20261214-hc3-cp4', './share-summary.js?v=20261214-hc3-cp4', './share-sticker.js?v=20261214-hc3-cp4',  './evidence-library.js?v=20261214-hc3-cp4', './health-sessions.js?v=20261214-hc3-cp4', './health-session-review.js?v=20261214-hc3-cp4', './health-session-archive.js?v=20261214-hc3-cp4', './health-session-store.js?v=20261214-hc3-cp4', './health-session-runtime.js?v=20261214-hc3-cp4', './consultive-planner.js?v=20261214-hc3-cp4', './consultive-onboarding.js?v=20261214-hc3-cp4', './consultive-coverage.js?v=20261214-hc3-cp4', './consultive-prescription.js?v=20261214-hc3-cp4', './consultive-ui.js?v=20261214-hc3-cp4', './app.js?v=20261214-hc3-cp4', './data.js?v=20261214-hc3-cp4',
  './cardio.js?v=20261214-hc3-cp4', './training-sets.js?v=20261214-hc3-cp4', './engine.js?v=20261214-hc3-cp4', './muay-visuals.js?v=20261214-hc3-cp4', './muay.js?v=20261214-hc3-cp4', './calendar.js?v=20261214-hc3-cp4', './flex.js?v=20261214-hc3-cp4', './free-workout.js?v=20261214-hc3-cp4', './catalog-session.js?v=20261214-hc3-cp4', './dose.js?v=20261214-hc3-cp4', './focus.js?v=20261214-hc3-cp4', './catalog-advice.js?v=20261214-hc3-cp4', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'
];

// Optional visuals cannot prevent installation of the core application.
const VISUAL_FILES = [
  "./assets/muay/reverse-lunge-start.webp?v=20261214-hc3-cp4",
  "./assets/muay/reverse-lunge-end.webp?v=20261214-hc3-cp4",
  "./assets/muay/rope-march-start.webp?v=20261214-hc3-cp4",
  "./assets/muay/rope-march-end.webp?v=20261214-hc3-cp4",
  "./assets/muay/thoracic-start.webp?v=20261214-hc3-cp4",
  "./assets/muay/thoracic-end.webp?v=20261214-hc3-cp4",
  "./assets/muay/leg-raise-start.webp?v=20261214-hc3-cp4",
  "./assets/muay/leg-raise-end.webp?v=20261214-hc3-cp4",
  "./assets/muay/adductors-start.webp?v=20261214-hc3-cp4",
  "./assets/muay/adductors-end.webp?v=20261214-hc3-cp4"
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
