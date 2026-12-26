/* Briefanger Service Worker: hält die App offline bereit. Server-Anfragen (?a=…) werden nie zwischengespeichert. */
const CACHE = 'briefanger-v6';
const BASE = new URL(self.location.href); BASE.search = '';
const P = BASE.pathname;
const SHELL = [P, P + '?js=app', P + '?js=qr', P + '?js=jsqr', P + '?manifest', P + '?icon=192', P + '?icon=512', P + '?icon=mask', P + '?icon=apple', P + '?icon=fav', P + '?js=l10n', P + '?font=l', P + '?font=x', P + '?font=c', P + '?font=v'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('a') || u.searchParams.has('sw')) return;
  const key = u.pathname + u.search;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; })
    .catch(() => caches.match(key).then(r => r || caches.match(P))));
});

self.addEventListener('notificationclick', e => {
  e.notification.close(); const chat = e.notification.data && e.notification.data.chat;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { c.focus(); if (chat) c.postMessage({ chat }); return; }
    return self.clients.openWindow(chat ? P + '?chat=' + encodeURIComponent(chat) : P);
  }));
});

/* Vorbereitet für Web-Push: Der Server schickt nur «es gibt Neues», ohne Inhalt. */
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Briefanger', { body: 'Neue Nachricht', icon: P + '?icon=192', badge: P + '?icon=192', tag: 'briefanger' }));
});
