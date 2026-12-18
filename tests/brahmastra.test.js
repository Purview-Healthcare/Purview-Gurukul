/* The Brahmastra module (brahmastra.js): content rules, the tab, Ask, and both role-track certificates
   taken to a certificate with the real email script behind a mock. Made-up data only. */
"use strict";
const fs = require("fs"), path = require("path");
const { suite, openApp, ROOT } = require("./helpers");
const C = require("./cert-common");
const t = suite("Brahmastra module and certification");
const SRC = fs.readFileSync(path.join(ROOT, "brahmastra.js"), "utf8");

(async () => {
  /* ── 1. the file itself ── */
  t.check(!/—/.test(SRC), "brahmastra.js has no em dash");
  t.check(!/https?:\/\/|www\.|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/i.test(SRC), "brahmastra.js has no web address and no email address");
  t.check(!/\b[a-z0-9-]+\.(com|net|org|io|dev|workers)\b/i.test(SRC.replace(/brahmastra\.js|sw\.js|index\.html|log10/g, "")), "brahmastra.js names no host or domain");
  t.check(/HOW TO UPDATE THIS FILE/.test(SRC.slice(0, 2000)) && /BRAHMASTRA_VERSION/.test(SRC.slice(0, 2000)), "brahmastra.js starts with a comment block on how to update it");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  t.check(/"\.\/brahmastra\.js"/.test(sw), "the service worker caches brahmastra.js for offline use");
  t.check(/<script src="brahmastra\.js"><\/script>/.test(html), "index.html loads brahmastra.js like the other content files");
  t.check(!/BRAHMASTRA_(TRACKS|QUIZ)\s*=\s*\[\s*\{/.test(html) && !/bra-signin|bra-followup|bra-routing|Brahmastra: AR user"/.test(html), "index.html holds no Brahmastra facts or questions (they live in brahmastra.js only)");

  const { browser, page, errors } = await openApp();
  const r = await page.evaluate(() => {
    const out = { bad: [] }, bad = out.bad, tracks = BRAHMASTRA_TRACKS, bank = BRAHMASTRA_QUIZ;
    const lessonTrack = {}, moduleTrack = {};
    tracks.forEach(c => c.modules.forEach(m => { moduleTrack[m.short] = c.id; m.lessons.forEach(l => { lessonTrack[l.id] = c.id; }); }));
    out.version = BRAHMASTRA_VERSION; out.updates = BRAHMASTRA_UPDATES.length;
    out.tracks = tracks.map(c => ({ id: c.id, name: c.name, soon: !!c.soon, cert: c.cert, n: bank.filter(q => q.c === c.id).length }));
    // lessons
    tracks.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(l.upd || "")) bad.push(l.id + ": no upd date");
      if (!/docs\/|README|CLAUDE\.md/.test(l.source || "") || !/2\.\d+\.\d+/.test(l.source || "")) bad.push(l.id + ": source line must name a doc file and a version");
      if (!l.keywords || !l.keywords.length) bad.push(l.id + ": no keywords");
    })));
    // questions
    const seen = {};
    bank.forEach((x, i) => {
      const id = "#" + i + " " + String(x.q).slice(0, 50), opts = [x.correct].concat(x.wrongs || []);
      if (opts.length !== 4) bad.push(id + ": needs 4 options");
      if (new Set(opts.map(o => String(o).trim().toLowerCase())).size !== 4) bad.push(id + ": options repeat");
      if (!Array.isArray(x.whyNot) || x.whyNot.length !== 3 || x.whyNot.some(w => !String(w || "").trim())) bad.push(id + ": a why-not for each wrong option");
      if (!String(x.ex || "").trim()) bad.push(id + ": no explanation");
      if (!lessonTrack[x.l]) bad.push(id + ": lesson " + x.l + " does not exist");
      else if (lessonTrack[x.l] !== x.c) bad.push(id + ": lesson " + x.l + " is in another track");
      if (moduleTrack[x.t] !== x.c) bad.push(id + ": module " + x.t + " is not in track " + x.c);
      const mod = tracks.find(c => c.id === x.c).modules.find(m => m.short === x.t);
      if (mod && !mod.lessons.some(l => l.id === x.l)) bad.push(id + ": lesson " + x.l + " is not in module " + x.t);
      if (/^(all|none) of the above$/i.test(x.correct) || x.wrongs.some(w => /^(all|none) of the above$/i.test(w))) bad.push(id + ": all/none of the above");
      if (seen[x.q]) bad.push(id + ": question text twice"); seen[x.q] = 1;
    });
    tracks.filter(c => !c.soon).forEach(c => c.modules.forEach(m => { const n = bank.filter(q => q.t === m.short).length; if (n < 5) bad.push(c.id + " module " + m.short + " has " + n + " questions"); }));
    /* note templates and suggested SAAG are two features (docs/rules/02): no question gives the SAAG answer for a template */
    out.mixed = bank.filter(x => /template/i.test(x.q) && /saag|combination/i.test(x.correct)).map(x => x.q)
      .concat(bank.filter(x => /suggested saag/i.test(x.q) && /template|rca/i.test(x.correct)).map(x => x.q));
    const entry = tracks.flatMap(c => c.modules).flatMap(m => m.lessons).find(l => l.id === "bra-entry");
    out.entryBody = entry ? entry.body.join(" ") : "";
    const sla = tracks.flatMap(c => c.modules).flatMap(m => m.lessons).find(l => l.id === "bra-sla");
    out.slaLine = sla ? sla.line : "";
    const les = id => tracks.flatMap(c => c.modules).flatMap(m => m.lessons).find(l => l.id === id);
    const txt = l => JSON.stringify([l.line, l.body, l.compare, l.tips, l.remember]);
    out.fu = txt(les("bra-followup")); out.route = txt(les("bra-routing"));
    ["bra-entry", "bra-audit-biller", "bra-audit-tl", "bra-roles", "bra-stack", "bra-needs", "bra-claim-actions", "bra-client-setup", "bra-upload", "bra-biller-role", "bra-myday", "bra-posting-soon", "bra-submission-soon"].forEach(id => { out["L_" + id] = txt(les(id)); });
    const qOf = id => bank.filter(q => q.l === id);
    out.reaudit = bank.filter(q => /team lead re-audit|re-audits/i.test(q.correct + " " + q.ex)).map(q => q.q);
    out.compareTab = bank.filter(q => /Reports › Compare|Third Eye and Compare/.test(q.correct + " " + q.ex)).map(q => q.q);
    out.toAudit = bank.filter(q => /To audit/.test(q.correct + " " + q.ex)).map(q => q.q);
    out.qNew = { eob: qOf("bra-entry").filter(q => /Without EOB/.test(q.q + q.correct)).length, ret: qOf("bra-claim-actions").filter(q => /Return to biller/.test(q.q + q.correct)).length,
      reb: qOf("bra-audit-biller").filter(q => /auditor/.test(q.correct)).length, tl: qOf("bra-audit-tl").filter(q => /Audit › Claims/.test(q.correct)).length,
      backup: qOf("bra-backup").filter(q => /backup/i.test(q.q) && /ledger review|Client A only/.test(q.correct)).length, portal: qOf("bra-stuck").filter(q => /Need Portal Access/.test(q.correct)).length };
    /* questions follow the work day: every live question names a step of its track, every step has enough questions,
       AR backups have their own module in the supervisor track, and the banks are scenarios, not screen trivia */
    out.steps = typeof BRAHMASTRA_STEPS !== "undefined" ? BRAHMASTRA_STEPS : null;
    out.stepBad = bank.filter(q => !out.steps || !(out.steps[q.c] || []).includes(q.s)).map(q => q.q);
    out.stepCount = {}; if (out.steps) Object.keys(out.steps).forEach(c => out.steps[c].forEach(s => { out.stepCount[c + " · " + s] = bank.filter(q => q.c === c && q.s === s).length; }));
    out.backupMod = tracks.find(c => c.id === "sup").modules.find(m => m.lessons.some(l => l.id === "bra-backup"));
    out.backupQ = bank.filter(q => q.c === "sup" && q.l === "bra-backup" && q.s === "AR backup").length;
    const SCEN = /what (else )?(do|must|can) you|how do you|where (do|does)|which (saag|action|claims|follow-up|return|day|colour)|what happens|what is the right|what is true|can (you|they)|who (can|may|gives|becomes|does)|what does (it|the list|brahmastra) (mean|do|show)|why\?|when (is|does|can)|what (goes|helps)|how (can|does)|is (that|the|it)|are they/i;
    out.scen = {}; ["ar", "sup"].forEach(c => { const b = bank.filter(q => q.c === c); out.scen[c] = [b.filter(q => SCEN.test(q.q)).length, b.length]; });
    const TRIVIA = [/In what order do you pick the SAAG/, /4,200 characters/, /14 months ahead/, /Low value claim/, /What does each skip do to its score/, /productivity points/, /What is the QA pass mark/, /When does your session end anyway/, /signed in with an email code and want to set a new password/,
      /Who can open the Audit trail/, /HR department/, /Where is RACI on the top bar/, /Which sub tabs does Reports have/, /Sync from Purview Shastra one minute ago/, /Which QA target value is allowed/, /type 60 as the Submission recheck time/, /red Must tag/, /fixed first/,
      /When does the automatic 5 PM allocation run/, /When does the Not logged in pop-up come/, /for a half day/, /When does a row on Floor now turn amber/, /AR past-TAT reminder email/, /How many files can a team task/, /daily task reminder/, /How is the SR number set/, /How long can an escalation description/, /94\.519/, /Which band/, /how long can the range be/, /To line of the Monday digest/, /How many errors are on the audit list/];
    out.trivia = bank.filter(q => TRIVIA.some(re => re.test(q.q))).map(q => q.q);
    out.fileTL = bank.filter(q => /TL takes care/.test(q.q + q.correct + q.wrongs.join(" "))).map(q => q.q);
    out.built = CERT_DEFS.filter(d => d.k.indexOf("bra:") === 0).map(d => { const qs = d.build(), st = out.steps[d.bra.id]; return { k: d.k, n: qs.length, steps: [...new Set(qs.map(q => q.area))], ordered: qs.every((q, i) => !i || st.indexOf(qs[i - 1].area) <= st.indexOf(q.area)), cat: qs.every(q => /^Step \d+ · /.test(q.cat)), about: d.about(), extra: typeof d.extra === "function" }; });
    out.soonQ = bank.filter(q => tracks.find(c => c.id === q.c && c.soon)).length;
    out.text = JSON.stringify([tracks.map(c => Object.assign({}, c, { modules: c.modules.map(m => Object.assign({}, m, { track: undefined, lessons: m.lessons.map(l => Object.assign({}, l, { mod: undefined })) })) })), bank, BRAHMASTRA_UPDATES, BRAHMASTRA_VERSION]);
    out.defs = CERT_DEFS.filter(d => d.k.indexOf("bra:") === 0).map(d => ({ k: d.k, title: d.title, n: d.build().length }));
    return out;
  });
  t.check(!r.bad.length, "every lesson has an upd date, a source line with a doc file and version, and keywords; every question has 4 different options, one right, a why-not for each wrong one, and names a lesson of its own track and module", r.bad.slice(0, 8));
  t.check(!r.mixed.length, "no question gives the SAAG-combination answer for the note template (or the other way round)", r.mixed);
  t.check(/Insert a template/.test(r.entryBody) && /Manage › Note templates/.test(r.entryBody) && !/template[^.]*3 SAAG combinations/i.test(r.entryBody) && /Suggested SAAG/.test(r.entryBody), "the work-entry lesson keeps note templates and suggested SAAG as two facts", r.entryBody.slice(0, 200));
  t.check(/one email per client/.test(r.slaLine) && !/one email per person/.test(r.slaLine), "the Monday digest is one email per client (2.137.0), not one per person", r.slaLine);
  const vnum = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
  t.check(vnum(r.version.server) >= vnum("2.185.0") && vnum(r.version.page) >= vnum("2.201.0"), "the module follows Brahmastra 2.185.0 (page 2.201.0) or later", r.version);
  /* 2.157.0 to 2.175.0 (17 December 2026) */
  t.check(/no team lead re-audit/.test(r["L_bra-audit-biller"]) && /no team lead re-audit/.test(r["L_bra-audit-tl"]) && !/The team lead re-audits/.test(r["L_bra-audit-biller"] + r["L_bra-audit-tl"]) && /Accept and do the rework/.test(r["L_bra-audit-biller"]) && /Needs fixing/.test(r["L_bra-audit-biller"]) && /QA rework/.test(r["L_bra-audit-biller"]), "audit lessons: a rebuttal goes straight to the auditor (no team lead re-audit); Accept and do the rework, Needs fixing and the QA rework badge are taught (2.161.0)");
  t.check(!r.reaudit.length, "no question still says the team lead re-audits a rebuttal", r.reaudit);
  t.check(/With EOB/.test(r["L_bra-entry"]) && /Without EOB/.test(r["L_bra-entry"]) && /never applied to the patient's other claims/.test(r["L_bra-entry"]) && /Without EOB/.test(r.route) && !/an EOB is a must/.test(r.route), "Claim Paid With EOB or Without EOB (2.163.0): taught in the entry and routing topics, and a Without EOB remittance is for one claim only");
  t.check(!/Compare\b(?! with)/.test(JSON.stringify(r["L_bra-roles"]).replace(/Compare tab is gone|inventory compare/g, "")) && /Compare with/.test(r["L_bra-stack"]) && !r.compareTab.length, "Reports has no Compare tab (2.166.0); Compare with lives in People - Stack Rank", r.compareTab);
  t.check(/Audit › Claims/.test(r["L_bra-audit-tl"]) && /Past error/.test(r["L_bra-audit-tl"]) && !/Pick To audit/.test(r["L_bra-audit-tl"]) && !r.toAudit.length, "the audit lesson uses Audit › Claims and the suggested sample; To audit is gone (2.169.0)", r.toAudit);
  t.check(/Sent back to AR › By Submission/.test(r["L_bra-needs"]) && !/\*\*At Submission by mistake:\*\* Return to AR/.test(r["L_bra-needs"]) && /Supervisor review/.test(r["L_bra-needs"]), "Needs attention: At Submission by mistake moved to Sent back to AR › By Submission; ledger rows come after the posting supervisor's review");
  t.check(/Return to biller/.test(r["L_bra-claim-actions"]) && /No error/.test(r["L_bra-claim-actions"]) && /sends its ledger row to AR/.test(r["L_bra-claim-actions"]), "claim actions teach Return to biller (Error or No error) and the posting supervisor's reopen of a Posting-closed claim");
  t.check(/same access as the lead on a claim/.test(r["L_bra-roles"]) && /Must/.test(r["L_bra-client-setup"]) && /daily target/.test(r["L_bra-client-setup"]) && /Past uploads \/ undo a file/.test(r["L_bra-upload"]) && /Ask Sarthi/.test(r["L_bra-biller-role"]) && /Earlier work/.test(r["L_bra-myday"]), "AR backup claim powers, the Must tag and desk targets, Past uploads / undo a file, Ask Sarthi and the Earlier work card are taught");
  t.check(!/not started yet/.test(r["L_bra-posting-soon"]) && /Send to supervisor review/.test(r["L_bra-posting-soon"]) && !/not a daily target/.test(r["L_bra-submission-soon"]), "Coming soon text: Posting QA is built, mismatches go to supervisor review; desks now have a daily target");
  t.check(Object.values(r.qNew).every(n => n >= 1), "questions test Without EOB, Return to biller, rebuttal to the auditor, Audit › Claims, AR backup claim powers and Need Portal Access", r.qNew);
  t.check(r.steps && r.steps.ar.length >= 6 && r.steps.sup.includes("AR backup") && !r.stepBad.length, "every live question names a step of its track's work day (BRAHMASTRA_STEPS)", r.stepBad.slice(0, 5));
  t.check(Object.values(r.stepCount).every(n => n >= 5), "every step of the work day has at least 5 questions", r.stepCount);
  t.check(r.backupMod && /AR backup/.test(r.backupMod.short) && r.backupQ >= 8, "the supervisor track has an AR backup module with at least 8 backup questions", r.backupQ);
  t.check(Object.values(r.scen).every(([n, all]) => n / all >= 0.7), "each live bank is mostly scenarios (what you do, pick or press), not screen trivia", r.scen);
  t.check(!r.trivia.length, "the dropped trivia questions (bare numbers, menu places, limits) are gone", r.trivia);
  t.check(!r.fileTL.length && /From the file: TL takes care is gone/.test(r["L_bra-upload"]) && !/go to Needs attention › From the file/.test(r["L_bra-upload"]) && !/\), From the file,/.test(r["L_bra-needs"]), "From the file: TL takes care is gone (page 2.201.0) in the lessons and the questions", r.fileTL);
  t.check(/Need to allow some time/.test(r["L_bra-entry"]) && /2\.199\.0/.test(r["L_bra-entry"]) && !/It takes only 3 actions/.test(r["L_bra-entry"]), "the entry lesson says Unable to Get Status also takes Need to allow some time (page 2.199.0)");
  t.check(r.built.length === 2 && r.built.every(b => b.n === 20 && b.ordered && b.cat && b.extra && b.steps.length === r.steps[b.k.slice(4)].length && /follow the work day/.test(b.about)), "each Brahmastra assessment takes 20 questions from every step, asks them in the order of the work day, and shows the score by step", r.built.map(b => ({ k: b.k, n: b.n, steps: b.steps.length, ordered: b.ordered })));
  t.check(/TFL or AFL ends within 15 days/.test(r.fu) && /2\.154\.0/.test(r.fu), "the follow-up topic teaches the 2.154.0 rule: a TFL or AFL within 15 days moves the follow-up to today", r.fu.slice(0, 200));
  t.check(/Need to submit/.test(r.route) && /Client to refile/.test(r.route) && /Sent to reprocess/.test(r.route) && /Resubmission Completed by AR/.test(r.route), "the routing topic names the 4 resubmission actions of 2.155.0", r.route.slice(0, 200));
  t.check(!/—/.test(r.text), "no em dash anywhere in the Brahmastra lessons, questions or updates");
  t.check(!/@|https?:|www\./.test(r.text), "no email address or web address in the Brahmastra lessons or questions");
  const ids = r.tracks.map(x => x.id + (x.soon ? "*" : "")).join(",");
  t.check(ids === "ar,sup,posting*,submission*", "role tracks: AR users and AR supervisors are live; Posting and Submission are Coming soon", ids);
  t.check(r.tracks.find(x => x.id === "ar").n >= 30 && r.tracks.find(x => x.id === "sup").n >= 30, "each live track has at least 30 questions", r.tracks.map(x => x.id + " " + x.n));
  t.check(r.soonQ === 0, "Coming soon tracks have no questions yet", r.soonQ);
  t.check(r.tracks.find(x => x.id === "ar").cert === "Brahmastra: AR user" && r.tracks.find(x => x.id === "sup").cert === "Brahmastra: AR supervisor and account leader", "the two certificates have the names asked for");
  t.check(r.version && /^\d+\.\d+\.\d+$/.test(r.version.server) && /^\d{4}-\d{2}-\d{2}$/.test(r.version.date) && r.updates >= 1, "BRAHMASTRA_VERSION names the source version and date, and there is an updates list", r.version);
  t.check(r.defs.length === 2 && r.defs.every(d => d.n === 20), "two Brahmastra assessments, each a round of 20 drawn from its bank", r.defs);

  /* ── 2. the tab ── */
  await page.click('.navtab[data-panel="braPanel"]'); await page.waitForTimeout(150);
  const tab = await page.evaluate(() => ({
    ver: document.getElementById("braVer").textContent, upd: document.querySelectorAll("#braUpd .upd").length,
    days: [...document.querySelectorAll("#braTree details.day")].map(d => d.querySelector(".dtitle").textContent),
    soonQuiz: document.querySelectorAll('#braTree details.day.soon .dayquiz').length, liveQuiz: document.querySelectorAll('#braTree details.day:not(.soon) .dayquiz').length
  }));
  t.check(tab.ver.includes(r.version.server) && /17 December 2026/.test(tab.ver), "the module page shows the Brahmastra version and date", tab.ver);
  t.check(tab.upd >= 1, "the module page shows the updates list");
  t.check(/^AR users/.test(tab.days[0]) && /^AR supervisors, account leaders and AR backups/.test(tab.days[1]) && /Posting users.*Coming soon/.test(tab.days[2]) && /Submission users.*Coming soon/.test(tab.days[3]), "the tab groups the topics by role, with Posting and Submission marked Coming soon", tab.days);
  t.check(tab.soonQuiz === 0 && tab.liveQuiz >= 11, "Coming soon tracks have no quiz boxes; live tracks have one per module and a practice round", tab);
  await page.evaluate(() => openBra("bra-followup")); await page.waitForTimeout(150);
  const les = await page.evaluate(() => document.querySelector('#braTree details.les[data-id="bra-followup"] .lesbody').textContent);
  t.check(/date worked \+ 15/i.test(les) && /Source: Brahmastra repo docs\/rules\/05/.test(les) && les.includes(r.version.server), "a topic opens with its text and its source line (doc file and version)", les.slice(0, 120));
  await page.fill("#yq", "paper claim"); await page.waitForTimeout(120);
  const hits = await page.evaluate(() => [...document.querySelectorAll("#braTree details.les")].filter(d => !d.hidden).map(d => d.dataset.id));
  t.check(hits.includes("bra-routing"), "the Brahmastra search finds the routing topic for 'paper claim'", hits);
  await page.fill("#yq", ""); await page.dispatchEvent("#yq", "input");
  // a module assessment draws from that module only
  const modq = await page.evaluate(() => { const box = document.querySelector('#braTree .dayquiz[data-ymod="Brahmastra hand-offs"]'); box.querySelector("[data-start]").click(); return box.querySelectorAll(".opt").length; });
  t.check(modq === 4, "a module assessment starts and shows four options", modq);

  /* ── 3. Ask finds Brahmastra topics ── */
  const ask = async q => { await page.evaluate(() => showPanel("askPanel")); await page.fill("#q", q); await page.press("#q", "Enter"); await page.waitForTimeout(150);
    return page.evaluate(() => { const c = document.querySelector("#answers > .card"); return { from: (c.querySelector(".answer-h") || {}).textContent || "", title: (c.querySelector(".hit h2") || {}).textContent || "" }; }); };
  for (const [q, want] of [["Brahmastra follow up date", /follow-up date/i], ["How do I sign in to Brahmastra?", /Signing in/], ["Brahmastra paper claim", /Where the claim goes/], ["What is My day?", /My day/], ["how does the 5 pm allocation work in brahmastra", /Allocating/]]) {
    const a = await ask(q);
    t.check(/Brahmastra/.test(a.from) && want.test(a.title), "Ask: '" + q + "' answers from a Brahmastra topic", a);
  }
  const plain = await ask("What is a deductible?");
  t.check(!/Brahmastra/.test(plain.from), "Ask: a general RCM question is not taken over by Brahmastra", plain);
  for (const q of ["which denials needs attention first", "my day starts with which claims"]) {
    const r = await ask(q);
    t.check(!/Brahmastra/.test(r.from), "Ask: a plain RCM question with everyday words like '" + q + "' is not taken over by Brahmastra", r);
  }
  const quoted = await ask("what is the 'needs attention' list");
  t.check(/Brahmastra/.test(quoted.from) && /Needs attention/.test(quoted.title), "Ask: a screen name in quotes still answers from Brahmastra", quoted);
  const heads = [];
  for (const q of ["Brahmastra follow up date", "What is a deductible?", "CO 45", "what to ask the payer for CO 16"]) heads.push((await ask(q)).from);
  t.check(heads.every(h => h && !/—/.test(h)), "Ask: no em dash in the answer header", heads);
  t.check(!errors.length, "tab and Ask: no page errors", errors);
  await browser.close();

  /* ── 4. Certification: tiles, Coming soon, and each track to a certificate ── */
  {
    const a = await C.openCert();
    const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await p.click('#certTiles .certtile[data-t="bra"]'); await p.waitForTimeout(100);
    const st = await p.evaluate(() => ({ row: !document.getElementById("certBraRow").hidden,
      tiles: [...document.querySelectorAll("#certBra .certtile")].map(b => ({ t: b.querySelector("b").textContent, dis: b.disabled, soon: /Coming soon/.test(b.textContent) })),
      pane: document.querySelector(".certpane:not([hidden])").dataset.k, keys: CERT_DEFS.map(d => d.k).filter(k => /^bra:/.test(k)) }));
    t.check(st.row && st.pane === "bra:ar", "the Brahmastra tile opens the AR user assessment first, with a row of track tiles", st);
    const soon = st.tiles.filter(x => x.soon);
    t.check(soon.length === 2 && soon.every(x => x.dis) && /Posting/.test(soon[0].t) && /Submission/.test(soon[1].t), "Posting and Submission show as Coming soon tiles that are disabled", st.tiles);
    t.check(st.keys.join() === "bra:ar,bra:sup", "Coming soon tracks have no assessment to start", st.keys);
    await p.evaluate(() => document.querySelector('#certBra .certtile[data-soon="posting"]').click()); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k) === "bra:ar" && await p.evaluate(() => CERT_BRA) === "ar", "clicking a Coming soon tile changes nothing");
    await p.evaluate(() => certOpen("bra", "posting")); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => CERT_BRA) === "ar", "opening a Coming soon track from elsewhere does not select it");
    await p.click('#certBra .certtile[data-bra="sup"]'); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k) === "bra:sup", "the supervisor tile shows the supervisor assessment");
    // all wrong: no certificate
    await p.click('#certBra .certtile[data-bra="ar"]');
    const r0 = await C.takeTest(p, "Asha Rao", 0);
    t.check(r0.n === 20 && !(await p.evaluate(() => certLoad().train["bra:ar"])) && !a.calls.some(c => c.action === "cert-log"), "AR user: all wrong gives no certificate and logs nothing", r0.n);
    t.check(!a.errors.length, "certification tiles: no page errors", a.errors);
    await a.browser.close();
  }
  for (const [id, title] of [["ar", "Brahmastra: AR user"], ["sup", "Brahmastra: AR supervisor and account leader"]]) {
    const a = await C.openCert({ signedIn: false });
    const acc = Object.assign(C.accessFor(a.g), { trainee: "Asha Rao", once: true, used: false });
    const p = a.page;
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    await p.evaluate(b => { showPanel("certPanel"); certOpen("bra", b); }, id);
    const res = await C.takeTest(p, "Asha Rao", "all"); await p.waitForTimeout(800);
    const tr = await p.evaluate(k => certLoad().train[k], "bra:" + id);
    t.check(res.n === 20 && tr && tr.pct === 100 && /^GK-B-[A-Z0-9]+-[A-Z0-9]{6}$/.test(tr.id), title + ": 20 of 20 issues a certificate with a number", tr);
    const logs = a.calls.filter(c => c.action === "cert-log"), mails = a.calls.filter(c => c.action === "cert-mail");
    t.check(logs.length === 1 && logs[0].k === "bra:" + id && JSON.parse(a.g.props.get("CERTS_bra:" + id) || "{}").n === 1, title + ": the certificate is counted by the email script under its key", logs.map(l => l.k));
    t.check(await p.evaluate(() => /By step of the work day/.test((document.querySelector(".certpane:not([hidden]) .areas h4") || {}).textContent || "")), title + ": the result shows the score by step of the work day");
    t.check(mails.length === 1 && mails[0].k === "bra:" + id && a.g.sent.some(m => /Gurukul certificate/.test(m.subject || "") && (m.subject || "").indexOf(title) >= 0), title + ": the certificate is emailed", mails.map(m => m.k));
    t.check(await p.evaluate(() => certAccess().used), title + ": the approval is used up (one approval, one assessment)");
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    const text = await C.sheetText(p);
    t.check(/Certificate of Training/.test(text) && text.indexOf(title) >= 0 && /Asha Rao/.test(text) && /100% \(20 of 20 questions\)/.test(text), title + ": the printout names the certificate, the person and the score", text.slice(0, 300));
    const sup = C.dashAccessFor(a.g);
    const dg = a.g.post({ action: "dash-get", token: sup.token });
    t.check(dg.ok && dg.counts["bra:" + id] && dg.counts["bra:" + id].n === 1 && dg.holders.bra === 1, title + ": the Dashboard data counts it, with its own holders group", { c: dg.counts, h: dg.holders });
    t.check(!a.errors.length, title + ": no page errors", a.errors);
    await a.browser.close();
  }
  /* ── 5. the Dashboard shows Brahmastra like the other areas ── */
  {
    const a = await C.openCert();
    const p = a.page;
    await p.evaluate(() => { const x = certAccess(); x.token = dashToken(); localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLog("bra:ar", "Live Person", 95); certLog("bra:sup", "Live Person", 90); });
    await p.waitForTimeout(600);
    await p.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await p.waitForTimeout(500);
    const d = await p.evaluate(() => ({ tile: [...document.querySelectorAll("#dashStats .dstat")].map(e => [e.querySelector(".dl").textContent, e.querySelector("b").textContent, e.querySelector("em").textContent]).find(x => x[0] === "Brahmastra"),
      bars: [...document.querySelectorAll("#dashCerts .drow")].map(e => [e.querySelector(".dn").textContent, e.querySelector("b").textContent]).filter(x => /Brahmastra/.test(x[0])),
      card: (document.querySelector('.dcard[data-id="brahmastra"]') || {}).textContent || "",
      row: [...document.querySelectorAll("#dashByProject tbody tr")].map(e => [...e.children].map(c => c.textContent)).find(x => x[0] === "Brahmastra"),
      sum: dashSummaryText(), recent: document.getElementById("dashRecent").textContent }));
    t.check(d.tile && d.tile[1] === "2" && d.tile[2] === "1 person", "Dashboard: a Brahmastra tile counts 2 certificates held by 1 person", d.tile);
    t.check(d.bars.length === 2 && d.bars.every(x => x[1] === "1"), "Dashboard: one bar per Brahmastra track under By step", d.bars);
    t.check(/Brahmastra/.test(d.card) && /Tool training/.test(d.card), "Dashboard: Brahmastra has its own material card", d.card.slice(0, 120));
    t.check(d.row && d.row[4] === "2", "Dashboard: the project table has a Brahmastra column", d.row);
    t.check(/Brahmastra 2\)/.test(d.sum) && /Brahmastra: AR user/.test(d.recent), "Dashboard: the summary text and the recent list name Brahmastra", d.sum.split("\n")[1]);
    t.check(!a.errors.length, "Dashboard: no page errors", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  brahmastra test crashed  ->  " + e.stack); process.exitCode = 1; });
