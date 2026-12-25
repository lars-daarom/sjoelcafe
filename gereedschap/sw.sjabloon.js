// Offline: alles wat de app nodig heeft staat na het eerste bezoek op het apparaat
const V = 'sjoelcafe-__V__', KERN = __KERN__, REST = __REST__;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(KERN)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sjoelcafe-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()).then(async () => { const c = await caches.open(V); for (const u of REST) if (!await c.match(u)) await c.add(u).catch(() => {}); })));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(async c => { const m = await c.match(e.request, {ignoreSearch: true}); if (m) return m; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => caches.match('./'))); });
