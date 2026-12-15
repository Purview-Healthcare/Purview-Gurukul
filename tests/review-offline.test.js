/* Review of the offline fixes: the service worker caches only good answers (r.ok) and the
   manifest is linked. Runs a local http server with made-up behaviour switches, a real
   Chromium for install/update/offline, and the worker's own code in a small sandbox for
   cross-origin (font) answers. */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), vm = require("vm");
const { ROOT, suite } = require("./helpers");

const MIME = { ".html": "text/html", ".js": "application/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
function startServer(state) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
      state.hits.push(p);
      if (state.down) { req.socket.destroy(); return; }
      if (state.status[p]) { rsp.writeHead(state.status[p], { "content-type": "text/plain" }); rsp.end("error page " + state.status[p]); return; }
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end("nope"); return; }
      let buf = fs.readFileSync(f);
      if (p === "/sw.js" && state.ver) buf = Buffer.from(buf.toString().replace(/"purview-gurukul-v\d+"|PRE \+ "v\d+"/, m => 'PRE + "' + state.ver + '"'));
      if (p === "/index.html" && state.mark) buf = Buffer.from(buf.toString().replace("<title>", "<!--" + state.mark + "--><title>"));
      rsp.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
      rsp.end(buf);
    });
    srv.listen(0, "127.0.0.1", () => res(srv));
  });
}

/* Run sw.js in a sandbox and fire fetch events at it. */
function sandbox(fetchImpl) {
  const stores = {}; const listeners = {};
  const mk = n => stores[n] || (stores[n] = new Map());
  const caches = {
    open: async n => ({ put: async (r, resp) => { mk(n).set(typeof r === "string" ? r : r.url, resp); }, match: async r => mk(n).get(typeof r === "string" ? r : r.url), addAll: async () => {} }),
    match: async r => { for (const m of Object.values(stores)) { const v = m.get(typeof r === "string" ? r : r.url); if (v) return v; } },
    keys: async () => Object.keys(stores), delete: async k => { delete stores[k]; return true; }
  };
  const self = { addEventListener: (t, f) => { listeners[t] = f; }, clients: { claim: async () => {} }, skipWaiting: async () => {}, location: { origin: "http://x.test" } };
  const ctx = { self, caches, fetch: fetchImpl, URL, location: self.location, Promise, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), ctx);
  async function fire(url, mode) {
    let out; const req = { method: "GET", url, mode: mode || "no-cors" };
    listeners.fetch({ request: req, respondWith: p => { out = p; } });
    if (!out) return { handled: false };
    try { return { handled: true, resp: await out }; } catch (e) { return { handled: true, err: e.message }; }
  }
  return { stores, fire };
}
const mkResp = (status, type, body, ctype) => { const r = { status, type: type || "basic", ok: status >= 200 && status < 300, body, headers: { get: k => /content-type/i.test(k) ? (ctype || "text/html; charset=utf-8") : null }, clone() { return r; } }; return r; };
const tick = () => new Promise(r => setTimeout(r, 30));

(async () => {
  const t = suite("Offline review: service worker caching and manifest");

  /* ---------- static: manifest ---------- */
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  const swSrc = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  t.check(/<link rel="manifest" href="manifest.webmanifest">/.test(html), "the page links the manifest once");
  t.check((html.match(/rel="manifest"/g) || []).length === 1, "only one manifest link exists");
  t.check(man.start_url === "./" && man.scope === "./" && man.display === "standalone", "manifest start_url, scope and display are valid", man);
  const iconFiles = man.icons.map(i => i.src.split("?")[0]);
  t.check(iconFiles.every(f => fs.existsSync(path.join(ROOT, f))), "every manifest icon file exists", iconFiles);
  t.check(man.icons.some(i => i.sizes === "192x192") && man.icons.some(i => i.sizes === "512x512"), "manifest has 192 and 512 icons");
  t.check(man.icons.every(i => (i.src + "").length), "manifest icons all have a src");
  const cached = (swSrc.match(/"\.\/[^"]+"/g) || []).map(x => x.slice(3, -1));
  t.check(man.icons.every(i => cached.includes(i.src)) && cached.includes("manifest.webmanifest"), "the manifest and its icons are in the offline list under the exact same urls");
  t.check(/<meta name="theme-color"/.test(html) && /apple-touch-icon/.test(html), "theme colour and touch icon are declared");

  /* ---------- worker logic in a sandbox ---------- */
  {
    const calls = [];
    const s = sandbox(async (u) => { calls.push(u); return mkResp(404); });
    let r = await s.fire("http://x.test/", "navigate"); await tick();
    t.check(r.resp && r.resp.status === 404 && !(s.stores["purview-gurukul-v75"] || new Map()).has("./index.html"), "a 404 page load is not cached");
    const s2 = sandbox(async () => mkResp(500));
    await s2.fire("http://x.test/basics.js"); await tick();
    t.check(![...Object.values(s2.stores)].some(m => m.size), "a 500 for a script is not cached");
    const s3 = sandbox(async () => mkResp(200));
    await s3.fire("http://x.test/basics.js"); await tick();
    t.check([...Object.values(s3.stores)].some(m => m.size === 1), "a good script answer is cached");
    const s4 = sandbox(async () => mkResp(200));
    await s4.fire("http://x.test/icon-192.png?v=2"); await tick();
    t.check([...Object.values(s4.stores)].some(m => m.size === 1), "a good icon answer is cached");
    const s5 = sandbox(async () => mkResp(404));
    await s5.fire("http://x.test/icon-192.png?v=2"); await tick();
    t.check(![...Object.values(s5.stores)].some(m => m.size), "a 404 icon is not cached");
    const s6 = sandbox(async () => { throw new Error("offline"); });
    r = await s6.fire("http://x.test/", "navigate");
    t.check(r.handled, "an offline page load is still handled (falls back to cache)");
  }

  /* A good copy is held, then the server answers 500: does the learner still get the good copy? */
  {
    let mode = "ok";
    const s = sandbox(async () => mode === "ok" ? mkResp(200, "basic", "GOOD") : mkResp(500, "basic", "BAD"));
    await s.fire("http://x.test/", "navigate"); await s.fire("http://x.test/basics.js"); await tick();
    mode = "bad";
    const nav = await s.fire("http://x.test/", "navigate");
    const js = await s.fire("http://x.test/basics.js");
    // info only, R1-21 owner decision: a 500 while online replaces the cached copy.
    t.info(nav.resp && nav.resp.status === 200, "when the server errors (500) on a page load and a good copy is cached, the learner is shown the cached app", nav.resp && nav.resp.status);
    // info only, R1-21 owner decision: a 500 while online replaces the cached copy.
    t.info(js.resp && js.resp.status === 200, "when the server errors (500) on a script and a good copy is cached, the cached script is used", js.resp && js.resp.status);
  }

  /* A6-41: the page saved by the last online load wins over the install-time copy for '/' too */
  {
    let mode = "ok";
    const s = sandbox(async () => mode === "ok" ? mkResp(200, "basic", "FRESH") : Promise.reject(new Error("offline")));
    s.stores["purview-gurukul-v75"] = new Map([["http://x.test/", mkResp(200, "basic", "INSTALL")], ["./index.html", mkResp(200, "basic", "INSTALL")]]);
    await s.fire("http://x.test/", "navigate"); await tick();
    mode = "off";
    const root = await s.fire("http://x.test/", "navigate");
    const idx = await s.fire("http://x.test/index.html", "navigate");
    t.check(root.resp && root.resp.body === "FRESH", "offline '/' opens the latest page seen online, not the install-time copy", root.resp && root.resp.body);
    t.check(idx.resp && idx.resp.body === "FRESH", "offline '/index.html' opens the same latest page", idx.resp && idx.resp.body);
    t.check(s.stores["purview-gurukul-v75"].get("./") && s.stores["purview-gurukul-v75"].get("./").body === "FRESH", "a good page load is also kept under './'");
  }

  /* another file opened in a tab while online (a README, a picture) never becomes the page that opens offline */
  {
    let mode = "ok";
    const s = sandbox(async r => { const u = typeof r === "string" ? r : r.url; return mode === "off" ? Promise.reject(new Error("offline")) : /README|logo|docs|\.gs$/.test(u) ? mkResp(200, "basic", "NOT APP", /png$/.test(u) ? "image/png" : /html$/.test(u) ? "text/html" : "text/plain") : mkResp(200, "basic", "APP"); });
    await s.fire("http://x.test/", "navigate"); await tick();
    for (const u of ["http://x.test/README.md", "http://x.test/purview-logo.png", "http://x.test/tools/gurukul-email.gs", "http://x.test/docs/other.html"]) await s.fire(u, "navigate");
    await tick(); mode = "off";
    const root = await s.fire("http://x.test/", "navigate"), idx = await s.fire("http://x.test/index.html", "navigate");
    t.check(root.resp && root.resp.body === "APP" && idx.resp && idx.resp.body === "APP", "after a README, a picture or another page was opened online, offline '/' and '/index.html' still open the app", [root.resp && root.resp.body, idx.resp && idx.resp.body]);
    const s2 = sandbox(async () => mkResp(200, "basic", "TEXT", "text/plain"));
    await s2.fire("http://x.test/", "navigate"); await tick();
    t.check(!Object.values(s2.stores).some(m => m.has("./index.html") || m.has("./")), "a page load that is not HTML is not kept as the app page");
  }

  /* Fonts (cross-origin) */
  {
    const s = sandbox(async () => mkResp(0, "opaque"));
    const r = await s.fire("https://fonts.googleapis.com/css2?family=Inter");
    await tick();
    const rt = s.stores["purview-gurukul-v75-rt"];
    t.check(r.resp && r.resp.type === "opaque" && rt && rt.size === 1, "an opaque Google Fonts answer is still kept for offline use (the r.ok guard did not touch fonts)");
    const s2 = sandbox(async () => mkResp(503, "cors"));
    await s2.fire("https://fonts.gstatic.com/s/inter/x.woff2"); await tick();
    const rt2 = s2.stores["purview-gurukul-v75-rt"];
    t.check(!rt2 || rt2.size === 0, "a failed (503) font file answer is not cached", rt2 && rt2.size);
    let n3 = 0; const s3 = sandbox(async () => n3++ ? mkResp(200, "cors") : mkResp(503, "cors"));   // fails once, then the font server is back
    await s3.fire("https://fonts.gstatic.com/s/inter/x.woff2"); await tick();
    const again = await s3.fire("https://fonts.gstatic.com/s/inter/x.woff2");
    t.check(again.resp && again.resp.status !== 503 || again.err, "a cached bad font answer is not served again forever", again.resp && again.resp.status);
  }
  // info only, Suggestion 6 in findings-round2.md: the fonts cache is renamed with each release.
  t.info(!/const RT\s*=\s*VER \+ "-rt"/.test(swSrc), "the fonts cache keeps its name across releases, so fonts saved before an update still work offline after it");

  /* ---------- real browser ---------- */
  const { chromium } = require("playwright");
  const state = { hits: [], status: {}, down: false, ver: null, mark: null };
  const srv = await startServer(state);
  const base = "http://localhost:" + srv.address().port + "/";
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route(/^https:\/\/(fonts\.|script\.)/, r => r.abort("failed"));
    const page = await context.newPage();
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(800);
    const info = await page.evaluate(async () => ({
      keys: await caches.keys(),
      names: await caches.open("purview-gurukul-v75").then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname + new URL(r.url).search)),
      link: document.querySelector('link[rel=manifest]') && document.querySelector('link[rel=manifest]').href
    }));
    t.check(info.keys.includes("purview-gurukul-v75"), "the worker installs and creates its versioned cache", info.keys);
    t.check(info.names.includes("/manifest.webmanifest") && info.names.includes("/icon-512.png?v=2"), "install cached the manifest and icons", info.names.length);
    t.check(info.link === base + "manifest.webmanifest", "the manifest link resolves to the served manifest", info.link);

    const cdp = await context.newCDPSession(page);
    const am = await cdp.send("Page.getAppManifest");
    t.check(am.url === base + "manifest.webmanifest" && !(am.errors || []).length, "Chromium reads the manifest with no errors", am.errors);
    t.check(am.parsed && !(am.parsed.length === 0), "Chromium parsed the manifest");
    let inst = {}; try { inst = await cdp.send("Page.getInstallabilityErrors"); } catch (e) { inst = { err: e.message }; }
    t.check(!(inst.installabilityErrors || []).length, "Chromium reports no installability errors", inst);
    const icons = await page.evaluate(async (b) => { const m = await (await fetch(b + "manifest.webmanifest")).json(); return Promise.all(m.icons.map(async i => { const r = await fetch(new URL(i.src, b + "manifest.webmanifest")); return r.status + ":" + r.headers.get("content-type"); })); }, base);
    t.check(icons.every(x => /^200:image\/png/.test(x)), "every manifest icon downloads as a png", icons);

    /* offline reload */
    state.down = true; await context.setOffline(true);
    const off = await context.newPage();
    const offErr = []; off.on("pageerror", e => offErr.push(e.message));
    await off.goto(base, { waitUntil: "load" });
    const ok = await off.evaluate(() => ({ t: document.title, tabs: document.querySelectorAll(".navtab").length, basics: typeof SOP_CLIENTS !== "undefined" }));
    t.check(ok.tabs === 8 && ok.basics, "offline: the app opens from the cache with all tabs and content", ok);
    t.check(!offErr.length, "offline reload has no page errors", offErr);
    const off2 = await context.newPage(); await off2.goto(base + "?utm=1", { waitUntil: "load" });
    t.check(await off2.evaluate(() => document.querySelectorAll(".navtab").length) === 8, "offline: a link with a query string also opens the app");
    const fontsOff = await off.evaluate(() => document.fonts.size >= 0 && getComputedStyle(document.body).fontFamily);
    t.check(/Inter|sans-serif|system/i.test(fontsOff), "offline: the page falls back to a readable font", fontsOff);
    await off.close(); await off2.close();
    state.down = false; await context.setOffline(false);

    /* 404 / 500 while online must not replace the cached app */
    state.status["/index.html"] = 500; state.status["/basics.js"] = 404;
    const bad = await context.newPage(); await bad.goto(base, { waitUntil: "load" });
    const badBody = await bad.evaluate(() => document.body.innerText.slice(0, 40));
    await bad.waitForTimeout(300);
    state.status = {}; state.down = true; await context.setOffline(true);
    const after = await context.newPage(); await after.goto(base, { waitUntil: "load" });
    t.check(await after.evaluate(() => document.querySelectorAll(".navtab").length) === 8 && await after.evaluate(() => typeof SOP_CLIENTS !== "undefined"), "after a 500 page and a 404 script while online, the offline copy is still the good app", badBody);
    // info only, R1-21 owner decision: a 500 while online replaces the cached copy.
    t.info(!/error page/.test(badBody), "while the server errors, the learner does not see a bare error page when a good copy is cached", badBody);
    await after.close(); await bad.close(); state.down = false; await context.setOffline(false);

    /* A6-41: the page changes on the server without a new VER; offline '/' must open the latest page seen */
    state.mark = "FRESHPAGE";
    const fresh = await context.newPage(); await fresh.goto(base, { waitUntil: "load" }); await fresh.waitForTimeout(500);
    state.down = true; await context.setOffline(true);
    const offRoot = await context.newPage(); await offRoot.goto(base, { waitUntil: "load" });
    t.check(await offRoot.evaluate(() => document.documentElement.outerHTML.includes("FRESHPAGE")), "offline '/' opens the latest page seen online, not the install-time copy");
    const offIdx = await context.newPage(); await offIdx.goto(base + "index.html", { waitUntil: "load" });
    t.check(await offIdx.evaluate(() => document.documentElement.outerHTML.includes("FRESHPAGE")), "offline '/index.html' opens the same latest page");
    await fresh.close(); await offRoot.close(); await offIdx.close(); state.down = false; await context.setOffline(false); state.mark = null;

    /* update to a new version */
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    state.ver = "v76"; state.mark = "NEWBUILD";
    const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); return !!r; });
    await page.waitForTimeout(1500);
    const upd = await page.evaluate(async () => ({ keys: await caches.keys(), bar: !document.getElementById("updbar").hidden }));
    t.check(upd.keys.includes("purview-gurukul-v76") && !upd.keys.includes("purview-gurukul-v75"), "an update installs the new cache and removes the old one", upd.keys);
    t.check(upd.bar, "the running page is told an update is ready", upd);
    const newHtml = await page.evaluate(async () => { const c = await caches.open("purview-gurukul-v76"); const r = await c.match("./index.html"); return r ? (await r.text()).includes("NEWBUILD") : null; });
    t.check(newHtml === true, "the new cache holds the new page", newHtml);
    state.down = true; await context.setOffline(true);
    const p3 = await context.newPage(); await p3.goto(base, { waitUntil: "load" });
    t.check(await p3.evaluate(() => document.documentElement.outerHTML.includes("NEWBUILD")), "offline after the update shows the new version");
    state.down = false; await context.setOffline(false);
    t.check(!errors.length, "no page errors on the main page", errors);
  } finally { await browser.close(); srv.close(); }
  t.done();
})().catch(e => { console.log("  FAIL  review-offline crashed  ->  " + e.message); process.exitCode = 1; });
