/* Regression checks for the December 2026 QA fixes. Made-up names only; no outside service is called. */
"use strict";
const { suite, openApp, tab } = require("./helpers");
const t = suite("QA fixes: toasts, Ask chips, badges, Dashboard text, file names, accessibility");

(async () => {
  const { browser, page, errors } = await openApp({ context: { viewport: { width: 390, height: 800 } } });

  /* the two suggested questions answer with confidence */
  await tab(page, "askPanel");
  const ask = q => page.evaluate(q => { $("#q").value = q; ask(); const a = $("#answers"); return { none: /Nothing here matches/.test(a.textContent), weak: !!a.querySelector(".caveat"), head: (a.querySelector(".card h2") || {}).textContent || "" }; }, q);
  const a1 = await ask("Which code for a 53 minute therapy session?");
  t.check(!a1.none && a1.head.length > 0, "'53 minute therapy session' gets an answer, not 'Nothing here matches'", a1);
  const a2 = await ask("No permission from the insurance");
  t.check(!a2.none && !a2.weak && /Authorization/i.test(a2.head), "'No permission from the insurance' answers the authorization denial without a low-confidence warning", a2);

  /* a query with no real word gets "Nothing here matches", while short codes still answer */
  const askTop = q => page.evaluate(q => { $("#q").value = q; ask(); const c = document.querySelector("#answers>.card"); return { none: !!c.querySelector(".none"), weak: !!c.querySelector(".caveat"), head: (c.querySelector("h2") || {}).textContent || "" }; }, q);
  for (const q of ["-", "/", "(", "a", "e", "in"]) {
    const r = await askTop(q);
    t.check(r.none && !r.head, "'" + q + "' alone gives 'Nothing here matches', not a denial or topic", r);
  }
  const nameHit = await page.evaluate(() => ["-", "e", "/", "("].map(q => search(q).length));
  t.check(nameHit.every(n => n === 0), "one letter or a mark never matches part of a denial name", nameHit);
  for (const [q, re] of [["PR 1", /deductible/i], ["45", /fee schedule/i], ["co-97", /Bundled/i], ["W-9", /W-9/], ["E.O.B.", /./]]) {
    const r = await askTop(q);
    t.check(!r.none && re.test(r.head), "'" + q + "' still answers its denial", r);
  }

  /* a long word in the question wraps inside the card */
  const a3 = await page.evaluate(() => { $("#q").value = "x".repeat(300); ask(); const c = document.querySelector("#answers .card-q"); return c ? c.scrollWidth <= c.clientWidth + 1 : true; });
  t.check(a3, "a long query with no spaces stays inside the answer card header");

  /* toasts sit above the Feedback dialog and are announced */
  const tz = await page.evaluate(() => { const el = $("#toast"), cs = getComputedStyle(el); return { z: +cs.zIndex, role: el.getAttribute("role"), live: el.getAttribute("aria-live") }; });
  t.check(tz.z > 1500 && tz.role === "status" && tz.live === "polite", "the toast is above the Feedback dialog and is a polite live region", tz);

  /* with the update bar showing, a long toast sits above it and hides fully off screen */
  const tb = await page.evaluate(async () => {
    const msg = "The certificate file could not be made on this device. Use Print certificate instead.", r = () => $("#toast").getBoundingClientRect();
    $("#updbar").hidden = false; const bar = $("#updbar").getBoundingClientRect();
    toast(msg); await new Promise(z => setTimeout(z, 400)); const shown = r();
    await new Promise(z => setTimeout(z, 3000)); const hidden = r(); $("#updbar").hidden = true;
    return { above: shown.bottom <= bar.top, off: hidden.top >= innerHeight, inside: shown.left >= 0 && shown.right <= innerWidth };
  });
  t.check(tb.above && tb.off && tb.inside, "a long toast shows above the update bar, inside the screen, and hides fully off screen", tb);

  /* the open tab is announced */
  await tab(page, "basicsPanel");
  const cur = await page.evaluate(() => [...document.querySelectorAll(".navtab[aria-current=page]")].map(b => b.dataset.panel));
  t.check(cur.length === 1 && cur[0] === "basicsPanel", "exactly the open tab carries aria-current", cur);

  /* every RCM Basics alias phrase opens its own topic first (a phrase listed under two topics may open either) */
  const al = await page.evaluate(() => {
    const owners = {}, bad = [];
    Object.keys(BASICS_ALIASES).forEach(id => BASICS_ALIASES[id].forEach(p => { const k = nz(qNorm(p)); (owners[k] = owners[k] || { p, ids: [] }).ids.push(id); }));
    Object.keys(owners).forEach(k => { const o = owners[k], r = bSearch(o.p, true); if (!r.length || o.ids.indexOf(r[0].l.id) < 0) bad.push(o.p + " -> " + (r[0] ? r[0].l.id : "none")); });
    return { n: Object.keys(owners).length, bad };
  });
  t.check(al.n > 300 && al.bad.length === 0, "every RCM Basics alias phrase ranks its own topic first", al);
  for (const [q, id] of [["dx code", "icd10"], ["charge ticket", "encounter"], ["protected health information", "phi"]]) {
    await page.fill("#bq", q); await page.press("#bq", "Enter");
    const open = await page.evaluate(id => { const d = lesEl(id); return !!d && d.open; }, id);
    t.check(open, "pressing Enter on '" + q + "' in RCM Basics opens " + id);
    await page.evaluate(() => { $("#bq").value = ""; applyFilter(""); $$("#basicsTree details").forEach(d => d.open = false); });
  }

  /* topic Copy text carries every comparison table row and the See also titles, for every tab */
  const lt = await page.evaluate(() => {
    const strip = s => String(s).replace(/\*\*/g, "").trim();
    let tables = 0, rows = 0, sees = 0; const bad = [];
    B_LESSONS.concat(S_LESSONS, X_LESSONS).forEach(l => {
      const t = lessonText(l);
      cmpTables(l).forEach(tb => { tables++; if (!t.includes((tb.title || "Side by side") + ":")) bad.push(l.id + " table title");
        tb.rows.forEach(r => { rows++; if (!t.includes(r.map(c => strip(c) || "-").join(" | "))) bad.push(l.id + " row " + r[0]); }); });
      seeAlso(l).forEach(x => { sees++; if (!t.includes("- " + x.title + " (" + x.where + ")")) bad.push(l.id + " see " + x.title); });
    });
    const hag = S_LESSONS.find(l => cmpTables(l).some(tb => tb.rows.some(r => /Ready to Fulfill/.test(r.join(" ")))));
    return { tables, rows, sees, bad: bad.slice(0, 10), nbad: bad.length, hag: !!hag && /Ready to Fulfill/.test(lessonText(hag)) };
  });
  t.check(lt.tables > 100 && lt.rows > 900 && lt.sees > 40 && lt.nbad === 0 && lt.hag, "topic Copy includes every table row and every See also title", lt);
  const seeUi = await page.evaluate(() => { const l = S_LESSONS.concat(X_LESSONS, B_LESSONS).find(x => seeAlso(x).length); openAny(l.id); const d = document.querySelector("details.les[data-id=\"" + l.id + "\"]"); return { n: d.querySelectorAll(".alts.inles .alt").length, want: seeAlso(l).length }; });
  t.check(seeUi.n === seeUi.want && seeUi.n > 0, "the See also links on the page still show", seeUi);
  await tab(page, "basicsPanel");

  /* the read tick has a 44 x 44 px tap area on a phone, which stops before the topic title */
  for (const [panel, tree] of [["basicsPanel", "#basicsTree"], ["sopPanel", "#sopTree"], ["specPanel", "#specTree"]]) {
    await tab(page, panel);
    await page.evaluate(tree => {
      const d = [...document.querySelectorAll(tree + " details.les")].find(x => { const r = x.querySelector(".tick").getBoundingClientRect(); return r.width && r.top > 60 && r.bottom < innerHeight - 60; });
      if (!d) { const any = document.querySelector(tree + " details.les"); let p = any.parentElement; while (p) { if (p.tagName === "DETAILS") p.open = true; p = p.parentElement; } any.scrollIntoView({ block: "center" }); return null; }
      return null;
    }, tree);
    const m = await page.evaluate(tree => {
      const d = [...document.querySelectorAll(tree + " details.les")].find(x => { const r = x.querySelector(".tick").getBoundingClientRect(); return r.width && r.top > 60 && r.bottom < innerHeight - 60; });
      const tick = d.querySelector(".tick"), r = tick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const on = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === tick || tick.contains(e)); };
      const title = d.querySelector(".ltitle").getBoundingClientRect();
      return { id: d.dataset.id, w: r.width, span: (() => { let w = 0, h = 0; for (let x = cx - 40; x <= cx + 40; x += 0.5) if (on(x, cy)) w += 0.5; for (let y = cy - 40; y <= cy + 40; y += 0.5) if (on(cx, y)) h += 0.5; return [w, h]; })(),
        corners: [on(cx - 18, cy - 20), on(cx + 20, cy - 20), on(cx - 18, cy + 20), on(cx + 20, cy + 20)],
        title: on(title.left + 2, title.top + title.height / 2), x: cx - 18, y: cy };
    }, tree);
    t.check(m.w <= 20 && m.span[0] >= 44 && m.span[1] >= 44 && m.corners.every(Boolean), tree + ": the 18 px read tick has a tap area at least 44 x 44 px", m);
    t.check(!m.title, tree + ": a tap on the topic title does not hit the read tick", m);
    const before = await page.evaluate(id => { const d = document.querySelector('details.les[data-id="' + id + '"]'); return { open: d.open, done: d.classList.contains("done") }; }, m.id);
    await page.mouse.click(m.x, m.y);
    const after = await page.evaluate(id => { const d = document.querySelector('details.les[data-id="' + id + '"]'); return { open: d.open, done: d.classList.contains("done") }; }, m.id);
    t.check(after.done !== before.done && after.open === before.open, tree + ": a tap 18 px left of the tick centre marks the topic read and does not open it", { before, after });
    await page.mouse.click(m.x, m.y);
  }
  await tab(page, "basicsPanel");

  /* plural in day headers */
  const plural = await page.evaluate(() => [...document.querySelectorAll("#basicsTree .dtitle small")].map(s => s.textContent).filter(x => /\b1 modules\b/.test(x)));
  t.check(plural.length === 0, "no header says '1 modules'", plural);

  /* badges and dates */
  const dates = await page.evaluate(() => {
    const d = n => { const x = new Date(Date.now() + n * 86400000); return x.toISOString().slice(0, 10); };
    return { future: updIsNew(d(10)), today: updIsNew(d(0)), recent: updIsNew(d(-5)), old: updIsNew(d(-40)), bad: updIsNew("not-a-date"), when: dashWhen("nope"), whenEmpty: dashWhen("") };
  });
  t.check(!dates.future && dates.today && dates.recent && !dates.old && !dates.bad, "the Updated badge shows for recent updates only, not future, old or bad dates", dates);
  t.check(dates.when === "" && dates.whenEmpty === "", "a bad or missing date shows nothing instead of 'Invalid Date'", dates);

  /* the certificate file name keeps the whole number */
  const fn = await page.evaluate(() => certFileName({ name: "Asha ".repeat(40), id: "GK-R-AB12CD" }));
  t.check(/ - GK-R-AB12CD\.pdf$/.test(fn), "a long name never cuts the certificate number from the PDF file name", fn);

  /* the last topic of a client playbook has no Next into another client */
  const nx = await page.evaluate(() => {
    const bad = [];
    for (let i = 0; i + 1 < S_LESSONS.length; i++) {
      const l = S_LESSONS[i], n = S_LESSONS[i + 1];
      if (n.mod.client === l.mod.client) continue;
      if (lessonBody(l).includes('data-go="' + n.id + '"')) bad.push(l.id);
    }
    return bad;
  });
  t.check(nx.length === 0, "no client playbook's last topic links Next into another client's playbook", nx);

  /* the Medicare remaining-deductible scenario is whole dollars */
  const med = await page.evaluate(() => {
    const gens = SCEN_GEN.filter(g => g.fam === "Medicare & Medicaid"), bad = []; let n = 0;
    const num = s => +String(s).replace(/[$,]/g, "");
    for (let i = 0; i < 400; i++) for (const g of gens) { const o = g.make(); const m = /allowed <b>(\$[\d,]+)<\/b>.*still has <b>(\$[\d,]+)<\/b>/.exec(o.q); if (!m) continue; n++; const A = num(m[1]), D = num(m[2]), rem = Math.max(0, A - D); if (Math.abs(rem * 0.2 - Math.round(rem * 0.2)) > 1e-9) bad.push(A + "/" + D); }
    return { n, cents: bad.length, bad: bad.slice(0, 5) };
  });
  t.check(med.n > 0 && med.cents === 0, "the remaining-deductible scenario always uses whole dollars", med);

  t.check(!errors.length, "no page errors", errors);
  await browser.close();
  t.done();
})();
