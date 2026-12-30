/* The page policy (Content-Security-Policy): only the page's own scripts run.
   The hashes are worked out again here. If this file fails, run: node tools/csp-hash.js
   A release with a wrong hash would show every user a blank page. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite, openApp, tab, serveApp } = require("./helpers");
const { hashes, refresh } = require("../tools/csp-hash.js");
const t = suite("Page policy: script hashes");

(async () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html) || [])[1] || "";
  const src = ((/script-src ([^;]*)/.exec(csp) || [])[1] || "").split(" "), want = hashes(html);
  t.check(want.length === 2 && src.join(" ") === ["'self'"].concat(want).join(" "), "the policy lists the right hash of each inline script (if not, run: node tools/csp-hash.js)", { src, want });
  t.check(!src.some(x => /unsafe/.test(x)), "no 'unsafe-inline' for scripts", src);
  t.check((html.match(/<script\b[^>]*>/g) || []).every(x => x === "<script>" || /^<script src="[a-z0-9-]+\.js">$/.test(x)), "every script tag is a plain inline script or a file of this app");
  t.check(refresh(html) === html && refresh(html.replace('"use strict";', '"use strict"; ')) !== html, "the helper changes nothing when the hashes are right, and new code gives a new hash");
  t.check(hashes(html.replace(/\n/g, "\r\n")).join() === want.join(), "Windows line ends give the same hash");
  const files = fs.readdirSync(ROOT).filter(f => /\.(js|html)$/.test(f));
  const inline = files.filter(f => /<[a-z][^>]*\son[a-z]+\s*=|setAttribute\(\s*["']on|javascript:|\beval\(|new Function|document\.write/.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
  t.check(!inline.length, "no file has an inline handler, a javascript: link or eval", inline);

  /* the app over http: every tab, a quiz, printing, the pop-ups, and nothing is refused */
  const srv = await serveApp();
  const watch = () => { window.__bad = []; document.addEventListener("securitypolicyviolation", e => window.__bad.push(e.violatedDirective + " " + e.blockedURI)); };
  const a = await openApp({ url: srv.url, init: watch, script: () => ({ ok: false }) }), p = a.page;
  t.check(await p.evaluate(() => getComputedStyle(document.documentElement).display !== "none" && !document.getElementById("noFrame") && document.querySelectorAll(".navtab").length > 5), "the page is shown and its scripts ran");
  for (const x of ["askPanel", "basicsPanel", "browsePanel", "sopPanel", "specPanel", "braPanel", "certPanel", "dashPanel", "quizPanel"]) await tab(p, x);
  await p.evaluate(() => { document.querySelector("#q").value = "what is a deductible"; ask(); startCalls(); $("#fbOpen").click(); });
  t.check(await p.isVisible("#fbWrap"), "the feedback pop-up opens");
  await p.evaluate(() => { fbClose(); printHTML("<p>Test sheet</p>"); }); await p.waitForTimeout(150);
  t.check(await p.evaluate(() => window.__printed === 1 && $("#printSheet").textContent === "Test sheet"), "printing works");
  t.check(!(await p.evaluate(() => window.__bad.length)) && !a.errors.length, "the policy refused nothing the app needs", [await p.evaluate(() => window.__bad), a.errors]);
  t.check(await p.evaluate(() => !$("#pvImg").hidden && $("#pvFallback").hidden), "the logo picture is shown");

  /* planted code does not run */
  await p.evaluate(() => { const d = document.createElement("div"); d.innerHTML = '<img src="nope.png" onerror="window.__x=1">'; document.body.appendChild(d); const s = document.createElement("script"); s.textContent = "window.__y=1"; document.body.appendChild(s); });
  await p.waitForTimeout(300);
  t.check(await p.evaluate(() => !window.__x && !window.__y && window.__bad.length === 2), "a planted handler and a planted inline script are refused", await p.evaluate(() => window.__bad));
  await a.browser.close();

  /* a planted unfinished assessment: Resume shows it, its code does not run */
  const b = await openApp({ url: srv.url, script: () => ({ ok: false }), init: () => {
    const until = Date.now() + 3600000;
    localStorage.setItem("gk_last_active", String(Date.now()));
    localStorage.setItem("gk_cert_access", JSON.stringify({ email: "sup@example.com", name: "Test Lead", trainee: "Asha Rao", manager: "Test Manager", token: "t.1", until, once: true, used: true }));
    localStorage.setItem("gk_cert_run", JSON.stringify({ id: "r1", k: "rcm", token: "t.1", name: "Asha Rao", started: "", by: null, picks: [], qs: [{ q: "Planted <b>question</b>", pre: '<img src="nope.png" onerror="window.__x=1"><meta http-equiv="refresh" content="0;url=/purview-logo.png"><IFRAME srcdoc="x"></IFRAME><a href="/x">y</a>', options: ["a", "b", "c", "d"], correct: 0, ex: "", cat: "x" }] }));
  } });
  await tab(b.page, "certPanel"); await b.page.evaluate(() => certResume()); await b.page.waitForTimeout(400);
  t.check(await b.page.evaluate(() => document.body.innerText.includes("Planted question") && !window.__x), "a planted saved assessment is drawn but its code does not run");
  t.check(await b.page.evaluate(() => { const c = document.querySelector("#certPanes"); return !c.querySelector("meta,iframe,a[href='/x']") && c.textContent.includes("<meta") && !/purview-logo/.test(location.href); }), "and it cannot open a frame or send the person to another page");
  t.check(await b.page.evaluate(() => { const f = document.createElement("iframe"); f.src = "index.html"; document.body.appendChild(f); return new Promise(r => { document.addEventListener("securitypolicyviolation", e => r(e.violatedDirective === "frame-src")); setTimeout(() => r(false), 1500); }); }), "the policy allows no frame at all");
  /* honest: a saved attempt of every assessment comes back unchanged */
  const back = await b.page.evaluate(() => { const bad = []; let n = 0; Object.keys(CERT_BY).forEach(k => { if (!CERT_BY[k].build) return; const qs = CERT_BY[k].build(); if (!Array.isArray(qs) || !qs.length) return; n++; const s = JSON.stringify(qs); localStorage.setItem("gk_cert_run", JSON.stringify({ id: "r2", k, token: "t.1", name: "Asha Rao", picks: [], qs })); const r = certRunGet(); if (!r || JSON.stringify(r.qs) !== s) bad.push(k); }); localStorage.removeItem("gk_cert_run"); return { n, bad }; });
  t.check(back.n > 5 && !back.bad.length, "honest: the saved questions of every assessment come back unchanged", back);
  await b.browser.close();

  /* the logo file is missing: the drawn logo is shown, as before */
  const { chromium } = require("playwright"), br = await chromium.launch(), cx = await br.newContext({ serviceWorkers: "block" });
  await cx.route(/purview-logo\.png/, r => r.abort()); await cx.route(/fonts\./, r => r.abort());
  const q = await cx.newPage(); await q.goto(srv.url); await q.waitForTimeout(300);
  t.check(await q.isHidden("#pvImg") && await q.isVisible("#pvFallback"), "when the logo picture cannot load, the drawn logo is shown");
  await br.close(); await srv.close();
  t.done();
})().catch(e => { console.log("  FAIL  csp test crashed  ->  " + e.stack); process.exit(1); });
