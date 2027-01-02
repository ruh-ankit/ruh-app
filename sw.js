// Ruh app files kept on the phone (decision 93): the app opens from the phone at once, even on slow 4G or with no
// connection, and the newest files are fetched quietly in the background for the next open. Server data is NEVER cached
// here (the screens keep their own saved data); only files of this site.
// 30 Nov 2026 (offline test at app.ruh.org.in): files that the browser served from its own short cache never reached this
// worker, so the offline store held only 3 files. Now every app file is stored when the worker is installed: the list is
// read from index.html (the preload list that scripts/check.mjs writes), so a new file is never forgotten.
const CACHE = 'ruh-app-v678';
const BASE = ['./', './index.html', './main.js', './shared/look.css', './shared/ruh.css', './ruh-logo.png', './manifest.webmanifest',
  './c/index.html', './c/main.js', './c/manifest.webmanifest', './a/index.html', './a/main.js', './a/manifest.webmanifest', './v/index.html', './v/main.js', './v/manifest.webmanifest', './apps/agent/signin.js'];   // the customer's and the agent's own doors
// E2 (atomic install): a new version takes over ONLY when every one of its files is really downloaded. If index.html is a
// Wi-Fi captive portal (redirect / not text/html), or any file fails or is a redirect, the install THROWS — so this worker
// never activates, the old cache stays whole, and the phone keeps running the version it already has. No half-installed app.
async function fillAll() {
  // 1. Real app index.html (not a captive portal) — needed to know the full file list; a guess here is never activated.
  const idx = await fetch('./index.html', { cache: 'reload' }).catch(() => null);
  if (!cacheable(idx, true)) throw new Error('install blocked: index.html missing or not app HTML (offline / captive portal)');
  const html = await idx.clone().text();
  const urls = [...new Set(BASE.concat([...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1])))];
  // 2. Every file must be a real, non-redirected 200. Collect failures; if any, throw (install fails, old cache kept).
  const c = await caches.open(CACHE);
  const results = await Promise.all(urls.map(async (u) => {
    try { const r = (u === './index.html') ? idx.clone() : await fetch(u, { cache: 'reload' });
      if (cacheable(r, false)) { await c.put(u, r); return true; } } catch { /* fall through to failure */ }
    return u;
  }));
  const failed = results.filter((x) => x !== true);
  if (failed.length) throw new Error('install blocked: ' + failed.length + ' file(s) not cached (offline / captive portal): ' + failed.slice(0, 3).join(', '));
}
self.addEventListener('install', (e) => { e.waitUntil(fillAll().then(() => self.skipWaiting())); });   // skipWaiting only after a complete, verified download
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ruh-app-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// SPA-03 (10 Dec 2026): a response may overwrite a cached PAGE SHELL only if it is really our app HTML, not a Wi-Fi captive
// portal (those redirect, or are not text/html). And never respondWith(undefined) when offline with no cached copy.
function cacheable(res, navigate) {
  if (!res || !res.ok || res.redirected || res.type === 'opaqueredirect') return false;
  if (!navigate) return true;
  return (res.headers.get('content-type') || '').toLowerCase().includes('text/html');
}
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const navigate = r.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async (c) => {
    // every page address opens the staff app shell — except the customer's door (/c/) and the agent's door (/a/), which have their own
    const key = navigate ? (/^\/c(\/|$)/.test(u.pathname) ? './c/index.html' : /^\/a(\/|$)/.test(u.pathname) ? './a/index.html' : /^\/v(\/|$)/.test(u.pathname) ? './v/index.html' : './') : r;
    const hit = await c.match(key, { ignoreSearch: true });
    // 20 Dec 2026: a file is re-checked with the SITE ('no-cache' = ask the site, which answers "not changed" when it is the same),
    // never answered from the browser's own store. The site lets the browser keep a file for 10 minutes; right after a new version
    // that store handed the worker the OLD file, which was then kept inside the NEW version until two more opens after the 10 minutes.
    const fresh = (navigate ? fetch(r) : fetch(r, { cache: 'no-cache' })).then((res) => { if (cacheable(res, navigate)) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    const res = await fresh;
    return res || (navigate
      ? new Response('<!doctype html><meta charset="utf-8"><title>Ruh</title><body style="font:16px system-ui;padding:24px">No connection. Please open the app again when you are online.', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } })
      : new Response('', { status: 504 }));
  }));
});

// Phone alerts (6 Dec 2026): the server sends a small encrypted message { title, body, url, tag }; show it, and open the app when it is tapped.
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Ruh', { body: d.body || '', icon: './ruh-logo.png', badge: './ruh-logo.png', tag: d.tag || 'ruh', renotify: true, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let url = './'; try { const u = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope); if (u.origin === self.location.origin) url = u.href; } catch (_) { /* bad url: just open the app home */ }   // SEC-05: never open an off-site URL from a push payload
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs.find((x) => 'focus' in x); return c ? c.focus() : self.clients.openWindow(url); }));
});
