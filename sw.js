// Service worker do Minha Agenda Make: rede primeiro (sempre pega a versão nova); o cache só serve se estiver sem internet.
// Não mexe em nada fora do próprio site (Supabase etc.) nem em respostas com erro.
const V = 'mam-v2';
const ASSETS = ['./', './index.html', './manifest.json', './supabase.js', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('code')) return;
  e.respondWith(
    fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
// Notificação push de verdade (chega mesmo com o app fechado).
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_e) {}
  const titulo = d.titulo || 'Minha Agenda Make';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.corpo || '', tag: d.tag || undefined, icon: './icon-192.png', badge: './icon-192.png', data: { url: './' }
  }));
});
// Toque na notificação (nova reserva / pagamento confirmado): traz o app para a frente ou abre ele.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
