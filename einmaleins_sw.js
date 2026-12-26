// Service Worker fuer Einmaleins Battle.
// Die App kann in einem Ordner liegen, den sie sich mit anderen Apps teilt -
// der Scope umfasst die dann mit. Darum wird ausschliesslich fuer die eigenen
// Dateien geantwortet, alles andere laeuft unberuehrt ueber das Netz.
const CACHE = 'einmaleins-v1';
const PAGES = ["./", "index.html"];
const ASSETS = PAGES.slice(0, 1).concat([
    'einmaleins_manifest.json',
    'einmaleins_icon_192.png',
    'einmaleins_icon_512.png',
    'einmaleins_icon_maskable.png'
]);

const abs = (p) => new URL(p, self.location.href).href;
const bare = (u) => u.split('?')[0].split('#')[0];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('einmaleins-') && k !== CACHE)
                                            .map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

    // Seitenaufruf: erst Netz (damit Updates ankommen), offline aus dem Cache.
    if (e.request.mode === 'navigate') {
        if (!PAGES.map(abs).map(bare).includes(bare(url.href))) return;   // fremde App
        e.respondWith(
            fetch(e.request)
                .then((r) => {
                    const copy = r.clone();
                    caches.open(CACHE).then((c) => c.put(ASSETS[0], copy));
                    return r;
                })
                .catch(() => caches.match(ASSETS[0]))
        );
        return;
    }

    // Eigene Assets: aus dem Cache, sonst Netz.
    if (!ASSETS.map(abs).map(bare).includes(bare(url.href))) return;
    e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request)));
});
