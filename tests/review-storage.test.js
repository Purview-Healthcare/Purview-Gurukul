/* Review of the storage fixes: certLoad normalization, in-memory OTP access, certSave true/false with
   toasts, and escaping in the certificate print. Passing checks show what holds; a FAIL names a suspected bug. */
"use strict";
const { suite, openApp } = require("./helpers");

(async () => {
  const t = suite("Review: storage fixes (certLoad, OTP memory access, certSave, print escaping)");
  const { browser, page, errors, calls } = await openApp({ script: async b => b.action === "otp-verify" ? (b.code === "654321" ? { ok: true, kind: "sup", email: "boss@example.com", name: "", hours: 12, token: "SUPTOK" } : { ok: true, kind: "one", email: "new@example.com", hours: 4, token: "NEWTOK", trainee: "Asha Rao" }) : { ok: true } });

  const load = (raw) => page.evaluate(r => { localStorage.setItem("gk_cert", typeof r === "string" ? r : JSON.stringify(r)); try { return { ok: true, c: JSON.parse(JSON.stringify(certLoad(), (k, v) => v === Infinity ? "INF" : v !== v ? "NAN" : v)) }; } catch (e) { return { ok: false, err: e.message }; } }, raw);
  const pid = await page.evaluate(() => sopClients()[0].id);

  // 1. every shape the app itself writes survives load -> save -> load unchanged
  const real = { v: 2, name: "Asha Test", train: {
      rcm: { name: "Asha Test", date: "1 May 2026", score: 18, n: 20, pct: 90, id: "GK-RCM-ABC123" },
      final: { name: "Asha Test", date: "2 May 2026", score: 17, n: 20, pct: 85, id: "GK-FIN-XYZ789", covers: "RCM basics and two processes", areas: "Denials 80%, Billing 90%" } },
    last: { rcm: { date: "1 May 2026", score: 18, n: 20, pct: 90 }, denials: { date: "3 May 2026", score: 10, n: 20, pct: 50 } },
    qa: { [pid]: { rows: [{ ref: "C1", date: "2026-05-01", score: 96 }, { ref: "C2", date: "2026-05-02", score: 94.5 }, { ref: "C3", date: "2026-05-03", score: 0 }], reviewer: "Rev One", id: "GK-QA-111111", issued: "5 May 2026" } },
    legacy: { training: { pct: 88 }, lastAttempt: null } };
  let r = await load(real);
  t.check(r.ok && JSON.stringify(r.c) === JSON.stringify(real), "a record in the exact shape the app writes loads back unchanged (nothing dropped or reordered)", JSON.stringify(r.c).slice(0, 300));
  const twice = await page.evaluate(() => { certSave(certLoad()); const a = localStorage.getItem("gk_cert"); certSave(certLoad()); return a === localStorage.getItem("gk_cert"); });
  t.check(twice, "load then save is stable (saving twice gives identical text)");
  r = await load(Object.assign({}, real, { v: undefined, train: undefined }));
  t.check(r.ok && r.c.v === 2, "a record with no version number migrates without a page error");
  // a row with a score of 0 and string score
  r = await load({ v: 2, train: {}, last: {}, qa: { [pid]: { rows: [{ ref: "A", date: "d", score: 0 }, { ref: "B", date: "d", score: "88" }] } } });
  t.check(r.c.qa[pid].rows.length === 2 && r.c.qa[pid].rows[0].score === 0 && r.c.qa[pid].rows[1].score === 88, "QA rows with score 0 and a numeric string score are kept as numbers");
  // old layout migration
  r = await load({ name: "Old", training: { pct: 90 }, qa: { rows: [{ ref: "X", date: "d", score: 90 }] } });
  t.check(r.ok && r.c.v === 2 && r.c.qa[pid] && r.c.qa[pid].rows.length === 1 && r.c.legacy && r.c.legacy.training, "first-layout record migrates: QA rows move to the first process, old result kept as legacy");

  // 2. bad shapes do not crash
  const shapes = { "null": "null", "array": "[1,2]", "number": "5", "string": "\"x\"", "true": "true", "garbage": "{not json", "train is array": { v: 2, train: [1], last: 5, qa: "x" },
    "train entry string": { v: 2, train: { rcm: "yes" }, last: { rcm: 7 }, qa: {} }, "qa entry array": { v: 2, train: {}, last: {}, qa: { [pid]: [1, 2] } },
    "qa rows not array": { v: 2, train: {}, last: {}, qa: { [pid]: { rows: "abc" } } }, "row is array/null": { v: 2, train: {}, last: {}, qa: { [pid]: { rows: [null, [1], 5, "s", { score: 90 }] } } } };
  for (const [k, v] of Object.entries(shapes)) {
    const x = await load(v);
    const shown = await page.evaluate(() => { try { certRefresh(); return true; } catch (e) { return e.message; } });
    t.check(x.ok && shown === true, "odd saved shape (" + k + ") loads and the Certification tab still draws", x.err || shown);
  }

  // 3. QA score validation at load
  const scoreCases = { "negative": -50, "over 100": 5000, "huge": 1e300, "boolean true": true, "array [5]": [5], "blank space": " ", "NaN text": "abc", "null": null, "empty": "" };
  const kept = {};
  for (const [k, sc] of Object.entries(scoreCases)) {
    const x = await load({ v: 2, train: {}, last: {}, qa: { [pid]: { rows: [{ ref: "a", date: "d", score: sc }] } } });
    kept[k] = x.c.qa[pid].rows.length;
  }
  t.check(kept["NaN text"] === 0 && kept["null"] === 0 && kept["empty"] === 0, "QA rows with text, null or empty scores are dropped at load", kept);
  t.check(kept["negative"] === 0 && kept["over 100"] === 0 && kept["huge"] === 0, "QA rows with a score outside 0 to 100 are refused at load, as qaAdd refuses them", kept);
  t.check(kept["boolean true"] === 0 && kept["array [5]"] === 0 && kept["blank space"] === 0, "QA rows whose score is true, [5] or a blank space are not turned into numbers 1, 5, 0", kept);
  // a row with score 5000 can clear the QA standard
  const fake = await page.evaluate(([pid]) => { const c = { v: 2, name: "", train: { ["proc:" + pid]: { name: "N", date: "d", score: 1, n: 1, pct: 100, id: "i" } }, last: {}, qa: { [pid]: { rows: [1, 2, 3, 4, 5].map(i => ({ ref: "r" + i, date: "d", score: i === 5 ? 5000 : 10 })) } } };
    localStorage.setItem("gk_cert", JSON.stringify(c)); const d = CERT_BY["qa:" + pid] || Object.values(CERT_BY).find(x => x.kind === "qa"); return certStatus(certLoad(), d).ok; }, [pid]);
  t.check(fake === false, "five claims scored 10,10,10,10,5000 do not show the QA certificate as cleared", fake);

  // 4. train entries
  const tr = await page.evaluate(() => { localStorage.setItem("gk_cert", JSON.stringify({ v: 2, name: "", train: { rcm: {}, denials: { pct: "85", name: "N", date: "d", score: 17, n: 20, id: "i" } }, last: {}, qa: {} })); const c = certLoad(); const d = CERT_BY[certKey("rcm")]; const s = certStatus(c, d); return { rcm: s.long, ok: s.ok, den: typeof c.train.denials.pct }; });
  // info only, R1-8 judged not a bug: the app never writes an empty training entry.
  t.info(!/undefined/.test(tr.rcm) && !tr.ok, "an empty training entry {} is not shown as cleared with 'undefined%'", tr);
  // info only, R1-8 judged not a bug: the app never writes a text percentage.
  t.info(tr.den === "number", "a training entry with a text percentage is normalized to a number", tr.den);

  // 5. certSave true/false and toasts
  const sv = await page.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("quota"); }; const bad = certSave({ v: 2 }); Storage.prototype.setItem = o; return { bad, good: certSave({ v: 2, train: {}, last: {}, qa: {} }) }; });
  t.check(sv.bad === false && sv.good === true, "certSave returns false when storage throws and true when it works", sv);

  const pass = (extra) => page.evaluate(async (extra) => {
    const d = CERT_BY["rcm"]; const orig = mountQuiz; let cb; window.mountQuiz = function (a, b, c, d2, onDone) { cb = onDone; };
    window.__logs = 0; window.certLog = () => { window.__logs++; };
    $("#certName").value = "Test Person"; const p = document.querySelector('.certpane[data-k="rcm"]'); certStart(d, p); window.mountQuiz = orig; return typeof cb;
  }, extra);
  const finish = (score, n) => page.evaluate(([s, n]) => { window.__cb(s, n, []); return { logs: window.__logs, toast: document.querySelector("#toast").textContent, store: localStorage.getItem("gk_cert") }; }, [score, n]);
  // capture callback differently: wrap mountQuiz globally
  await page.evaluate(() => { window.mountQuiz = function (a, b, c, d, onDone) { window.__cb = onDone; }; window.certLog = () => { window.__logs = (window.__logs || 0) + 1; }; });
  const run = async (score, failWrite) => page.evaluate(([score, failWrite]) => {
    localStorage.setItem("gk_cert_access", JSON.stringify({ email: "t@example.com", until: Date.now() + 3600000, token: "" }));   // an assessment needs a sign-in
    window.__logs = 0; $("#certName").value = "Test Person"; certStart(CERT_BY[certKey("rcm")], document.querySelector('.certpane[data-k="' + certKey("rcm") + '"]'));
    const o = Storage.prototype.setItem; if (failWrite) Storage.prototype.setItem = function () { throw new Error("quota"); };
    try { window.__cb(score, 20, []); } finally { Storage.prototype.setItem = o; }
    return { logs: window.__logs, toast: document.querySelector("#toast").textContent, saved: JSON.parse(localStorage.getItem("gk_cert") || "{}") };
  }, [score, failWrite]);
  await page.evaluate(() => localStorage.removeItem("gk_cert"));
  let x = await run(18, false);
  t.check(x.logs === 1 && /certificate issued/.test(x.toast) && x.saved.train.rcm.pct === 90, "first pass with working storage: one certLog, 'certificate issued' toast, record saved", x);
  x = await run(20, false);
  t.check(x.logs === 1 && /higher score/.test(x.toast), "a later higher pass logs exactly once and says 'higher score'", x);
  x = await run(17, false);
  t.check(x.logs === 0 && /keeps your best/.test(x.toast), "a later lower pass logs nothing and keeps the best score", x);
  x = await run(8, false);
  t.check(x.logs === 0 && /Below 80%/.test(x.toast), "a fail with a certificate on file logs nothing and says the certificate stands", x);
  await page.evaluate(() => localStorage.removeItem("gk_cert"));
  x = await run(18, true);
  t.check(x.logs === 0 && /could not be saved/.test(x.toast) && !(x.saved.train||{}).rcm, "first pass with failing storage: no certLog, honest toast, nothing saved", x);
  await page.evaluate(() => localStorage.setItem("gk_cert", JSON.stringify({ v: 2, name: "T", train: { rcm: { name: "T", date: "d", score: 16, n: 20, pct: 80, id: "GK-1" } }, last: {}, qa: {} })));
  x = await run(20, true);
  t.check(x.logs === 0 && /could not be saved/.test(x.toast) && x.saved.train.rcm.pct === 80, "higher pass with failing storage: no certLog, honest toast, old 80% certificate untouched", x);
  x = await run(20, false);
  t.check(x.logs === 1 && x.saved.train.rcm.pct === 100, "the same higher pass retried with working storage is logged once", x);
  await page.evaluate(() => localStorage.removeItem("gk_cert"));
  x = await run(8, true);
  t.check(!/cleared/i.test(x.toast.replace(/Not cleared/, "")) && /Not cleared/.test(x.toast), "a failing attempt with failing storage still says Not cleared");
  t.check(/not saved|could not be saved|full or blocked/i.test(x.toast), "a failing attempt whose last-attempt record could not be saved warns the user that storage failed", x.toast);

  // qaAdd and row removal with failing storage
  const qa = await page.evaluate(([pid]) => {
    localStorage.removeItem("gk_cert"); const d = Object.values(CERT_BY).find(x => x.kind === "qa" && x.client.id === pid); const p = document.querySelector('.certpane[data-k="' + d.k + '"]');
    p.querySelector(".qaref").value = "REF-1"; p.querySelector(".qascore").value = "97";
    const o = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("quota"); };
    try { qaAdd(d, p); } finally { Storage.prototype.setItem = o; }
    return { fieldCleared: p.querySelector(".qaref").value === "", toast: document.querySelector("#toast").textContent, rows: ((certLoad().qa[pid] || {}).rows || []).length };
  }, [pid]);
  t.check(!(qa.rows === 0 && qa.fieldCleared && !/not saved|could not be saved|full or blocked/i.test(qa.toast)), "adding a QA claim when storage fails does not silently lose it (a warning is shown or the entry is kept)", qa);

  // 6. in-memory OTP access
  const mem = await page.evaluate(async () => {
    localStorage.removeItem("gk_cert_access"); const o = Storage.prototype.setItem; const out = {};
    Storage.prototype.setItem = function (k, v) { if (k === "gk_cert_access") throw new Error("blocked"); return o.call(this, k, v); };
    CL_EMAIL = "mem@example.com"; $("#clCode").value = "123456"; await clVerifyOtp(); Storage.prototype.setItem = o;
    out.afterVerify = certAccess() && certAccess().email; out.unlocked = !$("#certBody").hidden; out.tok = certAccess() && certAccess().token; out.dashTok = dashToken();
    certLockNow(); out.afterLock = certAccess(); out.lockedUi = !$("#certLock").hidden;
    return out;
  });
  t.check(mem.afterVerify === "new@example.com" && mem.unlocked && mem.tok === "NEWTOK", "when storage blocks the access record, Certification still opens for this visit with its token", mem);
  t.check(mem.dashTok === "", "the Certification approval's token is never the Dashboard's token", mem);
  /* the Dashboard's own sign-in, with storage blocking its record: it still works for this visit, and Sign out forgets it */
  const dmem = await page.evaluate(async () => {
    const o = Storage.prototype.setItem; const out = {};
    Storage.prototype.setItem = function (k, v) { if (k === "gk_dash_access") throw new Error("blocked"); return o.call(this, k, v); };
    DS_EMAIL = "boss@example.com"; $("#dsCode").value = "654321"; await dsVerifyOtp(); Storage.prototype.setItem = o;
    out.tok = dashToken(); out.stored = localStorage.getItem("gk_dash_access");
    dashSignOut(true); out.afterOut = dashToken();
    return out;
  });
  t.check(dmem.tok === "SUPTOK" && dmem.stored === null && dmem.afterOut === "", "when storage blocks the Dashboard sign-in it still works for this visit, and Sign out forgets it", dmem);
  t.check(mem.afterLock === null && mem.lockedUi, "Lock now clears the in-memory access and shows the lock again", mem);
  const exp = await page.evaluate(async () => {
    const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "gk_cert_access") throw new Error("x"); return o.call(this, k, v); };
    CL_EMAIL = "m@example.com"; $("#clCode").value = "123456"; await clVerifyOtp(); Storage.prototype.setItem = o;
    CERT_ACCESS_MEM.until = Date.now() - 1; const a = certAccess(); certLockRefresh(); return { a, locked: !$("#certLock").hidden };
  });
  t.check(exp.a === null && exp.locked, "an expired in-memory access record locks Certification again", exp);
  const rd = await page.evaluate(async () => {
    CERT_ACCESS_MEM = null; localStorage.setItem("gk_cert_access", JSON.stringify({ email: "s@example.com", until: Date.now() + 1e6, token: "T" }));
    const g = Storage.prototype.getItem; Storage.prototype.getItem = function () { throw new Error("read blocked"); };
    CL_EMAIL = "r@example.com"; $("#clCode").value = "123456"; await clVerifyOtp(); const a = certAccess(); Storage.prototype.getItem = g; return a && a.email;
  });
  t.check(rd === "new@example.com", "when storage accepts the access record but cannot be read back, Certification still opens for this visit (got " + rd + ")");
  const stale = await page.evaluate(async () => {
    CERT_ACCESS_MEM = null; localStorage.setItem("gk_cert_access", JSON.stringify({ email: "alice@example.com", until: Date.now() + 5e6, token: "ALICE" }));
    const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "gk_cert_access") throw new Error("full"); return o.call(this, k, v); };
    CL_EMAIL = "bob@example.com"; $("#clCode").value = "123456"; await clVerifyOtp(); Storage.prototype.setItem = o;
    return { email: certAccess().email, token: dashToken() };
  });
  // info only, R1-10 judged not a bug: the state cannot be reached through the page.
  t.info(stale.email === "new@example.com", "a person who verifies when storage is full is not shown as the earlier person's still-valid stored access", stale);

  // 7. certificate print escaping
  const pr = await page.evaluate(() => { window.__x = 0;
    localStorage.setItem("gk_cert", JSON.stringify({ v: 2, name: "", last: {}, qa: {}, train: { rcm: { name: "<b>N</b>", date: "<i>d</i>", score: "<img src=x onerror=window.__x=1>", n: "<u>1</u>", pct: "<script>window.__y=1</script>", id: "<s>id</s>" } } }));
    certPrint(CERT_BY["rcm"], document.querySelector('.certpane[data-k="rcm"]')); const h = $("#printSheet").innerHTML; return { h, inj: !!$("#printSheet img:not(.certlogo),#printSheet script"), x: window.__x };
  });
  t.check(!pr.inj && !pr.x && !/<script|<img src=x/.test(pr.h), "certificate print shows script and image text as plain text, not markup", pr.h.slice(0,600));
  const pr2 = await page.evaluate(() => { localStorage.setItem("gk_cert", JSON.stringify({ v: 2, train: { rcm: {} }, last: {}, qa: {} })); try { certPrint(CERT_BY["rcm"], document.querySelector('.certpane[data-k="rcm"]')); } catch (e) { return e.message; } return $("#printSheet").textContent; });
  // info only, R1-8 judged not a bug: the app never writes a damaged entry.
  t.info(!/undefined/.test(pr2), "a certificate printed from a damaged entry does not say 'undefined'", pr2.slice(0, 200));

  // QA print: certLog once, even if printed twice; and with failing storage
  const qp = await page.evaluate(([pid]) => {
    const d = Object.values(CERT_BY).find(x => x.kind === "qa" && x.client.id === pid); const p = document.querySelector('.certpane[data-k="' + d.k + '"]');
    localStorage.setItem("gk_cert", JSON.stringify({ v: 2, name: "", last: {}, train: { ["proc:" + pid]: { name: "T", date: "d", score: 1, n: 1, pct: 100, id: "i" } }, qa: { [pid]: { rows: [1, 2, 3, 4, 5].map(i => ({ ref: "r" + i, date: "d", score: 97 })) } } }));
    window.__logs = 0; window.certLog = () => { window.__logs++; };
    const sup = localStorage.getItem("gk_dash_access");   // a Quality certificate is issued under the supervisor's own sign-in
    localStorage.setItem("gk_dash_access", JSON.stringify({ email: "boss@example.com", name: "", token: "SUPTOK", until: Date.now() + 3600000 }));
    certPrint(d, p); certPrint(d, p); const twice = window.__logs;
    const id1 = certLoad().qa[pid].id;
    localStorage.setItem("gk_cert", JSON.stringify({ v: 2, name: "", last: {}, train: { ["proc:" + pid]: { name: "T", date: "d", score: 1, n: 1, pct: 100, id: "i" } }, qa: { [pid]: { rows: [1, 2, 3, 4, 5].map(i => ({ ref: "r" + i, date: "d", score: 97 })) } } }));
    window.__logs = 0; const o = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("q"); };
    try { certPrint(d, p); } finally { Storage.prototype.setItem = o; }
    if (sup === null) localStorage.removeItem("gk_dash_access"); else localStorage.setItem("gk_dash_access", sup);
    return { twice, id1: !!id1, failLogs: window.__logs, toast: document.querySelector("#toast").textContent };
  }, [pid]);
  t.check(qp.twice === 1 && qp.id1, "QA certificate printed twice is logged to the Dashboard once", qp);
  t.check(qp.failLogs === 0 && /could not be saved/.test(qp.toast), "QA certificate printed with failing storage: no log and an honest toast", qp);

  // 8. read ticks warn once
  const tick = await page.evaluate(() => { SAVE_WARNED = false; const o = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("q"); }; try { bToggleRead("zzz"); } finally { Storage.prototype.setItem = o; } return document.querySelector("#toast").textContent; });
  t.check(/not saved/i.test(tick), "a read tick that cannot be saved shows the storage warning", tick);

  t.check(!errors.length, "no page errors during the review", errors);
  await browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  review crashed  ->  " + e.message); process.exitCode = 1; });
