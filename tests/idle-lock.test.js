/* Shared computers: after 10 minutes with no activity Certification locks and the Dashboard signs out.
   A clock the test can move forward (kept in storage, so it holds across reloads and tabs), the real Apps
   Script code behind a mock (gas-harness), and made-up people and email IDs only. */
"use strict";
const { suite } = require("./helpers");
const C = require("./cert-common");
const http = require("http"), fs = require("fs"), path = require("path");
const t = suite("Idle lock on shared computers");
const MIN = 60000, IDLE_MSG = "Locked after 10 minutes with no activity";
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the page clock: real time plus a shift the test adds to (localStorage "__shift", so a reload and a second tab keep it) */
const CLOCK = `(()=>{const RD=Date,sh=()=>{try{return Number(localStorage.getItem("__shift"))||0;}catch(e){return 0;}};
class D extends RD{constructor(...a){ if(a.length===0) super(RD.now()+sh()); else super(...a);} static now(){return RD.now()+sh();}}
window.Date=D;})();`;
const advance = (p, ms) => p.evaluate(ms => localStorage.setItem("__shift", String((Number(localStorage.getItem("__shift")) || 0) + ms)), ms);
/* reload with the moved clock and last-active time carried by an init script: a localStorage write made just
   before a reload is not always saved yet when the new page reads it, which made the reload checks flaky */
const reloadKeeping = async (a) => {
  const kept = await a.page.evaluate(() => ({ shift: localStorage.getItem("__shift"), last: localStorage.getItem("gk_last_active") }));
  await a.context.addInitScript(k => { try { if (k.shift !== null) localStorage.setItem("__shift", k.shift); if (k.last !== null) localStorage.setItem("gk_last_active", k.last); } catch (e) {} }, kept);
  await a.page.reload({ waitUntil: "load" }); await a.page.waitForTimeout(200);
};
const state = p => p.evaluate(() => ({
  certLocked: !$("#certLock").hidden, certBody: !$("#certBody").hidden, cert: localStorage.getItem("gk_cert_access"), dash: localStorage.getItem("gk_dash_access"),
  dashBody: !$("#dashBody").hidden, gkName: localStorage.getItem("gk_name"), toast: $("#toast").classList.contains("show") ? $("#toast").textContent : ""
}));
const open = o => C.openCert(Object.assign({ initExtra: CLOCK }, o || {}));

(async () => {
  /* ── the 10 minutes and the 30 second check are named constants ── */
  {
    const a = await open({ signedIn: false });
    const k = await a.page.evaluate(() => ({ idle: IDLE_LOCK_MS, every: IDLE_CHECK_MS }));
    t.check(k.idle === 10 * MIN && k.every === 30000, "the idle time is a named constant of 10 minutes, checked every 30 seconds", k);

    /* ── nobody signed in: nothing locks and nothing is cleared ── */
    await a.page.evaluate(() => showPanel("certPanel"));
    await a.page.fill("#clName", "Ravi Kumar");
    await advance(a.page, 30 * MIN);
    const r = await a.page.evaluate(() => ({ locked: idleCheck(), name: $("#clName").value, toast: $("#toast").classList.contains("show") ? $("#toast").textContent : "" }));
    t.check(r.locked === false && r.name === "Ravi Kumar" && r.toast !== IDLE_MSG, "while nobody is signed in, a long break does not lock or clear anything", r);
    t.check(!a.errors.length, "no page errors (nobody signed in)", a.errors);
    await a.browser.close();
  }

  /* ── one tab: a signed-in person walks away ── */
  {
    const a = await open(), p = a.page;
    await C.showCert(p, "rcm");
    const res = await C.takeTest(p, undefined, "all"); await p.waitForTimeout(1500);
    t.check(/100/.test(res.pct || res.big || ""), "setup: the person passes an assessment and has a certificate", res.pct);
    await p.evaluate(() => { fbOpen(); $("#fbMsg").value = "A note about a made-up topic"; $("#fbName").value = "Asha Rao"; $("#fbEmail").value = "asha@example.com";
      FB_FILES.push({ name: "screenshot-1.png", type: "image/png", data: "data:image/png;base64,iVBORw0KGgo=", w: 1, h: 1, bytes: 8 }); fbDrawThumbs(); fbClose(); });
    await advance(p, 9 * MIN);
    let s = await p.evaluate(() => idleCheck());
    t.check(s === false && !(await state(p)).certLocked, "after 9 minutes with no activity Certification is still open");
    await advance(p, 2 * MIN);
    const locked = await p.evaluate(() => idleCheck());
    s = await state(p);
    t.check(locked === true && s.certLocked && !s.certBody && s.cert === null, "after 11 minutes with no activity Certification locks, as with Lock now", s);
    t.check(s.toast === IDLE_MSG, "a short message says why: " + IDLE_MSG, s.toast);
    t.check(s.dash === null && !s.dashBody, "the Dashboard is signed out too", s);
    const left = await p.evaluate(() => ({ text: document.body.innerText, fb: [$("#fbMsg").value, $("#fbName").value, $("#fbEmail").value].join(""), files: FB_FILES.length, thumbs: $("#fbThumbs").children.length,
      inputs: [...document.querySelectorAll("input,textarea")].filter(x => x.type !== "checkbox" && x.type !== "radio" && x.type !== "date" && x.id !== "q" && x.value).map(x => x.id || x.className), sent: $("#clSent").textContent,
      pend: sessionStorage.getItem("gk_cl_pending"), gkName: localStorage.getItem("gk_name") }));
    t.check(!/Asha Rao|asha@example\.com/i.test(left.text) && !left.sent && !left.pend && !left.gkName, "nothing of that person is left on screen: no name, no email ID, no OTP state", { sent: left.sent, pend: left.pend, gkName: left.gkName });
    t.check(!left.fb && !left.files && !left.thumbs, "the feedback draft text, name, email and screenshots are cleared", left);
    t.check(!left.inputs.length, "no form box still holds what was typed", left.inputs);
    const kept = await p.evaluate(() => { const c = certLoad(); const before = window.__printed || 0; certPrint(CERT_BY.rcm, document.querySelector('.certpane[data-k="rcm"]')); return { rcm: !!(c.train.rcm && c.train.rcm.pct === 100), printed: (window.__printed || 0) - before, spec: certSpec(CERT_BY.rcm, document.querySelector('.certpane[data-k="rcm"]')) }; });
    t.check(kept.rcm, "the certificate stays saved on this device", kept);
    t.check(kept.printed === 0 && kept.spec === null, "while locked, the certificate cannot be printed, downloaded or emailed", kept);
    /* the same person signs in again: their certificate comes back */
    a.g.clock.now += 61000;
    await p.evaluate(() => showPanel("certPanel"));
    await C.sendOtp(p, C.EMAIL, "Asha Rao"); await p.fill("#clCode", a.g.codeOf()); await p.click("#clVerify"); await p.waitForTimeout(400);
    await C.showCert(p, "rcm");
    const back = await p.evaluate(() => ({ open: !$("#certBody").hidden, print: !document.querySelector('.certpane[data-k="rcm"] .cprint').hidden }));
    t.check(back.open && back.print, "when that person signs in again, the certificate shows and can be printed again", back);
    const fresh = await p.evaluate(() => idleCheck());
    t.check(fresh === false && !(await state(p)).certLocked, "a new sign-in starts its own 10 minutes (an old last-active time does not lock it at once)");
    t.check(!a.errors.length, "no page errors (one tab)", a.errors);
    await a.browser.close();
  }

  /* ── activity keeps it open ── */
  {
    const a = await open(), p = a.page;
    await C.showCert(p, "rcm"); await p.evaluate(() => idleCheck());
    await advance(p, 6 * MIN); await p.mouse.click(5, 5);
    await advance(p, 6 * MIN); await p.keyboard.press("Shift");
    await advance(p, 6 * MIN); await p.evaluate(() => window.dispatchEvent(new Event("scroll")));
    await advance(p, 6 * MIN); await p.evaluate(() => document.dispatchEvent(new TouchEvent("touchstart", { bubbles: true })));
    await advance(p, 9 * MIN);
    const r = await p.evaluate(() => idleCheck()), s = await state(p);
    t.check(r === false && !s.certLocked && s.cert !== null && s.dash !== null, "a click, a key, a scroll and a touch each keep it open (33 minutes in all, never 10 without activity)", s);
    await advance(p, 2 * MIN);
    t.check(await p.evaluate(() => idleCheck()) === true && (await state(p)).certLocked, "11 minutes after the last activity it locks");
    /* a click after a long break locks first; it does not count as fresh activity */
    t.check(!a.errors.length, "no page errors (activity)", a.errors);
    await a.browser.close();
  }
  {
    const a = await open(), p = a.page;
    await C.showCert(p, "rcm"); await p.evaluate(() => idleCheck());
    await advance(p, 12 * MIN); await p.mouse.click(5, 5); await p.waitForTimeout(100);
    const s = await state(p);
    t.check(s.certLocked && s.cert === null && s.toast === IDLE_MSG, "coming back after 12 minutes (timers asleep), the first click locks instead of keeping it open", s);
    await a.browser.close();
  }

  /* ── after a reload ── */
  {
    const a = await open(), p = a.page;
    await C.showCert(p, "rcm"); await p.evaluate(() => idleCheck());
    await advance(p, 11 * MIN);
    await reloadKeeping(a);
    const s = await state(p);
    t.check(s.certLocked && !s.certBody && s.cert === null && s.dash === null, "a reload after 11 minutes with no activity locks before anything is shown", s);
    t.check(s.toast === IDLE_MSG, "the reload shows the same short message", s.toast);
    t.check(!a.errors.length, "no page errors (reload)", a.errors);
    await a.browser.close();
  }
  {
    const a = await open(), p = a.page;
    await C.showCert(p, "rcm"); await p.evaluate(() => idleCheck());
    await advance(p, 4 * MIN);
    await reloadKeeping(a);
    const s = await state(p);
    t.check(!s.certLocked && s.cert !== null && s.toast !== IDLE_MSG, "a reload after 4 minutes stays open", s);
    await a.browser.close();
  }

  /* ── the Dashboard on its own: signs out, and the 30 second check does it without any call ── */
  {
    const a = await open({ signedIn: false }), p = a.page;
    const dacc = C.dashAccessFor(a.g);
    await p.evaluate(acc => { localStorage.setItem("gk_dash_access", JSON.stringify(acc)); DASH.loaded = false; showPanel("dashPanel"); }, dacc); await p.waitForTimeout(500);
    let s = await state(p);
    t.check(s.dashBody && s.cert === null, "setup: signed in to the Dashboard only", s);
    await p.evaluate(() => { idleCheck(); const o = toast; window.__toasts = []; toast = m => { window.__toasts.push(m); o(m); }; });   // a sign-in this page has no time for yet counts from now; keep every message shown
    await advance(p, 11 * MIN);
    await sleep(31000);   // the page's own check runs every 30 seconds
    s = await state(p);
    const ui = await p.evaluate(() => ({ sign: !$("#dashSign").hidden, who: $("#dashWho").textContent, email: $("#dsEmail").value }));
    t.check(!s.dashBody && s.dash === null && ui.sign && !ui.who && !ui.email, "after 11 minutes with no activity the Dashboard signs out by itself and shows the sign-in", Object.assign(s, ui));
    const msgs = await p.evaluate(() => window.__toasts);
    t.check(msgs.length === 1 && msgs[0] === IDLE_MSG, "the Dashboard sign-out shows the same short message, once", msgs);
    t.check(!a.errors.length, "no page errors (Dashboard)", a.errors);
    await a.browser.close();
  }

  /* ── two tabs (over a local web address, as in the concurrency tests): activity in one keeps both open ── */
  {
    const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/json", ".css": "text/css" };
    const srv = http.createServer((q, r) => { let f = path.join(path.resolve(__dirname, ".."), decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep)) f += "index.html";
      try { const b = fs.readFileSync(f); r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
    await new Promise(r => srv.listen(0, "127.0.0.1", r)); const URL_ = "http://127.0.0.1:" + srv.address().port + "/index.html";
    const a = await open(); const p = a.page; await p.goto(URL_, { waitUntil: "load" }); await p.waitForTimeout(300);
    const q = await a.context.newPage(); q.on("pageerror", e => a.errors.push("tab2: " + e.message)); await q.goto(URL_, { waitUntil: "load" }); await q.waitForTimeout(300);
    await C.showCert(p, "rcm"); await C.showCert(q, "rcm"); await p.evaluate(() => idleCheck()); await q.evaluate(() => idleCheck());
    await advance(p, 8 * MIN); await sleep(300); await q.keyboard.press("Shift"); await sleep(500);
    await advance(p, 8 * MIN); await sleep(300);
    const r1 = await p.evaluate(() => idleCheck());
    t.check(r1 === false && !(await state(p)).certLocked, "activity in another tab keeps this tab open (16 minutes here, 8 since the other tab was used)");
    await advance(p, 11 * MIN); await sleep(300);
    const r2 = await p.evaluate(() => idleCheck()); await sleep(500);
    const r3 = await q.evaluate(() => idleCheck()), sq = await state(q);
    t.check(r2 === true && r3 === true && sq.certLocked && !sq.certBody && sq.toast === IDLE_MSG, "when one tab locks after 11 minutes, the other tab locks too and clears its screen", sq);
    t.check(!a.errors.length, "no page errors (two tabs)", a.errors);
    await a.browser.close(); srv.close();
  }
  /* ── two tabs: Lock now or Sign out in one tab clears the other tab too (not only after 10 minutes) ── */
  {
    const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/json", ".css": "text/css" };
    const srv = http.createServer((q, r) => { let f = path.join(path.resolve(__dirname, ".."), decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep)) f += "index.html";
      try { const b = fs.readFileSync(f); r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
    await new Promise(r => srv.listen(0, "127.0.0.1", r)); const URL_ = "http://127.0.0.1:" + srv.address().port + "/index.html";
    /* (a) the Dashboard only, in both tabs: Sign out in one */
    {
      const a = await open({ signedIn: false }); const p = a.page; await p.goto(URL_, { waitUntil: "load" }); await p.waitForTimeout(300);
      const dacc = C.dashAccessFor(a.g);
      await p.evaluate(acc => localStorage.setItem("gk_dash_access", JSON.stringify(acc)), dacc);
      const q = await a.context.newPage(); q.on("pageerror", e => a.errors.push("tab2: " + e.message)); await q.goto(URL_, { waitUntil: "load" }); await q.waitForTimeout(300);
      for (const x of [p, q]) { await x.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); idleCheck(); }); await x.waitForTimeout(500); }
      t.check((await state(q)).dashBody && /@example\.com/.test(await q.evaluate(() => $("#dashWho").textContent)), "setup: two tabs show the Dashboard");
      await p.click("#dashSignOut"); await sleep(200);
      const r = await q.evaluate(() => idleCheck()), s = await state(q), who = await q.evaluate(() => $("#dashWho").textContent);
      t.check(r === true && !s.dashBody && !who && s.toast !== IDLE_MSG, "Sign out in one tab clears the Dashboard in the other tab at its next check, without the idle message", Object.assign(s, { who }));
      await advance(p, 30 * MIN);
      t.check(await q.evaluate(() => idleCheck()) === false && !(await state(q)).dashBody, "after that the other tab stays signed out");
      t.check(!a.errors.length, "no page errors (Sign out in another tab)", a.errors);
      await a.browser.close();
    }
    /* (b) Certification only, with a feedback draft in the other tab: Lock now in one */
    {
      const a = await open({ dash: false }); const p = a.page; await p.goto(URL_, { waitUntil: "load" }); await p.waitForTimeout(300);
      const q = await a.context.newPage(); q.on("pageerror", e => a.errors.push("tab2: " + e.message)); await q.goto(URL_, { waitUntil: "load" }); await q.waitForTimeout(300);
      await C.showCert(p, "rcm"); await C.showCert(q, "rcm"); await p.evaluate(() => idleCheck()); await q.evaluate(() => idleCheck());
      await q.evaluate(() => { fbOpen(); $("#fbMsg").value = "draft by Asha"; $("#fbName").value = "Asha Rao"; fbClose(); });
      await p.click("#certLockNow"); await sleep(200);
      const r = await q.evaluate(() => idleCheck()), s = await state(q), fb = await q.evaluate(() => $("#fbMsg").value + $("#fbName").value);
      t.check(r === true && s.certLocked && !s.certBody && !fb, "Lock now in one tab locks Certification in the other tab and clears its feedback draft", Object.assign(s, { fb }));
      /* the tab where Lock now was pressed: the next person's typing is not cleared by the check */
      await p.fill("#clName", "Ravi Kumar");
      t.check(await p.evaluate(() => idleCheck()) === false && await p.inputValue("#clName") === "Ravi Kumar", "in the tab where Lock now was pressed, the next person's typing stays");
      t.check(!a.errors.length, "no page errors (Lock now in another tab)", a.errors);
      await a.browser.close();
    }
    srv.close();
  }
  /* ── a supervisor signed in to the Dashboard on the team member's computer (to add QA scores): Lock now in
     Certification signs the supervisor out too, and so does Get a new OTP ── */
  {
    const a = await open(); const p = a.page;
    await C.showCert(p, "rcm");
    t.check(await p.evaluate(() => !!localStorage.getItem("gk_dash_access") && !!dashToken()), "setup: a supervisor's Dashboard sign-in is on this computer");
    await p.click("#certLockNow"); await sleep(200);
    const s = await state(p), tok = await p.evaluate(() => dashToken());
    t.check(s.certLocked && !s.cert && !s.dash && !tok, "Lock now in Certification also removes the supervisor's Dashboard sign-in (gk_dash_access)", Object.assign(s, { tok }));
    t.check(/supervisor is signed out/.test(s.toast), "and says the supervisor is signed out", s.toast);
    await p.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await p.waitForTimeout(300);
    t.check(!(await state(p)).dashBody, "after Lock now the Dashboard does not open");
    t.check(!a.errors.length, "no page errors (Lock now with a supervisor signed in)", a.errors);
    await a.browser.close();
  }
  {
    const a = await open(); const p = a.page;
    await C.showCert(p, "rcm");
    await p.evaluate(() => certNewOtp()); await sleep(200);
    const s = await state(p);
    t.check(!s.cert && !s.dash, "Get a new OTP also removes the supervisor's Dashboard sign-in", s);
    t.check(!a.errors.length, "no page errors (Get a new OTP with a supervisor signed in)", a.errors);
    await a.browser.close();
  }
  {
    const a = await open({ dash: false }); const p = a.page;
    await C.showCert(p, "rcm"); await p.click("#certLockNow"); await sleep(200);
    const s = await state(p);
    t.check(s.certLocked && s.toast === "Certification is locked on this device", "with no supervisor signed in, Lock now says only that Certification is locked", s.toast);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  crashed: " + (e && e.stack || e)); process.exitCode = 1; });
