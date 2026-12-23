/* Offline copy of the learning app. Each build gets its own cache, so a phone
 * never mixes files from two versions. */
const CACHE = 'vizy-__BUILD_ID__';
const PAGES = ['/learn.html', '/privacy.html', '/offline.html', '/manifest.json', '/version.json', '/capacitor.js', '/icons/icon-192.png',
  '/vz/app.css', '/vz/katex/katex.min.css', '/vz/katex/katex.min.js', '/vz/base.js', '/vz/stage.js', '/vz/vizy.js', '/vz/photos.js', '/vz/grade9.js', '/vz/grade11.js', '/vz/tools.js', '/vz/ways.js', '/vz/way.js', '/vz/lesson.js', '/vz/app.js',
  '/vz/katex/fonts/KaTeX_Main-Regular.woff2', '/vz/katex/fonts/KaTeX_Math-Italic.woff2', '/vz/katex/fonts/KaTeX_Size1-Regular.woff2', '/vz/katex/fonts/KaTeX_Size2-Regular.woff2',
  '/vz/fonts/karantina-hebrew-700-normal.woff2', '/vz/fonts/karantina-latin-700-normal.woff2', '/vz/fonts/assistant-hebrew-400-normal.woff2', '/vz/fonts/assistant-hebrew-700-normal.woff2', '/vz/fonts/assistant-latin-400-normal.woff2', '/vz/fonts/assistant-latin-700-normal.woff2', '/vz/fonts/playpen-sans-hebrew-hebrew-600-normal.woff2', '/vz/fonts/playpen-sans-hebrew-latin-600-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(PAGES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && /^(vizy-|mathviz-|math-functions-pwa-)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || r.headers.has('range') || /\.(mp4|mp3)$/.test(u.pathname)) return;
  const keep = async res => { if (res.ok) (await caches.open(CACHE)).put(r, res.clone()); return res; };
  if (r.mode === 'navigate') e.respondWith(fetch(r).then(keep).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (await caches.match('/learn.html'))));
  else e.respondWith(caches.open(CACHE).then(c => c.match(r)).then(hit => hit || fetch(r).then(keep)));
});
