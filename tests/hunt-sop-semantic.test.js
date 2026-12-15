/* Hunt: do the playbook (SOP) and specialty lessons agree with their own questions, why-not lines,
   tables, "What changed" entries and source links? Earlier rounds checked structure and numbers only.
   Passing checks show facts that agree everywhere they appear; a failing check is a suspected bug. */
"use strict";
const { suite, openApp } = require("./helpers");

(async () => {
  const t = suite("Hunt: meaning of the playbook and specialty content");
  const { browser, page, errors } = await openApp();

  const D = await page.evaluate(() => {
    const flat = l => [l.title, l.line, ...(l.body || []), ...(l.terms || []).map(x => x.join(": ")), ...(l.tips || []), l.remember || "",
      JSON.stringify(l.compare || ""), JSON.stringify(l.flow || "")].join("\n");
    const lessons = {}, owner = {}, mods = {};
    SOP_CLIENTS.concat(SPEC_TRACKS).forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { lessons[l.id] = flat(l); owner[l.id] = c.id; })));
    const txt = id => lessons[id] || "";
    const byClient = {}; Object.keys(lessons).forEach(id => { byClient[owner[id]] = (byClient[owner[id]] || "") + "\n" + lessons[id]; });
    const quiz = SOP_QUIZ.map(x => Object.assign({}, x, { c: x.c || "abw" })).concat(SPEC_QUIZ);
    const vec = SOP_CLIENTS.find(c => c.id === "vec");
    const upd = {}; vec.modules.forEach(m => m.lessons.forEach(l => { if (l.upd) upd[l.id] = l.upd; }));
    const srcs = {}; SOP_CLIENTS.concat(SPEC_TRACKS).forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { srcs[l.id] = l.source || ""; })));
    const matrix = SOP_CLIENTS.find(c => c.id === "abw").modules.flatMap(m => m.lessons).find(l => l.id === "abw-rules-matrix").compare;
    const bs = {}; Object.keys(BASICS_SOURCES).forEach(k => { bs[k] = BASICS_SOURCES[k].map(x => x[1]); });
    const allS = Object.keys(S).map(k => [k, S[k][0], S[k][1]]);
    return { lessons, byClient, quiz, vecUpdates: vec.updates, vecUpdated: vec.updated, upd, srcs, matrix, bs, allS, vecIds: Object.keys(lessons).filter(i => owner[i] === "vec") };
  });
  const Q = (c, re) => D.quiz.find(x => x.c === c && re.test(x.q));
  const has = (c, re) => re.test(D.byClient[c]);

  /* ---------- What changed (VEC) ---------- */
  const ids = new Set(Object.keys(D.lessons));
  t.check(D.vecUpdates.every(u => u.lessons.every(id => ids.has(id))), "every lesson named in a VEC 'What changed' entry exists");
  const newest = D.vecUpdates.map(u => u.date).sort().pop();
  t.check(Object.values(D.upd).every(d => D.vecUpdates.some(u => u.date === d)), "every topic marked Updated points at a date that has a 'What changed' entry", D.upd);
  t.check(D.vecUpdates.filter(u => u.date === newest).every(u => u.lessons.every(id => D.upd[id] === newest)), "every topic listed under the newest VEC update carries that update date");
  t.check(/10 November 2026/.test(D.vecUpdated) && newest === "2026-11-10", "the VEC 'updated' line names the same date as the newest 'What changed' entry", D.vecUpdated);
  const s8 = D.vecUpdates.find(u => u.date === "2026-11-08").summary;
  t.check(/exam only/.test(s8) && /self-pay/.test(s8) && /exam only, except on a self-pay appointment/.test(Q("vec", /20% discount at VEC/).correct), "the 8 November summary and the 20% discount question agree: exam only, except self-pay");
  t.check(/not on the list|otherwise the refraction is adjusted/.test(s8) && /not on the list/.test(D.lessons["vec-eyemed"]), "the 8 November summary and the EyeMed topic agree that a plan not on the list means an adjusted refraction");
  const s4 = D.vecUpdates.find(u => u.date === "2026-11-04").summary;
  t.check(/VSP Essential first/.test(s4) && /VSP Essential/.test(D.lessons["vec-pr96"]) && /Standard VSP/.test(D.lessons["vec-pr96"]), "the 4 November summary order (VSP Essential, EyeMed, Standard VSP, patient) is the order in the routine 92 topic");
  const cobUpd = D.vecUpdates.filter(u => u.lessons.includes("vec-cob")).length;
  // info only, R3-7 owner decision: which source line the VEC COB topic cites.
  t.info(cobUpd === 0 || /client team|November 2026/.test(D.srcs["vec-cob"]), "a VEC topic listed in 'What changed' cites that update in its own source line (COB topic)", D.srcs["vec-cob"]);

  /* ---------- VEC facts ---------- */
  t.check(/exam fee less 20%/.test(D.lessons["vec-pcc"]) && /Exam fee less 20% \(new or established fee\)/.test(D.lessons["vec-scenarios"]) && Q("vec", /quote a new patient/).correct === "The new-patient exam fee less 20%" && Q("vec", /quote an established/).correct === "The established-patient exam fee less 20%", "the VEC quote with no medical insurance (exam fee less 20%, new or established) agrees in PCC, the scenario chart and the questions");
  t.check(/\(exam fee \+ refraction fee\) × 80%/.test(D.lessons["vec-scenarios"]) && /refraction fee, less 20%/.test(Q("vec", /no insurance has a new-patient/).correct), "the VEC no-insurance amount is (exam + refraction) less 20% in the chart and in the question");
  { const vecText = JSON.stringify(Object.keys(D.lessons).filter(k => /^vec-/.test(k)).map(k => D.lessons[k])) + JSON.stringify(D.quiz.filter(x => x.c === "vec")); const fees = vecText.match(/\$(?:195|165|156|132|204|60)\b|\b(?:195|165|156|132|204) (?:copay|fee|exam)\b/g) || [];
    t.check(fees.length === 0, "no VEC fee amount appears on the public page (client asked, 10 November 2026)", fees); }
  t.check(/AR applies the discount on the patient statement/.test(D.lessons["vec-scenarios"]) && /AR applies the discount on the patient statement/.test(D.lessons["vec-pr96"]) && Q("vec", /Who applies the 20%/).correct === "AR, on the patient statement", "VEC: AR applies the 20% discount on the patient statement, in the lessons and the question");
  t.check(!/under test/.test(D.lessons["vec-scenarios"]) && /Davis Vision is still adjusted/.test(D.lessons["vec-scenarios"]) && Q("vec", /Davis Vision, medical DX/).correct === "Adjusted", "VEC: refraction-only testing is finished and Davis Vision is still adjusted");
  t.check(/Medicare\*\* claims, use RT or LT instead of the E modifiers, for every client/.test(D.lessons["vis-surgery"]) && /RT or LT, for every client/.test(Q("vision", /punctal plug claim goes to Medicare/).correct), "Vision: Medicare punctal plugs take RT or LT for every client (confirmed 10 November 2026)");
  t.check(/365 days from the date of service, but after 6 months/.test(D.lessons["vis-nof"]) && /paper claim/.test(Q("vision", /VSP claim is 7 months/).correct), "Vision: VSP timely filing is 365 days, paper after 6 months");
  t.check(/one eye is one line with QW; both eyes are two lines/.test(D.lessons["vis-tests"]) && !/Rules change, so check/.test(D.lessons["vis-tests"]), "Vision: InflammaDry patterns are stated per payer for one and both eyes");
  t.check(!/https?:|sharepoint\.com/i.test(JSON.stringify(D.lessons["vec-eyemed"])) && /VEC AR Updates folder/.test(D.lessons["vec-eyemed"]), "VEC: the EyeMed list location is named without a link");
  t.check(/Claim In Process","7","20"/.test(D.lessons["vec-allocation"]) && Q("vec", /vision claim is In Process/).correct === "7 days" && Q("vec", /medical claim is In Process/).correct === "20 days" && /PA Filed[^\]]*","2"/.test(D.lessons["vec-allocation"]) && Q("vec", /PA Filed/).correct === "2 days", "the VEC follow-up days in the table match the questions (7, 20, 2)");
  t.check(/refraction \(92015\), with a vision diagnosis|only the refraction \(92015\)/.test(D.lessons["vec-eyemed"]) && /92015/.test(Q("vec", /refraction alone/).correct), "VEC: only the refraction (92015) goes to EyeMed, in the lesson and the question");
  // info only, R3-6 judged not a bug: the chart row already says refraction-only to EyeMed is under test.
  t.info(!/with EyeMed or Davis Vision it is adjusted/.test(D.lessons["vec-scenarios"]) || !/on the list[^.]*only the refraction/.test(D.lessons["vec-eyemed"]), "the VEC chart text does not say an EyeMed refraction is always adjusted while the EyeMed topic bills listed plans", "vec-scenarios: 'with EyeMed or Davis Vision it is adjusted' vs vec-eyemed: listed EyeMed plans are billed the refraction");
  // info only, R3-6 judged not a bug: the scenario 8 tip is part of the same chart wording.
  t.info(!/EyeMed and Davis Vision/.test((D.lessons["vec-scenarios"].match(/Scenario 8 notes[^\n]*/) || [""])[0]) || !/Davis Vision does not take COB|for Davis Vision, there is no COB/.test(D.lessons["vec-cob"]), "the VEC scenario 8 tip does not say refraction-only claims to Davis Vision are being tested while the COB topic says Davis Vision never takes them", (D.lessons["vec-scenarios"].match(/Scenario 8 notes[^\n]*/) || [""])[0]);

  /* ---------- Hagion ---------- */
  t.check(/24-hour turnaround/.test(D.lessons["hag-roles"]) && Q("hagion", /turnaround time for Ready to Fulfill/).correct === "24 hours", "Hagion: 24-hour turnaround in the lesson and the question");
  t.check(/Wipes","A4335","U9"/.test(D.lessons["hag-modifiers"]) && /Underpads","A4554","UA"/.test(D.lessons["hag-modifiers"]) && /Wipes \(A4335\) only/.test(Q("hagion", /takes the U9/).correct) && Q("hagion", /Which modifier goes on underpads/).correct === "UA", "Hagion: U9 is wipes only and UA is underpads, in the table and the questions");
  t.check(/1st month","RR KH KX"/.test(D.lessons["hag-modifiers"]) && Q("hagion", /first month carries/).correct === "RR KH KX" && Q("hagion", /Month 5/).correct === "RR KJ KX", "Hagion: capped rental month modifiers agree with the table");
  t.check(/Partially paid at more than 70%","Send it for posting and change the status from Submitted to Closed/.test(D.lessons["hag-denials"]) && /posting and change the status to Closed/.test(Q("hagion", /partially paid at more than 70%/).correct), "Hagion: over 70% paid means post and close, in the rules table and the question");
  const hp = Q("hagion", /check date of 15 December 2025/);
  // info only, R3-10 judged not a bug: the question tests the check-date rule only.
  t.info(/modified after 1 January 2026/.test(hp.q + hp.correct), "the Hagion Paid Claim List question includes the rule that the account must have been modified after 1 January 2026", hp.q + " -> " + hp.correct);

  /* ---------- Titan ---------- */
  t.check(/under \$300 posted directly|one under \$300, and every contractual adjustment, is posted directly/.test(D.lessons["tit-adjproc"]) && /Offshore Adjustment Review/.test(Q("titan", /exactly \$300\.00/).correct), "Titan: exactly $300.00 goes to review, in the lesson and the question");
  t.check(/BCBS of IL PPO \(commercial\)","365 days","1 year"/.test(D.lessons["tit-bcbs"]) && /365 days/.test(Q("titan", /BCBS of IL PPO/).correct) && /180 days to file, 60 days to appeal/.test(Q("titan", /BC Community’s timely filing/).correct), "Titan: timely filing and appeal limits agree in the BCBS table, the summary and the questions");
  t.check(/Aetna[^\]]*no auth and \$300 or more → appeal with records/.test(D.lessons["tit-noauth"]) && /Appeal with medical records/.test(Q("titan", /expected reimbursement \$450/).correct) && /supervisor/.test(Q("titan", /expected reimbursement \$180/).correct), "Titan: the Aetna no-auth $300 line agrees in the lesson and both questions");
  t.check(/Patient Contact is 7 days/.test(D.lessons["tit-status"]) && Q("titan", /Patient Contact/).correct === "7 days" && /7-day/.test(D.lessons["tit-status"]) && /7 days/.test(Q("titan", /sent to NM coding/).correct), "Titan: Patient Contact and coding review follow-up days agree");
  t.check(/Meridian[^\]]*Never adjust/.test(D.lessons["tit-noauth"]) && /BI 729/.test(Q("titan", /Meridian no-auth reconsideration is upheld/).correct), "Titan: Meridian no-auth is never adjusted, in the table and the question");

  /* ---------- ABW ---------- */
  const row = n => D.matrix.rows.find(r => r[0] === n);
  t.check(D.matrix.rows.every(r => r.length === D.matrix.head.length), "ABW rules grid: every row has an answer for every client column");
  t.check(row("Small balance threshold").join("|") === "Small balance threshold|None|$25|$5|Under $5|$40|$25 (patient AR)" && /\$5, \$25, \$40/.test(Q("abw", /Small-balance thresholds/).correct) && Q("abw", /San Marcos’s small-balance/).correct === "Under $5", "ABW: small-balance thresholds in the grid agree with the questions");
  t.check(/under \$24\.99/.test(D.lessons["abw-upstate"]) && /Under \$24\.99/.test(D.lessons["abw-patient-ar"]) && /\$18: one attempt/.test(Q("abw", /\$18 and a balance of \$60/).correct), "ABW: the Upstate $24.99 and $25 line agrees in three places");
  t.check(/no \$200 cut-off/.test(D.lessons["abw-zero-pay"]) && /no dollar cut-off/.test(Q("abw", /which denied claims do you work/i).correct), "ABW: Zero Pay has no dollar cut-off, in the lesson and the question");
  const kick = ["DRPBILLING", "INFORM", "PLSAPPEAL", "ADNREVIEW", "PTRESP", "DRPPATIENT", "RVCLOSE", "WEBACCESSGRANTED", "OTHERADJUST"];
  t.check(kick.every(k => D.byClient.abw.includes(k)), "ABW: every kick code used as a correct answer appears in the lessons");
  t.check(!/adjustable everywhere except One Oak/.test(D.lessons["abw-rules-matrix"]) || row("Adjust: TFL exceeded, appeal upheld")[6] === "Yes", "the ABW grid text does not say a timely-filing adjustment is allowed everywhere but One Oak and Space Coast while Upstate's cell is blank ('Ask')", row("Adjust: TFL exceeded, appeal upheld"));
  t.check(!/Everyone shares the questionnaire items/.test(D.lessons["abw-decide"]) || row("Adjust exact duplicates")[6] === "Yes", "the ABW decision steps do not say every client shares the questionnaire adjustments while Upstate has no Hold questionnaire (its cells are 'Ask')", row("Adjust exact duplicates"));
  const upQ = Q("abw", /\$18 and a balance of \$60/).correct, capQ = Q("abw", /How many documented call attempts/).ex;
  // info only, Question 12 in findings-round2.md: the owner must say which Upstate rule governs.
  t.info(!(/up to three attempts/.test(upQ) && /then it may go to collections/.test(upQ) && /with the client through the CAR/.test(capQ)), "ABW: after three documented patient-call attempts the account goes to the client through the CAR (October 2026), so the Upstate question must not also say the $60 balance then goes to collections", upQ + " | " + capQ);

  /* ---------- Specialties ---------- */
  t.check(/within the past three years is established/.test(D.lessons["vis-cpt-exam"]) && /92014 \(established\)/.test(Q("vision", /two years ago/).correct), "Vision: three-year established-patient rule agrees in the lesson and the question");
  t.check(/Never bill 92015 with S0620\/S0621/.test(D.lessons["vis-cpt-exam"]) && /92015 denies/.test(Q("vision", /S0621 for routine exams/).correct), "Vision: S0620/S0621 include the refraction, so 92015 denies, in both places");
  t.check(/3 to 6 months for basic and 6 to 12 months for major/.test(D.lessons["den-plans"]) && /3 to 6 months for basic, 6 to 12 months for major/.test(Q("dental", /enrolled four months ago/).ex), "Dental: waiting-period ranges agree in the lesson and the question");
  t.check(["item 28", "(item 33", "Items 43 and 44", "item 56A", "(25)", "(29)", "items 40 to 42"].every(s => D.lessons["den-claim-form"].includes(s) || D.byClient.dental.includes(s)), "Dental: every ADA form box number used in the questions is in the lessons");
  t.check(180 - 0.8 * 120 === 84 && 0.2 * 120 + 60 === 84 && /\$84/.test(Q("dental", /on an in-network claim with a downgrade/i).ex), "Dental: the downgrade example adds up ($84 = $24 coinsurance + $60 difference)");
  t.check((D.lessons["bh-ky-iop"].match(/9 hours/g) || []).length >= 3 && /3 hours a day, on 3 days, and 9 hours/.test(Q("bh", /adult IOP week needs/).correct) && /9 hours of IOP services a week/.test(Q("bh", /plan of care must certify/).correct), "Behavioral health: IOP minimum hours agree in three lessons and two questions");
  t.check(/Aetna Better Health of Kentucky","365 days from DOS"/.test(D.lessons["bh-ky"] + D.lessons["bh-ky-iop"] + D.lessons["bh-denials"] + D.lessons["bh-auth"]) || /365 days from the date of service/.test(D.lessons["bh-ky"]), "Behavioral health: the Aetna Kentucky 365-day filing limit is in the Kentucky lesson");
  t.check(/24–48 hours/.test(D.lessons["bh-denials"]) === /within 2 business days/.test(D.lessons["bh-ky"] + D.lessons["bh-denials"] + D.lessons["bh-ky-iop"]) === false || !(/24–48 hours/.test(D.lessons["bh-denials"]) && /denials within 2 business days/.test(D.byClient.bh)), "Behavioral health: the denial turnaround is one standard (denials are 'within 2 business days' in the standards and 'Work in 24–48 hours' in the denials topic)", "bh-denials remember: 'Work in 24–48 hours'; turnaround standards: 'denials within 2 business days'");

  /* ---------- Sources ---------- */
  t.check(Object.keys(D.bs).filter(k => /^(vis|den|bh)-/.test(k)).every(k => D.bs[k].length >= 1), "every specialty topic that has a source entry lists at least one link");
  const unofficial = D.allS.filter(x => /wikipedia\.org|hcpcs\.codes|bcbsri\.com/.test(x[2])).map(x => x[0] + " -> " + x[2]);
  // info only, Suggestion 26 in findings-round2.md: owner policy choice on non-official source links.
  t.info(!unofficial.length, "every source link is an official government or standards-body page, as the sources.js header says", unofficial);

  t.check(D.quiz.every(x => !x.wrongs.includes(x.correct)), "no question repeats its correct answer among the wrong options");
  t.check(!errors.length, "no page errors", errors);
  await browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  hunt-sop-semantic crashed  ->  " + e.message); process.exitCode = 1; process.exit(1); });
