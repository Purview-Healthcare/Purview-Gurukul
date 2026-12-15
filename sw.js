/* Purview Gurukul offline service worker.
   Bump VER on any release to invalidate old caches. */
const PRE = "purview-gurukul-";
const VER = PRE + "v74";
const RT  = VER + "-rt";
const APP = ["./", "./index.html", "./basics.js", "./scenarios.js", "./calls.js", "./sources.js", "./sops.js", "./sops-abw.js", "./sops-hagion.js", "./sops-titan.js", "./sops-vec.js", "./specialties.js", "./spec-vision.js", "./spec-dental.js", "./spec-bh.js", "./manifest.webmanifest", "./purview-logo.png",
             "./icon-192.png?v=2", "./icon-512.png?v=2", "./icon-maskable-512.png?v=2",
             "./icon-180.png?v=2", "./favicon-32.png?v=2", "./favicon-16.png?v=2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== VER && k !== RT).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Page loads: network-first so updates arrive,
  // cached copy when offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(r => {
        // only a good answer is kept: a 404 or 500 page must never replace the cached app
        // kept under both page keys, so '/' (the home-screen start) and '/index.html' open the same latest page
        if (r.ok) { const cp = r.clone(), cp2 = r.clone(); caches.open(VER).then(c => Promise.all([c.put("./index.html", cp), c.put("./", cp2)])); }
        return r;
      }).catch(() => caches.match("./index.html").then(hit => hit || caches.match(req)))
    );
    return;
  }

  // The app's own scripts: network-first as well, so a page never mixes new and old
  // files after a release; cached copy when offline.
  if (url.origin === location.origin && /\.js$/.test(url.pathname) && !/\/sw\.js$/.test(url.pathname)) {
    e.respondWith(
      fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(r => {
        if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); }
        return r;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Same-origin assets (icons, manifest): cache first.
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(r => {
        if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); }
        return r;
      }))
    );
    return;
  }

  // Google Fonts: cached, refresh in background.
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(
      caches.open(RT).then(async c => {
        const hit = await c.match(req);
        // only a good or opaque (cross-origin) answer is kept, so a failed answer is never replayed
        const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
