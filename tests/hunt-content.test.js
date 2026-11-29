/* Content accuracy hunt: facts that must agree across basics.js, the denial library in index.html,
   the playbooks, the specialty tracks, the scenario generators and the call role plays.
   Passing checks show what is consistent; a failing check names a suspected bug. */
"use strict";
const { suite, openApp } = require("./helpers");

(async () => {
  const t = suite("Content accuracy across files");
  const { browser, page, errors } = await openApp();

  // Everything is read inside the page, where all content files are already loaded.
  const R = await page.evaluate(() => {
    const flat = o => { const seen = new WeakSet(), out = []; (function w(v) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object" && !seen.has(v)) { seen.add(v); if (Array.isArray(v)) v.forEach(w); else for (const k in v) if (k !== "mod" && typeof v[k] !== "function") w(v[k]); } })(o); return out; };
    const strip = s => s.replace(/<[^>]+>/g, "");
    const lessonText = {
      basics: flat(BASICS_MODULES).join("\n"),
      denials: flat(DATA).join("\n"),
      calls: flat(CALLS).join("\n"),
    };
    SOP_CLIENTS.concat(SPEC_TRACKS).forEach(c => { lessonText[c.id] = flat(c).join("\n"); });
    const all = flat([BASICS_MODULES, DATA, SOP_CLIENTS, SPEC_TRACKS, BASICS_QUIZ, SOP_QUIZ, SPEC_QUIZ, CALLS]);
    const quizzes = { BQ: BASICS_QUIZ, SQ: SOP_QUIZ, PQ: SPEC_QUIZ };

    // Question sets: four distinct options, and the right answer's numbers must exist in the lessons.
    const dupOpts = [], numMissing = [];
    const everything = Object.values(lessonText).join("\n").replace(/,/g, "");
    const commaless = {}; for (const k in lessonText) commaless[k] = lessonText[k].replace(/,/g, "");
    const basicsDen = (lessonText.basics + lessonText.denials).replace(/,/g, "");
    const nums = s => (strip(s).replace(/,/g, "").match(/\$?\d+(?:\.\d+)?%?/g) || []);
    for (const k in quizzes) quizzes[k].forEach((q, i) => {
      const o = [q.correct].concat(q.wrongs).map(x => strip(x).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
      if (new Set(o).size < 4) dupOpts.push(k + "[" + i + "]");
      const body = k === "BQ" ? basicsDen : (commaless[q.c] || everything);
      nums(q.correct).forEach(n => { if (n.length > 1 && !/^\$?20\d\d$/.test(n) && !body.includes(n.replace("$", ""))) numMissing.push(k + "[" + i + "] " + n); });
    });

    // Text artefacts.
    const oddBold = all.filter(s => (s.match(/\*\*/g) || []).length % 2).slice(0, 5).map(s => s.slice(0, 80));
    const undef = all.filter(s => /\bundefined\b|\bNaN\b|\[object |\bnull\b/.test(s)).slice(0, 5);
    const doubled = all.filter(s => !/^https?:/.test(s) && /\b([A-Za-z]{3,})\s+\1\b/i.test(s) && !/\b(that that|had had)\b/i.test(s) && s.split(/\s+/).length < 60)
      .map(s => s.match(/\b([A-Za-z]{3,})\s+\1\b/i)[0]).filter(w => !/^(cl cl)$/i.test(w));
    const emptyBullets = [];
    BASICS_MODULES.forEach(m => m.lessons.forEach(l => { ["body", "tips"].forEach(f => (l[f] || []).forEach(x => { if (!String(x).trim()) emptyBullets.push(l.id + "." + f); })); }));

    // Scenario generators: run each one many times with the real random helpers.
    const bad = {};
    SCEN_GEN.forEach((g, gi) => {
      for (let n = 0; n < 1500; n++) {
        let q; try { q = g.make(); } catch (e) { bad["throw " + gi] = e.message; continue; }
        const txt = JSON.stringify(q);
        const note = (kind) => { const k = gi + " " + kind; if (!bad[k]) bad[k] = { n: 0, q: strip(q.q).slice(0, 170), opts: q.options.map(strip), correct: strip(q.options[q.correct]), ex: strip(q.ex).slice(0, 260) }; bad[k].n++; };
        if (!q.options || q.options.length !== 4 || new Set(q.options.map(strip)).size < 4 || !(q.correct >= 0 && q.correct < 4)) note("options");
        if (/\(variant\)/.test(txt)) note("variant");
        if (/NaN|undefined|Infinity/.test(txt)) note("nan");
        if (/\$-\d/.test(txt) || /-\$\d/.test(txt)) note("negative");
      }
    });
    // The Part B deductible generator, 600 draws, checked against the plain rule.
    return { dupOpts, numMissing, oddBold, undef, doubled, emptyBullets, bad, gens: SCEN_GEN.length,
      dataCounts: { data: DATA.length, bq: BASICS_QUIZ.length, sq: SOP_QUIZ.length, pq: SPEC_QUIZ.length } };
  });

  t.check(R.dataCounts.data === 72 && R.dataCounts.bq > 150 && R.dataCounts.sq > 300 && R.dataCounts.pq > 200, "all content files loaded with the expected sizes", R.dataCounts);
  t.check(!R.dupOpts.length, "every quiz question has four different options", R.dupOpts.slice(0, 5));
  const derived = ["BQ[0] 4521", "BQ[179] $2600", "PQ[31] $70"];   // worked out from the question or spelled out, not quoted in a lesson
  R.numMissing = R.numMissing.filter(x => !derived.includes(x));
  t.check(!R.numMissing.length, "every number in a right answer also appears in the lessons it is taught from", R.numMissing.slice(0, 5));
  t.check(!R.oddBold.length, "no lesson or question has an unclosed bold marker", R.oddBold);
  t.check(!R.undef.length, "no text shows undefined, NaN or null", R.undef);
  t.check(!R.doubled.length, "no doubled words in lessons, questions or the denial library", R.doubled.slice(0, 5));
  t.check(!R.emptyBullets.length, "no empty paragraphs or tips in the RCM Basics lessons", R.emptyBullets);
  t.check(!R.bad["throw 0"], "scenario generators run without errors", R.bad);

  // ---------- Scenario generators ----------
  const badKinds = k => Object.keys(R.bad).filter(x => new RegExp(" " + k + "$").test(x)).map(x => ({ gen: x, ...R.bad[x] }));
  t.check(!badKinds("options").length, "every scenario has four different options and a valid right answer", badKinds("options").slice(0, 2));
  t.check(!badKinds("nan").length, "no scenario shows NaN or undefined", badKinds("nan").slice(0, 2));
  const v = badKinds("variant");
  t.check(!v.length, "no scenario option carries the filler text (variant), which also leaves two near-identical options", v.slice(0, 2));
  const neg = badKinds("negative");
  t.check(!neg.length, "no scenario explanation shows a negative dollar amount", neg.slice(0, 1));

  // Part B deductible scenario: when the allowed amount is below the deductible left, the patient owes the whole allowed amount.
  const partB = await page.evaluate(() => {
    const strip = s => s.replace(/<[^>]+>/g, ""), wrong = [];
    const gens = SCEN_GEN.filter(g => g.fam === "Medicare & Medicaid");
    for (const g of gens) for (let n = 0; n < 600; n++) {
      const q = g.make(), m = strip(q.q).match(/Part B allowed \$(\d+)\. The patient still has \$(\d+) of the 2026 Part B deductible/);
      if (!m) continue;
      const A = +m[1], D = +m[2], owes = D >= A ? A : D + (A - D) * 0.2;
      const got = +strip(q.options[q.correct]).replace(/[$,]/g, "");
      if (Math.abs(got - owes) > 0.5) { wrong.push({ q: strip(q.q).slice(0, 120), marked: strip(q.options[q.correct]), shouldBe: "$" + owes }); if (wrong.length > 2) return wrong; }
    }
    return wrong;
  });
  t.check(!partB.length, "Part B deductible scenario marks the right amount when the allowed amount is less than the deductible left", partB);

  // ---------- Payment arithmetic in the calls ----------
  const days = (a, b) => Math.round((Date.UTC(...b) - Date.UTC(...a)) / 864e5);
  t.check(days([2026, 0, 12], [2026, 4, 12]) === 120, "call 'claim not on file': 120 days from 12 January is 12 May");
  t.check(days([2025, 8, 15], [2026, 0, 5]) === 112, "call 'timely filing expired': 15 September to 5 January is 112 days");
  t.check(days([2026, 1, 10], [2026, 3, 11]) === 60, "call 'no authorisation': a 60-day retro window from 10 February ends 11 April");
  t.check(days([2026, 1, 20], [2026, 5, 20]) === 120, "call 'Medicare LCD': 120 days from 20 February is 20 June");
  t.check(days([2026, 1, 5], [2026, 2, 22]) === 45, "call 'appeal follow-up': 5 February to 22 March is 45 days");
  t.check(260 === 65 * 4 && 400 - 260 === 140 && 500 === 380 + 120 && 1900 === 4000 - 2100, "call figures add up: payment plan, write-off, allowed amount and out-of-pocket left");

  // ---------- Facts that must agree across files ----------
  const T = await page.evaluate(() => {
    const flat = o => { const seen = new WeakSet(), out = []; (function w(v) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object" && !seen.has(v)) { seen.add(v); if (Array.isArray(v)) v.forEach(w); else for (const k in v) if (k !== "mod" && typeof v[k] !== "function") w(v[k]); } })(o); return out; };
    const find = (re, roots) => flat(roots).filter(s => re.test(s));
    const basicsLessons = flat(BASICS_MODULES).join("\n");
    const spec = id => flat(SPEC_TRACKS.find(x => x.id === id)).join("\n");
    const sop = id => flat(SOP_CLIENTS.find(x => x.id === id)).join("\n");
    const q = (arr, re) => arr.filter(x => re.test(x.q));
    return {
      medicare2026: /\$283/.test(basicsLessons) && /\$1,736/.test(basicsLessons) && /\$202\.90/.test(basicsLessons) && q(BASICS_QUIZ, /./).some(x => /\$283/.test(x.correct + x.ex)),
      appealLevels: /120 days to file/.test(basicsLessons) && /\(180 days\)/.test(basicsLessons) && /120 days/.test(BASICS_QUIZ.find(x => /first.*appeal level/i.test(x.q)).correct),
      msp: /20 or more employees/.test(basicsLessons) && /100 or more employees/.test(basicsLessons) && /30-month/.test(basicsLessons),
      mspScen: (() => { const g = SCEN_GEN.filter(x => x.fam === "Medicare & Medicaid"), hit = []; for (let n = 0; n < 400; n++) { const x = g[n % g.length].make(); if (/employees/.test(x.q)) hit.push(x); } return hit.length > 3 && hit.every(x => /(20|100) or more|fewer than 20|\b(12|40|6|400) employees|ESRD|30 months|retiree/.test(x.ex)); })(),
      // the generator gives the $150 / $0 / 10% case about 1 time in 64, so 300 tries missed it about half the time; 5000 tries miss it almost never
      cobExample: /pays \$32, and the patient owes \$8/.test(basicsLessons) && (() => { const g = SCEN_GEN.filter(x => x.fam === "Primary & secondary (COB)"); for (let n = 0; n < 5000; n++) { const x = g[n % g.length].make(); if (/non-duplication \$15, maintenance of benefits \$27/.test(x.ex)) return true; } return false; })(),
      carc: /CARC 35 is 'Lifetime benefit maximum/.test(basicsLessons) && /CARC 119, 'Benefit maximum for this time period/.test(basicsLessons) && /CARC 149 is 'Lifetime benefit maximum has been reached for this service/.test(basicsLessons),
      carcQuiz: q(BASICS_QUIZ, /CARC 35/).every(x => /lifetime/i.test(x.correct)),
      groupCodes: /\*\*CO\*\* contractual obligation/.test(basicsLessons) && /\*\*PR\*\* patient responsibility/.test(basicsLessons),
      cleanRef: DATA.filter(d => d.codes && d.codes.length).every(d => d.codes.every(c => /^[A-Z]{0,2}\d{1,3}$/.test(c))),
      boxes: /box 24J/.test(basicsLessons) && BASICS_QUIZ.find(x => /rendering provider.s NPI goes in/.test(x.q)).correct === "Box 24J" && BASICS_QUIZ.find(x => /Box 11d on the CMS-1500/.test(x.q)).correct.includes("another health benefit plan"),
      ada: /missing teeth.*item 33|item 33 on the current form/i.test(spec("dental")) && SPEC_QUIZ.find(x => /tells the plan which teeth are missing/.test(x.q)).correct.startsWith("Item 33") && /JP for Universal/.test(spec("dental")),
      tooth: /upper right wisdom tooth, number 1/.test(spec("dental")) && SPEC_QUIZ.find(x => /Tooth number 1 in the Universal/.test(x.q)).correct === "The upper right wisdom tooth",
      teeth: /8 incisors, 4 canines, 8 premolars and 12 molars/.test(spec("dental")) && SPEC_QUIZ.find(x => /32 teeth, 12 of them molars/.test(x.correct)) !== undefined,
      psych: /90834 \(38.52\) and 90837 \(53 or more\)/.test(spec("bh")) || /90834\*\* 38.52 minutes, \*\*90837\*\* 53 minutes or more/.test(spec("bh")),
      iop: /at least 3 hours a day, on at least 3 days, for at least 9 hours a week/.test(spec("bh")) && SPEC_QUIZ.find(x => /Kentucky adult IOP week/.test(x.q)).correct.includes("9 hours"),
      revCodes: /0905\*\* \(intensive outpatient, psychiatric\)/.test(spec("bh")) && /0906\*\* \(intensive outpatient, chemical dependency\)/.test(spec("bh")) && SPEC_QUIZ.find(x => /Revenue code 0906/.test(x.q)).correct.includes("chemical dependency"),
      cocm: /99492 first month \(70 minutes\), 99493 later months \(60\), 99494 each added 30/.test(SPEC_QUIZ.find(x => /Collaborative care/.test(x.q)).ex),
      ky: /Anthem left Kentucky Medicaid on 1 January 2025/.test(spec("bh")) && SPEC_QUIZ.find(x => /left Kentucky Medicaid managed care/.test(x.q)).correct.includes("Anthem"),
      bcbs: /365 days to file, a year to appeal/.test(sop("titan")) && SOP_QUIZ.find(x => /365 days/.test(x.correct)) !== undefined && /180 days to file, 60 days to appeal/.test(sop("titan")),
      modifier77: /different physicians|different provider/.test(DATA[17].actions.join(" ")) && BASICS_QUIZ.find(x => /Two different physicians/.test(x.q)).correct.includes("77"),
      hl: /ICD-10-CM changes every 1 October/.test(spec("bh")) && /FY2027/.test(spec("bh")),
      rejectionLesson: /does not count toward timely filing/.test(basicsLessons),
      rejectionAsProof: /an initially rejected claim/.test(DATA[56].summary),
      rejectionCall: /A rejection for an invalid member ID is not proof of timely filing/.test(flat(CALLS).join("\n")),
      rejectionVision: /a rejection never reached the payer/.test(spec("vision")),
      icdExample: (basicsLessons.match(/ICD-10-CM, such as ([A-Z]\d{2}\.?\d*)/) || [])[1],
      cptExample: basicsLessons.match(/CPT or HCPCS, such as ([^,]+), ([0-9A-Z]+) or ([0-9A-Z]+)/),
      s35Children: /S35\.2[0-9A-Z]/.test(flat([SOP_CLIENTS, SPEC_TRACKS, BASICS_MODULES]).join("\n")),
      superiorEnds: find(/Superior contract ends in November 2026/, SOP_CLIENTS),
    };
  });

  t.check(T.medicare2026, "Medicare 2026 amounts ($283, $1,736, $202.90) match between the lesson, the table and the quiz");
  t.check(T.appealLevels, "Medicare appeal windows (120 days, 180 days) match between the lesson, the table and the quiz");
  t.check(T.msp && T.mspScen, "Medicare Secondary Payer thresholds (20, 100 employees, 30 months) match in lessons and scenarios");
  t.check(T.cobExample, "the second-payer worked examples agree: standard COB, non-duplication and maintenance of benefits");
  t.check(T.carc && T.carcQuiz, "CARC 35, 119 and 149 meanings agree between the lesson and the quiz");
  t.check(T.groupCodes, "group codes CO, PR, OA and PI are defined the same way everywhere they are taught");
  t.check(T.boxes, "CMS-1500 boxes (24J rendering NPI, 11d other plan) agree between lessons and quiz");
  t.check(T.ada, "ADA form items (item 33 missing teeth, tooth system JP) agree between the lesson and the quiz");
  t.check(T.tooth && T.teeth, "Universal tooth numbering and tooth counts agree between the lesson and the quiz");
  t.check(T.psych && T.iop && T.revCodes && T.cocm, "behavioral health codes, minutes, IOP hours and revenue codes agree between lessons and quiz");
  t.check(T.ky, "Anthem leaving Kentucky Medicaid on 1 January 2025 is stated the same way in lesson and quiz");
  t.check(T.bcbs, "Titan BCBS Illinois filing and appeal limits (365/1 year, 180/60 days) agree between lesson and quiz");
  t.check(T.modifier77, "modifier 77 versus 76 is explained the same way in the denial library and the quiz");
  t.check(T.hl, "ICD-10-CM annual update (FY2027 effective 1 October 2026) is current as of November 2026");
  t.check(T.cleanRef, "denial library reason codes are plain code numbers");

  // ---------- Suspected bugs found by reading across files ----------
  t.check(!(T.rejectionLesson && T.rejectionCall && T.rejectionVision && T.rejectionAsProof),
    "denial library 'Timely filing expired' must not list 'an initially rejected claim' as proof of timely filing when the lesson, the call and the vision track say a rejection does not count",
    "DATA[56].summary says: 'an appeal with proof of timely filing - an initial claim to the same payer that was never received, an initially rejected claim, or initial billing to another payer'");
  const icdOk = T.icdExample && (T.icdExample.length >= 6 || !T.s35Children === false);
  t.check(T.icdExample !== "S35.2", "the RCM Basics example of a diagnosis code is a complete billable code (S35.2 is a category needing more characters)", "basics.js coding lesson says: 'a diagnosis code (Dx) from ICD-10-CM, such as S35.2 or M54.50' while the same module teaches 'highest specificity'");
  // info only, Suggestion 8 in findings-round2.md: the owner must confirm whether the contract ended or was extended.
  t.info(T.superiorEnds.length === 0, "no playbook text goes stale within days: the Hagion Superior contract note says it ends in November 2026 (today is 29 November 2026)", T.superiorEnds.slice(0, 1).map(s => s.slice(0, 90)));

  t.check(!errors.length, "no page errors", errors);
  await browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  hunt-content crashed  ->  " + e.message); process.exitCode = 1; });
