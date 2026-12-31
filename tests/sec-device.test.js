/* Version 90, page side, in Chromium against the real Apps Script code (mocked Google services):
   - "Remove my Gurukul data from this device": shown locked and open, asks first, removes every gk_ key from both
     stores, tells the script to end both sign-ins, and the page comes back locked.
   - Sign out, Lock now and the idle lock tell the script (action sign-out), which refuses that sign-in from then on.
     With the script that is live today (it does not know the action), or one that never answers, the page still
     signs out on this device at once.
   - The check code the script gives when it records a pass is printed on the certificate; a certificate without a
     code prints as before.
   Made-up data only. */
"use strict";
const { suite, openApp, tab } = require("./helpers");
const C = require("./cert-common");
const { png } = require("./gas-harness");
const t = suite("Version 90: this device, sign out and the check code");
const WIPE_ASK = "Remove all Gurukul data from this device? This removes certificates, signature pictures, joining assessment results, reading progress and sign-ins kept in this browser. Print or download your certificates first. This cannot be undone.";
const gkKeys = page => page.evaluate(() => { const k = st => Object.keys(st).filter(x => x.indexOf("gk_") === 0); return { local: k(localStorage), session: k(sessionStorage) }; });
const outs = a => a.calls.filter(c => c.action === "sign-out");

/* a device that holds everything: both sign-ins, a certificate with signature pictures, joining results, reading progress.
   Seeded once per browser tab (not again after a reload), so a removal can be seen to last. The mark is window.name:
   at a reload Chromium sometimes runs this start script before sessionStorage is filled in */
async function full(over) {
  const S = C.server(over), acc = C.accessFor(S.g, C.EMAIL, 0, "Test Candidate"), dacc = C.dashAccessFor(S.g), now = Date.now(), pic = "data:image/png;base64," + png(64);
  const seed = {
    gk_cert_access: JSON.stringify(acc), gk_dash_access: JSON.stringify(dacc), gk_name: "Test Candidate", gk_last_active: String(now),
    gk_cert: JSON.stringify({ v: 2, name: "Test Candidate", train: { rcm: { name: "Test Candidate", date: "1 December 2026", started: "1 December 2026", score: 36, n: 40, pct: 90, id: "R-TEST-0001", trainer: "Test Trainer", manager: "Test Manager", tsign: pic, msign: pic } }, last: {}, qa: {} }),
    gk_join_last: JSON.stringify({ ver: 1, paper: "exp1-first", name: "Test Candidate", score: 20, n: 20, missed: [], startedAt: now - 600000, at: now - 300000 }),
    gk_join_log: JSON.stringify({ ver: 1, list: [{ paper: "exp1-first", name: "Test Candidate", score: 20, n: 20, at: now - 300000 }] }),
    gk_basics_read: "[1,2]", gk_sop_read: "{}", gk_spec_read: "{}", gk_bra_read: "{}", gk_cl_pending: JSON.stringify({ email: "asha@example.com", name: "Test Candidate" })
  };
  /* any removal of a key that is not Gurukul's is reported on the console, also after a reload */
  const init = new Function(`try{ const SP=Storage.prototype, rm=SP.removeItem, cl=SP.clear; SP.removeItem=function(k){ if(String(k).indexOf("gk_")!==0) console.log("FOREIGN "+k); return rm.call(this,k); }; SP.clear=function(){ console.log("FOREIGN clear"); return cl.call(this); }; }catch(e){}
    try{ if(location.protocol!=="about:"&&window.name!=="t_seeded"){ window.name="t_seeded"; sessionStorage.setItem("gk_cert_run_tab","t1"); sessionStorage.setItem("other_app","stays"); localStorage.setItem("other_app","stays");
    ${Object.keys(seed).map(k => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(seed[k])});`).join("")} } }catch(e){}`);
  const a = await openApp({ script: S.handler, init });
  a.foreign = []; a.page.on("console", m => { if (/^FOREIGN /.test(m.text())) a.foreign.push(m.text()); });
  a.g = S.g; a.acc = acc; a.dacc = dacc; a.page.setDefaultTimeout(6000);
  return a;
}

(async () => {
  /* ── the control, locked ── */
  {
    const a = await openApp(), p = a.page;
    await tab(p, "certPanel");
    const v = await p.evaluate(() => { const r = $("#gkWipeRow"), b = $("#gkWipe"); return { vis: !!r && r.getClientRects().length > 0, text: r.textContent, btn: b.textContent, locked: !$("#certLock").hidden, n: $$("#gkWipe").length, old: /clear the browser data/.test($("#certPanel").textContent) }; });
    t.check(v.vis && v.locked && v.n === 1 && v.btn === "Remove my Gurukul data from this device" && v.text === "On a shared computer, use this when you finish: Remove my Gurukul data from this device", "locked: the Certification tab shows the control, with one line about shared computers", v);
    t.check(!v.old, "the old line that told people to clear the browser data is gone");
    let asked = ""; p.once("dialog", d => { asked = d.message(); d.accept(); });
    await p.evaluate(() => { localStorage.setItem("gk_basics_read", "[1]"); });
    await Promise.all([p.waitForEvent("load"), p.click("#gkWipe")]); await p.waitForTimeout(300);
    const k = await gkKeys(p);
    t.check(asked === WIPE_ASK && !k.local.length && !k.session.length && a.calls.length === 0 && !a.errors.length, "a visitor with no sign-in: it asks, removes the data, makes no call to the script, and the page loads again with no error", [asked === WIPE_ASK, k, a.calls.length, a.errors]);
    await a.browser.close();
  }

  /* ── the control, open: Cancel, then OK ── */
  {
    const a = await full(), p = a.page;
    await tab(p, "certPanel");
    const before = await gkKeys(p);
    t.check(await p.evaluate(() => !$("#certBody").hidden && $("#certLock").hidden && $("#gkWipeRow").getClientRects().length > 0) && before.local.length >= 11 && before.session.length >= 1, "open: the control shows under the certificates too", before);
    p.once("dialog", d => d.dismiss()); await p.click("#gkWipe"); await p.waitForTimeout(300);
    const kept = await gkKeys(p);
    t.check(kept.local.length === before.local.length && kept.session.length === before.session.length && !outs(a).length && await p.evaluate(() => !$("#certBody").hidden), "Cancel changes nothing and tells the script nothing", kept);
    p.once("dialog", d => d.accept());
    const loaded = p.waitForEvent("load");
    await p.click("#gkWipe"); await p.waitForTimeout(150);
    const mid = await gkKeys(p), midOther = await p.evaluate(() => localStorage.getItem("other_app") + sessionStorage.getItem("other_app")), toast = await p.textContent("#toast");
    await loaded;
    const so = outs(a).map(c => c.token);   // read right at the load: the calls were made before it
    await p.waitForTimeout(300); await tab(p, "certPanel");
    const after = await gkKeys(p), st = await p.evaluate(() => ({ locked: !$("#certLock").hidden && $("#certBody").hidden, name: $("#certName").value, last: !!$("#joinLast"), other: localStorage.getItem("other_app"), cert: localStorage.getItem("gk_cert") }));
    t.check(!mid.local.length && !mid.session.length && /Gurukul data was removed from this device/.test(toast), "OK removes every gk_ key from both stores at once, and says so", [mid, toast]);
    t.check(so.length === 2 && so.includes(a.acc.token) && so.includes(a.dacc.token), "before the page loads again the script is told to end both sign-ins", so.length);
    t.check(a.g.post({ action: "dash-get", token: a.dacc.token }).error === "no-access" && a.g.post({ action: "cert-log", token: a.acc.token, k: "rcm", name: "Test Candidate", pct: 90 }).error === "no-access", "the script refuses both sign-ins from then on");
    t.check(!after.local.length && !after.session.length && st.locked && st.name === "" && !st.last && st.cert === null && midOther === "staysstays" && st.other === "stays" && !a.foreign.length, "the page comes back locked, with no certificate, no joining result and no sign-in; keys of other apps are left alone", [after, st, midOther, a.foreign]);   // the other app's sessionStorage key is read before the reload: under load Chromium sometimes comes back from a reload with an empty sessionStorage, though nothing removed it
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(200);
    t.check(await p.isVisible("#dashLock") && !a.errors.length, "the Dashboard is signed out too, and there is no page error", a.errors);
    await a.browser.close();
  }

  /* ── Sign out, Lock now and the idle lock tell the script ── */
  {
    const a = await full(), p = a.page;
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    await p.click("#dashSignOut"); await p.waitForTimeout(300);
    let so = outs(a);
    t.check(so.length === 1 && so[0].token === a.dacc.token && Object.keys(so[0]).sort().join() === "action,token", "Sign out sends one sign-out call, with the Dashboard sign-in only", so.length);
    t.check(a.g.post({ action: "dash-get", token: a.dacc.token }).error === "no-access" && a.g.exp.tokenInfo_({ token: a.acc.token }) !== null && await p.evaluate(() => !!certAccess()), "the script refuses the Dashboard sign-in; the assessment approval is left alone, as before");
    await tab(p, "certPanel"); await p.click("#certLockNow"); await p.waitForTimeout(300);
    so = outs(a);
    t.check(so.length === 2 && so[1].token === a.acc.token && a.g.exp.tokenInfo_({ token: a.acc.token }) === null, "Lock now ends the assessment approval at the script too", so.length);
    await a.browser.close();
  }
  {
    const a = await full(), p = a.page;
    await tab(p, "certPanel"); await p.click("#certLockNow"); await p.waitForTimeout(300);
    const so = outs(a).map(c => c.token);
    t.check(so.length === 2 && so.includes(a.acc.token) && so.includes(a.dacc.token) && await p.evaluate(() => !certAccess() && !dashAccess()), "Lock now with a supervisor signed in too sends both sign-ins", so.length);
    await a.browser.close();
  }
  {
    const a = await full(), p = a.page;
    const locked = await p.evaluate(() => { localStorage.setItem("gk_last_active", String(Date.now() - 11 * 60000)); IDLE_MEM = 0; return idleCheck(); });
    await p.waitForTimeout(300);
    t.check(locked === true && outs(a).length === 2 && a.g.exp.tokenInfo_({ token: a.dacc.token }) === null, "the idle lock (10 minutes with no activity) tells the script too", [locked, outs(a).length]);
    const n = outs(a).length;
    await p.evaluate(() => { idleCheck(); certLockNow(true); dashSignOut(true); }); await p.waitForTimeout(200);
    t.check(outs(a).length === n && !a.errors.length, "nobody signed in: no further call", outs(a).length);
    await a.browser.close();
  }

  {
    /* Get a new OTP drops the sign-ins on the device, so it tells the script as well */
    const a = await full(), p = a.page;
    await tab(p, "certPanel"); await p.evaluate(() => certNewOtp()); await p.waitForTimeout(300);
    const so = outs(a).map(c => c.token);
    t.check(so.length === 2 && so.includes(a.acc.token) && so.includes(a.dacc.token) && a.g.exp.tokenInfo_({ token: a.acc.token }) === null && a.g.exp.tokenInfo_({ token: a.dacc.token }) === null && await p.evaluate(() => !certAccess() && !dashAccess()) && !a.errors.length, "Get a new OTP ends both sign-ins at the script too", so.length);
    await a.browser.close();
  }
  {
    /* the script is busy at that moment (it answers send failed): the page asks once more */
    let n = 0;
    const a = await full(b => (b.action === "sign-out" && ++n === 1 ? { ok: false, error: "send failed" } : undefined)), p = a.page;
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    await p.click("#dashSignOut"); await p.waitForTimeout(400);
    const first = outs(a).length, still = a.g.exp.tokenInfo_({ token: a.dacc.token }) !== null;
    await p.waitForTimeout(1800);
    t.check(first === 1 && still && outs(a).length === 2 && a.g.exp.tokenInfo_({ token: a.dacc.token }) === null && !a.errors.length, "a busy script (send failed) is asked once more after a short wait, and then refuses the sign-in", [first, still, outs(a).length]);
    await p.waitForTimeout(1800);
    t.check(outs(a).length === 2, "...and only once more");
    await a.browser.close();
  }

  {
    /* Lock now pressed while a just-issued certificate is still being made into a PDF: the email goes first, then the sign-out */
    const a = await C.openCert({ trainee: "Test Candidate", dash: false }), p = a.page;
    await C.showCert(p, "rcm");
    await p.evaluate(() => { const real = certCanvas; certCanvas = async function () { await new Promise(r => setTimeout(r, 900)); return real.apply(this, arguments); }; });
    await C.takeTest(p, "Test Candidate", "all"); await p.waitForTimeout(450);
    await p.click("#certLockNow"); await p.waitForTimeout(2500);
    const order = a.calls.map(c => c.action).filter(x => x === "cert-mail" || x === "sign-out");
    t.check(order.join() === "cert-mail,sign-out" && a.g.sent.some(m => /^Gurukul certificate: Test Candidate/.test(m.subject)) && await p.evaluate(() => !certAccess()) && !a.errors.length, "Lock now during the certificate email: the email still goes out, and the sign-out reaches the script after it", order);
    await a.browser.close();
  }

  /* ── the script that is live today, and a script that never answers ── */
  for (const how of ["bad-action", "empty", "never"]) {
    const a = await full(b => (b.action === "sign-out" ? (how === "never" ? new Promise(() => {}) : { ok: false, error: how }) : undefined)), p = a.page;
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    await p.click("#dashSignOut");
    const d = await p.evaluate(() => ({ dash: localStorage.getItem("gk_dash_access"), lock: !$("#dashLock").hidden }));
    await tab(p, "certPanel"); await p.click("#certLockNow");
    const c = await p.evaluate(() => ({ cert: localStorage.getItem("gk_cert_access"), lock: !$("#certLock").hidden, toast: $("#toast").textContent }));
    await p.waitForTimeout(300);
    t.check(d.dash === null && d.lock && c.cert === null && c.lock && /Certification is locked/.test(c.toast) && outs(a).length === 2 && !a.errors.length, "the script answers " + (how === "never" ? "nothing at all" : how) + " to sign-out: Sign out and Lock now still work on this device at once, with no page error", [d, c, a.errors]);
    if (how === "never") {
      await p.evaluate(() => { localStorage.setItem("gk_basics_read", "[1]"); });
      const a2 = await full(b => (b.action === "sign-out" ? new Promise(() => {}) : undefined)), q = a2.page;
      await tab(q, "certPanel"); q.once("dialog", x => x.accept());
      const t0 = Date.now(); await Promise.all([q.waitForEvent("load", { timeout: 9000 }), q.click("#gkWipe")]); await q.waitForTimeout(200);
      const k = await gkKeys(q);
      t.check(Date.now() - t0 < 8000 && !k.local.length && !k.session.length, "Remove my Gurukul data does not wait for a script that never answers", [Date.now() - t0, k]);
      await a2.browser.close();
    }
    await a.browser.close();
  }

  /* ── the check code on the certificate ── */
  {
    const a = await C.openCert({ trainee: "Test Candidate" }), p = a.page;
    await C.showCert(p, "rcm");
    await C.takeTest(p, "Test Candidate", "all"); await p.waitForTimeout(600);
    const log = a.calls.filter(c => c.action === "cert-log").pop(), rec = await p.evaluate(() => JSON.parse(localStorage.getItem("gk_cert")).train.rcm);
    const today = await p.evaluate(() => localDay());
    t.check(log && log.day === today && /^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(rec.code || "") && /^\d{4}-\d{2}-\d{2}$/.test(rec.day || ""), "a pass recorded by the script: the page sends its day and keeps the check code and its day with the certificate", [log && log.day, rec.code, rec.day]);
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    const line = await p.evaluate(() => document.querySelector("#printSheet .certid").textContent);
    t.check(line === "Certificate no. " + rec.id + " · Check code " + rec.code + " (" + rec.day + ")", "the certificate prints the check code and its date after the certificate number", line);
    const sup = a.g.loginSelf(C.OTHER).token;
    const chk = pct => a.g.post({ action: "cert-check", token: sup, name: rec.name, k: "rcm", pct: pct, day: rec.day, code: rec.code });
    t.check(chk(rec.pct).genuine === true && chk(rec.pct - 1).genuine === false, "the printed name, score, date and code check as genuine at the script; a changed score does not", [chk(rec.pct), rec.pct]);
    /* a certificate made up in the browser, with a made-up code: it prints, but the script does not know it */
    await p.evaluate(() => { const c = certLoad(); c.train.rcm.code = "AAAAA-BBBBB"; certSave(c); });
    t.check(a.g.post({ action: "cert-check", token: sup, name: rec.name, k: "rcm", pct: rec.pct, day: rec.day, code: "AAAAA-BBBBB" }).genuine === false, "a code made up in the browser is not genuine");
    /* odd stored values are never printed */
    await p.evaluate(() => { const c = certLoad(); c.train.rcm.code = '<img src=x onerror="window.__x=1">'; c.train.rcm.day = "<b>"; certSave(c); });
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    t.check(await p.evaluate(() => document.querySelector("#printSheet .certid").textContent) === "Certificate no. " + rec.id && !(await p.evaluate(() => window.__x)), "a stored code of the wrong shape is not printed");
    t.check(!a.errors.length, "check code: no page errors", a.errors);
    await a.browser.close();
  }
  /* the script that is live today gives no code: the certificate is issued and prints as before */
  {
    const a = await C.openCert({ trainee: "Test Candidate", over: (b, g) => { if (b.action === "cert-log") { const r = g.post(b); delete r.code; delete r.day; return r; } } }), p = a.page;
    await C.showCert(p, "rcm");
    await C.takeTest(p, "Test Candidate", "all"); await p.waitForTimeout(600);
    const rec = await p.evaluate(() => JSON.parse(localStorage.getItem("gk_cert")).train.rcm);
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    const line = await p.evaluate(() => document.querySelector("#printSheet .certid").textContent);
    t.check(rec && rec.id && !("code" in rec) && line === "Certificate no. " + rec.id && !a.errors.length, "old script (no code in the reply): the certificate is issued and prints exactly as before", [line, a.errors]);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  sec-device test crashed  ->  " + e.stack); process.exitCode = 1; });
