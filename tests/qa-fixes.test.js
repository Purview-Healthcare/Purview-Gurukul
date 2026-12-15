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
  for (const [q, re] of [["PR 1", /deductible/i], ["45", /fee schedule/i], ["co-97", /Bundled/i], ["W-9", /W-9/], ["E.O.B.", /./], ["A/R", /receivable/i], ["what is A/R", /receivable/i], ["a r", /receivable/i], ["E/M", /./], ["E O B", /./], ["w/o", /./]]) {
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

  /* the Purview SOPs and Specialties tabs each have a search box that filters their own topics */
  for (const [panel, pre, tree, word, other] of [["sopPanel", "s", "#sopTree", "Ready to Fulfill", "refraction"], ["specPanel", "x", "#specTree", "refraction", "Ready to Fulfill"]]) {
    await tab(page, panel);
    const st = q => page.evaluate(([pre, tree]) => {
      const vis = [...document.querySelectorAll(tree + " details.les")].filter(d => d.offsetParent), none = document.querySelector("#" + pre + "none");
      return { n: vis.length, all: document.querySelectorAll(tree + " details.les").length, ids: vis.map(d => d.dataset.id), none: !none.hidden && !!none.offsetParent,
        quiz: [...document.querySelectorAll(tree + " .dayquiz")].filter(d => d.offsetParent).length, clear: !document.querySelector("#" + pre + "clear").hidden };
    }, [pre, tree]);
    const lab = await page.evaluate(pre => { const i = document.querySelector("#" + pre + "q"); return { label: i.getAttribute("aria-label") || "", vis: !!i.offsetParent, clearLabel: document.querySelector("#" + pre + "clear").getAttribute("aria-label") }; }, pre);
    t.check(lab.vis && lab.label.length > 5 && lab.clearLabel === "Clear search", tree + ": a labelled search box shows on the tab", lab);
    await page.fill("#" + pre + "q", word);
    const a = await st();
    const ok = await page.evaluate(([ids, word, pre]) => ids.every(id => { const l = (pre === "s" ? S_BY_ID : X_BY_ID)[id]; return lessonText(l).toLowerCase().includes(word.toLowerCase()); }), [a.ids, word, pre]);
    t.check(a.n > 0 && a.n < a.all && ok && !a.none && a.quiz === 0 && a.clear, tree + ": '" + word + "' shows only topics that contain it, and hides the assessments", a);
    await page.evaluate(tree => document.querySelectorAll(tree + " details.les").forEach(d => d.open = false), tree);
    await page.press("#" + pre + "q", "Enter");
    const opened = await page.evaluate(tree => [...document.querySelectorAll(tree + " details.les[open]")].map(d => d.dataset.id), tree);
    t.check(opened.length === 1 && a.ids.indexOf(opened[0]) >= 0, tree + ": Enter opens the top match", opened);
    await page.fill("#" + pre + "q", other + " zzqx");
    const b = await st();
    t.check(b.n === 0 && b.none, tree + ": a search with no match shows 'No topic matches that'", b);
    await page.click("#" + pre + "clear");
    const c = await st(), f = await page.evaluate(() => document.activeElement.id);
    t.check(c.n === c.all || c.n > a.n, tree + ": Clear brings every topic back", c);
    t.check(!c.none && !c.clear && f === pre + "q" && c.quiz > 0, tree + ": after Clear the empty message and the Clear button hide, focus stays in the box", { c, f });
    await page.fill("#" + pre + "q", "zzqx");
    await page.press("#" + pre + "q", "Escape");
    const e = await st();
    t.check(!e.none && e.n === c.n, tree + ": Escape clears the search", e);
  }
  /* a search word matches as typed, not only by its stem ("denied" is not cut to "deny"), and "W-9" or "A/R" find their topics */
  await tab(page, "sopPanel");
  const sw = await page.evaluate(() => {
    const vis = w => { $("#sq").value = w; $("#sq").dispatchEvent(new Event("input")); return new Set([...document.querySelectorAll("#sopTree details.les")].filter(d => !d.hidden).map(d => d.dataset.id)); };
    const out = {};
    for (const w of ["denied", "applied", "modified"]) { const v = vis(w), want = S_LESSONS.filter(l => lessonFind(l).includes(" " + w + " ")).map(l => l.id); out[w] = { want: want.length, missing: want.filter(i => !v.has(i)).length }; }
    out.w9 = vis("W-9").size; out.ar = vis("A/R").size; out.none = !$("#snone").hidden;
    $("#sq").value = ""; $("#sq").dispatchEvent(new Event("input")); return out;
  });
  t.check(["denied", "applied", "modified"].every(w => sw[w].want > 0 && sw[w].missing === 0) && sw.w9 > 0 && sw.ar > 0 && !sw.none, "SOP search shows every topic that has 'denied', 'applied' or 'modified', and finds 'W-9' and 'A/R'", sw);
  /* a topic opened from Ask or See also is shown even while the search hides it */
  const shown = await page.evaluate(async () => { $("#sq").value = "zzqx"; $("#sq").dispatchEvent(new Event("input")); const id = S_LESSONS[3].id; openSop(id); const d = sopLesEl(id); return { hidden: d.hidden, open: d.open, q: $("#sq").value }; });
  t.check(!shown.hidden && shown.open && shown.q === "", "openSop clears an old search that would hide the topic", shown);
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

  /* A3-26: finished Theory results stay after a "Review these denials" link and a return to the Quiz tab */
  await tab(page, "quizPanel");
  await page.click('.qtype[data-type="theory"]');
  await page.click('.qmode[data-mode="ar"]');
  for (let g = 0; g < 30; g++) {
    if (await page.$("#quizArea .result")) break;
    const opts = await page.$$("#quizArea .opt"); const right = await page.evaluate(() => QZ.qs[QZ.i].correct);
    await opts[(right + 1) % opts.length].click(); await page.click("#nextQ");
  }
  const thBefore = await page.evaluate(() => ({ result: !!document.querySelector("#quizArea .result"), review: document.querySelectorAll("#quizArea .misslist button").length, score: QZ.score, n: QZ.qs.length }));
  await page.click("#quizArea .misslist button");
  const thAsk = await page.evaluate(() => document.querySelector(".panel.on").id);
  await tab(page, "quizPanel");
  const thAfter = await page.evaluate(() => ({ result: !!document.querySelector("#quizArea .result"), print: !!document.querySelector("#quizArea .dqprint"), finished: QZ.i >= QZ.qs.length, score: QZ.score, n: QZ.qs.length }));
  t.check(thBefore.result && thBefore.review > 0 && thAsk === "askPanel", "a finished Theory round links to its denials on the Ask tab", { thBefore, thAsk });
  t.check(thAfter.result && thAfter.print && thAfter.finished && thAfter.score === thBefore.score && thAfter.n === thBefore.n, "coming back to the Quiz tab keeps the finished results and the Print row", thAfter);
  await page.click("#again");
  t.check(await page.evaluate(() => QZ.i === 0 && !document.querySelector("#quizArea .result") && document.querySelectorAll("#quizArea .opt").length >= 2), "New round then deals a fresh round");

  /* A3-15: a started quiz can be closed before the last question, after a confirm, with no score kept */
  await page.click('.qtype[data-type="scenario"]');
  if (!(await page.$("#scenArea .dq"))) await page.click("#scenGo");
  await page.click("#scenArea .opt"); await page.click("#scenArea .dqnext");
  const st1 = await page.evaluate(() => { const b = document.querySelector("#scenArea .dqstop"), r = b && b.getBoundingClientRect(); return { btn: !!b, inView: !!r && r.right <= innerWidth && r.left >= 0, confirm: getComputedStyle(document.querySelector("#scenArea .dqconfirm")).display !== "none" || !!document.querySelector("#scenArea .dqconfirm").offsetParent, q: /Question 2 of/.test(document.querySelector("#scenArea .qmeta").textContent), wide: document.documentElement.scrollWidth <= innerWidth }; });
  t.check(st1.btn && st1.inView && st1.wide && !st1.confirm && st1.q, "a quiz in progress shows a Close quiz button that fits a phone screen", st1);
  await page.click("#scenArea .dqstop");
  const st2 = await page.evaluate(() => { const c = document.querySelector("#scenArea .dqconfirm"); return { shown: !c.hidden && getComputedStyle(c).display !== "none" && !!c.offsetParent, text: c.textContent, still: !!document.querySelector("#scenArea .opt"), start: !$("#scenStart").hidden }; });
  t.check(st2.shown && /Close this quiz\?/.test(st2.text) && st2.still && !st2.start && !/\u2014/.test(st2.text), "Close quiz asks first and leaves the quiz on screen", st2);
  await page.click("#scenArea .dqno");
  t.check(await page.evaluate(() => getComputedStyle(document.querySelector("#scenArea .dqconfirm")).display === "none" && !document.querySelector("#scenArea .dqconfirm").offsetParent && /Question 2 of/.test(document.querySelector("#scenArea .qmeta").textContent)), "Keep going goes back to the same question");
  await page.click("#scenArea .dqstop"); await page.click("#scenArea .dqyes");
  const st3 = await page.evaluate(() => ({ empty: !$("#scenArea").children.length, start: !$("#scenStart").hidden, result: !!document.querySelector("#scenArea .result") }));
  t.check(st3.empty && st3.start && !st3.result, "Yes, close it returns to the quiz chooser with no result shown", st3);
  /* the same button on a denial card's quiz brings the start buttons back */
  const dc = await page.evaluate(() => {
    const area = document.createElement("div"); document.body.appendChild(area); let closed = 0, done = 0;
    mountQuiz(area, () => buildDenialTheory(DATA[0]), () => { closed++; }, "this denial", () => { done++; });
    area.querySelector(".opt").click(); area.querySelector(".dqstop").click(); area.querySelector(".dqyes").click();
    const r = { closed, done, empty: !area.innerHTML }; area.remove(); return r;
  });
  t.check(dc.closed === 1 && dc.done === 0 && dc.empty, "closing a quiz part way runs the close step and records no score", dc);

  /* A3-35: a family round spreads its templates evenly (at most ceil(N / templates) of one template) */
  const spread = await page.evaluate(() => {
    const out = {};
    SCEN_FAMS.forEach(f => {
      const k = SCEN_GEN.filter(g => g.fam === f).length; let worst = 0, short = 0;
      for (let r = 0; r < 200; r++) { const qs = buildScenarioRound(f, 10), c = {}; qs.forEach(x => { c[x.tpl] = (c[x.tpl] || 0) + 1; }); worst = Math.max(worst, ...Object.values(c)); if (qs.length < Math.min(10, k)) short++; }
      out[f] = { k, worst, cap: Math.ceil(10 / k), short };
    });
    return out;
  });
  t.check(Object.values(spread).every(s => s.worst <= s.cap && !s.short), "no scenario template repeats more than ceil(10 / templates) times in a 10-question family round", spread);
  t.check(spread["In vs out of network"].worst <= 2, "an 'In vs out of network' round repeats a template at most twice", spread["In vs out of network"]);

  /* A3-36: every wrong option of every scenario question has a why-not line, and the feedback shows it */
  const wn = await page.evaluate(() => {
    const bad = []; let n = 0;
    SCEN_FAMS.forEach(f => { for (let r = 0; r < 60; r++) buildScenarioRound(f, 10).forEach(q => { n++;
      q.options.forEach((o, k) => { if (k === q.correct) { if (q.whyNot && o in q.whyNot) bad.push("on correct: " + o); return; } const w = q.whyNot && q.whyNot[o]; if (!w || !String(w).trim() || /undefined|NaN|\u2014/.test(w)) bad.push(f + " :: " + o); });
      if (Object.keys(q.whyNot || {}).length !== 3) bad.push("keys " + f); }); });
    SCEN_GEN.forEach(g => { for (let i = 0; i < 300; i++) { const q = g.make(); n++; q.options.forEach((o, k) => { if (k !== q.correct && !(q.whyNot && String(q.whyNot[o] || "").trim())) bad.push(g.fam + " gen :: " + o); }); } });
    return { n, bad: bad.length, sample: bad.slice(0, 5) };
  });
  t.check(wn.n > 10000 && wn.bad === 0, "every wrong option of a scenario question has its own why-not line (" + wn.n + " questions)", wn);
  await page.click('.qtype[data-type="scenario"]');
  await page.click('#scenFilters .chip[data-f="Payment math"]');
  const wrongPick = await page.evaluate(() => {
    /* pick A; if A was right, try the next question */
    for (let tries = 0; tries < 10; tries++) {
      const area = $("#scenArea"); area.querySelector(".opt").click();
      if (area.querySelector(".opt.wrong")) { const fb = area.querySelector(".dqfb"); return { text: fb.textContent, whyNot: !!/Why not A:/.test(fb.textContent) }; }
      area.querySelector(".dqnext").click();
    }
    return null;
  });
  t.check(!!wrongPick && wrongPick.whyNot, "a wrong pick in a Payment math round shows a 'Why not' line for the option picked", wrongPick);

  t.check(!errors.length, "no page errors", errors);
  await browser.close();
  t.done();
})();
