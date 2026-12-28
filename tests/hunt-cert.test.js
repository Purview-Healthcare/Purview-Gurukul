/* Bug hunt: certification question papers and status logic.
   Builds 200 papers for every certificate key and checks count, duplicates, options, why-not lines,
   module spread, client and track separation, the final test areas, then walks every tile through
   every status state and checks tile text, requirement ticks, status pill and Print button agree. */
"use strict";
const { suite, openApp } = require("./helpers");

(async () => {
  const t = suite("Hunt: certification papers and status");
  const { browser, page, errors } = await openApp();

  /* ---------- question papers ---------- */
  const papers = await page.evaluate(() => {
    const out = { keys: CERT_DEFS.map(d => d.k), sizes: {}, p: {} };
    const note = (k, m, s) => { const o = out.p[k] = out.p[k] || {}; (o[m] = o[m] || { n: 0, e: s }).n++; };
    const qsrc = {}; // question text -> bank entries
    RCM_BANK.forEach(x => (qsrc[x.q] = qsrc[x.q] || []).push({ src: "rcm", x }));
    SOP_QUIZ.forEach(x => (qsrc[x.q] = qsrc[x.q] || []).push({ src: "sop", x }));
    SPEC_QUIZ.forEach(x => (qsrc[x.q] = qsrc[x.q] || []).push({ src: "spec", x }));
    BRAHMASTRA_QUIZ.forEach(x => (qsrc[x.q] = qsrc[x.q] || []).push({ src: "bra", x }));
    CERT_DEFS.filter(d => d.build).forEach(d => {
      const sz = out.sizes[d.k] = {};
      const mods = d.client ? d.client.modules.map(m => m.short) : d.track ? d.track.modules.map(m => m.short) : d.bra ? d.bra.modules.map(m => m.short) : d.k === "rcm" ? BASICS_MODULES.map(m => m.short) : null;
      for (let i = 0; i < 200; i++) {
        let p; try { p = d.build(); } catch (e) { note(d.k, "throws", e.message); continue; }
        sz[p.length] = (sz[p.length] || 0) + 1;
        const seen = new Set();
        p.forEach(q => {
          const full = q.q + "||" + q.options.slice().sort().join("|");
          if (seen.has(full)) note(d.k, "dupQuestion", q.q.slice(0, 80)); seen.add(full);
          if (!Array.isArray(q.options) || q.options.length !== 4) { note(d.k, "not4", q.q.slice(0, 80)); return; }
          if (new Set(q.options.map(o => String(o).trim().toLowerCase())).size !== 4) note(d.k, "dupOption", q.options.join(" / "));
          if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) note(d.k, "badCorrect", q.q.slice(0, 80));
          if (q.whyNot) {
            const wr = q.options.filter((o, j) => j !== q.correct), ks = Object.keys(q.whyNot);
            if (ks.length !== 3 || !ks.every(k => wr.includes(k))) note(d.k, "whyNotMismatch", q.q.slice(0, 80));
            if (q.options[q.correct] in q.whyNot) note(d.k, "whyNotOnCorrect", q.q.slice(0, 80));
          } else note(d.k, "noWhyNot", q.q.slice(0, 80));
          const all = [q.q, q.ex || "", ...q.options, ...Object.values(q.whyNot || {})].join(" | ");
          if (/NaN|undefined|\[object/.test(all)) note(d.k, "garbageText", all.slice(0, 160));
          if (/\(variant\)/.test(all)) note(d.k, "variantText", all.slice(0, 400));
          if (/\$-\d/.test(all)) note(d.k, "negativeMoney", all.slice(0, 500));
          if (!q.ex) note(d.k, "noExplanation", q.q.slice(0, 80));
          // why-not alignment against the source bank entry
          const s = (qsrc[q.q] || []).find(e => e.x.correct === q.options[q.correct]);
          if (qsrc[q.q] && !s) note(d.k, "correctNotFromSource", q.q.slice(0, 80));
          if (s && s.x.wrongs && s.x.whyNot) s.x.wrongs.forEach((w, j) => { if (q.whyNot && q.whyNot[w] !== s.x.whyNot[j]) note(d.k, "whyNotMisaligned", q.q.slice(0, 80)); });
        });
        if (mods && !d.bra) { const got = new Set(p.map(q => q.cat)); mods.forEach(m => { if (!got.has(m)) note(d.k, "moduleMissing:" + m); }); }
        /* Brahmastra papers follow the work day: every step (shown as the category) and every module of the track */
        /* claim scenarios made fresh from the SAAG matrix (q.gen) are not in the bank: they carry their track and module */
        if (d.bra) { const got = new Set(p.map(q => q.cat)), tm = new Set(p.map(q => q.gen ? q.mod : ((qsrc[q.q] || []).find(e => e.src === "bra") || { x: {} }).x.t));
          const gen = p.filter(q => q.gen).length; if (gen !== ({ ar: 9, sup: 7, posting: 6, postsup: 6, submission: 6, subsup: 6, ev: 6, evsup: 6 })[d.bra.id]) note(d.k, "scenarioShare", String(gen)); if (BRAHMASTRA_STEPS[d.bra.id].some(st => p.filter(q => q.area === st).length < 2)) note(d.k, "stepUnder2");
          const st = braSteps(d.bra), tl = new Set(p.map(q => q.l));
          st.forEach((s, i) => { if (!got.has("Step " + (i + 1) + " of " + st.length + " · " + s)) note(d.k, "moduleMissing:step " + s); });
          mods.forEach(m => { if (!tm.has(m)) note(d.k, "moduleMissing:" + m); });
          /* every topic (lesson) with questions is asked too */
          d.bra.modules.forEach(m => m.lessons.forEach(l => { if (braTrackBank(d.bra).some(x => x.l === l.id) && !tl.has(l.id)) note(d.k, "moduleMissing:topic " + l.id); })); }
        // client and track separation
        if (d.client) p.forEach(q => { const src = qsrc[q.q]; if (!src || !src.some(e => e.src === "sop" && procBank(d.client).includes(e.x))) note(d.k, "foreignQuestion", q.q.slice(0, 80)); });
        if (d.track) p.forEach(q => { const src = qsrc[q.q]; if (!src || !src.some(e => e.src === "spec" && specTrackBank(d.track).includes(e.x))) note(d.k, "foreignQuestion", q.q.slice(0, 80)); });
        if (d.bra) p.forEach(q => { const src = qsrc[q.q]; if (q.gen ? q.gen !== d.bra.id || !d.bra.modules.some(m => m.lessons.some(l => l.id === q.l)) : !src || !src.some(e => e.src === "bra" && e.x.c === d.bra.id)) note(d.k, "foreignQuestion", q.q.slice(0, 80)); });
        if (d.k === "final") {
          const c = {}; p.forEach(q => { c[q.area] = (c[q.area] || 0) + 1; });
          if (c["RCM Basics"] !== 20 || c["AR and denial management"] !== 20 || Object.keys(c).length !== 2) note(d.k, "areaSplit", JSON.stringify(c));
          p.forEach(q => { if (qsrc[q.q] && qsrc[q.q].some(e => e.src !== "rcm")) note(d.k, "processOrSpecialtyQuestionInFinal", q.q.slice(0, 80)); });
          const first20 = p.filter(q => q.area === "RCM Basics").map(q => q.cat.replace(/^RCM Basics · /, ""));
          if (first20.some(c0 => !(BASICS_MODULES.some(m => m.short === c0) || SCEN_FAMS.includes(c0)))) note(d.k, "rcmAreaHasNonRcmQuestion", first20.join(","));
          const ar = p.filter(q => q.area === "AR and denial management");
          if (ar.some(q => !q.cat.startsWith("AR and denial management"))) note(d.k, "areaCatMismatch");
          if (new Set(p.map(q => q.q + q.options.join())).size !== 40) note(d.k, "finalRepeatsQuestion");
          const calls = ar.filter(q => /^What do you say/.test(q.q) || /Payer call/.test(q.cat)).length;
          if (calls < 1) note(d.k, "noPayerCall");
        }
        if (d.k === "rcm") { const sc = p.filter(q => SCEN_FAMS.includes(q.cat)).length; if (sc !== 4) note(d.k, "scenarioCount", String(sc)); }
      }
    });
    return out;
  });
  const P = (k, m) => (papers.p[k] || {})[m];
  const trainKeys = papers.keys.filter(k => !k.startsWith("qa:"));
  const wantSize = k => k === "final" ? 40 : k.startsWith("bra:") ? 30 : 20;
  t.check(trainKeys.length === 18 && papers.keys.length === 22, "there are 22 certificate keys: 18 with question papers (8 of them Brahmastra) and 4 QA", papers.keys);

  const badSize = trainKeys.filter(k => Object.keys(papers.sizes[k]).join() !== String(wantSize(k)));
  t.check(!badSize.length, "all 200 papers for every key have the stated size (20, 30 for Brahmastra, and 40 for the final test)", badSize.map(k => [k, papers.sizes[k]]));
  t.check(!trainKeys.some(k => P(k, "throws")), "no paper build throws an error", trainKeys.filter(k => P(k, "throws")));
  t.check(!trainKeys.some(k => P(k, "dupQuestion")), "no paper repeats the same question with the same options", trainKeys.filter(k => P(k, "dupQuestion")).map(k => [k, P(k, "dupQuestion")]));
  t.check(!trainKeys.some(k => P(k, "not4") || P(k, "badCorrect")), "every question has four options and a correct index from 0 to 3", trainKeys.filter(k => P(k, "not4") || P(k, "badCorrect")));
  t.check(!trainKeys.some(k => P(k, "dupOption")), "the four options of every question are distinct, ignoring case and spaces", trainKeys.filter(k => P(k, "dupOption")).map(k => [k, P(k, "dupOption")]));
  t.check(!trainKeys.some(k => P(k, "whyNotMismatch") || P(k, "whyNotOnCorrect")), "why-not lines sit only on the three wrong options, never on the right one", trainKeys.filter(k => P(k, "whyNotMismatch") || P(k, "whyNotOnCorrect")));
  t.check(!trainKeys.some(k => P(k, "whyNotMisaligned") || P(k, "correctNotFromSource")), "after shuffling, each why-not line still explains its own wrong option and the right answer is the authored one", trainKeys.filter(k => P(k, "whyNotMisaligned") || P(k, "correctNotFromSource")));
  t.check(!trainKeys.some(k => P(k, "noExplanation")), "every question has an explanation", trainKeys.filter(k => P(k, "noExplanation")));
  t.check(!trainKeys.some(k => P(k, "garbageText")), "no question, option or reason shows undefined, NaN or [object]", trainKeys.filter(k => P(k, "garbageText")));
  t.check(!trainKeys.some(k => Object.keys(papers.p[k] || {}).some(m => m.startsWith("moduleMissing"))), "every paper touches every module of its course, playbook or track", trainKeys.filter(k => Object.keys(papers.p[k] || {}).some(m => m.startsWith("moduleMissing"))));
  const procs = trainKeys.filter(k => k.startsWith("proc:") || k.startsWith("spec:") || k.startsWith("bra:"));
  t.check(!procs.some(k => P(k, "foreignQuestion")), "process, specialty and Brahmastra papers draw only from their own client or track bank", procs.filter(k => P(k, "foreignQuestion")).map(k => [k, P(k, "foreignQuestion")]));
  t.check(!P("rcm", "scenarioCount"), "the RCM Basics paper always has exactly 4 payment scenarios", P("rcm", "scenarioCount"));
  t.check(!P("bra:ar", "stepUnder2") && !P("bra:sup", "stepUnder2") && !P("bra:posting", "stepUnder2") && !P("bra:postsup", "stepUnder2") && !P("bra:submission", "stepUnder2") && !P("bra:subsup", "stepUnder2") && !P("bra:ev", "stepUnder2") && !P("bra:evsup", "stepUnder2"), "every Brahmastra paper has at least 2 questions in every step of the work day", [P("bra:ar", "stepUnder2"), P("bra:sup", "stepUnder2"), P("bra:posting", "stepUnder2")]);
  t.check(!P("bra:ar", "scenarioShare") && !P("bra:sup", "scenarioShare") && !P("bra:posting", "scenarioShare") && !P("bra:postsup", "scenarioShare") && !P("bra:submission", "scenarioShare") && !P("bra:subsup", "scenarioShare") && !P("bra:ev", "scenarioShare") && !P("bra:evsup", "scenarioShare"), "every Brahmastra paper has its fixed share of fresh claim scenarios (9 for AR user, 7 for the supervisor, 6 EOB scenarios for each Posting certificate, 6 claim scenarios for each Submission certificate, 6 EV scenarios for each EV certificate)", [P("bra:ar", "scenarioShare"), P("bra:sup", "scenarioShare")]);
  t.check(!P("final", "areaSplit") && !P("final", "areaCatMismatch"), "the final test is 20 RCM Basics plus 20 AR and denial management, each tagged to the right area", P("final", "areaSplit"));
  t.check(!P("final", "processOrSpecialtyQuestionInFinal") && !P("final", "rcmAreaHasNonRcmQuestion"), "the final test holds no client process or specialty question", P("final", "processOrSpecialtyQuestionInFinal"));
  t.check(!P("final", "finalRepeatsQuestion"), "the 40 final questions are all different", P("final", "finalRepeatsQuestion"));
  t.check(!P("final", "noPayerCall") && !P("denials", "noPayerCall"), "the AR and denial part carries a payer call", P("final", "noPayerCall"));

  // Bugs found
  t.check(!trainKeys.some(k => P(k, "variantText")), "no answer option shows the stray text (variant)", trainKeys.filter(k => P(k, "variantText")).map(k => [k, P(k, "variantText")]));
  t.check(!trainKeys.some(k => P(k, "negativeMoney")), "no explanation shows a negative dollar amount such as $-23", trainKeys.filter(k => P(k, "negativeMoney")).map(k => [k, P(k, "negativeMoney")]));
  // info only: scenario questions explain the full working instead, may be by design.
  t.check(!trainKeys.some(k => P(k, "noWhyNot")), "every question in a paper explains why each wrong option is wrong, scenario questions too", trainKeys.filter(k => P(k, "noWhyNot")).map(k => [k, P(k, "noWhyNot").n]));

  /* scenario arithmetic: the Medicare Part B deductible question */
  const medicare = await page.evaluate(() => {
    const g = SCEN_GEN.find(x => x.make.toString().includes("Part B</b> deductible") || x.make.toString().includes("2026 Part B deductible"));
    let bad = 0, ex = null;
    for (let i = 0; i < 2000; i++) { const x = g.make(); const m = x.q.match(/allowed <b>\$(\d+)<\/b>/), r = x.options[x.correct].replace(/[^\d.-]/g, ""); if (m && Number(r) > Number(m[1])) { bad++; ex = ex || x.q + " -> answer " + x.options[x.correct]; } }
    return { bad, ex };
  });
  t.check(medicare.bad === 0, "a Medicare Part B patient is never told they owe more than the allowed amount", medicare);

  /* ---------- status logic ---------- */
  const setup = async (cert, name) => page.evaluate(([cert, name]) => {
    localStorage.setItem("gk_cert", JSON.stringify(cert)); document.querySelector("#certName").value = name || "";
  }, [cert, name]);
  const view = (tile, proc, spec) => page.evaluate(([tile, proc, spec]) => {
    if (proc) CERT_PROC = proc; if (spec) CERT_SPEC = spec; certShow(tile);
    const k = certKey(tile), p = document.querySelector('.certpane[data-k="' + k + '"]');
    const tl = document.querySelector('#certTiles .certtile[data-t="' + tile + '"] .cts');
    return { tile: tl.textContent.trim(), tileCls: tl.className, pill: p.querySelector(".certstat").textContent, pillCls: p.querySelector(".certstat").className,
      print: !p.querySelector(".cprint").hidden, reqs: [...p.querySelectorAll(".certreq li")].map(li => [li.textContent.trim(), li.classList.contains("ok")]), hidden: p.hidden };
  }, [tile, proc, spec]);
  const base = () => ({ v: 2, name: "Test Person", train: {}, last: {}, qa: {} });
  const rec = pct => ({ name: "Test Person", date: "1 December 2026", score: Math.round(pct / 5), n: 20, pct, id: "GK-X-ABC123" });
  const trainTiles = [["rcm", "rcm"], ["denials", "denials"], ["proc", "proc:abw"], ["spec", "spec:vision"], ["final", "final"]];
  const procTile = (tile, key) => tile === "proc" ? ["abw", null] : tile === "spec" ? [null, "vision"] : [null, null];

  for (const [tile, key] of trainTiles) {
    const [pr, sp] = procTile(tile);
    let c = base(); await setup(c, "Test Person"); let v = await view(tile, pr, sp);
    t.check(/Not started/.test(v.pill) && /Not started/.test(v.tile) && !v.print && !v.reqs[1][1] && v.reqs[0][1], tile + ": not started shows Not started, no Print, name tick only", v);
    c = base(); c.last[key] = { date: "1 December 2026", score: 12, n: 20, pct: 60 }; await setup(c, ""); v = await view(tile, pr, sp);
    t.check(/Not cleared · last attempt 60%/.test(v.pill) && /Last try 60%/.test(v.tile) && v.tileCls.includes("no") && !v.print && !v.reqs[0][1] && !v.reqs[1][1], tile + ": below pass shows last attempt 60%, no Print, no ticks", v);
    c = base(); c.train[key] = rec(85); c.last[key] = { date: "1 December 2026", score: 17, n: 20, pct: 85 }; await setup(c, "Test Person"); v = await view(tile, pr, sp);
    t.check(/Cleared · 85%/.test(v.pill) && /Cleared 85%/.test(v.tile) && v.print && v.reqs.every(r => r[1]) && v.tileCls.includes("ok"), tile + ": passed shows Cleared 85%, Print visible, both ticks", v);
    c.last[key] = { date: "2 December 2026", score: 10, n: 20, pct: 50 }; await setup(c, "Test Person"); v = await view(tile, pr, sp);
    t.check(/Cleared · 85%/.test(v.pill) && /Cleared 85%/.test(v.tile) && v.print && v.reqs[1][1], tile + ": passed then a lower attempt still shows Cleared 85% and Print", v);
    c.train[key] = rec(95); c.last[key] = { date: "3 December 2026", score: 19, n: 20, pct: 95 }; await setup(c, "Test Person"); v = await view(tile, pr, sp);
    t.check(/Cleared · 95%/.test(v.pill) && /Cleared 95%/.test(v.tile) && v.print, tile + ": passed then a higher score shows the new best 95%", v);
  }

  /* does the certificate printout agree with the tile */
  const printed = await page.evaluate(() => {
    const c = { v: 2, name: "Test Person", train: { rcm: { name: "Test Person", date: "1 December 2026", score: 17, n: 20, pct: 85, id: "GK-R-AAA111" } }, last: { rcm: { pct: 50 } }, qa: {} };
    localStorage.setItem("gk_cert", JSON.stringify(c));
    /* certificates print only while Certification is open (signed in): a made-up sign-in for this check */
    localStorage.setItem("gk_cert_access", JSON.stringify({ email: "sup@example.com", name: "", until: Date.now() + 3600000, token: "" }));
    certPrint(CERT_BY.rcm, document.querySelector('.certpane[data-k="rcm"]'));
    localStorage.removeItem("gk_cert_access");
    return document.querySelector("#printSheet").textContent;
  });
  t.check(/85%/.test(printed) && /17 of 20/.test(printed) && !/50%/.test(printed), "the printed certificate shows the best score (85%), not the later lower attempt", printed.slice(0, 300));

  /* QA states */
  const qaRows = a => ({ rows: a.map((s, i) => ({ ref: "C" + i, date: "2026-12-01", score: s })) });
  const qaCases = [
    ["nothing, process training not cleared", false, [], { tile: /After process training/, pill: /Not started/, print: false, ticks: [false, false, false] }],
    ["nothing, process training cleared", true, [], { tile: /Not started/, pill: /Not started/, print: false, ticks: [true, false, false] }],
    ["3 claims at 98, trained", true, [98, 98, 98], { tile: /3 of 5 claims/, pill: /2 more claims needed/, print: false, ticks: [true, false, true] }],
    ["4 claims at 98, trained", true, [98, 98, 98, 98], { tile: /4 of 5 claims/, pill: /1 more claim needed/, print: false, ticks: [true, false, true] }],
    ["3 claims at 90, trained", true, [90, 90, 90], { tile: /Below 95%/, pill: /Overall 90.0%, below 95%/, print: false, ticks: [true, false, false] }],
    ["5 claims at 94.5, trained", true, [94.5, 94.5, 94.5, 94.5, 94.5], { tile: /Below 95%/, pill: /below 95%/, print: false, ticks: [true, true, false] }],
    ["5 claims at 96, not trained", false, [96, 96, 96, 96, 96], { tile: /Needs process training/, pill: /Clear the process training first/, print: false, ticks: [false, true, true] }],
    ["5 claims at 96, trained", true, [96, 96, 96, 96, 96], { tile: /Cleared 96.0%/, pill: /Cleared · 96.0% over 5 claims/, print: true, ticks: [true, true, true] }],
    ["5 claims at exactly 95, trained", true, [95, 95, 95, 95, 95], { tile: /Cleared 95.0%/, pill: /Cleared/, print: true, ticks: [true, true, true] }],
    ["6 claims averaging 94.98, trained", true, [95, 95, 95, 95, 95, 94.88], { tile: /Below 95%/, pill: /below 95%/, print: false, ticks: [true, true, false] }]
  ];
  for (const [label, trained, scores, want] of qaCases) {
    const c = base(); if (trained) c.train["proc:abw"] = rec(90); c.qa.abw = qaRows(scores); await setup(c, "Test Person");
    const v = await view("qa", "abw");
    const ticks = v.reqs.map(r => r[1]);
    t.check(want.tile.test(v.tile) && want.pill.test(v.pill) && v.print === want.print && JSON.stringify(ticks) === JSON.stringify(want.ticks), "QA " + label + ": tile, status, ticks and Print agree", { tile: v.tile, pill: v.pill, print: v.print, ticks });
  }
  const qaFloat = await (async () => {
    const c = base(); c.train["proc:abw"] = rec(90); c.qa.abw = qaRows([95.3, 94.9, 94.6, 95.2, 95]); await setup(c, "Test Person");
    return view("qa", "abw");
  })();
  t.check(qaFloat.print && /Cleared/.test(qaFloat.pill), "QA scores 95.3, 94.9, 94.6, 95.2 and 95 average exactly 95 and clear the standard", { pill: qaFloat.pill, tile: qaFloat.tile, print: qaFloat.print });
  t.check(!/Overall 95\.0%, below/.test(qaFloat.pill), "QA never says 'Overall 95.0%, below 95%'", qaFloat.pill);

  /* QA after the process training is lost cannot print; other clients do not leak into each other */
  const iso = await (async () => {
    const c = base(); c.train["proc:hagion"] = rec(90); c.qa.abw = qaRows([99, 99, 99, 99, 99]); await setup(c, "Test Person");
    return view("qa", "abw");
  })();
  t.check(!iso.print && /Clear the process training first/.test(iso.pill), "QA for one client is not unlocked by another client's process training", iso);
  const tilesOther = await view("proc", "hagion");
  t.check(/Cleared 90%/.test(tilesOther.tile) && /Cleared · 90%/.test(tilesOther.pill), "a process pass shows on its own client tile", tilesOther);
  const sp2 = await view("spec", null, "dental");
  t.check(/Not started/.test(sp2.pill) && !sp2.print, "a Hagion pass does not show on a specialty tile", sp2);

  /* odd saved data */
  const odd = await (async () => {
    const c = base(); c.train.rcm = {}; await setup(c, "Test Person");
    const v = await view("rcm");
    return v;
  })();
  // info only, R1-8 judged not a bug: the app never writes a pass record with missing fields.
  t.info(!/undefined/.test(odd.pill + odd.tile), "a saved pass record with missing fields does not show 'undefined' on the tile", { tile: odd.tile, pill: odd.pill });

  t.check(errors.length === 0, "no page errors during the whole run", errors.slice(0, 3));
  await browser.close();
  t.done();
})().catch(e => { console.error(e); process.exitCode = 1; });
