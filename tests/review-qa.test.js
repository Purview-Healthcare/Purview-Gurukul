/* Review of the QA fixes: local date (13), cut-not-rounded average (14), duplicate claim reference (15).
   Made-up data only; the Apps Script is the local mock. */
"use strict";
const C = require("./cert-common");
const { suite } = require("./helpers");

(async () => {
  const t = suite("QA fixes review");
  const U = (y, m, d, h, mi) => Date.UTC(y, m, d, h, mi || 0, 0);
  const pane = ".certpane:not([hidden])";

  /* ---- qaPct as a pure function ---- */
  {
    const a = await C.openCert();
    const p = a.page;
    const f = await p.evaluate(() => { const o = {}; [100, 95, 94.95, 94.999999, 0, (95.2 + 95) / 2, -5, 99.99, 0.05, 97.96, 94.98].forEach(v => o[v] = qaPct(v)); return o; });
    t.check(f[100] === "100.0%", "qaPct: 100 shows 100.0%", f[100]);
    t.check(f[95] === "95.0%", "qaPct: exactly 95 shows 95.0%", f[95]);
    t.check(f[94.95] === "94.9%", "qaPct: 94.95 is cut to 94.9%", f[94.95]);
    t.check(f[94.999999] === "94.9%", "qaPct: 94.999999 shows 94.9%, never 95.0%", f[94.999999]);
    t.check(f[0] === "0.0%", "qaPct: 0 shows 0.0%", f[0]);
    t.check(f[95.1] === "95.1%", "qaPct: 95.1 from (95.2+95)/2 shows 95.1%", f[95.1]);
    t.check(f[99.99] === "99.9%", "qaPct: 99.99 shows 99.9%", f[99.99]);
    t.check(f[0.05] === "0.0%", "qaPct: 0.05 shows 0.0%", f[0.05]);
    t.check(f[94.98] === "94.9%", "qaPct: 94.98 shows 94.9%", f[94.98]);
    t.check(f[-5] === "-5.0%", "qaPct: a negative average (only possible from damaged storage) still prints a number", f[-5]);

    /* ---- the exact-95 float problem: scores whose true mean is 95.0 but the float mean is 94.99999999999999 ---- */
    const rows = [95.2, 94.5, 97, 94.1, 94.2];
    await p.evaluate(r => { const c = certLoad(); c.train["proc:abw"] = { name: "Asha Rao", date: certDate(), score: 20, n: 20, pct: 100, id: "GK-P-ABW-T1" };
      c.qa.abw = { rows: r.map((s, i) => ({ ref: "R" + i, date: "2026-11-01", score: s })) }; certSave(c); CERT_PROC = "abw"; showPanel("certPanel"); certShow("qa"); }, rows);
    const st = await p.evaluate(() => ({ stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent, avg: qaStats(certLoad(), "abw").avg, sum: document.querySelector(".certpane:not([hidden]) .qasum").textContent }));
    t.check(!/Overall 95\.0%, below 95%/.test(st.stat), "QA: five scores that really average 95.0 never say 'Overall 95.0%, below 95%'", st.stat + " | avg=" + st.avg);
    t.check(/Cleared/.test(st.stat), "QA: five scores 95.2, 94.5, 97, 94.1, 94.2 (true mean exactly 95.0) clear the 95% line", st.stat + " | avg=" + st.avg);

    /* ---- every place shows the same average ---- */
    const set = [97.9, 98, 97.95, 98.1, 97.96];
    await p.evaluate(r => { const c = certLoad(); c.qa.abw = { rows: r.map((s, i) => ({ ref: "S" + i, date: "2026-11-01", score: s })) }; certSave(c); certRefresh(); }, set);
    const want = await p.evaluate(() => qaPct(qaStats(certLoad(), "abw").avg));
    const pane1 = await p.evaluate(() => { const q = document.querySelector(".certpane:not([hidden])"); return { stat: q.querySelector(".certstat").textContent, sum: q.querySelector(".qasum").textContent, req: q.querySelector(".certreq").textContent, tile: document.querySelector('#certTiles .certtile[data-t="qa"] .cts').textContent }; });
    t.check(pane1.stat.includes(want), "average: the status line uses " + want, pane1.stat);
    t.check(pane1.sum.includes(want), "average: the QA record header uses " + want, pane1.sum);
    t.check(pane1.req.includes(want), "average: the requirements list uses " + want, pane1.req);
    t.check(pane1.tile.includes(want), "average: the status tile uses " + want, pane1.tile);
    await p.click(pane + " .qalogprint"); await p.waitForTimeout(150);
    const log = await C.sheetText(p);
    t.check(log.includes("overall " + want), "average: the printed QA record uses " + want, log.slice(0, 200));
    await p.click(pane + " .cprint"); await p.waitForTimeout(200);
    const cert = await C.sheetText(p);
    t.check(cert.includes("score of " + want), "average: the certificate uses " + want, cert.slice(0, 300));
    await p.waitForTimeout(250);
    const logged = a.calls.filter(c => c.action === "cert-log" && c.k === "qa:abw").map(c => c.pct);
    // info only, R1-13 owner decision: whole-number rounding of the logged average may be by design.
    t.info(logged.length === 1 && String(logged[0]) + ".0%" === want, "average: the Dashboard count is logged with the same value as the certificate (" + want + ")", "logged pct " + JSON.stringify(logged) + " but certificate says " + want);
    t.check(!a.errors.length, "no page errors in the average checks", a.errors);
    await a.browser.close();
  }

  /* ---- duplicate reference ---- */
  {
    const a = await C.openCert();
    const p = a.page;
    await p.evaluate(() => { showPanel("certPanel"); CERT_PROC = "abw"; certShow("qa"); });
    const add = async (ref, score) => { await p.fill(pane + " .qaref", ref); await p.evaluate(s => { document.querySelector(".certpane:not([hidden]) .qascore").value = s; }, score); await p.click(pane + " .qaadd"); await p.waitForTimeout(60); };
    const n = () => p.evaluate(() => (certLoad().qa.abw || { rows: [] }).rows.length);
    await add("CLM-1", "96"); t.check(await n() === 1, "duplicates: a first reference is added");
    await add("CLM-1", "90"); t.check(await n() === 1, "duplicates: the same reference again is refused");
    t.check(/already in the QA record/.test(await p.evaluate(() => document.body.textContent)), "duplicates: a message says why");
    await add("  clm-1  ", "90"); t.check(await n() === 1, "duplicates: different case and extra spaces around it is still refused");
    await add("CLM-2", "96"); t.check(await n() === 2, "duplicates: a different reference is added");
    await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .xrow").click());
    t.check(await n() === 1, "duplicates: removing a row works");
    await add("CLM-1", "92"); t.check(await n() === 2, "duplicates: a removed reference can be added again");
    await add("CLM 1", "92"); t.check(await n() === 3, "duplicates: 'CLM 1' (space for hyphen) counts as a different claim (by design: exact text only)");
    await add("CLM- 1x", "92");
    await add("CLM-1 ", "92"); const n2 = await n();
    t.check(n2 === 4, "duplicates: a trailing non-breaking space is trimmed and so refused (JS trim covers it)", n2);
    await p.fill(pane + " .qaref", "   "); await p.evaluate(() => { document.querySelector(".certpane:not([hidden]) .qascore").value = "90"; }); await p.click(pane + " .qaadd");
    t.check(await n() === n2, "duplicates: an empty or blank reference is never accepted (so it cannot repeat)");
    /* the same reference on a different process is a different record */
    const other = await p.evaluate(() => { const o = sopClients().map(c => c.id).filter(i => i !== "abw")[0]; return o; });
    if (other) {
      await p.evaluate(o => { CERT_PROC = o; certShow("qa"); }, other);
      await p.fill(pane + " .qaref", "CLM-1"); await p.evaluate(() => { document.querySelector(".certpane:not([hidden]) .qascore").value = "90"; }); await p.click(pane + " .qaadd");
      t.check(await p.evaluate(o => (certLoad().qa[o] || { rows: [] }).rows.length, other) === 1, "duplicates: the same reference in another process is allowed");
    }
    await p.evaluate(() => { CERT_PROC = "abw"; certShow("qa"); });
    /* old data that already holds duplicates is not touched or crashed on */
    await p.evaluate(() => { const c = certLoad(); c.qa.abw.rows = [{ ref: "D", date: "2026-11-01", score: 96 }, { ref: "D", date: "2026-11-01", score: 96 }]; certSave(c); certRefresh(); });
    t.check(await p.evaluate(() => document.querySelectorAll(".certpane:not([hidden]) .qatable tbody tr").length) === 2, "duplicates: rows saved before the fix still show");
    /* a failed save must not look like a success */
    await p.evaluate(() => { const c = certLoad(); c.qa.abw.rows = []; certSave(c); certRefresh(); window.__origSet = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("full"); }; });
    await p.fill(pane + " .qaref", "FULL-1"); await p.evaluate(() => { document.querySelector(".certpane:not([hidden]) .qascore").value = "99"; }); await p.click(pane + " .qaadd"); await p.waitForTimeout(80);
    const after = await p.evaluate(() => ({ ref: document.querySelector(".certpane:not([hidden]) .qaref").value, score: document.querySelector(".certpane:not([hidden]) .qascore").value, toast: (document.querySelector("#toast") || {}).textContent || "" }));
    t.check(after.ref === "FULL-1" || /could not be saved|storage/i.test(after.toast), "QA add: when the device cannot save, the row is not silently lost (the form is kept or a message says so)", JSON.stringify(after));
    await p.evaluate(() => { Storage.prototype.setItem = window.__origSet; });
    t.check(!a.errors.length, "no page errors in the duplicate checks", a.errors);
    await a.browser.close();
  }

  /* ---- local date near midnight ---- */
  for (const [zone, inst, want, label] of [
    ["Asia/Kolkata", U(2026, 10, 30, 20, 0), "2026-12-01", "India 01:30 on 1 December"],
    ["Asia/Kolkata", U(2026, 10, 30, 18, 29), "2026-11-30", "India 23:59 on 30 November"],
    ["Asia/Kolkata", U(2026, 10, 30, 18, 30), "2026-12-01", "India 00:00 on 1 December"],
    ["America/Los_Angeles", U(2026, 11, 1, 3, 0), "2026-11-30", "Los Angeles evening of 30 November"],
    ["Pacific/Auckland", U(2026, 11, 31, 12, 0), "2027-01-01", "Auckland 1 January across the year end"]]) {
    const a = await C.openCert({ context: { timezoneId: zone }, fixedTime: inst });
    await a.page.evaluate(() => { showPanel("certPanel"); CERT_PROC = "abw"; certShow("qa"); });
    const d = await a.page.inputValue(pane + " .qadate");
    t.check(d === want, "date: default audit date is the device date, " + label, d);
    /* a row added with the date box cleared falls back to the local day */
    await a.page.fill(pane + " .qaref", "DT-1"); await a.page.evaluate(() => { const q = document.querySelector(".certpane:not([hidden])"); q.querySelector(".qadate").value = ""; q.querySelector(".qascore").value = "96"; });
    await a.page.click(pane + " .qaadd"); await a.page.waitForTimeout(60);
    const saved = await a.page.evaluate(() => certLoad().qa.abw.rows[0].date);
    t.check(saved === want, "date: a row added with the date cleared gets the device date, " + label, saved);
    await a.browser.close();
  }
  /* page left open past midnight: the date box keeps yesterday after adding a claim */
  {
    const a = await C.openCert({ context: { timezoneId: "Asia/Kolkata" }, fixedTime: U(2026, 10, 30, 18, 0) });
    const p = a.page;
    await p.evaluate(() => { showPanel("certPanel"); CERT_PROC = "abw"; certShow("qa"); });
    const d1 = await p.inputValue(pane + " .qadate");
    await p.evaluate(() => { const R = Date, off = R.now(); /* jump forward two hours: past midnight India time */ class D extends R { constructor(...x) { if (x.length) super(...x); else super(R.now() + 2 * 3600000); } static now() { return R.now() + 2 * 3600000; } } window.Date = D; idleMark(); });   // the person kept working: no idle lock
    await p.fill(pane + " .qaref", "LATE-1"); await p.evaluate(() => { document.querySelector(".certpane:not([hidden]) .qascore").value = "96"; }); await p.click(pane + " .qaadd"); await p.waitForTimeout(60);
    const d2 = await p.inputValue(pane + " .qadate");
    // info only, Suggestion 4 in findings-round2.md: the date is only filled when empty, and the user can edit it.
    t.info(d1 === "2026-11-30" && d2 === "2026-12-01", "date: after midnight passes while the page is open, the next default date is the new day", d1 + " then " + d2);
    await a.browser.close();
  }

  t.done();
})().catch(e => { console.log("  FAIL  review-qa crashed  ->  " + e.stack); process.exitCode = 1; });
