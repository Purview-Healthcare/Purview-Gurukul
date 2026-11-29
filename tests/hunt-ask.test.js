/* Bug hunt: Ask tab routing (ask, sSearch, aliasScore, clientNamed). Each check asks a plain question and
   looks at the top card: where it came from (denial, RCM Basics, Purview SOPs, Specialties) and its title. */
"use strict";
const { suite, openApp, tab } = require("./helpers");

(async () => {
  const t = suite("Hunt: Ask tab routing");
  const { browser, page, errors } = await openApp();
  await tab(page, "askPanel");
  const top = q => page.evaluate(x => {
    $("#q").value = x; ask();
    const c = document.querySelector("#answers .card"), h = c && c.querySelector(".hit h2, h2"), a = c && c.querySelector(".answer-h");
    const s = a ? a.textContent : "";
    return { src: !c ? "none" : !h ? "nothing" : /Purview SOPs/.test(s) ? "sop" : /Specialties/.test(s) ? "spec" : /RCM Basics/.test(s) ? "basics" : "denial", title: h ? h.textContent.trim() : "" };
  }, q);
  const is = async (q, src, re) => { const r = await top(q); return { ok: r.src === src && re.test(r.title), r }; };
  const same = async (qs) => { const rs = []; for (const q of qs) rs.push(await top(q)); return { ok: rs.every(r => r.title === rs[0].title && r.src === rs[0].src), rs: rs.map((r, i) => qs[i] + " -> " + r.src + "/" + r.title.slice(0, 40)) }; };

  // ---- everything that works ----
  const all = await page.evaluate(() => { const miss = []; const g = q => { $("#q").value = q; ask(); const h = document.querySelector("#answers .card .hit h2, #answers .card h2"); return h ? h.textContent.trim() : ""; };
    DATA.forEach(d => { if (d.name !== "Pre-existing condition" && g(d.name).toLowerCase() !== d.name.toLowerCase()) miss.push(d.name); }); return { n: DATA.length, miss }; });
  t.check(all.n > 60 && all.miss.length === 0, "every denial asked by its own name answers with that denial (except the one reported below)", all.miss);
  const bt = await page.evaluate(() => { const miss = []; B_LESSONS.forEach(l => { $("#q").value = l.title; ask(); const h = document.querySelector("#answers .card .hit h2, #answers .card h2"); if (!h || h.textContent.trim() !== l.title) miss.push(l.title + " -> " + (h && h.textContent.trim())); }); return { n: B_LESSONS.length, miss }; });
  t.check(bt.miss.length <= 2 && bt.miss.every(m => /^(Ancillary plans|Claim forms)/.test(m)), "every RCM Basics topic asked by its own title answers with itself (two exceptions reported below)", bt.miss);
  t.check(!bt.miss.some(m => /^Claim forms/.test(m)), "BUG: Basics topic 'Claim forms: CMS-1500 and UB-04' asked by its own title answers with itself, not the IOP-only UB-04 topic", bt.miss);
  const st = await page.evaluate(() => { const miss = []; S_LESSONS.concat(X_LESSONS).forEach(l => { $("#q").value = l.title; ask(); const h = document.querySelector("#answers .card .hit h2, #answers .card h2"); if (!h || h.textContent.trim() !== l.title) miss.push(l.title + " -> " + (h && h.textContent.trim())); }); return { n: S_LESSONS.length + X_LESSONS.length, miss }; });
  t.check(st.n > 100 && st.miss.length <= 20, "most playbook and specialty topics asked by their own title answer with themselves (the rest are listed)", st.miss);

  for (const [q, re] of [["CO 45", /fee schedule/], ["CO-45", /fee schedule/], ["co45", /fee schedule/], ["45", /fee schedule/], ["carc 45", /fee schedule/], ["PR 1", /deductible/], ["pr1", /deductible/], ["CO-97", /Bundled/], ["B7", /not certified/], ["CO-197", /Authorization/]]) {
    const r = await is(q, "denial", re); t.check(r.ok, "CARC code '" + q + "' opens the right denial", r.r);
  }
  const cp = await same(["copay", "co-pay", "co pay", "Copay", "COPAY", "copays", "what is a copay", "what is a co-pay"]);
  t.check(cp.ok, "copay, co-pay, co pay, any case, plural and 'what is a' all give the same topic", cp.rs);
  const ci = await same(["coinsurance", "co-insurance", "co insurance", "Coinsurance?"]);
  t.check(ci.ok, "coinsurance with or without hyphen, space or question mark gives the same topic", ci.rs);
  const wo = await same(["write off", "write-off", "writeoff", "write offs"]);
  t.check(wo.ok, "write off, write-off, writeoff and plural give the same topic", wo.rs);
  const eob = await same(["EOB", "eob", "E.O.B.", "explanation of benefits"]);
  t.check(eob.ok, "EOB in any case, with dots, or spelled out gives the same topic", eob.rs);
  const ded = await same(["deductible", "deductibles", "deductible."]);
  t.check(ded.ok, "deductible, plural and trailing full stop give the same topic", ded.rs);
  let r = await is("what is a deductible", "basics", /Cost sharing/); t.check(r.ok, "'what is a deductible' answers from RCM Basics cost sharing", r.r);
  r = await is("How do I check if the patient has insurance?", "basics", /Eligibility/); t.check(r.ok, "the example question about checking insurance answers with Eligibility", r.r);
  r = await is("Dental insurance", "spec", /Dental plans/); t.check(r.ok, "dental insurance answers with the dental plans topic (sensible)", r.r);
  r = await is("what is a clearinghouse", "basics", /clearinghouse/); t.check(r.ok, "what is a clearinghouse", r.r);
  const rr = await top("vec routine 92 denial"); t.check(/routine 92/i.test(rr.title), "a question naming VEC goes to the VEC playbook", rr);
  const sw = await top("patient deceased"); t.check(sw.src === "denial" && /death/.test(sw.title), "'patient deceased' opens the date of death denial", sw);

  // ---- suspected bugs: each should pass once fixed ----
  r = await is("18 identifiers", "basics", /PHI/); t.check(r.ok, "BUG: '18 identifiers' answers with the PHI topic, not denial code 18 (Duplicate claim)", r.r);
  r = await is("13 steps", "basics", /revenue cycle/i); t.check(r.ok, "BUG: '13 steps' answers with the revenue cycle topic, not code 13 (Date of death); the code in ask() says '13 steps' is not a code", r.r);
  r = await is("what is Patient responsibility", "basics", /./); t.check(r.ok, "BUG: 'what is Patient responsibility' (no client named) is answered from RCM Basics, not the Hagion playbook", r.r);
  r = await is("Patient responsibility", "basics", /./); t.check(r.ok, "BUG: 'Patient responsibility' on its own (or 'what is Patient responsibility' via the key term path) is answered from RCM Basics, not the Hagion playbook", r.r);
  r = await is("what is UB-04", "basics", /Claim forms/); t.check(r.ok, "BUG: 'what is UB-04' answers with the general Claim forms topic, not the IOP-only UB-04 specialty topic", r.r);
  r = await is("UB-04", "basics", /Claim forms/); t.check(r.ok, "BUG: 'UB-04' on its own answers with the general Claim forms topic", r.r);
  r = await is("what is Practice management system", "basics", /Demographic/); t.check(r.ok, "BUG: 'what is Practice management system' answers from RCM Basics, not the Vision submitting-a-claim topic", r.r);
  r = await is("what is ANSI ASC X12 5010", "basics", /EDI/); t.check(r.ok, "BUG: 'what is ANSI ASC X12 5010' answers with the EDI topic, not 'Types of providers and facilities'", r.r);
  r = await is("what is Ambulatory Surgical Center", "basics", /Types of providers/); t.check(r.ok, "BUG: 'what is Ambulatory Surgical Center' answers with Types of providers, not the denial 'Globally inclusive to surgery'", r.r);
  r = await is("what is Inpatient", "basics", /./); t.check(r.ok, "BUG: 'what is Inpatient' answers from RCM Basics, not the denial 'Inpatient downgraded to observation'", r.r);
  r = await top("what is Anti-Kickback Statute"); t.check(r.src === "basics", "BUG: 'what is Anti-Kickback Statute' answers (it is a key term in 'Federal and state programs'), instead of 'Nothing here matches'", r);
  r = await top("what is Administrative Law Judge"); t.check(r.src === "basics", "BUG: 'what is Administrative Law Judge' answers (key term in the Appeals topic), instead of 'Nothing here matches'", r);
  r = await top("what is Amount in controversy"); t.check(r.src === "basics", "BUG: 'what is Amount in controversy' answers from the Appeals topic, not the denial 'Claim applied towards deductible'", r);
  const tf = await same(["timely filing", "timely-filing", "Timely Filing!"]);
  t.check(tf.ok, "BUG: 'timely filing' and 'timely-filing' give the same answer", tf.rs);
  const pa = await same(["prior auth", "pre-auth", "preauth"]);
  t.check(pa.ok, "BUG: 'prior auth', 'pre-auth' and 'preauth' give the same answer (the last two say 'Nothing here matches')", pa.rs);
  const ma = await same(["MA04", "MA 04", "ma-04"]);
  t.check(ma.ok, "BUG: remark code MA04 gives the same answer as 'MA 04' and 'ma-04' (now a denial, a Medicare topic and 'Procedure inconsistent with modifier')", ma.rs);
  // info only, R1-29 judged not a bug: the exact name opens the Basics term of the same name.
  r = await is("Pre-existing condition", "denial", /Pre-existing/); t.info(r.ok, "BUG: the denial's own name 'Pre-existing condition' opens that denial, as 'preexisting condition' does", r.r);
  r = await is("patient deceased denial", "denial", /death/); t.check(r.ok, "BUG: 'patient deceased denial' opens the date of death denial, as 'patient deceased' does", r.r);
  r = await top("level of care denial"); t.check(r.src === "denial", "BUG: 'level of care denial' opens a denial (it is a keyword of one), not the Behavioral health words topic", r);
  const c16 = await same(["co 16", "co-16", "CO16"]);
  t.check(c16.ok, "BUG: 'co 16', 'co-16' and 'CO16' give the same answer ('co 16' says Coverage terminated, the others nothing)", c16.rs);
  r = await top("prior authorisation"); t.check(!/Prior processing/.test(r.title), "BUG: British spelling 'prior authorisation' does not open 'Prior processing information incorrect'", r);

  // ---- second round: the fixes above must not move these ----
  const au = await same(["authorisation", "authorization"]);
  t.check(au.ok, "British and American spelling of authorization give the same answer", au.rs);
  const au2 = await same(["prior authorisation", "prior authorization"]);
  t.check(au2.ok, "'prior authorisation' and 'prior authorization' give the same answer", au2.rs);
  const ma2 = await same(["MA04", "ma 04", "ma-04", "remark ma04"]);
  t.check(ma2.ok && /Secondary payment/.test(ma2.rs[0]), "remark code MA04 in any spelling opens the secondary payment denial", ma2.rs);
  r = await is("Ancillary plans: dental, vision, pharmacy and more", "basics", /^Ancillary plans/); t.check(r.ok, "the RCM Basics topic 'Ancillary plans' asked by its own title answers with itself, not the dental plans topic", r.r);
  r = await is("18 hipaa identifiers", "basics", /PHI/); t.check(r.ok, "'18 hipaa identifiers' answers with the PHI topic", r.r);
  r = await is("denial code 18", "denial", /Duplicate/); t.check(r.ok, "'denial code 18' is still read as code 18 (Duplicate claim)", r.r);
  r = await is("denied 45", "denial", /fee schedule/); t.check(r.ok, "'denied 45' is still read as code 45", r.r);
  r = await is("how to bill emdr", "spec", /EMDR/); t.check(r.ok, "'how to bill emdr' still answers from the Behavioral health track", r.r);
  r = await is("what is aba therapy", "spec", /ABA/); t.check(r.ok, "'what is aba therapy' still answers from the Behavioral health track", r.r);
  r = await is("how to bill iop", "spec", /IOP billing/); t.check(r.ok, "'how to bill iop' still answers with IOP billing", r.r);
  r = await is("lifetime maximum braces", "spec", /Orthodontics/); t.check(r.ok, "'lifetime maximum braces' still answers from the dental track", r.r);
  r = await is("vision denial", "spec", /vision denials/); t.check(r.ok, "'vision denial' still answers with the common vision denials topic", r.r);
  r = await is("Denial management", "basics", /^Denial management/); t.check(r.ok, "'Denial management' still opens the Denial management topic", r.r);
  r = await is("denial", "basics", /^Denial management/); t.check(r.ok, "'denial' on its own still opens the Denial management topic", r.r);
  r = await is("CO-252", "denial", /invoice/); t.check(r.ok, "'CO-252' opens the denial that carries code 252", r.r);

  t.check(!errors.length, "no page errors during the hunt", errors);
  await browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  hunt-ask crashed  ->  " + e.message); process.exitCode = 1; });
