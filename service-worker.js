/* RiftVault v1.16: Offline app shell only. Inventory always remains in browser localStorage. */
const CACHE = 'riftvault-shell-1.35.4-premium';
const SHELL = ['./', './index.html', './cache-store-v1342.js', './app.js', './styles.css', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './set-origins.png', './set-spiritforged.png', './set-unleashed.png', './set-vendetta.png', './set-radiance.png', './riftvault-blue-logo.png', './features-v121.js', './features-v121.css', './features-v132.js', './features-v132.css', './costs-v1331.js', './roles-v1352.js', './features-v133.js', './features-v133.css', './features-v134.js', './features-v134.css', './synergy-engine-v135.js', './features-v135.js', './features-v135.css', './riftbound-tags-v1351.js', './features-v1351-tags.js', './features-v1351-tags.css', './features-v1352.css', './features-decks-refresh.js', './features-decks-refresh.css', './features-v1354.js', './features-v1354-premium.js', './features-v1354.css', './official-updates.json'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('riftvault-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never intercept OCR CDN or catalogue fetches
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  // Prefer fresh scripts/styles after a GitHub Pages update; fall back to cache offline.
  event.respondWith(fetch(req).then(res => { if (res.ok && (url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.json'))) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {}); } return res; }).catch(() => caches.match(req)));
});
