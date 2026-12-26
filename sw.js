// v63
// Internet bor bo'lsa sahifa doim tarmoqdan olinadi (eski versiya qolib ketmaydi).
// Internet yo'q bo'lsa oxirgi saqlangan nusxa ochiladi (oflayn rejim).
const CACHE = 'vm-v64';
const OFFLINE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#100b20;color:#eee;font-family:sans-serif;text-align:center"><div><h2>Internet yo\'q</h2><p>Ilovani bir marta internet bilan oching, keyin oflayn ham ishlaydi.</p><button onclick="location.reload()" style="padding:12px 22px;border:0;border-radius:10px;background:#7c5cff;color:#fff;font-size:16px">Qayta urinish</button></div>';
const STATIC = /\.(?:js|css|png|jpe?g|svg|webp|ico|woff2?|webmanifest)$/i;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    try {
      const c = await caches.open(CACHE);
      for (const u of ['/lib/supabase.js', '/manifest.webmanifest', '/icon-192.png', '/apple-touch-icon.png']) {
        try { await c.add(new Request(u, { cache: 'reload' })); } catch (_) {}
      }
    } catch (_) {}
  })());
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim();
  try { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); } catch (_) {}
  try { const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(c => { try { c.navigate(c.url); } catch (_) {} }); } catch (_) {}
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req, { cache: 'no-store' });
        if (r && r.ok && url.origin === location.origin) { try { (await caches.open(CACHE)).put('/index.html', r.clone()); } catch (_) {} }
        return r;
      } catch (_) {
        const c = await caches.match('/index.html');
        return c || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  if (url.origin === location.origin && STATIC.test(url.pathname) && url.pathname !== '/sw.js') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreSearch: true });
      const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('', { status: 504 });
    })());
  }
});

// Bildirishnomalar (push)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.some(c => c.visibilityState === 'visible')) return; // ilova ochiq: bildirishnoma kerak emas
    return self.registration.showNotification(d.title || 'Vocabmaster', {
      body: d.body || '', tag: d.tag || 'vm', renotify: true,
      icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' }
    });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  const go = url.split('#')[1] || 'friends';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.postMessage({ go }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
