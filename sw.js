ʼ// v62
// Oddiy service worker: sahifa doim tarmoqdan olinadi (eski versiya qolib ketmaydi),
// internet bo'lmasa qisqa xabar ko'rsatiladi.
const OFFLINE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#100b20;color:#eee;font-family:sans-serif;text-align:center"><div><h2>Internet yo\'q</h2><p>Ulanishni tekshirib, qayta urinib ko\'ring.</p><button onclick="location.reload()" style="padding:12px 22px;border:0;border-radius:10px;background:#7c5cff;color:#fff;font-size:16px">Qayta urinish</button></div>';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim();
  try { for (const k of await caches.keys()) await caches.delete(k); } catch (_) {}
  try { const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(c => { try { c.navigate(c.url); } catch (_) {} }); } catch (_) {}
})()));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request,{cache:'no-store'}).catch(() => new Response(OFFLINE, {headers: {'Content-Type': 'text/html; charset=utf-8'}})));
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
