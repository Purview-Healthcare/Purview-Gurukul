/* Bug hunt: the quiz and question engines. Thousands of generated rounds are built headlessly
   (theory, call role play, scenario, Everything, day quizzes, playbook and specialty assessments)
   and checked: the marked answer is right, no two options are the same, every why-not belongs to
   its own option, scores and percentages are right, rounds never repeat a question, filters are
   honoured and "new set" really gives a different set. A few checks are expected to FAIL: each
   one is a suspected bug (see the findings list). */
"use strict";
const { suite, openApp, tab } = require("./helpers");

(async () => {
  const t = suite("Hunt: quiz and question engines");
  const { browser, page, errors } = await openApp();

  /* ---------- helpers that run inside the page ---------- */
  await page.evaluate(() => {
    window.H = {
      strip(s) { const d = document.createElement("div"); d.innerHTML = s; return d.textContent; },
      norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); },
      sample(arr, n) { return arr.slice(0, n); }
    };
  });

  /* ---------- 1. generated denial questions ---------- */
  const gen = await page.evaluate(() => {
    const out = { n: 0 }, add = (k, v) => { (out[k] = out[k] || []).push(v); };
    const byName = Object.fromEntries(DATA.map(d => [d.name, d]));
    const re = /^That is (?:a question|a step) for an? (.+) denial \(it is about “(.+?)”\), not an? (.+) denial\.$/;
    for (const d of DATA) for (let i = 0; i < 25; i++) {
      for (const g of ["wording", "meaning", "whichAsk", "whichDo"]) {
        const raw = GEN[g](d); if (!raw) continue; out.n++;
        const right = raw.options[raw.correct], wrong = raw.options.filter((_, j) => j !== raw.correct);
        if (new Set(raw.options.map(H.norm)).size !== raw.options.length) add("dup", d.name + " " + g);
        if (raw.options.length !== 4) add("not4", d.name + " " + g);
        if (g === "wording" && right !== d.name) add("wording-right", d.name);
        if (g === "meaning") {
          if (right !== sentences(d.summary)[0]) add("meaning-right", d.name);
          wrong.forEach(w => { if (sentences(d.summary).includes(w)) add("meaning-wrong-is-own", d.name); });
        }
        if (g === "whichAsk") {
          if (!(d.questions || []).includes(right)) add("ask-right", d.name + " :: " + right);
          wrong.forEach(w => { if ((d.questions || []).concat(d.actions || []).includes(w)) add("ask-wrong-own", d.name + " :: " + w); });
        }
        if (g === "whichDo") {
          if (!(d.actions || []).includes(right) || !resolvingStep(right)) add("do-right", d.name + " :: " + right);
          wrong.forEach(w => { if ((d.questions || []).concat(d.actions || []).includes(w)) add("do-wrong-own", d.name + " :: " + w); });
        }
        const keys = Object.keys(raw.whyNot || {});
        keys.forEach(k => { if (raw.options.indexOf(k) < 0) add("why-key-stray", k); if (k === right) add("why-on-correct", k); });
        wrong.forEach(w => { if (!raw.whyNot || !raw.whyNot[w]) add("why-missing", d.name + " " + g + " :: " + w); });
        if (g === "whichAsk" || g === "whichDo") wrong.forEach(o => {
          const m = re.exec(raw.whyNot[o] || ""); if (!m) { add("why-format", raw.whyNot[o]); return; }
          const owner = byName[m[1]]; if (!owner) { add("why-owner-unknown", m[1]); return; }
          if (m[3] !== d.name) add("why-wrong-asked", raw.whyNot[o]);
          if (!((g === "whichAsk" ? owner.questions : owner.actions) || []).includes(o)) add("why-owner-lacks-line", d.name + " :: " + o + " :: " + m[1]);
        });
        if (g === "meaning") wrong.forEach(o => { const m = /explains an? (.+) denial, not this one/.exec(raw.whyNot[o] || ""); const y = m && byName[m[1]]; if (!y || sentences(y.summary)[0] !== o) add("meaning-why-owner", o); });
        if (g === "wording") wrong.forEach(o => { if (!(raw.whyNot[o] || "").startsWith(o + " is a different denial")) add("wording-why-name", o); });
      }
      const tf = GEN.trueFalse(d);
      if (tf) {
        out.n++;
        const line = H.strip(tf.q.split("<i>“")[1]).replace(/”$/, "");
        const own = (d.questions || []).concat(d.actions || []);
        const isOwn = own.includes(line);
        if (tf.correct === 0 && !isOwn) add("tf-true-not-own", d.name + " :: " + line);
        if (tf.correct === 1 && isOwn) add("tf-false-is-own", d.name + " :: " + line);
        if (tf.options.join() !== "True,False") add("tf-options", tf.options.join());
        const wanted = tf.correct === 0 ? "False" : "True";
        if (!tf.whyNot || !tf.whyNot[wanted]) add("tf-why-missing", d.name);
      }
    }
    return { n: out.n, bad: Object.fromEntries(Object.entries(out).filter(([k]) => k !== "n").map(([k, v]) => [k, { n: v.length, ex: [...new Set(v)].slice(0, 3) }])) };
  });
  const bad = k => gen.bad[k] ? gen.bad[k].ex : undefined;
  t.check(gen.n > 4000, "generated " + gen.n + " denial questions to inspect", gen.n);
  t.check(!gen.bad.dup && !gen.bad.not4, "every generated question has four different options", { dup: bad("dup"), not4: bad("not4") });
  t.check(!gen.bad["wording-right"], "the wording question marks the right denial name", bad("wording-right"));
  t.check(!gen.bad["meaning-right"] && !gen.bad["meaning-wrong-is-own"], "the meaning question marks the denial's own summary and never offers it as a wrong option", { r: bad("meaning-right"), w: bad("meaning-wrong-is-own") });
  t.check(!gen.bad["ask-right"] && !gen.bad["ask-wrong-own"], "the what-to-ask question marks a line from that denial's own list and never offers one as wrong", { r: bad("ask-right"), w: bad("ask-wrong-own") });
  t.check(!gen.bad["do-right"] && !gen.bad["do-wrong-own"], "the what-to-do question marks a real resolving step of that denial and never offers one as wrong", { r: bad("do-right"), w: bad("do-wrong-own") });
  t.check(!gen.bad["tf-true-not-own"] && !gen.bad["tf-false-is-own"] && !gen.bad["tf-options"], "true or false: a line marked True is on the denial's list and a line marked False is not", { a: bad("tf-true-not-own"), b: bad("tf-false-is-own") });
  t.check(!gen.bad["why-key-stray"] && !gen.bad["why-on-correct"], "why-not notes are only attached to wrong options present in the question", { a: bad("why-key-stray"), b: bad("why-on-correct") });
  t.check(!gen.bad["why-missing"] && !gen.bad["tf-why-missing"], "every wrong option of every generated question has a why-not", { a: bad("why-missing"), b: bad("tf-why-missing") });
  t.check(!gen.bad["why-format"] && !gen.bad["why-owner-unknown"] && !gen.bad["why-wrong-asked"] && !gen.bad["why-owner-lacks-line"], "a borrowed line's why-not names the denial that really owns that exact line, and the asked denial", { a: bad("why-format"), b: bad("why-owner-unknown"), c: bad("why-wrong-asked"), d: bad("why-owner-lacks-line") });
  t.check(!gen.bad["meaning-why-owner"] && !gen.bad["wording-why-name"], "meaning and wording why-nots describe the option that was picked, not another one", { a: bad("meaning-why-owner"), b: bad("wording-why-name") });

  /* ---------- 2. whole rounds: options, repeats, why-not keys ---------- */
  const rounds = await page.evaluate(() => {
    const out = {}, add = (k, v) => { (out[k] = out[k] || []).push(v); };
    const R = {
      theoryAll: () => buildRoundAR("All"), theoryFam: () => buildRoundAR(pick(fams)), rcm: () => buildRoundRCM("All"), sop: () => buildRoundSOP("All"),
      spec: () => buildRoundSpec("All"), scen: () => buildScenarioRound("All", 10), scenFam: () => buildScenarioRound(pick(SCEN_FAMS), 10),
      scripted: () => buildCallRound(8), everything: () => buildEverything(), famCall: () => buildFamilyCall(pick(fams)), famScen: () => buildFamilyScenario(pick(fams))
    };
    const counts = {};
    for (const [k, f] of Object.entries(R)) for (let i = 0; i < 250; i++) {
      const qs = f(); counts[k] = (counts[k] || 0) + qs.length;
      const seen = new Set();
      qs.forEach(q => {
        if (!q || !q.options || !q.options.length) { add("noopts", k); return; }
        if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length) add("badcorrect", k);
        if (new Set(q.options.map(H.norm)).size !== q.options.length) add("dupopt", k + " :: " + H.strip(q.q).slice(0, 50));
        if (q.options.some(o => /\(variant\)/.test(o))) add("variant", k + " :: " + H.strip(q.q).slice(0, 50) + " :: " + q.options.join(" | ").slice(0, 150));
        if (/undefined|NaN|\[object|null/.test(H.strip(q.q) + (q.ex || "") + (q.pre ? H.strip(q.pre) : ""))) add("badtext", k + " :: " + H.strip(q.q).slice(0, 60));
        if (q.whyNot) {
          Object.keys(q.whyNot).forEach(key => { if (q.options.indexOf(key) < 0) add("whystray", k + " :: " + key.slice(0, 50)); if (key === q.options[q.correct]) add("whycorrect", k); });
        }
        if (!q.ex) add("noex", k + " :: " + H.strip(q.q).slice(0, 60));
        if (!q.pre) { const a = q.q + "\n" + q.options[q.correct]; if (seen.has(a)) add("repeat", k + " :: " + H.strip(q.q).slice(0, 60)); else if (seen.has(q.q)) add("samestem", k + " :: " + H.strip(q.q).slice(0, 60)); seen.add(a); seen.add(q.q); }
      });
    }
    return { counts, bad: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { n: v.length, ex: [...new Set(v)].slice(0, 3) }])) };
  });
  const rb = k => rounds.bad[k] ? rounds.bad[k].ex : undefined;
  const total = Object.values(rounds.counts).reduce((a, b) => a + b, 0);
  t.check(total > 20000, "built " + total + " questions across 2,750 rounds of every kind", rounds.counts);
  t.check(!rounds.bad.noopts && !rounds.bad.badcorrect, "every question in every round has options and a valid marked answer", { a: rb("noopts"), b: rb("badcorrect") });
  t.check(!rounds.bad.dupopt, "no question in any round shows two options that are the same", rb("dupopt"));
  t.check(!rounds.bad.variant, "no scenario shows a padded filler option ending in (variant)", rounds.bad.variant && { n: rounds.bad.variant.n, ex: rounds.bad.variant.ex });
  t.check(!rounds.bad.badtext, "no question, explanation or call script contains undefined, NaN or null", rb("badtext"));
  t.check(!rounds.bad.whystray && !rounds.bad.whycorrect, "no round has a why-not attached to a text that is not a wrong option", { a: rb("whystray"), b: rb("whycorrect") });
  t.check(!rounds.bad.noex, "every question in every round has an explanation", rb("noex"));
  t.check(!rounds.bad.repeat, "a round never asks the same question twice", rb("repeat"));
  // info only: two different questions share one stem ('Original Medicare covers:' in dental and vision), so a mixed specialty round
  // can show it twice with different answers (about 2 in 1000 rounds). Round 1 suggestion in findings-learner.md, not a round 2 finding.
  t.info(!rounds.bad.samestem, "a round never shows two different questions with the same wording", rb("samestem"));

  /* ---------- 3. static banks and scripted calls ---------- */
  const banks = await page.evaluate(() => {
    const out = {}, add = (k, v) => { (out[k] = out[k] || []).push(v); };
    for (const [k, b] of [["RCM", RCM_BANK], ["SOP", SOP_QUIZ], ["SPEC", SPEC_QUIZ], ["SCEN", AR_SCEN]]) {
      const seenQ = {};
      b.forEach((x, i) => {
        const id = k + "#" + i + " " + String(x.q).slice(0, 50);
        const all = [x.correct].concat(x.wrongs || []);
        if (all.length !== 4) add("not4", id);
        if (new Set(all.map(H.norm)).size !== all.length) add("dupopt", id);
        if (!x.whyNot || x.whyNot.length !== (x.wrongs || []).length) add("whylen", id);
        else if (x.whyNot.some(w => !w)) add("whyempty", id);
        if (!x.ex) add("noex", id);
        const key = k + "|" + x.q + "|" + all.slice().sort().join("|"); if (seenQ[key]) add("dupquestion", id); seenQ[key] = 1;
      });
    }
    CALLS.forEach(c => c.turns.forEach((tn, i) => {
      const id = c.id + " turn " + (i + 1), all = [tn.say].concat(tn.wrong);
      if (new Set(all.map(H.norm)).size !== all.length) add("calldup", id);
      if (tn.wrong.length !== 3 || !tn.whyNot || tn.whyNot.length !== 3) add("callwhy", id);
      if (!tn.why) add("callnowhy", id);
    }));
    const ids = CALLS.map(c => c.id); if (new Set(ids).size !== ids.length) add("callid", "dup");
    AR_SCEN.forEach(s => { if (!DATA.some(d => d.name === s.dn)) add("scen-denial", s.dn); });
    CALL_CLOSES.forEach(c => { if (!CALL_CLOSE_WHY[c]) add("close-why", c); });
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { n: v.length, ex: v.slice(0, 3) }]));
  });
  t.check(!banks.not4 && !banks.dupopt, "every written question (RCM Basics, playbooks, specialties, call vignettes) has four different options", banks);
  t.check(!banks.whylen && !banks.whyempty, "every written question has one non-empty why-not per wrong option, in step with its wrong options", banks);
  t.check(!banks.dupquestion && !banks.noex, "no written question is listed twice and every one has an explanation", banks);
  t.check(!banks.calldup && !banks.callwhy && !banks.callnowhy && !banks.callid, "every scripted call turn has three different wrong options, three why-nots and an explanation", banks);
  t.check(!banks["scen-denial"] && !banks["close-why"], "every call vignette points to a real denial and every generated call close has a why-not", banks);

  /* ---------- 4. filters are honoured ---------- */
  const filt = await page.evaluate(() => {
    const out = {}, add = (k, v) => { (out[k] = out[k] || []).push(v); };
    for (const f of fams) for (let i = 0; i < 40; i++) {
      buildRoundAR(f).forEach(q => { if (q.cat !== f) add("theory-cat", f + " got " + q.cat); });
      buildFamilyCall(f).forEach(q => { if (q.d && q.d.family !== f) add("fcall-fam", f + " got " + q.d.family); });
      buildFamilyKind(f, "scenario").forEach(q => { if (q.d && q.d.family !== f) add("fscen-fam", f + " got " + q.d.family); });
    }
    for (const tp of RCM_TOPICS) for (let i = 0; i < 20; i++) buildRoundRCM(tp).forEach(q => { if (q.cat !== tp) add("rcm-cat", tp + " got " + q.cat); });
    for (const tp of sopTopics()) for (let i = 0; i < 20; i++) buildRoundSOP(tp).forEach(q => { if (q.cat !== tp) add("sop-cat", tp + " got " + q.cat); });
    for (const tp of specTopics()) for (let i = 0; i < 20; i++) buildRoundSpec(tp).forEach(q => { if (q.cat !== tp) add("spec-cat", tp + " got " + q.cat); });
    for (const f of SCEN_FAMS) for (let i = 0; i < 40; i++) buildScenarioRound(f, 10).forEach(q => { if (q.cat !== f) add("scen-cat", f + " got " + q.cat); });
    for (const f of fams) for (let i = 0; i < 10; i++) { const n = buildRoundAR(f).length; if (n === 0) add("empty", f); }
    for (const tp of RCM_TOPICS.concat(sopTopics(), specTopics())) { /* every chip has material */ }
    const emptyChips = RCM_TOPICS.filter(x => !buildRoundRCM(x).length).concat(sopTopics().filter(x => !buildRoundSOP(x).length), specTopics().filter(x => !buildRoundSpec(x).length));
    return { bad: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { n: v.length, ex: [...new Set(v)].slice(0, 3) }])), emptyChips };
  });
  t.check(!filt.bad["theory-cat"] && !filt.bad["empty"], "Denials theory rounds only hold questions of the chosen category", filt.bad);
  t.check(!filt.bad["fcall-fam"] && !filt.bad["fscen-fam"], "category call and scenario rounds only use denials of that category", filt.bad);
  t.check(!filt.bad["rcm-cat"] && !filt.bad["sop-cat"] && !filt.bad["spec-cat"], "RCM Basics, Purview SOPs and Specialties rounds only hold questions of the chosen topic chip", filt.bad);
  t.check(!filt.bad["scen-cat"], "Scenario rounds only hold cases of the chosen family", filt.bad);
  t.check(!filt.emptyChips.length, "every topic chip in the Quiz tab has questions behind it", filt.emptyChips);

  /* ---------- 5. scenario arithmetic ---------- */
  const math = await page.evaluate(() => {
    const out = { exLacks: 0, n: 0, medBad: [], medN: 0, payBad: 0, payN: 0 };
    SCEN_GEN.forEach(g => { for (let i = 0; i < 300; i++) { const x = g.make(); out.n++; const c = x.options[x.correct]; if (/^\$[\d,]+$/.test(c) && !(x.ex || "").includes(c)) out.exLacks++; } });
    const med = SCEN_GEN.find(g => g.fam === "Medicare & Medicaid" && g.make.toString().includes("2026 Part B deductible"));
    for (let i = 0; i < 2000; i++) {
      const x = med.make(); out.medN++;
      const m = /allowed <b>\$([\d,]+)<\/b>.*<b>\$([\d,]+)<\/b> of the 2026/.exec(x.q), A = +m[1].replace(/,/g, ""), D = +m[2];
      const right = Math.min(A, D + (A - D) * 0.2 > A ? A : D + Math.max(0, A - D) * 0.2), marked = +x.options[x.correct].replace(/[$,]/g, "");
      if (Math.abs(marked - right) > 0.5) out.medBad.push({ A, D, marked, right, ex: x.ex });
    }
    const pay = SCEN_GEN.filter(g => g.fam === "Payment math");
    pay.forEach(g => { for (let i = 0; i < 200; i++) { const x = g.make(); out.payN++; const nums = (H.strip(x.q).match(/\$[\d,]+/g) || []).map(v => +v.replace(/[$,]/g, "")); const opt = x.options[x.correct]; if (/^\$[\d,]+$/.test(opt) && +opt.replace(/[$,]/g, "") < 0) out.payBad++; } });
    return { exLacks: out.exLacks, n: out.n, medBad: out.medBad.length, medN: out.medN, medSample: out.medBad[0], payBad: out.payBad };
  });
  t.check(math.exLacks === 0, "a scenario's explanation always shows the marked dollar answer (" + math.n + " cases)", math.exLacks);
  t.check(math.payBad === 0, "payment math scenarios never mark a negative amount as the answer", math.payBad);
  t.check(math.medBad === 0, "Medicare deductible scenario: the patient never owes more than the allowed amount", { wrong: math.medBad + " of " + math.medN, sample: math.medSample });

  /* ---------- 6. a new set is really a new set; sizes match what the page says ---------- */
  const sets = await page.evaluate(() => {
    const out = { same: [], short: [] };
    /* the text a quiz box shows; RCM topic chips in the Quiz tab have no box and promise nothing */
    const said = sel => { const b = sel && document.querySelector(sel + " .dq-head span"); return sel ? (b ? b.textContent : "MISSING BOX") : ""; };
    const same = (name, fn, sel) => { let c = 0; for (let i = 0; i < 100; i++) { const a = fn().map(x => x.q).sort().join("|"), b = fn().map(x => x.q).sort().join("|"); if (a === b) c++; } const txt = said(sel), promise = /(new|different) set every time/i.test(txt);
      if (c > 50 && promise || txt === "MISSING BOX") out.same.push(name + " " + c + "/100 :: " + txt.slice(0, 80)); else if (c <= 50 && sel && !promise) out.lost.push(name + " :: " + txt.slice(0, 80)); };
    out.lost = [];
    SOP_CLIENTS.forEach(c => c.modules.forEach(m => same("playbook " + m.short, () => { const p = sopPool(m.short); return shuffle(p).slice(0, sopQuizSize(p)); }, '#sopTree .dayquiz[data-smod="' + m.short + '"]')));
    specTracks().forEach(c => c.modules.forEach(m => same("specialty " + m.short, () => { const p = specPool(m.short); return shuffle(p).slice(0, sopQuizSize(p)); }, '#specTree .dayquiz[data-xmod="' + m.short + '"]')));
    B_DAYS.forEach(d => same("day " + d, () => { const p = dayPool(d); return shuffle(p).slice(0, Math.min(dayQuizSize(d), p.length)); }, '#basicsTree .dayquiz[data-day="' + d + '"]'));
    RCM_TOPICS.forEach(tp => same("RCM topic " + tp, () => buildRoundRCM(tp), null));
    fams.forEach(f => same("denial category " + f, () => buildRoundAR(f), '#browseList .dayquiz[data-fam="' + f + '"]'));
    fams.forEach(f => { const sizes = []; for (let i = 0; i < 30; i++) sizes.push(buildRoundAR(f).length); const n = +(said('#browseList .dayquiz[data-fam="' + f + '"]').match(/^Theory: (\d+) /) || [])[1]; if (Math.max(...sizes) !== n || Math.min(...sizes) !== n) out.short.push(f + " gives " + Math.min(...sizes) + " to " + Math.max(...sizes) + " but the box says " + n); });
    const box = document.querySelector('#browseList .dayquiz[data-fam="Timely filing"] .dq-head span');
    out.tfText = box ? box.textContent : "";
    out.day = B_DAYS.filter(d => dayPool(d).length < dayQuizSize(d));
    out.sop = []; SOP_CLIENTS.forEach(c => c.modules.forEach(m => { if (sopPool(m.short).length < sopQuizSize(sopPool(m.short))) out.sop.push(m.short); }));
    return out;
  });
  t.check(!sets.day.length && !sets.sop.length, "each day quiz and playbook assessment has at least as many questions in its pool as the page promises", sets);
  t.check(!sets.short.length, "a denial category quiz gives the number of questions its box promises", { short: sets.short, text: sets.tfText });
  t.check(!/\b1 denials\b/.test(sets.tfText), "the category quiz card reads correctly for a category with one denial (not '1 denials')", sets.tfText);
  t.check(!sets.same.length, "'a new set every time' is only promised where New set / retry really gives a different set (a pool no bigger than the round says the same questions come in a new order)", sets.same);
  t.check(!sets.lost.length, "where the pool is bigger than the round, the quiz box still says a new set every time", sets.lost);

  /* ---------- 7. real screens: score, percentage, why-not after a wrong pick ---------- */
  await page.evaluate(() => {
    window.__cap = {}; const wrap = (n) => { const f = window[n]; window[n] = function () { const r = f.apply(this, arguments); window.__cap[n] = r; return r; }; };
    ["buildEverything", "buildCallsFor", "buildScenarioRound"].forEach(wrap);
    window.__copied = ""; window.copy = x => { window.__copied = x; };
  });

  /* helper: play a quiz inside one area. wrongEvery = answer wrong on every Nth question. */
  async function play(areaSel, wrongEvery, startSel) {
    if (startSel) await page.click(startSel);
    await page.waitForSelector(areaSel + " .opt");
    const log = [];
    for (let guard = 0; guard < 60; guard++) {
      const info = await page.evaluate(sel => {
        const a = document.querySelector(sel); const o = a.querySelector(".opt"); if (!o) return null;
        return { head: a.querySelector(".qmeta span").textContent, n: a.querySelectorAll(".opt").length };
      }, areaSel);
      if (!info) break;
      const m = /Question (\d+) of (\d+)/.exec(info.head), k = +m[1], total = +m[2];
      const wrong = wrongEvery && k % wrongEvery === 0;
      /* find which option is right through the hidden state: click, then read the classes */
      const pick = wrong ? 0 : 0;
      await page.click(areaSel + " .opt >> nth=" + pick);
      const after = await page.evaluate(sel => {
        const a = document.querySelector(sel), opts = [...a.querySelectorAll(".opt")];
        return { texts: opts.map(o => o.querySelector("span:last-child").textContent), right: opts.findIndex(o => o.classList.contains("right")), wrongIx: opts.findIndex(o => o.classList.contains("wrong")),
          fb: (a.querySelector(".dqfb") || a.querySelector("#fb")).textContent, score: a.querySelector(".score").textContent };
      }, areaSel);
      log.push({ k, total, after });
      const nextSel = areaSel + " .dqnext, " + areaSel + " #nextQ";
      await page.click(nextSel);
      await page.waitForTimeout(20);
      if (k === total) break;
    }
    return log;
  }

  /* Everything mix: pick A every time and check bookkeeping against what the page marked */
  await tab(page, "quizPanel");
  await page.click('.qtype[data-type="all"]');
  const logAll = await play("#allArea", 0, null);
  const resAll = await page.evaluate(() => ({ big: document.querySelector("#allArea .big").textContent, pct: document.querySelector("#allArea .pct").textContent, miss: (document.querySelector("#allArea .misslist h4") || {}).textContent || "" }));
  const okCount = logAll.filter(l => l.after.wrongIx < 0).length;
  const n = logAll.length;
  t.check(n >= 9, "Everything round plays through (" + n + " questions)", n);
  t.check(logAll.every((l, i) => l.after.score === "Score: " + logAll.slice(0, i + 1).filter(x => x.after.wrongIx < 0).length + " / " + (i + 1)), "Everything round: the running score after each answer is right", logAll.map(l => l.after.score).join(" ; "));
  t.check(resAll.big === okCount + " / " + n && resAll.pct === Math.round(okCount / n * 100) + "% correct", "Everything round: final score and percentage match the answers given", { resAll, okCount, n });
  t.check(resAll.miss === "Review these (" + (n - okCount) + ")" || (n === okCount && resAll.miss === ""), "Everything round: the review list counts exactly the missed questions", resAll.miss);
  t.check(logAll.every(l => l.after.wrongIx < 0 ? /^Correct\./.test(l.after.fb) : /^Not quite — the answer is [ABCD]\./.test(l.after.fb)), "after every pick the feedback says Correct or names the right letter", logAll.filter(l => !/^(Correct\.|Not quite — the answer is [ABCD]\.)/.test(l.after.fb)).slice(0, 2));
  t.check(logAll.every(l => l.after.right >= 0 && (l.after.wrongIx < 0 || ("ABCD"[l.after.right] && l.after.fb.includes("the answer is " + "ABCD"[l.after.right])))), "the letter named in the feedback is the option marked right on screen", null);

  /* the why-not shown after a wrong pick must be the one for the picked option */
  const whyChecks = await page.evaluate(() => {
    const out = { checked: 0, bad: [] };
    const kinds = [() => buildRoundAR("All"), () => buildRoundRCM("All"), () => buildRoundSOP("All"), () => buildRoundSpec("All"), () => buildEverything(), () => buildCallRound(8), () => buildFamilyCall(pick(fams))];
    for (let rep = 0; rep < 60; rep++) for (const f of kinds) for (const q of f()) {
      for (let k = 0; k < q.options.length; k++) {
        if (k === q.correct) continue;
        const html = fbHtml(q, k), div = document.createElement("div"); div.innerHTML = html; const txt = div.textContent;
        out.checked++;
        const expect = q.whyNot && q.whyNot[q.options[k]];
        if (expect && !txt.includes(expect)) out.bad.push("missing why-not for " + q.options[k]);
        if (expect && !txt.includes("Why not " + "ABCD"[k] + ":")) out.bad.push("wrong letter for " + q.options[k]);
        if (q.whyNot) Object.entries(q.whyNot).forEach(([opt, w]) => { if (opt !== q.options[k] && txt.includes(w) && !(expect && expect.includes(w)) && !(q.ex && q.ex.includes(w))) out.bad.push("shows another option's why-not: " + w.slice(0, 50)); });
      }
    }
    out.bad = [...new Set(out.bad)].slice(0, 4);
    return out;
  });
  t.check(whyChecks.checked > 10000 && !whyChecks.bad.length, "after a wrong pick the page shows the why-not of the picked option, under the picked letter (" + whyChecks.checked + " wrong picks tried)", whyChecks.bad);

  /* Theory tab: score, percent and verdict */
  await page.click('.qtype[data-type="theory"]');
  await page.evaluate(() => startQuizUI("ar", "All"));
  const th = await page.evaluate(async () => {
    const out = { ok: 0 }, n = QZ.qs.length;
    const wantWrong = new Set([2, 5, 7]);
    for (let i = 0; i < n; i++) {
      const q = QZ.qs[QZ.i], right = q.correct, ix = wantWrong.has(i) ? (right + 1) % q.options.length : right;
      document.querySelectorAll("#quizArea .opt")[ix].click();
      if (ix === right) out.ok++;
      out["s" + i] = document.querySelector("#quizArea .score").textContent;
      document.querySelector("#nextQ").click();
    }
    out.n = n; out.big = document.querySelector("#quizArea .big").textContent; out.pct = document.querySelector("#quizArea .pct").textContent; out.verdict = document.querySelector("#quizArea h3").textContent;
    out.miss = [...document.querySelectorAll("#quizArea .misslist h4")].map(x => x.textContent);
    return out;
  });
  t.check(th.big === th.ok + " / " + th.n && th.pct === Math.round(th.ok / th.n * 100) + "% correct", "Theory tab: final score and percentage match the answers given (" + th.big + ", " + th.pct + ")", th);
  t.check(th.n === 10 && th.ok === 7 && th.verdict === "Solid", "Theory tab: 7 of 10 gives 70% and the Solid verdict", th);
  t.check(th.s0 === "Score: 1 / 1" && th.s2 === "Score: 2 / 3" && th.s9 === "Score: 7 / 10", "Theory tab: the running score updates after each answer", [th.s0, th.s2, th.s9]);

  /* day quiz and playbook assessment through their real buttons */
  await tab(page, "basicsPanel");
  const dayRes = await page.evaluate(async () => {
    document.querySelectorAll("#basicsTree details").forEach(d => d.open = true);
    const box = document.querySelector("#basicsTree .dayquiz"), area = box.querySelector(".dqarea");
    box.querySelector("[data-start]").click();
    const n = +/of (\d+)/.exec(area.querySelector(".qmeta span").textContent)[1], day = box.dataset.day, promised = dayQuizSize(day);
    const stems = [];
    let ok = 0;
    for (let i = 0; i < n; i++) {
      stems.push(area.querySelector(".qtext").textContent);
      const opts = [...area.querySelectorAll(".opt")]; opts[0].click();
      if (area.querySelector(".opt.right") === opts[0]) ok++;
      area.querySelector(".dqnext").click();
    }
    return { n, promised, uniq: new Set(stems).size, ok, big: area.querySelector(".big").textContent, pct: area.querySelector(".pct").textContent };
  });
  t.check(dayRes.n === dayRes.promised && dayRes.uniq === dayRes.n, "Day 1 quiz has the promised number of questions and none repeats (" + dayRes.n + ")", dayRes);
  t.check(dayRes.big === dayRes.ok + " / " + dayRes.n && dayRes.pct === Math.round(dayRes.ok / dayRes.n * 100) + "% correct", "Day 1 quiz: final score and percentage match the answers given", dayRes);

  await tab(page, "sopPanel");
  const sopRes = await page.evaluate(() => {
    document.querySelectorAll("#sopTree details").forEach(d => d.open = true);
    const box = document.querySelector("#sopTree .dayquiz[data-smod]"), area = box.querySelector(".dqarea");
    box.querySelector("[data-start]").click();
    const n = +/of (\d+)/.exec(area.querySelector(".qmeta span").textContent)[1], short = box.dataset.smod;
    let ok = 0, wrongCat = 0;
    for (let i = 0; i < n; i++) { const opts = [...area.querySelectorAll(".opt")]; if (area.querySelector(".cat").textContent !== short) wrongCat++; opts[i % 4].click(); if (area.querySelector(".opt.right") === opts[i % 4]) ok++; area.querySelector(".dqnext").click(); }
    return { n, ok, wrongCat, short, big: area.querySelector(".big").textContent, pct: area.querySelector(".pct").textContent };
  });
  t.check(sopRes.big === sopRes.ok + " / " + sopRes.n && sopRes.pct === Math.round(sopRes.ok / sopRes.n * 100) + "% correct" && !sopRes.wrongCat, "Playbook module assessment: questions come from that module and the final score and percentage are right", sopRes);

  /* copy-as-text carries the right score and the why-not of the picked option */
  const copied = await page.evaluate(() => { document.querySelector("#sopTree .dqcopy").click(); return window.__copied; });
  t.check(/Score: \d+ \/ \d+ \(\d+%\)/.test(copied) && !/undefined|NaN/.test(copied), "Copy as text of a finished assessment shows the score line and no broken text", copied.slice(0, 160));

  /* ---------- 8. call quiz screens ---------- */
  await tab(page, "quizPanel");
  await page.click('.qtype[data-type="call"]');
  const call = await page.evaluate(() => {
    const out = { bad: [] };
    for (const f of ["All calls", "Scripted calls"].concat(fams)) for (let i = 0; i < 30; i++) {
      const qs = buildCallsFor(f);
      if (!qs.length) { out.bad.push("empty " + f); continue; }
      qs.forEach((q, k) => {
        const pre = document.createElement("div"); pre.innerHTML = q.pre || "";
        if (!pre.querySelector(".callline.now")) out.bad.push("no current line " + f);
        const heads = pre.querySelectorAll(".callline"), lastRep = pre.querySelector(".callline.now span");
        /* what the learner is shown as 'You' earlier in the call must be the right answer of that earlier turn */
        const you = [...pre.querySelectorAll(".callline.you span")].map(x => x.textContent);
        const prior = qs.slice(0, k).filter(p => p.pre && H.strip(p.pre).split("turn ")[0] === H.strip(q.pre).split("turn ")[0]);
        you.forEach((y, j) => { const p = prior[j]; if (p && p.options[p.correct] !== y && j < prior.length) out.bad.push("transcript says you said '" + y.slice(0, 40) + "' but right answer was '" + p.options[p.correct].slice(0, 40) + "'"); });
      });
    }
    out.bad = [...new Set(out.bad)].slice(0, 4);
    return out;
  });
  t.check(!call.bad.length, "in every call round the 'You' lines shown in the transcript are the right answers of the earlier turns", call.bad);

  /* the app must not have thrown anywhere along the way */
  t.check(!errors.length, "no page errors while running all of this", errors);

  await browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  hunt-quiz crashed  ->  " + e.stack); process.exitCode = 1; });
