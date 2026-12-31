/* The Brahmastra module (brahmastra.js): content rules, the tab, Ask, and both role-track certificates
   taken to a certificate with the real email script behind a mock. Made-up data only. */
"use strict";
const fs = require("fs"), path = require("path");
const { suite, openApp, ROOT } = require("./helpers");
const C = require("./cert-common");
const t = suite("Brahmastra module and certification");
const SRC = fs.readFileSync(path.join(ROOT, "brahmastra.js"), "utf8");
/* the AR supervisor track (lessons and questions) lives in brahmastra-sup.js since 28 December 2026 */
const SUPSRC = fs.readFileSync(path.join(ROOT, "brahmastra-sup.js"), "utf8");
/* the Submission lead track's lessons (bra-ss-*) as one text: the facts once kept in its Coming soon lesson */
const ssText = L => Object.keys(L).filter(id => /^bra-ss-/.test(id)).map(id => L[id]).join(" ");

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
    out.tracks = tracks.map(c => ({ id: c.id, name: c.name, soon: !!c.soon, cert: c.cert, first: c.first, n: bank.filter(q => q.c === c.id).length }));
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
    ["bra-entry", "bra-screens", "bra-priority", "bra-audit-biller", "bra-audit-tl", "bra-roles", "bra-stack", "bra-needs", "bra-claim-actions", "bra-client-setup", "bra-upload", "bra-biller-role", "bra-myday", "bra-post-quality", "bra-post-complete", "bra-post-ledger", "bra-post-board", "bra-post-access", "bra-ss-handoffs", "bra-ss-setup", "bra-backup"].forEach(id => { out["L_" + id] = txt(les(id)); });
    const qOf = id => bank.filter(q => q.l === id);
    out.reaudit = bank.filter(q => /team lead re-audit|re-audits/i.test(q.correct + " " + q.ex)).map(q => q.q);
    out.compareTab = bank.filter(q => /Reports › Compare|Third Eye and Compare/.test(q.correct + " " + q.ex)).map(q => q.q);
    out.toAudit = bank.filter(q => /To audit/.test(q.correct + " " + q.ex)).map(q => q.q);
    out.qNew = { eob: qOf("bra-entry").filter(q => /Without EOB/.test(q.q + q.correct)).length, ret: qOf("bra-claim-actions").filter(q => /Return to biller/.test(q.q + q.correct)).length,
      reb: qOf("bra-audit-biller").filter(q => /auditor/.test(q.correct)).length, tl: qOf("bra-audit-tl").filter(q => /Audit › Claims/.test(q.correct)).length,
      backup: qOf("bra-backup").filter(q => /backup/i.test(q.q) && /ledger review|Client A only/.test(q.correct)).length, portal: qOf("bra-stuck").filter(q => /Need Portal Access/.test(q.correct)).length };
    /* 2.186.0 to 2.191.0 (18 December 2026) */
    out.q191 = { ev: qOf("bra-needs").filter(q => /EV/.test(q.q + q.correct)).length, evBack: qOf("bra-routing").filter(q => /EV/.test(q.q + q.correct)).length,
      routeAR: qOf("bra-routing").filter(q => /Need to submit/.test(q.q) && /client's Submission desk/.test(q.correct) && /2\.274\.0/.test(q.ex)).length, routeTL: qOf("bra-client-setup").filter(q => /Submission person/.test(q.correct) && /2\.207\.0/.test(q.ex)).length,
      review: qOf("bra-claim-actions").filter(q => /review file/i.test(q.q + q.correct)).length, deskAudit: qOf("bra-audit-tl").filter(q => /Posting audit/.test(q.correct) && /QA person/.test(q.correct)).length,
      subRej: qOf("bra-backup").filter(q => /Submission backup/.test(q.q) && /Rejections/.test(q.correct)).length };
    out.attnCats = !/3\+ follow-ups, still open|3\+ follow-ups \(still open\)/.test(txt(les("bra-needs"))) && /Follow-ups filter/.test(txt(les("bra-claims-page"))) && /4\+, 5\+/.test(txt(les("bra-claims-page")));
    /* 2.196.0 to 2.209.0 (22 December 2026): routing removed, Claims cards and Follow-ups filter, upload counts, Test mode */
    const allLes = tracks.flatMap(c => c.modules).flatMap(m => m.lessons).map(txt).join(" ");
    out.q209 = { liveRouting: /route Submission work|routed person|Routed and why|BCBS[^.]*waits|turn on Submission routing/i.test(allLes + " " + bank.map(q => q.correct + " " + q.ex).join(" ")),
      wouldDo: /starts in .Would do. mode/.test(allLes), cards: /Six cards on top/.test(txt(les("bra-claims-page"))) && /Overdue here/.test(txt(les("bra-claims-page"))),
      counts: /How the numbers add up/.test(txt(les("bra-upload"))) && /Load N claims to work/.test(txt(les("bra-upload"))),
      qCards: qOf("bra-claims-page").filter(q => /Overdue card/.test(q.q)).length, qFollow: qOf("bra-claims-page").filter(q => /Follow-ups filter/.test(q.correct)).length,
      qCounts: qOf("bra-upload").filter(q => /claims to work/.test(q.q)).length, oldList: bank.filter(q => /Needs attention › 3\+ follow-ups/.test(q.correct)).length };
    out.noReturnPosted = bank.concat(BRAHMASTRA_SCEN.next || []).filter(q => /cannot be returned to a biller|A team lead cannot reopen a posted claim/.test([q.correct].concat(q.whyNot || []).join(" "))).map(q => q.q);
    /* questions follow the work day: every live question names a step of its track, every step has enough questions,
       AR backups have their own module in the supervisor track, and the banks are scenarios, not screen trivia */
    out.steps = typeof BRAHMASTRA_STEPS !== "undefined" ? BRAHMASTRA_STEPS : null;
    out.stepBad = bank.filter(q => !out.steps || !(out.steps[q.c] || []).includes(q.s)).map(q => q.q);
    out.stepCount = {}; if (out.steps) Object.keys(out.steps).forEach(c => out.steps[c].forEach(s => { out.stepCount[c + " · " + s] = bank.filter(q => q.c === c && q.s === s).length; }));
    out.backupMod = tracks.find(c => c.id === "sup").modules.find(m => m.lessons.some(l => l.id === "bra-backup"));
    out.backupQ = bank.filter(q => q.c === "sup" && q.l === "bra-backup" && q.s === "AR backup").length;
    const SCEN = /what (else )?(do|must|can) you|how do you|where (do|does)|which (saag|action|claims|follow-up|return|day|colour)|what happens|what is the right|what is true|can (you|they)|who (can|may|gives|becomes|does)|what does (it|the list|brahmastra) (mean|do|show)|why\?|when (is|does|can)|what (goes|helps)|how (can|does)|is (that|the|it)|are they/i;
    out.scen = {}; ["ar", "sup", "posting", "postsup", "submission", "subsup", "ev", "evsup"].forEach(c => { const b = bank.filter(q => q.c === c); out.scen[c] = [b.filter(q => SCEN.test(q.q)).length, b.length]; });
    const TRIVIA = [/In what order do you pick the SAAG/, /4,200 characters/, /14 months ahead/, /Low value claim/, /What does each skip do to its score/, /productivity points/, /What is the QA pass mark/, /When does your session end anyway/, /signed in with an email code and want to set a new password/,
      /Who can open the Audit trail/, /HR department/, /Where is RACI on the top bar/, /Which sub tabs does Reports have/, /Sync from Purview Shastra one minute ago/, /Which QA target value is allowed/, /type 60 as the Submission recheck time/, /red Must tag/, /fixed first/,
      /When does the automatic 5 PM allocation run/, /When does the Not logged in pop-up come/, /for a half day/, /When does a row on Floor now turn amber/, /AR past-TAT reminder email/, /How many files can a team task/, /daily task reminder/, /How is the SR number set/, /How long can an escalation description/, /94\.519/, /Which band/, /how long can the range be/, /To line of the Monday digest/, /How many errors are on the audit list/,
      /Which TAT can you give a team task/, /What is the target for the SLA Escalations KPI/, /Who does allocation skip today/, /How much of their work is sampled/, /Do task items you finish count/, /^Which entry closes the claim\?/, /a row is yellow\. What does it mean/, /^Date worked \+ 15 lands/];
    out.trivia = bank.filter(q => TRIVIA.some(re => re.test(q.q))).map(q => q.q);
    /* scenarios that match the rules: Need to Post asks for a file, so the return case is a wrong file; unworked claims count
       as missed from the next day; someone Shastra already has out needs no Out today mark before Rebalance */
    out.rules = { noFile: bank.filter(q => /Need to Post but did not attach/.test(q.q)).length, wrongFile: bank.filter(q => /Need to Post With EOB, but the file attached is the claim form/.test(q.q) && /Return to biller with Error/.test(q.correct)).length,
      missed: bank.filter(q => /allocated .*not worked/.test(q.q)).map(q => q.correct), outLeave: bank.filter(q => /shows On leave in Shastra/.test(q.q) && /Out today/.test(q.correct)).length };
    /* a question with no step or an unknown step is never asked, and the paper is still full */
    const extra = [{ c: "ar", l: "bra-myday", s: "No such step", t: "x", q: "Stray question one?", correct: "a", wrongs: ["b", "c", "d"], whyNot: ["1", "2", "3"] }, { c: "ar", l: "bra-myday", t: "x", q: "Stray question two?", correct: "a", wrongs: ["b", "c", "d"], whyNot: ["1", "2", "3"] }];
    const arN = bank.filter(q => q.c === "ar").length;
    extra.forEach(x => BRAHMASTRA_QUIZ.push(x));
    const arT = braLive().find(c => c.id === "ar"), strayRuns = [];
    for (let i = 0; i < 40; i++) { const qs = buildBraCert(arT); strayRuns.push({ n: qs.length, stray: qs.filter(q => /Stray question/.test(q.q)).length, bad: qs.filter(q => !q || /^Step 0 /.test(q.cat)).length }); }
    const full = buildBraCert(arT, 999); strayRuns.push({ n: full.length, want: arN, stray: full.filter(q => /Stray question/.test(q.q)).length, bad: full.filter(q => !q || /^Step 0 /.test(q.cat)).length });
    extra.forEach(x => BRAHMASTRA_QUIZ.splice(BRAHMASTRA_QUIZ.indexOf(x), 1));
    out.stray = strayRuns;
    out.fileTL = bank.filter(q => /TL takes care/.test(q.q + q.correct + q.wrongs.join(" "))).map(q => q.q);
    out.built = CERT_DEFS.filter(d => d.k.indexOf("bra:") === 0).map(d => { const qs = d.build(), st = out.steps[d.bra.id];
      const les = d.bra.modules.flatMap(m => m.lessons.map(l => l.id)).filter(id => bank.some(x => x.c === d.bra.id && x.l === id));
      return { k: d.k, n: qs.length, steps: [...new Set(qs.map(q => q.area))], ordered: qs.every((q, i) => !i || st.indexOf(qs[i - 1].area) <= st.indexOf(q.area)), cat: qs.every(q => new RegExp("^Step \\d+ of " + st.length + " · ").test(q.cat)), about: d.about(), extra: typeof d.extra === "function",
        lessonsMissing: les.filter(id => !qs.some(q => q.l === id)), modsMissing: d.bra.modules.filter(m => !qs.some(q => (q.gen ? q.mod === m.short : bank.find(x => x.q === q.q && x.t === m.short)))).map(m => m.short), dup: new Set(qs.map(q => q.q)).size !== qs.length }; });
    /* a short round of 15 still has every step, in the order of the day */
    out.short = braLive().map(c => { const qs = buildBraCert(c, 15), st = out.steps[c.id]; return { n: qs.length, steps: new Set(qs.map(q => q.area)).size === st.length, ordered: qs.every((q, i) => !i || st.indexOf(qs[i - 1].area) <= st.indexOf(q.area)) }; });
    /* every full paper has at least 2 questions in every step of the work day */
    out.stepMin = braLive().map(c => { let low = 0; for (let i = 0; i < 40; i++) { const qs = buildBraCert(c); if (out.steps[c.id].some(s => qs.filter(q => q.area === s).length < 2)) low++; } return { id: c.id, low }; });
    /* 30 questions when the bank has at least 100 of its own (not claim scenarios), else 25; scenarios do not count */
    const keep = BRAHMASTRA_QUIZ.splice(0), arTrack = braLive().find(c => c.id === "ar"), arOwn = keep.filter(x => x.c === "ar" && !x.scen), arScen = keep.filter(x => x.c === "ar" && x.scen);
    arOwn.slice(0, 99).concat(arScen).forEach(x => BRAHMASTRA_QUIZ.push(x)); out.q99 = braQCount(arTrack); out.p99 = buildBraCert(arTrack).length;
    BRAHMASTRA_QUIZ.push(arOwn[99]); out.q100 = braQCount(arTrack); out.p100 = buildBraCert(arTrack).length;
    BRAHMASTRA_QUIZ.splice(0); keep.forEach(x => BRAHMASTRA_QUIZ.push(x));
    out.own = braLive().map(c => BRAHMASTRA_QUIZ.filter(x => x.c === c.id && !x.scen).length);
    out.guide = typeof BRAHMASTRA_CERT_GUIDE !== "undefined" ? BRAHMASTRA_CERT_GUIDE : [];
    out.supFirst = (tracks.find(c => c.id === "sup") || {}).first;
    out.soonQ = bank.filter(q => tracks.find(c => c.id === q.c && c.soon)).length;
    out.text = JSON.stringify([tracks.map(c => Object.assign({}, c, { modules: c.modules.map(m => Object.assign({}, m, { track: undefined, lessons: m.lessons.map(l => Object.assign({}, l, { mod: undefined })) })) })), bank, BRAHMASTRA_UPDATES, BRAHMASTRA_VERSION]);
    out.defs = CERT_DEFS.filter(d => d.k.indexOf("bra:") === 0).map(d => ({ k: d.k, title: d.title, n: d.build().length }));
    return out;
  });
  t.check(!r.bad.length, "every lesson has an upd date, a source line with a doc file and version, and keywords; every question has 4 different options, one right, a why-not for each wrong one, and names a lesson of its own track and module", r.bad.slice(0, 8));
  t.check(!r.mixed.length, "no question gives the SAAG-combination answer for the note template (or the other way round)", r.mixed);
  t.check(/Insert a template/.test(r.entryBody) && /Manage › Note templates/.test(r.entryBody) && !/template[^.]*3 SAAG combinations/i.test(r.entryBody) && /Suggested SAAG/.test(r.entryBody), "the work-entry lesson keeps note templates and suggested SAAG as two facts", r.entryBody.slice(0, 200));
  t.check(/one email for each manager's span, and each person gets one digest/.test(r.slaLine) && !/one email per client/.test(r.slaLine), "the Monday digest is one email for each manager's span, one digest a person (worker.js digestSpans; it was one email per client at 2.137.0)", r.slaLine);
  const vnum = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
  t.check(vnum(r.version.server) >= vnum("2.185.0") && vnum(r.version.page) >= vnum("2.201.0"), "the module follows Brahmastra 2.185.0 (page 2.201.0) or later", r.version);
  t.check(vnum(r.version.server) >= vnum("2.191.0") && vnum(r.version.page) >= vnum("2.207.0") && r.version.date >= "2026-12-18", "the module follows Brahmastra 2.191.0 (page 2.207.0) of 18 December 2026 or later", r.version);
  /* 2.186.0 to 2.191.0 (18 December 2026) */
  t.check(/Back to the department/.test(r["L_bra-needs"]) && /With EV/.test(r["L_bra-needs"]) && /no desk has the claim/.test(r["L_bra-needs"]) && /Back from EV/.test(r.route), "EV is one more send to in Review (2.189.0): only when the client has an EV person and no desk has the claim; EV can send it back first on the biller's list");
  t.check(/2\.207\.0/.test(r.route) && /old Submission routing line/.test(r.route) && /Who does Submission/.test(r["L_bra-client-setup"]) && /removed in 2\.207\.0/.test(r["L_bra-client-setup"]) && !/BCBS/.test(r["L_bra-client-setup"]) && /Rejections person first/.test(r["L_bra-client-setup"]) && !/Submission routing/.test(r["L_bra-roles"]) && !r.q209.liveRouting, "Submission routing is gone (2.207.0): every Submission claim goes to the client's Submission person and backups, no BCBS hold, an old claim may show an old routing line, Rejections first stays");
  t.check(/Apply a review file/.test(r["L_bra-claim-actions"]) && /Add to AR/.test(r["L_bra-claim-actions"]) && /Source Review file/.test(r["L_bra-claim-actions"]), "Apply a review file (2.190.0): Exclude, Add to AR or Skip, with a preview");
  t.check(/2\.186\.0/.test(r["L_bra-backup"]) && /Rejections claims/.test(r["L_bra-backup"]) && /Submission runs its Rejections too/.test(r["L_bra-ss-handoffs"]) && /2\.193\.0/.test(r["L_bra-audit-tl"]) && /Posting audit/.test(r["L_bra-audit-tl"]) && !/every desk team lead/.test(r["L_bra-audit-tl"]), "Submission people act on Rejections claims (2.186.0); since 2.193.0 a desk team lead audits AR only as QA person or RACI A, C or I, and a posting team lead's Audit is the Posting audit");
  t.check(Object.values(r.q191).every(n => n >= 1), "questions test EV in Review, a claim back from EV, Submission going to the Submission person now routing is gone (AR and team lead), Apply a review file, desk team lead audits and Submission acting on Rejections", r.q191);
  /* review of the certificates (18 December 2026): a biller picked as QA person, Audit › Dental EV, the Posting audit score */
  t.check(/picked as a QA person/.test(r["L_bra-audit-biller"]) && /Claims, Dashboard, Rebuttals, Rework and Error list/.test(r["L_bra-audit-biller"]) && /Never audit your own work/.test(r["L_bra-audit-biller"]) && /AR-QUA-06/.test(SRC) && (SRC.match(/^ \["AR-QUA-06",\d,/gm) || []).length >= 2,
    "a biller picked as a client's QA person learns the auditor sub tabs, never auditing their own work, and rebuttal verdicts (AR-QUA-06, 2 questions)");
  t.check(!/Billers never judge audits/.test(SRC) && /Another biller does so only if picked as that client's QA person/.test(SRC), "no question says billers never judge audits: a biller picked as QA person can give the verdict");
  t.check(/Dental EV/.test(r["L_bra-audit-tl"]) && /95%/.test(r["L_bra-audit-tl"]) && /QA not done/.test(r["L_bra-audit-tl"]) && /Download shown \(CSV\)/.test(r["L_bra-audit-tl"]) && /Eligibility Verification/.test(r["L_bra-roles"]) && /^ \["SUP-AU-11",\d,/m.test(SUPSRC) && /a scope switch \(AR, Eligibility Verification/.test(SRC + SUPSRC),
    "team leads learn the EV audit (red row = no audit, pass 95%, Download shown; on the Audit scope switch since page 2.248.0) and the EV tab, with a skill and a question");
  t.check(!/clean lines \/ audited lines/.test(r["L_bra-post-quality"]) && /average line score/.test(r["L_bra-post-quality"]) && /type \(Fatal, Major or Non-fatal\) and a weight/.test(r["L_bra-post-quality"]), "the Posting audit is scored like AR: type and weight per error, 0% with a fatal, Quality = average line score");
  t.check(r.attnCats, "3+ follow-ups left Needs attention (page 2.217.0) and is taught as the Claims Follow-ups filter (3+, 4+, 5+ or a number)");
  /* 2.157.0 to 2.175.0 (17 December 2026) */
  t.check(/no team lead re-audit/.test(r["L_bra-audit-biller"]) && /no team lead re-audit/.test(r["L_bra-audit-tl"]) && !/The team lead re-audits/.test(r["L_bra-audit-biller"] + r["L_bra-audit-tl"]) && /Accept and do the rework/.test(r["L_bra-audit-biller"]) && /Needs fixing/.test(r["L_bra-audit-biller"]) && /QA rework/.test(r["L_bra-audit-biller"]), "audit lessons: a rebuttal goes straight to the auditor (no team lead re-audit); Accept and do the rework, Needs fixing and the QA rework badge are taught (2.161.0)");
  t.check(!r.reaudit.length, "no question still says the team lead re-audits a rebuttal", r.reaudit);
  t.check(/With EOB/.test(r["L_bra-entry"]) && /Without EOB/.test(r["L_bra-entry"]) && /never applied to the patient's other claims/.test(r["L_bra-entry"]) && /Without EOB/.test(r.route) && !/an EOB is a must/.test(r.route), "Claim Paid With EOB or Without EOB (2.163.0): taught in the entry and routing topics, and a Without EOB remittance is for one claim only");
  t.check(!/Compare\b(?! with)/.test(JSON.stringify(r["L_bra-roles"]).replace(/Compare tab is gone|inventory compare/g, "")) && /Compare with/.test(r["L_bra-stack"]) && !r.compareTab.length, "Reports has no Compare tab (2.166.0); Compare with lives in People - Stack Rank", r.compareTab);
  t.check(/Audit › Claims/.test(r["L_bra-audit-tl"]) && /Past error/.test(r["L_bra-audit-tl"]) && !/Pick To audit/.test(r["L_bra-audit-tl"]) && !r.toAudit.length, "the audit lesson uses Audit › Claims and the suggested sample; To audit is gone (2.169.0)", r.toAudit);
  t.check(/Sent back to AR › By Submission/.test(r["L_bra-needs"]) && !/\*\*At Submission by mistake:\*\* Return to AR/.test(r["L_bra-needs"]) && /Supervisor review/.test(r["L_bra-needs"]), "Needs attention: At Submission by mistake moved to Sent back to AR › By Submission; ledger rows come after the posting supervisor's review");
  t.check(/Return to biller/.test(r["L_bra-claim-actions"]) && /No error/.test(r["L_bra-claim-actions"]) && /sends its ledger row to AR/.test(r["L_bra-claim-actions"]), "claim actions teach Return to biller (Error or No error) and the posting supervisor's reopen of a Posting-closed claim");
  /* 2.192.0 to 2.195.0 (18 December 2026): Return to biller on a claim Posting closed, Where is the error?, client emails on / off */
  t.check(vnum(r.version.server) >= vnum("2.209.0") && vnum(r.version.page) >= vnum("2.226.0") && r.version.date >= "2026-12-22", "the module follows Brahmastra 2.209.0 (page 2.226.0) of 22 December 2026 or later", r.version);
  t.check(r.q209.cards && r.q209.counts && !r.q209.wouldDo && r.q209.qCards >= 1 && r.q209.qFollow >= 1 && r.q209.qCounts >= 1 && !r.q209.oldList, "2.196.0 to 2.209.0: the Claims cards (Overdue = assigned before today, not worked), the Follow-ups filter and the upload counts are taught and asked; ledgers say Test mode; no answer sends you to Needs attention › 3+ follow-ups", r.q209);
  t.check(/Where is the error\?/.test(r["L_bra-claim-actions"]) && /2\.192\.0/.test(r["L_bra-claim-actions"]) && !/Nobody reopens, excludes, re-closes or returns it/.test(r["L_bra-claim-actions"]) && !r.noReturnPosted.length, "Return to biller works on a claim Posting closed since 2.192.0 (Reopen, Close and Exclude stay blocked), and asks Where is the error?", r.noReturnPosted);
  t.check(/Emails/.test(r["L_bra-client-setup"]) && /On \/ Off/.test(r["L_bra-client-setup"]), "the client card's Emails On / Off is taught (2.194.0)");
  t.check(/same access as the lead on a claim/.test(r["L_bra-roles"]) && /Must/.test(r["L_bra-client-setup"]) && /daily target/.test(r["L_bra-client-setup"]) && /Past uploads \/ undo a file/.test(r["L_bra-upload"]) && /Ask Sarthi/.test(r["L_bra-biller-role"]) && /Earlier work/.test(r["L_bra-myday"]), "AR backup claim powers, the Must tag and desk targets, Past uploads / undo a file, Ask Sarthi and the Earlier work card are taught");
  t.check(!/not started yet/.test(r["L_bra-post-quality"]) && /Send to supervisor review/.test(r["L_bra-post-complete"]) && !/not a daily target/.test(r["L_bra-ss-setup"]), "Posting QA is built, mismatches go to supervisor review; desks now have a daily target");
  /* 2.210.0 to 2.218.0 (page 2.245.0, 23 December 2026): targets by day with a comment, Workflow, one posting dashboard, Live */
  const r218 = await page.evaluate(() => {
    const L = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || []).join(" "); })));
    const Q = BRAHMASTRA_QUIZ, qOf = id => Q.filter(q => q.l === id), qt = q => [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" ");
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, nQ = id => Q.filter(q => q.comp === id).length;
    const ps = Object.keys(L).filter(id => /^bra-ps-/.test(id)).map(id => L[id]).join(" "), psQ = Q.filter(q => q.c === "postsup");
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-23" && u.by === "Gurukul") || {}, L, psText: ps + " " + psQ.map(qt).join(" "),
      allText: Object.values(L).join(" ") + " " + Q.map(qt).join(" ") + " " + BRAHMASTRA_COMPETENCIES.map(c => c.canDo).join(" "),
      cs12: [comp("SUP-CS-12").critical, nQ("SUP-CS-12")], rs12: nQ("SUP-RS-12"), cs17: nQ("SUP-CS-17"), acc19: nQ("AR-ACC-19"), post65: nQ("POSTING-NAV-65"), ps43: nQ("POSTSUP-CLI-43"),
      qSplit: qOf("bra-team").filter(q => /inflow/.test(q.correct) && /Split/.test(q.correct)).length, qComment: qOf("bra-team").filter(q => /comment/i.test(q.correct)).length,
      qEmpty: Q.filter(q => /empty means the usual target/.test(q.correct)).length, qZero: Q.filter(q => q.c === "posting" && /Nothing is expected/.test(q.correct)).length,
      qNeeded: qOf("bra-client-setup").filter(q => /bar at the bottom/.test(q.correct)).length, qCardWhy: qOf("bra-client-setup").filter(q => /comment/.test(q.correct)).length,
      qAlloc: qOf("bra-allocate").filter(q => /day's 15 and 10 more/.test(q.correct)).length, qExp: Q.filter(q => /Expected/.test(q.q + q.correct) && /days/.test(q.correct)).length,
      qLive: psQ.filter(q => /^Live/.test(q.correct)).length, qCmp: psQ.filter(q => /Compare with › Last week/.test(q.correct)).length,
      qMyWeek: Q.filter(q => q.c === "posting" && /^My performance, with this week's dates/.test(q.correct)).length,
      sub: Object.keys(L).filter(id => /^bra-ss-/.test(id)).map(id => L[id]).join(" "), live: !!BRAHMASTRA_TRACKS.find(c => c.id === "subsup" && !c.soon),
      ia10: comp("SUP-IA-10").canDo, cs11: comp("SUP-CS-11").canDo, mf01: comp("SUP-MF-01").canDo,
      qOjt: Q.filter(q => /OJT biller should get 15/.test(q.q) && /It wins unless a day's target is set for that day$/.test(q.correct)).length,
      q40: qOf("bra-allocate").filter(q => /Claims to assign a day 15/.test(q.q) && /^40: the day's 30 and 10 more/.test(q.correct)).length,
      qOwn: Q.filter(q => q.comp === "SUP-CS-12" && /lists only your billers and posters \(never you\)/.test(q.correct)).length,
      qHalf: Q.filter(q => q.comp === "SUP-MF-06" && (q.whyNot || []).some(w => /would count her twice/.test(w))).length,
      cmpAns: Q.some(q => q.correct === "Payment posting › Team · compare") };
  });
  const vn = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0), L = r218.L;
  /* Older blocks below compare against the current BRAHMASTRA_VERSION itself, not literal dates, so an update does not have to widen them */
  const longDay = d => +d.slice(8, 10) + " " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+d.slice(5, 7) - 1] + " " + d.slice(0, 4);
  const verLine = (ver, s) => s.includes(" Brahmastra " + ver.server + " (page " + ver.page + "), " + longDay(ver.date) + ".");
  const verLabel = ver => ver.label.includes("Brahmastra " + ver.server + " (page " + ver.page + ")") && ver.label.includes("read on " + longDay(ver.date));
  const updIn = (s, from, ver) => { const u = s.slice(-10); return /^\d{4}-\d\d-\d\d$/.test(u) && u >= from && u <= ver.date; };
  t.check(vn(r218.ver.server) >= vn("2.218.0") && vn(r218.ver.page) >= vn("2.245.0") && r218.ver.date >= "2026-12-23" && r218.up.date >= "2026-12-23" && r218.up.by === "Gurukul", "the module follows Brahmastra 2.218.0 (page 2.245.0) of 23 December 2026, with an update entry of that day", r218.ver);
  t.check(/Accounts & sign-in/.test(L["bra-team"]) && /opens on Targets/.test(L["bra-team"]) && /comment is a must/i.test(L["bra-team"]) && /Empty goes back to the usual target; 0 means nothing is expected/.test(L["bra-team"]) && /Split/.test(L["bra-team"]) && /locked/.test(L["bra-team"]) && /Nobody sets their own target/.test(L["bra-team"]) && !/production target \(1 to 999\) or QA target \(50 to 100\) with a reason/.test(L["bra-team"]),
    "Manage › Team: the Targets tab (usual, QA and day's target, inflow Split, a comment is a must, never your own, a locked month refused) and the Accounts & sign-in tab are taught");
  t.check(r218.cs12[0] === true && r218.cs12[1] >= 2 && r218.qSplit >= 1 && r218.qComment >= 1 && r218.qEmpty >= 2, "setting targets by day is a must-know skill with questions on the inflow Split, the comment and an empty day's box", r218);
  t.check(/sum of your days' targets/.test(L["bra-mystack"]) && /sum of each person's days' targets/.test(L["bra-stack"]) && /sum of your days' targets/.test(L["bra-post-perf"]) && /sum of the poster's days' targets/.test(L["bra-ps-reports"]) && !/× days present/.test(r218.allText) && r218.rs12 >= 1 && r218.qExp >= 2,
    "a month's Expected is the sum of the days' targets on the days present (AR stack, My stack, Posting Stack), never the target × days present, and it is asked");
  t.check(/day's own, else their usual one/.test(L["bra-allocate"]) && r218.qAlloc === 1 && /the day's target and 10 more/.test(L["bra-biller-role"]) && r218.acc19 >= 2, "allocation uses the day's target from Manage › Team (+10), taught to team leads and billers and asked");
  const dayWins = /Claims to assign a day wins over the usual and client targets, but a day's target set on Manage › Team wins over it for that day/;
  t.check(dayWins.test(L["bra-allocate"]) && dayWins.test(r218.ia10) && r218.qOjt === 1 && r218.q40 === 1 && !/assign a day[^.]*wins over all|for that person wins|Claims to assign a day wins\)|Only 0 or Out today/.test(r218.allText),
    "a day's target set on Manage › Team wins over Claims to assign a day for that day (dayLimits, worker 2.218.0); Claims to assign a day still wins over the usual and client targets; a day's target of 0 never means no claims", r218);
  t.check(/for allocation, the client's AR target, else Claims per day; for Expected, Team status and the Stack, the person's Claims per day/.test(L["bra-team"]) && !/the old one counts/.test(L["bra-team"]) && /0 means nothing is expected that day \(allocation still allows up to 10\)/.test(L["bra-team"]),
    "bra-team: the client AR target is a fallback for allocation only; Expected, Team status and the Stack fall back to Claims per day; 0 still allows up to 10 claims");
  t.check(r218.qOwn >= 1 && !/A manager above you \(or the admin\) sets it/.test(r218.allText) && r218.qHalf === 1 && !/Targets change only with a reason, and a half day mark/.test(r218.allText),
    "team leads are not on Manage › Team (it lists only billers and posters); a half day already halves the day's target, so lowering it too counts twice", r218);
  t.check(/Sync from Purview Shastra \(at most once every 2 minutes\) sits on top of Manage › Team \(both tabs\)/.test(L["bra-team"]) && /Sync from Purview Shastra sits on top of Manage › Team \(both tabs\)/.test(r218.cs11) && r218.mf01.indexOf("Workflow") > r218.mf01.indexOf("Reports (") && /\(today only\)/.test(L["bra-biller-role"]),
    "Sync from Purview Shastra sits above both Team tabs; the lead's bar order puts Workflow after Reports; My day shows (today only) for a day's target", r218.mf01);
  t.check(/Workflow/.test(L["bra-roles"]) && /Workflow/.test(L["bra-biller-role"]) && /Workflow/.test(L["bra-post-access"]) && /Workflow/.test(L["bra-ps-setup"]) && /Workflow/.test(L["bra-backup"]) && r218.cs17 >= 1 && r218.post65 >= 1 && r218.ps43 >= 1, "the Workflow tab (page 2.238.0) is taught and asked in every live track");
  t.check(/one needed box on top/.test(L["bra-client-setup"]) && /bar at the bottom/.test(L["bra-client-setup"]) && /Must/.test(L["bra-client-setup"]) && !/Add client is the same card/.test(L["bra-client-setup"]) && /comment is a must/i.test(L["bra-client-setup"]) && r218.qNeeded === 1 && r218.qCardWhy >= 1,
    "Add client has one needed box on top and a bar naming what is left (page 2.240.0); the Must tags stay on Edit profile; a changed client target needs a comment");
  t.check(/Team status & Stack Rank/.test(L["bra-ps-reports"]) && /Compare with/.test(L["bra-ps-reports"]) && /Reports › People - Stack Rank/.test(r218.psText) && !/Dashboard › Floor now(?! until)|posting lead has no Live tab|no Needs attention, no Inventory & allocation and no Live|allocation and Live are AR/.test(r218.psText.replace(/it was Dashboard › Floor now/g, "")) && /\*\*Live\.\*\*/.test(L["bra-ps-floor"]) && r218.qLive >= 2 && r218.qCmp === 1,
    "posting leads: Team status & Stack Rank is one dashboard, Live is its own tab (no longer Dashboard › Floor now), and Compare with replaces Payment posting › Team · compare (page 2.243.0)");
  t.check(!/0 goes back to the client|0 later puts them back/.test(r218.allText) && !r218.cmpAns && r218.qZero === 1 && r218.qMyWeek === 1 && /no longer on the Payment posting tab/.test(L["bra-post-perf"]), "posters: a day's target of 0 means nothing expected (not back to the client's), and their own week is on My performance");
  t.check(r218.live && /Inventory into the ledger/.test(r218.sub) && /New inventory: to work/.test(r218.sub) && /Manage › Team/.test(r218.sub), "the Submission lead track is live and its lessons name the inventory upload into the ledger and targets by day");
  /* 2.219.0 to 2.221.0 (page 2.246.0 to 2.252.0, docs of 23 December 2026, read 24 December 2026): one test per changed fact */
  const POSTSRC = fs.readFileSync(path.join(ROOT, "brahmastra-posting.js"), "utf8");
  t.check(/<script src="brahmastra\.js"><\/script>\s*<script src="brahmastra-sup\.js"><\/script>\s*<script src="brahmastra-posting\.js"><\/script>\s*<script src="brahmastra-postsup\.js"><\/script>/.test(html) && /"\.\/brahmastra\.js", "\.\/brahmastra-sup\.js", "\.\/brahmastra-posting\.js", "\.\/brahmastra-postsup\.js"/.test(sw)
    && /id:"bra-post-access"/.test(POSTSRC) && !/id:"bra-post-access"/.test(SRC) && !/—/.test(POSTSRC) && !/https?:\/\/|www\./.test(POSTSRC),
    "the Posting user track lives in brahmastra-posting.js, loaded and cached between brahmastra-sup.js and brahmastra-postsup.js (brahmastra.js has room again)");
  /* the AR supervisor track (28 December 2026): its lessons and questions in their own file, right after brahmastra.js */
  t.check(/id:"bra-roles"/.test(SUPSRC) && !/id:"bra-roles"/.test(SRC) && !/add\("sup"/.test(SRC) && /BRAHMASTRA_SCEN\.addSup/.test(SUPSRC) && !/—/.test(SUPSRC) && !/https?:\/\/|www\.|@[a-z0-9-]+\./i.test(SUPSRC) && !/onedrive/i.test(SUPSRC)
    && /very simple English/.test(SUPSRC.slice(0, 1500)),
    "the AR supervisor lessons and questions live in brahmastra-sup.js (loaded and cached right after brahmastra.js), with no em dash, web or email address");
  /* the Submission user track (25 December 2026): its own file, and the facts a submitter must know, checked against Brahmastra 2.232.0 */
  const SUBSRC = fs.readFileSync(path.join(ROOT, "brahmastra-submission.js"), "utf8");
  t.check(/<script src="brahmastra-postsup\.js"><\/script>\s*<script src="brahmastra-submission\.js"><\/script>/.test(html) && /"\.\/brahmastra-postsup\.js", "\.\/brahmastra-submission\.js"/.test(sw)
    && /id:"bra-sub-access"/.test(SUBSRC) && !/id:"bra-sub-access"/.test(SRC) && !/—/.test(SUBSRC) && !/https?:\/\/|www\.|@[a-z0-9-]+\./i.test(SUBSRC) && !/onedrive/i.test(SUBSRC),
    "the Submission user track lives in brahmastra-submission.js, loaded and cached right after brahmastra-postsup.js, with no em dash, web or email address");
  const EVSRC = fs.readFileSync(path.join(ROOT, "brahmastra-ev.js"), "utf8");
  t.check(/<script src="brahmastra-subsup\.js"><\/script>\s*<script src="brahmastra-ev\.js"><\/script>/.test(html) && /"\.\/brahmastra-subsup\.js", "\.\/brahmastra-ev\.js"/.test(sw)
    && /id:"bra-ev-access"/.test(EVSRC) && !/id:"bra-ev-access"/.test(SRC) && !/—/.test(EVSRC) && !/https?:\/\/|www\.|@[a-z0-9-]+\./i.test(EVSRC) && !/onedrive/i.test(EVSRC),
    "the EV user track lives in brahmastra-ev.js, loaded and cached right after brahmastra-subsup.js, with no em dash, web or email address, and never the cloud storage's product name");
  const EVSSRC = fs.readFileSync(path.join(ROOT, "brahmastra-evsup.js"), "utf8");
  t.check(/<script src="brahmastra-ev\.js"><\/script>\s*<script src="brahmastra-evsup\.js"><\/script>/.test(html) && /"\.\/brahmastra-ev\.js", "\.\/brahmastra-evsup\.js"/.test(sw)
    && /id:"bra-evs-access"/.test(EVSSRC) && !/id:"bra-evs-access"/.test(SRC) && !/—/.test(EVSSRC) && !/https?:\/\/|www\.|@[a-z0-9-]+\./i.test(EVSSRC) && !/onedrive/i.test(EVSSRC),
    "the EV supervisor track lives in brahmastra-evsup.js, loaded and cached right after brahmastra-ev.js, with no em dash, web or email address, and never the cloud storage's product name");
  const rSub = await page.evaluate(() => {
    const L = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || []).join(" "); })));
    const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "submission"), has = re => Q.filter(q => re.test(q.q + " " + q.correct)).length;
    return { L, steps: BRAHMASTRA_STEPS.submission, can: Object.keys(BRAHMASTRA_STEP_CAN.submission || {}), q: Q.length,
      misroute: has(/Sent to Submission by mistake/), notes: has(/AR notes missing/), norecheck: has(/no recheck any more/i), oldRecheck: has(/Recheck from|marks? it Accepted/), code: has(/Rejection code|code Subscriber|code Taxonomy/), fresh: has(/only a Fresh claim/i), test: has(/Test mode/), hold: has(/Can't close yet/), score: has(/0%|90\.91%/), count: has(/8\.5/) };
  });
  const LS = rSub.L;
  t.check(rSub.steps.length === 8 && rSub.can.join() === rSub.steps.join() && rSub.q >= 100, "the Submission user track has 8 steps of the work day, a can-do line for each, and 100+ questions", { steps: rSub.steps, q: rSub.q });
  t.check(/Need to submit and Need to Resubmit/.test(LS["bra-sub-handoff"]) && /every hour/.test(LS["bra-sub-handoff"]) && /AR notes missing/.test(LS["bra-sub-handoff"]) && /Rejections person first/.test(LS["bra-sub-handoff"]) && rSub.misroute >= 1 && rSub.notes >= 1,
    "submitters: only Need to submit and Need to Resubmit stay; misrouted and no-notes hand-offs go back to AR every hour; rejected claims go to the Rejections person first");
  t.check(/Batch or claim ID/.test(LS["bra-sub-complete"]) && /Rejection code is a must/.test(LS["bra-sub-complete"]) && /Pending-Collectible Insurance, bucket Payer/.test(LS["bra-sub-complete"]) && /15 days/.test(LS["bra-sub-complete"]) && /one department at a time/.test(LS["bra-sub-complete"]) && rSub.code >= 2,
    "submitters: Completed needs the date and the Batch or claim ID (Rejections: the code too), sends the claim back to the biller with a 15-day follow-up, and bulk works one department at a time");
  t.check(/was removed on 31 December 2026/.test(LS["bra-sub-recheck"]) && /nothing more opens for Submission/.test(LS["bra-sub-recheck"]) && /Rejections person first/.test(LS["bra-sub-recheck"]) && /Payer has no record yet/.test(LS["bra-sub-recheck"]) && rSub.norecheck >= 1 && !rSub.oldRecheck,
    "submitters: no recheck (Submission follow-up) opens after Completed; a claim rejected later comes back as the biller's new entry, to the Rejections person first");
  t.check(/TAT keeps running/.test(LS["bra-sub-choices"]) && /Client answered/.test(LS["bra-sub-choices"]) && /Chase the client/.test(LS["bra-sub-choices"]) && /only a team lead with edit access/i.test(LS["bra-sub-choices"]) && /third return/.test(LS["bra-sub-choices"]) && rSub.hold >= 2,
    "submitters: every desk choice keeps the TAT running, Client answered returns a claim to Open, and only a team lead holds a claim (Can't close yet)");
  t.check(/Status Submitted or Accepted/.test(LS["bra-sub-ledger"]) && /only a Fresh claim is added by itself/.test(LS["bra-sub-ledger"]) && /Row ID/.test(LS["bra-sub-ledger"]) && /Category/.test(LS["bra-sub-ledger"]) && /Test mode/.test(LS["bra-sub-board"]) && /Mark done/.test(LS["bra-sub-board"]) && /Fax entry ledger/.test(LS["bra-sub-board"]) && rSub.fresh >= 1 && rSub.test >= 1,
    "submitters: the Submission ledger checks, Fresh claims added by themselves, locked columns and Category, Test mode, rows given to fix and the Fax entry ledger");
  t.check(/three are critical/.test(LS["bra-sub-quality"]) && /pass mark is 98%/.test(LS["bra-sub-quality"]) && /48 working hours/.test(LS["bra-sub-quality"]) && /counts 1, any other row worked 0\.5/.test(LS["bra-sub-perf"]) && /Out of 40/.test(LS["bra-sub-perf"]) && /gives no points/.test(LS["bra-sub-perf"]) && rSub.score >= 2 && rSub.count >= 1,
    "submitters: the 11-point audit (3 critical, pass 98%, rebut in 48 working hours), how work counts (1 and 0.5, desk claims once) and the Submission stack out of 40");
  const r221 = await page.evaluate(() => {
    const L = {}, S = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || []).join(" "); S[l.id] = l.source + " " + l.upd; })));
    const Q = BRAHMASTRA_QUIZ, qt = q => [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" ");
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, nQ = id => Q.filter(q => q.comp === id).length, has = (re, c) => Q.filter(q => (!c || q.c === c) && re.test(q.correct)).length;
    const ps = Object.keys(L).filter(id => /^bra-ps-/.test(id)).map(id => L[id]).join(" ") + " " + Q.filter(q => q.c === "postsup").map(qt).join(" ");
    const all = Object.values(L).join(" ") + " " + Q.map(qt).join(" ") + " " + BRAHMASTRA_COMPETENCIES.map(c => c.canDo).join(" ");
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.219\.0 to 2\.221\.0/.test(u.title)) || BRAHMASTRA_UPDATES[0], L, S, ps, all, live: !!BRAHMASTRA_TRACKS.find(c => c.id === "subsup" && !c.soon),
      mf01: comp("SUP-MF-01").canDo, rs11: comp("SUP-RS-11").canDo, rs13: [comp("SUP-RS-13").track, nQ("SUP-RS-13")], ps41: comp("POSTSUP-NAV-41").canDo, ps44: [comp("POSTSUP-QUE-44").critical, nQ("POSTSUP-QUE-44")], ps45: nQ("POSTSUP-DSH-45"),
      acc17: nQ("AR-ACC-17"), post45: nQ("POSTING-BRD-45"), au11: comp("SUP-AU-11").canDo,
      qSla: has(/^SLA \(its own tab on the bar\)/, "sup"), qSlaOld: has(/Reports › SLA/), qFiles: has(/^Manage › Files: /, "sup"), qFilesOld: has(/Work › Files/), qRaci: has(/^Reports › RACI/, "sup"), qRaciOld: has(/Manage › RACI/),
      qWf: Q.filter(q => q.comp === "SUP-CS-17" && /side tab/.test(q.correct)).length + Q.filter(q => q.comp === "POSTSUP-CLI-43" && /side tab/.test(q.correct)).length, qWfBar: has(/Workflow on the (top )?bar/),
      qHealth: Q.filter(q => /Data health/.test(q.q + q.correct) && /admin only|admin's only/.test(q.correct)).length, qEv: Q.filter(q => q.comp === "SUP-AU-11" && /scope switch/.test(q.q + q.correct)).length,
      qNa: has(/^Work › Needs attention, its Claims tab$/, "postsup"), qTasks: has(/^Work › Needs attention › Team tasks › \+ Add task/, "postsup"), qTasksOld: has(/^Work › Team tasks/),
      qNum: has(/^The Team numbers box over the desk list/, "postsup"), qStack: has(/^Reports › People - Stack Rank/, "postsup"), qC360: has(/Client 360 report opens for posting team leads/, "postsup"),
      qCards: has(/card/i, "postsup") + has(/card/i, "posting"), qConsole: has(/console/i) };
  });
  const L221 = r221.L, oldText = r221.all;
  t.check(vn(r221.ver.server) >= vn("2.221.0") && vn(r221.ver.page) >= vn("2.252.0") && r221.ver.date >= "2026-12-24" && r221.up.date === "2026-12-24" && r221.up.by === "Gurukul" && !/—/.test(r221.up.summary)
    && ["bra-roles", "bra-biller-role", "bra-ss-audit", "bra-post-board", "bra-ps-day", "bra-ps-ledger"].every(id => r221.up.lessons.includes(id)), "the module follows Brahmastra 2.221.0 (page 2.252.0), dated 24 December 2026, with one Gurukul update entry naming the changed topics", r221.ver);
  t.check(["bra-roles", "bra-post-board", "bra-ps-day", "bra-ss-audit"].every(id => verLine(r221.ver, r221.S[id]) && updIn(r221.S[id], "2026-12-24", r221.ver)), "the version and date line of every Brahmastra file reads 2.221.0 (page 2.252.0), 24 December 2026, and changed topics carry the new date");
  t.check(["bra-biller-role", "bra-roles", "bra-backup", "bra-post-access", "bra-ps-setup"].every(id => /above Feedback/.test(L221[id])) && r221.acc17 >= 2 && r221.qWf >= 2 && !r221.qWfBar && !/Workflow tab shows on your (top )?bar|Workflow on the top bar/.test(oldText),
    "Workflow is a side tab above Feedback, not a top bar tab (page 2.247.0), in every track, and asked");
  t.check(/Work ▾ · Claims · Audit · Live · SLA · Reports · (\*\*To do\*\* · )?(\*\*Ask a doubt\*\* · )?Manage ▾/.test(L221["bra-roles"]) && /SLA, Reports \(People - Stack Rank, Third Eye, Client 360 report, RACI\)/.test(r221.mf01) && !/Reports \(People - Stack Rank, SLA/.test(oldText),
    "one bar for every team lead (page 2.248.0): Work, Claims, Audit, Live, SLA, Reports, Manage");
  t.check(r221.qSla >= 1 && !r221.qSlaOld, "SLA is its own tab again, not Reports › SLA, and it is asked");
  t.check(/Manage › Files/.test(r221.rs11) && /Files \(moved from Work\)/.test(L221["bra-roles"]) && r221.qFiles >= 1 && !r221.qFilesOld, "Files moved from Work to Manage for team leads, and it is asked");
  t.check(/Reports › RACI/.test(L221["bra-raci"]) && r221.qRaci >= 1 && !r221.qRaciOld, "RACI opens inside Reports, not under Manage, and it is asked");
  t.check(r221.rs13[0] === "sup" && r221.rs13[1] >= 2 && /All my people/.test(L221["bra-stack"]) && /scope switch/.test(L221["bra-stack"]) && r221.ps45 >= 2, "the scope switch on Stack Rank, Live and Audit is a skill with questions for AR and posting leads");
  t.check(/Expand all/.test(L221["bra-stack"]) && /yellow cell/.test(L221["bra-stack"]) && /Expand all/.test(L221["bra-ps-reports"]), "expand and collapse a team lead's people, and PKT typed on every stack table, are taught");
  t.check(/scope switch/.test(r221.au11) && /no longer a Dental EV tab/.test(L221["bra-audit-tl"]) && r221.qEv >= 2, "the EV audit is a scope on the Audit switch, no longer a Dental EV tab of AR's Audit");
  t.check(/Data health is for the admin only/.test(L221["bra-roles"]) && r221.qHealth === 1, "Manage › Data health is for the admin only (2.221.0), taught and asked");
  t.check(/^Find every page on a posting lead's bar: Payment posting first/.test(r221.ps41) && /Payment posting first/.test(L221["bra-ps-day"]) && !/RACI first|posting SME has no Live tab|Dashboard › Team status|Dashboard › Desk dashboard|Your Dashboard has/.test(r221.ps),
    "a posting lead's bar: the desk first, Claims inside Work, no Dashboard tab (pages 2.248.0 and 2.250.0)");
  t.check(r221.ps44[0] === true && r221.ps44[1] >= 2 && r221.qNa === 1 && /Chase the client/.test(L221["bra-ps-day"]) && !/no Needs attention|Needs attention is an AR team lead page|Needs attention and allocation are AR/.test(r221.ps),
    "posting leads have Needs attention for their own desk (Claims, Team tasks; no Day summary tab since page 2.273.0): a must-know skill with 2+ questions");
  t.check(/Team numbers/.test(L221["bra-ps-floor"]) && r221.qNum === 1, "the Desk dashboard is now the Team numbers box over the desk list (page 2.250.0)");
  t.check(r221.qStack >= 2 && /Reports › People - Stack Rank/.test(L221["bra-ps-reports"]), "posting leads find Team status & Stack Rank under Reports › People - Stack Rank");
  const psAudit = L221["bra-ps-audit"], psQ = await page.evaluate(() => BRAHMASTRA_QUIZ.filter(q => q.c === "postsup").map(q => [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" ")).join(" "));
  const psSrc = fs.readFileSync(path.join(ROOT, "brahmastra-postsup.js"), "utf8");
  t.check(/Audit › Checks \(the first tab; then Dashboard, Rebuttals, Rework and Error list/.test(psAudit) && /Audit › Dashboard \(it was called Where it stands until page 2\.248\.0\)/.test(psAudit) && /Set target/.test(psAudit)
    && /client card and Audit › Dashboard show \*\*Set target\*\*/.test(L221["bra-ps-reports"]) && /client card or Audit › Dashboard › Set target/.test(psQ) && /Checks, Dashboard, Rebuttals, Rework and Error list/.test(psQ)
    && !/Where it stands/.test(psQ) && !/Where it stands/.test(Object.keys(L221).filter(id => /^bra-ps-/.test(id)).map(id => L221[id]).join(" ").replace("it was called Where it stands", "")) && !/Audit › Check-wise|"where it stands"/.test(psSrc)
    && / 2026-12-(2[458]|3[01])$/.test(r221.S["bra-ps-audit"]) && r221.up.lessons.includes("bra-ps-audit"),
    "the Posting audit tabs are Checks, Dashboard, Rebuttals, Rework (page 2.248.0): Where it stands is now Audit › Dashboard, where Set target is, in lessons and questions");
  const scopeAll = [L221["bra-stack"], L221["bra-ps-reports"]].join(" ");
  t.check(/Stack Rank has All my people, AR & EV, Payment posting and Submission; Live has All my people, AR, Eligibility Verification, Payment posting and Submission; Audit has AR, Eligibility Verification, Payment posting and Submission, with no All my people/.test(L221["bra-stack"])
    && /Audit has AR, Eligibility Verification, Payment posting and Submission, with no All my people/.test(L221["bra-ps-reports"]) && /Audit \(no All my people\)/.test(r221.all)
    && !/switch \(All my people, AR & EV, Payment posting, Submission\) (on|is on) Stack Rank, Live and Audit|Live and Audit: All my people · AR & EV/.test(r221.all + " " + scopeAll),
    "the scope switch's choices depend on the page: AR & EV together only on Stack Rank, AR and EV apart on Live and Audit, and no All my people on Audit");
  const deskAr = await page.evaluate(() => { const c = BRAHMASTRA_QUIZ.find(q => q.comp === "SUP-AU-01" && /Payment posting desk/.test(q.q)); let L = ""; BRAHMASTRA_TRACKS.forEach(t => t.modules.forEach(m => m.lessons.forEach(l => { if (l.id === "bra-audit-tl") L = l.line; }))); return (c ? c.ex : "") + " || " + L; });
  t.check(deskAr.split(" || ").every(x => /a desk team lead's Audit then shows AR on its scope switch; a desk person who is not a lead gets an AR audit tab/i.test(x)) && !/their Audit( tab)? then shows AR on its scope switch/.test(deskAr),
    "a desk team lead sees AR on the Audit scope switch; a desk person who is not a lead gets an AR audit tab");
  t.check(r221.qTasks >= 2 && !r221.qTasksOld && /tab of Work › Needs attention/.test(L221["bra-ps-team"]), "team tasks are a tab of Needs attention for posting leads");
  t.check(/client list/.test(L221["bra-post-board"]) && /client list/.test(L221["bra-ps-ledger"]) && /Breakdown/.test(L221["bra-post-board"] + L221["bra-ps-ledger"]) && !/A console on top|the console \(Payments posted|Read the console/.test(oldText) && r221.post45 >= 3 && r221.qCards >= 3 && !r221.qConsole,
    "the Ledger board is client wise, with cards, filters and Breakdown; the console and tabs are gone (page 2.246.0), taught and asked in both Posting tracks");
  t.check(r221.qC360 === 1, "the Client 360 report opens for posting team leads, for their own clients");
  t.check(/two tabs: AR claims \(the desk list: the claims AR sent you\) and Regular postings/.test(L221["bra-post-queue"]) && !/Payment posting › Desk list/.test(oldText), "the desk page has two tabs: AR claims (the desk list) and Regular postings (the month's ledger)");
  t.check(r221.live && /Submission audit/.test(ssText(L221)) && /11 points/.test(ssText(L221)) && /Correct patient \/ DOS \(these three are critical\)/.test(ssText(L221)) && /out of 40/.test(ssText(L221))
    && /NAEC/.test(ssText(L221)) && /days present in Shastra/.test(ssText(L221)) && /completed on the desk/.test(ssText(L221)) && !/no QA audit yet/.test(ssText(L221)),
    "the Submission lead track is live, and its lessons name the Submission audit (11 points, 3 critical), the Submission stack (out of 40), NAEC-only inventory upload, days present from Shastra and desk claims counted");

  /* 2.222.0 to 2.225.0 (page 2.253.0 to 2.258.0, docs of 24 December 2026, read 24 December 2026): one test per changed fact */
  const r225 = await page.evaluate(() => {
    const L = {}, S = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || "")).join(" "); S[l.id] = l.source + " " + l.upd; })));
    const Q = BRAHMASTRA_QUIZ, qt = q => [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" "), comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, nQ = id => Q.filter(q => q.comp === id).length;
    const pc = (tr, n) => (BRAHMASTRA_COMPETENCIES.find(c => c.track === tr && c.id.endsWith("-" + n)) || {});
    const sub = BRAHMASTRA_TRACKS.find(c => c.id === "subsup") || {};
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.222\.0 to 2\.225\.0/.test(u.title)) || BRAHMASTRA_UPDATES[0], L, S, live: !!sub.id && !sub.soon, subQ: Q.filter(q => q.c === "subsup").length,
      allQ: Q.map(qt).join(" "), rs14: [comp("SUP-RS-14").critical, nQ("SUP-RS-14")], rs15: nQ("SUP-RS-15"), ps46: [pc("postsup", "46").critical, Q.filter(q => q.comp === pc("postsup", "46").id).length],
      ps47: Q.filter(q => q.comp === pc("postsup", "47").id).length, po06: pc("posting", "06").canDo || "", po06n: Q.filter(q => q.comp === pc("posting", "06").id && /client box/.test(q.correct)).length,
      qQual: Q.filter(q => q.c === "ar" && /average of your audits/.test(q.correct)).length, qQualSup: Q.filter(q => q.comp === "SUP-RS-01" && /refused: their Quality comes from the QA audits/.test(q.correct)).length,
      qC360: Q.filter(q => q.comp === "SUP-RS-09" && /^Nothing: the EV upload shows only when the client has EV in its scope/.test(q.correct)).length,
      qC360old: Q.filter(q => q.comp === "SUP-RS-09" && /What is the one thing you upload/.test(q.q) && !/Eligibility Verification in its scope/.test(q.q)).length,
      qTag: Q.filter(q => q.comp === "SUP-RS-15" && /AR or EV/.test(q.correct)).length, qLive: Q.filter(q => /whole day/.test(q.correct) && /client box/.test(q.q)).length,
      qLedger: Q.filter(q => q.c === "postsup" && /client box on top now says client B/.test(q.correct)).length,
      qCards: Q.filter(q => q.c === "postsup" && /client box/.test(q.q) && /cards follow the client box/.test(q.correct)).length,
      rs09: comp("SUP-RS-09").canDo, rs01: comp("SUP-RS-01").canDo, eod04: comp("AR-EOD-04").canDo };
  });
  const L225 = r225.L, vn225 = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
  t.check(vn225(r225.ver.server) >= vn225("2.225.0") && vn225(r225.ver.page) >= vn225("2.258.0") && r225.ver.date >= "2026-12-24" && verLabel(r225.ver)
    && r225.up.date === "2026-12-24" && r225.up.by === "Gurukul" && !/—/.test(r225.up.summary + r225.up.title) && /2\.222\.0 to 2\.225\.0/.test(r225.up.title)
    && ["bra-mystack", "bra-stack", "bra-claims-page", "bra-live", "bra-team", "bra-sla", "bra-ss-answers", "bra-post-queue", "bra-post-board", "bra-ps-day", "bra-ps-floor", "bra-ps-ledger", "bra-ps-reports"].every(id => r225.up.lessons.includes(id) && updIn(r225.S[id], "2026-12-24", r225.ver) && verLine(r225.ver, r225.S[id])),
    "the module follows Brahmastra 2.225.0 (page 2.258.0), dated 24 December 2026, with one Gurukul update entry naming every changed topic", r225.ver);
  t.check(/Your average audit score of the month/.test(L225["bra-mystack"]) && /Once an audit is in, a typed one no longer counts/.test(L225["bra-mystack"]) && /Quality from your audits/.test(r225.eod04) && r225.qQual === 1 && !/a typed value wins/.test(L225["bra-mystack"]),
    "AR user: Stack Quality comes from your audits; a typed one only with no audit (2.225.0), taught and asked");
  t.check(/Quality comes from the audits \(2\.225\.0\)/.test(L225["bra-stack"]) && /only for someone with no audit in the month/.test(L225["bra-stack"]) && /a new one is refused/.test(L225["bra-stack"]) && /AR Quality only for someone with no audit/.test(r225.rs01) && r225.qQualSup === 1,
    "AR supervisor: AR stack Quality comes from the QA audits; typing it is refused once an audit is in (2.225.0), taught and asked");
  t.check(/\*\*Heads up \(2\.222\.0\)\.\*\*/.test(L225["bra-stack"]) && /Dipping\*\*: 1 low week/.test(L225["bra-stack"]) && /May go to Observation\*\*: 2 or more low weeks in a row/.test(L225["bra-stack"]) && /under 95% of the target or quality under 95%/.test(L225["bra-stack"])
    && /never PIP/.test(L225["bra-stack"]) && /Give heads up/.test(L225["bra-stack"]) && /Billers do not see it/.test(L225["bra-stack"]) && r225.rs14[0] === true && r225.rs14[1] >= 2,
    "Heads up on top of People - Stack Rank: who is dipping and the policy's next step (2.222.0), a must-know skill with 2+ questions");
  t.check(/\*\*Heads up \(2\.222\.0\)\.\*\*/.test(L225["bra-ps-reports"]) && /posters do not see it/.test(L225["bra-ps-reports"]) && r225.ps46[0] === true && r225.ps46[1] >= 2,
    "posting leads: Heads up on top of People - Stack Rank in the Payment posting scope too, a must-know skill with 2+ questions");
  t.check(/a tag beside each name says AR or EV/.test(L225["bra-stack"]) && /EV switch on Live/.test(L225["bra-stack"]) && r225.qTag === 1, "a team lead over AR and EV: an AR / EV tag beside each name, and the EV switch on Live for a client's EV supervisor (2.223.0)");
  t.check(/client box \(and location\) sits above the cards/.test(L225["bra-claims-page"]) && /Escalation tracker and Manage › TFL \/ AFL have the same client box/.test(L225["bra-claims-page"]) && /client box sits on top of the cards/.test(L225["bra-escalations"]) && r225.rs15 >= 3,
    "the client box sits on top of the cards on Claims, the Escalation tracker and TFL / AFL (page 2.258.0), taught and asked");
  t.check(/Live for EV, Payment posting and Submission \(page 2\.258\.0\)/.test(L225["bra-live"]) && /last 45 days/.test(L225["bra-live"]) && /Done today and Of target stay the person's whole day/.test(L225["bra-live"]) && /Live by client \(page 2\.258\.0\)/.test(L225["bra-ps-floor"]) && r225.qLive >= 2,
    "Live has a client box for EV, Posting and Submission: the people on the client, with the whole day's work and the client's share under it, taught and asked in both lead tracks");
  t.check(/client box sits on top of Targets/.test(L225["bra-team"]) && /client box on top of Targets/.test(L225["bra-ps-reports"]), "Manage › Team › Targets has a client box on top; a target is still for the whole day (page 2.258.0)");
  t.check(/client box\*\* on top of the page \(page 2\.257\.0\) moves the cards, the Team numbers box, the list and the Ledger board/.test(L225["bra-ps-day"]) && /client in the client box on top/.test(L225["bra-ps-floor"]) && /Open picks that client in the \*\*client box\*\*/.test(L225["bra-ps-ledger"])
    && /Client box \(page 2\.257\.0\)/.test(L225["bra-post-queue"]) && /Open picks that client in the client box/.test(L225["bra-post-board"]) && !/the Client box switches|The client filter narrows the cards|client picked in the list/.test(L225["bra-ps-day"] + L225["bra-ps-floor"] + L225["bra-ps-ledger"] + L225["bra-post-board"] + r225.allQ)
    && /client box on top/.test(r225.po06) && r225.po06n >= 1 && r225.qLedger === 1 && r225.qCards === 1 && r225.ps47 >= 2,
    "the desk page's client box on top moves the cards, Team numbers, the list and the Ledger board (page 2.257.0), in both Posting tracks, taught and asked");
  t.check(/only when the client has Eligibility Verification in its scope of work/.test(L225["bra-sla"]) && /asked only when the client has EV in its scope/.test(r225.rs09) && r225.qC360 === 1 && !r225.qC360old,
    "Client 360 report: the EV file is asked for only when the client has EV in its scope (2.225.0); no question says every client uploads EV");
  t.check(r225.live && r225.subQ >= 100 && /PIP required \(2\.222\.0\)/.test(ssText(L225)) && /3 days of monitoring, a one-on-one and 5 days of Observation/.test(ssText(L225)) && /\*\*Review\*\*: under 95% in each of the last 2 full weeks/.test(ssText(L225))
    && /Productivity is never typed \(2\.224\.0\)/.test(ssText(L225)) && /no ledger work/.test(ssText(L225)) && /Upload new submission claims button is gone/.test(ssText(L225)) && !/Upload new submission claims adds claims/.test(ssText(L225))
    && /Fax entry ledger box opens only when that client is picked/.test(ssText(L225)) && /client box on top of the desk is NAEC/.test(ssText(L225)),
    "the Submission lead track is live (100+ questions), and its lessons name PIP required after the steps, productivity never typed, no Upload new submission claims button, and the desk's client box and Fax entry ledger box");

  /* review of the 2.225.0 follow-up (24 December 2026): one test per corrected fact */
  const rFix = await page.evaluate(() => {
    const L = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || []).join(" "); })));
    const Q = BRAHMASTRA_QUIZ, pc = (tr, n) => (BRAHMASTRA_COMPETENCIES.find(c => c.track === tr && c.id.endsWith("-" + n)) || {});
    const obs = Q.filter(q => q.c === "postsup" && /May go to Observation\. What does that mean/.test(q.q));
    const esc = Q.find(q => q.comp === "SUP-ER-04" && /resolved escalation of one client/.test(q.q)) || {};
    return { L, ps47: pc("postsup", "47").canDo || "", obs: obs.map(q => ({ correct: q.correct, wrongs: q.wrongs })), esc: [esc.correct || "", esc.ex || ""] };
  });
  t.check(/top Posted today card shows only that client's \$ \(on this client\)/.test(rFix.ps47) && /Posted today shows only that client's \$ \(on this client, with no % of target\)/.test(rFix.L["bra-ps-floor"]) && /Not given to anyone counts only that client's claims/.test(rFix.L["bra-ps-floor"])
    && !/the day's \$ posted stays the person's whole day/.test(rFix.ps47),
    "posting Live with a client picked: each row keeps the person's whole day, but the top Posted today card shows only that client's $ (page 2.258.0)");
  t.check(rFix.obs.length === 1 && /give heads up \(feedback within 2 working days\), watch 3 working days, then a one-on-one and 5 working days of Observation/.test(rFix.obs[0].correct) && !rFix.obs[0].wrongs.some(w => /(send|give) a? ?heads up/i.test(w)),
    "May go to Observation: the next step is the heads up (feedback within 2 working days, 3 days of watching), and no wrong option names the heads up", rFix.obs);
  t.check(/Heads up from your team lead \(2\.222\.0\)/.test(rFix.L["bra-mystack"]) && /comes to your bell and is kept on your coaching card/.test(rFix.L["bra-mystack"])
    && /Heads up from your team lead \(2\.222\.0\)/.test(rFix.L["bra-post-perf"]) && /comes to your bell and is kept on your coaching card/.test(rFix.L["bra-post-perf"]),
    "AR and Posting users learn that a Heads up from the team lead comes to the bell and is kept on the coaching card (2.222.0)");
  t.check(/^Escalation tracker: pick the client in the client box on top/.test(rFix.esc[0]) && !/filter client/.test(rFix.esc[0]) && /client box sits on top of the cards/.test(rFix.esc[1]),
    "the Escalation tracker CSV question picks the client in the client box on top, not among the filters (page 2.258.0)", rFix.esc);
  t.check(/A lead of both desks \(Payment posting & submission\) also sees a client's Fax entry ledger box, only when that client is picked/.test(rFix.L["bra-ps-day"]) && /small button for each client that has one/.test(rFix.L["bra-ps-day"]),
    "leads of both desks: a client's Fax entry ledger box shows only when that client is picked, with a button per client on All clients (page 2.257.0)");
  t.check(/shown when due in production within a week \(6 weeks from the start, or the date agreed on Team status\), past it, or \(OJT\) under 80% work or 90% quality/.test(rFix.L["bra-stack"]) && !/due in production 6 weeks from the start, or/.test(rFix.L["bra-stack"]),
    "Heads up: a Training or OJT row shows only when due within a week, past due, or (OJT) short of 80% / 90%");

  /* 2.226.0 to 2.232.0 (page 2.259.0 to 2.268.0, docs of 24 December 2026, read 25 December 2026): one test per changed fact */
  const r232 = await page.evaluate(() => {
    const L = {}, S = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || "")).join(" "); S[l.id] = l.source + " " + l.upd; })));
    const Q = BRAHMASTRA_QUIZ, qt = q => [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" "), comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const pc = (tr, n) => (BRAHMASTRA_COMPETENCIES.find(c => c.track === tr && c.id.endsWith("-" + n)) || {}), nQ = id => Q.filter(q => q.comp === id).length;
    const sk = (tr, n) => { const c = pc(tr, n); return [!!c.critical, nQ(c.id), c.canDo || ""]; };
    const sub = BRAHMASTRA_TRACKS.find(c => c.id === "subsup") || {};
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.226\.0 to 2\.232\.0/.test(u.title)) || BRAHMASTRA_UPDATES[0], L, S, live: !!sub.id && !sub.soon, subQ: Q.filter(q => q.c === "subsup").length, allQ: Q.map(qt).join(" "),
      acc20: [comp("AR-ACC-20").track, nQ("AR-ACC-20")], acc10: comp("AR-ACC-10").canDo, acc12: [comp("AR-ACC-12").canDo, Q.filter(q => q.comp === "AR-ACC-12" && /Everything you can do/.test(q.correct)).length],
      eod05: nQ("AR-EOD-05"), hnd10: nQ("AR-HND-10"), rs16: [comp("SUP-RS-16").critical, nQ("SUP-RS-16")], rs17: nQ("SUP-RS-17"), cs18: [comp("SUP-CS-18").critical, nQ("SUP-CS-18")],
      mf11: [comp("SUP-MF-11").canDo, Q.filter(q => q.comp === "SUP-MF-11" && /To do tab/.test(q.correct)).length], au08: [comp("SUP-AU-08").canDo, Q.filter(q => q.comp === "SUP-AU-08" && /Select the auditor|cannot pick them/.test(q.correct)).length],
      cs05: [comp("SUP-CS-05").canDo, Q.filter(q => q.comp === "SUP-CS-05" && /up to 5/.test(q.correct)).length],
      p66: sk("posting", "66"), p67: sk("posting", "67"), p68: sk("posting", "68"), s48: sk("postsup", "48"), s49: sk("postsup", "49"), s50: sk("postsup", "50"), s51: sk("postsup", "51"), s23: pc("postsup", "23").canDo || "" };
  });
  const L232 = r232.L, vn232 = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
  const changed232 = ["bra-biller-role", "bra-screens", "bra-routing", "bra-audit-biller", "bra-mystack", "bra-roles", "bra-tl-day", "bra-client-setup", "bra-raci", "bra-claims-page", "bra-stack", "bra-audit-tl", "bra-ss-rows",
    "bra-post-access", "bra-post-ledger", "bra-post-board", "bra-post-perf", "bra-ps-day", "bra-ps-rows", "bra-ps-audit", "bra-ps-reports", "bra-ps-setup"];
  t.check(vn232(r232.ver.server) >= vn232("2.232.0") && vn232(r232.ver.page) >= vn232("2.268.0") && r232.ver.date >= "2026-12-25" && verLabel(r232.ver)
    && r232.up.date === "2026-12-25" && r232.up.by === "Gurukul" && /2\.226\.0 to 2\.232\.0/.test(r232.up.title) && !/—/.test(r232.up.title + r232.up.summary)
    && changed232.every(id => r232.up.lessons.includes(id) && updIn(r232.S[id], "2026-12-25", r232.ver)),
    "the module follows Brahmastra 2.232.0 (page 2.268.0), dated 25 December 2026, with one Gurukul update entry naming every changed topic, each with the new date", r232.ver);
  t.check(/The To do tab \(the bell, page 2\.263\.0\)/.test(L232["bra-screens"]) && /Remind me on a claim/.test(L232["bra-screens"]) && /never a patient name/.test(L232["bra-screens"]) && /every working day, every week, or on the last working day of the month/.test(L232["bra-screens"])
    && /10 minutes before/.test(L232["bra-screens"]) && /morning box/.test(L232["bra-screens"]) && /To do tab/.test(r232.acc10) && r232.acc20[0] === "ar" && r232.acc20[1] >= 2,
    "AR user: the bell is the To do tab with tasks, reminders (a pop-up 10 minutes before), repeat, Remind me on a claim and the morning box (page 2.263.0), taught and asked");
  t.check(/The To do tab \(the bell, page 2\.263\.0\)/.test(L232["bra-tl-day"]) && /feedback, weekly reviews and one-on-ones still to send/.test(L232["bra-tl-day"]) && /red line for each team lead/.test(L232["bra-tl-day"]) && /To do/.test(r232.mf11[0]) && r232.mf11[1] >= 1
    && /Reports · \*\*To do\*\* · (\*\*Ask a doubt\*\* · )?Manage/.test(L232["bra-roles"]),
    "AR supervisor: the To do tab sits before Manage and lists the feedback and one-on-ones to send (page 2.263.0), taught and asked");
  t.check(/The To do tab \(page 2\.263\.0\)/.test(L232["bra-post-access"]) && /To do \(the bell, page 2\.263\.0\)/.test(L232["bra-post-access"]) && r232.p66[1] >= 2 && /The To do tab \(the bell, page 2\.263\.0\)/.test(L232["bra-ps-day"]) && r232.s50[1] >= 1,
    "Posting users and leads: the To do tab, taught and asked in both Posting tracks");
  t.check(/Everything you can do \(page 2\.264\.0\)/.test(L232["bra-biller-role"]) && /Everything you can do/.test(r232.acc12[0]) && r232.acc12[1] === 1 && /Everything you can do/.test(L232["bra-tl-day"]) && /Everything you can do/.test(L232["bra-post-access"]) && /Everything you can do/.test(L232["bra-ps-day"]),
    "Sarthi's Everything you can do lists every feature a login can open (page 2.264.0), in all four tracks, and asked");
  t.check(/My feedback \(2\.230\.0\)/.test(L232["bra-mystack"]) && /I have read this/.test(L232["bra-mystack"]) && /Training, OJT, Observation or PIP/.test(L232["bra-mystack"]) && /OJT: 80% and 90%/.test(L232["bra-mystack"]) && r232.eod05 >= 2
    && /My feedback \(2\.230\.0\)/.test(L232["bra-post-perf"]) && r232.p67[1] >= 1,
    "billers and posters read their daily or weekly feedback on My feedback and press I have read this (2.230.0), taught and asked");
  t.check(/Reports › Feedback \(2\.230\.0/.test(L232["bra-stack"]) && /due the next working day by 6 PM IST/.test(L232["bra-stack"]) && /due the second working day after it by 6 PM IST/.test(L232["bra-stack"]) && /Training has no extra week/.test(L232["bra-stack"])
    && /Consulted and Informed in CC/.test(L232["bra-stack"]) && /backup on the person's client card/.test(L232["bra-stack"]) && r232.rs16[0] === true && r232.rs16[1] >= 3
    && /Reports › Feedback \(2\.230\.0\)/.test(L232["bra-ps-reports"]) && r232.s49[0] === true && r232.s49[1] >= 2 && /Feedback/.test(L232["bra-roles"]) && /Reports \(People - Stack Rank, Feedback/.test(L232["bra-ps-day"]),
    "team leads: Reports › Feedback (daily by 6 PM IST next working day, weekly by the second working day, stage times, missed, cover on leave), a must-know skill in both lead tracks");
  t.check(/Edit profile, 11 steps \(page 2\.334\.0\)/.test(L232["bra-client-setup"]) && /steps 1, 2, 4 and 5 carry a red \*\*Must\*\* tag/.test(L232["bra-client-setup"]) && !/Edit profile, (9|12) steps|Must steps 1, 2, 4, 6|\(step 12\)|Step 12, Ledgers/.test(L232["bra-client-setup"])
    && /RACI is one step \(step 5\)/.test(L232["bra-client-setup"]) && /Files is one step \(step 9\)/.test(L232["bra-client-setup"]) && r232.cs18[0] === true && r232.cs18[1] >= 2 && !/Steps 1, 2, 4 and 6/.test(r232.allQ) && /11 steps/.test(L232["bra-ps-setup"]),
    "Edit profile has 11 steps (RACI 5, Report columns 6, Workflow 7, Quality & Audit 8, Files 9; Must 1, 2, 4, 5; page 2.334.0), a must-know skill with questions");
  t.check(/\*\*Consulted\*\* \(up to 5\)/.test(L232["bra-client-setup"]) && /C \(Consulted\) is up to 5 people/.test(L232["bra-raci"]) && /same for every desk/.test(L232["bra-raci"]) && /up to 5/.test(r232.cs05[0]) && r232.cs05[1] === 1,
    "RACI is one step with tabs; Consulted up to 5 and Informed are the same for every desk, taught and asked");
  t.check(/An auditor for each scope \(step 8, 2\.227\.0\)/.test(L232["bra-client-setup"]) && /an auditor for each scope/.test(L232["bra-audit-tl"]) && /for AR anyone else but an EV-only person can; for Payment posting, Rejections and EV an SME or above/.test(L232["bra-audit-tl"]) && /Select the auditor/.test(r232.au08[0]) && r232.au08[1] >= 2
    && /anyone may be picked for AR except someone who does that client's AR work/.test(L232["bra-audit-biller"]) && !/must be an SME or above/.test(L232["bra-audit-biller"]) && !/client card › Quality & Audit › QA people/.test(r232.allQ),
    "an auditor is picked for each scope on Edit profile step 8 (AR: anyone who does not work the client's AR; Posting, Rejections and EV: an SME or above; 2.227.0, worker.js auditorPicks), taught and asked");
  t.check(/auditor picked for Payment posting on the client card/.test(L232["bra-ps-audit"]) && /auditor picked for Payment posting/.test(r232.s23) && r232.s51[1] >= 1,
    "posting leads: the auditor picked for Payment posting on the client card audits posting too (2.227.0), taught and asked");
  t.check(/One line on top \(page 2\.267\.0\)/.test(L232["bra-claims-page"]) && /\*\*Show\*\*, \*\*Client \/ Location\*\*, \*\*Priority\*\*, \*\*Upload\*\*, \*\*Download\*\*/.test(L232["bra-claims-page"]) && /Only clients with AR \(page 2\.265\.0\)/.test(L232["bra-claims-page"])
    && /last 7 days to start/.test(L232["bra-claims-page"]) && r232.rs17 >= 2,
    "Claims: one line on top in named groups (page 2.267.0), only clients with AR in the client box (page 2.265.0), Entries dates back, taught and asked");
  t.check(/Category\*\* \(a locked column Brahmastra fills, 2\.229\.0/.test(L232["bra-post-ledger"]) && /Brahmastra writes your Emp ID into Posted by \(Emp ID\) for you/.test(L232["bra-post-ledger"]) && /Category AR posting/.test(L232["bra-post-ledger"]) && /Late to work/.test(L232["bra-post-board"])
    && r232.p68[0] === true && r232.p68[1] >= 2,
    "Posting users: ledger rows assigned to you get your Emp ID by themselves, and the locked Category says AR posting or Regular posting (2.229.0), a must-know skill with 2+ questions");
  t.check(/Assign ledger claims \(2\.229\.0\)/.test(L232["bra-ps-rows"]) && /Share evenly/.test(L232["bra-ps-rows"]) && /never the team lead/.test(L232["bra-ps-rows"]) && /at most 300 rows/.test(L232["bra-ps-rows"]) && /Late to work/.test(L232["bra-ps-rows"])
    && /The morning ledger line \(2\.229\.0\)/.test(L232["bra-ps-day"]) && /Counts by Category \(2\.229\.0\)/.test(L232["bra-ps-reports"]) && /give no points/.test(L232["bra-ps-reports"]) && r232.s48[0] === true && r232.s48[1] >= 3,
    "posting leads: Assign to… one person or Share evenly, Category, Waiting and Late to work, the 9:00 bell line and counts by Category (2.229.0), a must-know skill with 3 questions");
  t.check(/Your claim is a row in the desk's ledger \(2\.229\.0\)/.test(L232["bra-routing"]) && /AR submission/.test(L232["bra-routing"]) && /AR posting/.test(L232["bra-routing"]) && r232.hnd10 >= 1,
    "AR users: a claim sent to Submission or Posting becomes a ledger row with Category AR submission or AR posting (2.229.0), taught and asked");
  t.check(r232.live && r232.subQ >= 100 && /Upload inventory and assign \(server 2\.250\.0, NAEC only\)/.test(ssText(L232)) && /Same claim = same claim number and same insurance \(2\.228\.0\)/.test(ssText(L232))
    && /Assigning ledger claims and Category \(2\.229\.0\)/.test(ssText(L232)) && /AR submission or Regular submission/.test(ssText(L232)) && /it audits Rejections too, 2\.227\.0/.test(ssText(L232))
    && !/among the people the team lead ticks/.test(ssText(L232)),
    "the Submission lead track is live (100+ questions); its lessons name NAEC's Upload inventory and assign, same claim = same insurance, ledger assigning with Category, and the picked Submission auditor");

  /* 2.233.0 to 2.235.0 (page 2.269.0 to 2.272.0, docs and owner notes of 25 and 26 December 2026, read 26 December 2026): one test per changed fact */
  const r235 = await page.evaluate(() => {
    const L = {}, S = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || ""), l.keywords || []).join(" "); S[l.id] = l.source + " " + l.upd; })));
    const Q = BRAHMASTRA_QUIZ, comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const pc = (tr, n) => (/-/.test(n) ? comp(n) : BRAHMASTRA_COMPETENCIES.find(c => c.track === tr && c.id.endsWith("-" + n)) || {});
    const sk = (tr, n) => { const c = pc(tr, n); return { crit: !!c.critical, n: Q.filter(q => q.comp === c.id).length, canDo: c.canDo || "", qs: Q.filter(q => q.comp === c.id).map(q => [q.q, q.correct, q.wrongs.length, (q.whyNot || []).length, q.ex || "", q.s, q.c]) }; };
    const upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { upd[l.id] = l.upd; })));
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.233\.0 to 2\.235\.0/.test(u.title)) || BRAHMASTRA_UPDATES[0], L, S, upd,
      ar: sk("ar", "AR-ACC-21"), mf: sk("sup", "SUP-MF-12"), cs: sk("sup", "SUP-CS-19"), p69: sk("posting", "69"), ps52: sk("postsup", "52"), ps53: sk("postsup", "53"), s71: sk("submission", "71"), ss51: sk("subsup", "51"), ss52: sk("subsup", "52"),
      /* claim scenarios made fresh each test also ask some skills: count them too */
      critLow: (() => { const gen = {}; ["ar", "sup", "posting", "postsup", "submission", "subsup"].forEach(k => { for (let i = 0; i < 60; i++) { try { (BRAHMASTRA_SCEN.make(k, 9, i + 1) || []).forEach(q => { gen[q.comp] = 1; }); } catch (e) {} } });
        return BRAHMASTRA_COMPETENCIES.filter(c => c.critical && Q.filter(q => q.comp === c.id).length < 2 && !gen[c.id]).map(c => c.id); })(),
      noQ: BRAHMASTRA_COMPETENCIES.filter(c => !Q.some(q => q.comp === c.id) && !/scen/.test((c.l || []).join())).map(c => c.id) };
  });
  const L235 = r235.L, vn235 = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
  const changed235 = ["bra-screens", "bra-tl-day", "bra-client-setup", "bra-post-queue", "bra-post-access", "bra-ps-day", "bra-ps-setup", "bra-sub-queue", "bra-sub-access", "bra-ss-day", "bra-ss-setup"];
  t.check(vn235(r235.ver.server) >= vn235("2.235.0") && vn235(r235.ver.page) >= vn235("2.272.0") && r235.ver.date >= "2026-12-26" && verLabel(r235.ver)
    && r235.up.date === "2026-12-26" && r235.up.by === "Gurukul" && /2\.233\.0 to 2\.235\.0/.test(r235.up.title) && !/—/.test(r235.up.title + r235.up.summary)
    && changed235.every(id => r235.up.lessons.includes(id) && updIn(r235.S[id], "2026-12-26", r235.ver) && /\d+ December 2026\./.test(r235.S[id]))
    && Object.keys(r235.upd).filter(id => r235.upd[id] === "2026-12-26").every(id => changed235.includes(id)),
    "the module follows Brahmastra 2.235.0 (page 2.272.0), dated 26 December 2026, with one Gurukul update naming every changed topic; only those topics carry the new date", r235.ver);
  t.check(/My note, your own sticky note \(2\.235\.0, page 2\.271\.0\)/.test(L235["bra-screens"]) && /just under Feedback/.test(L235["bra-screens"]) && /There is no Save button/.test(L235["bra-screens"])
    && /Not saved yet, trying again \(it tries again every 5 seconds\)/.test(L235["bra-screens"]) && /not your team lead, not the admin/.test(L235["bra-screens"]) && /the same on any computer/.test(L235["bra-screens"])
    && /never kept on the computer itself/.test(L235["bra-screens"]) && /Up to 10,000 characters/.test(L235["bra-screens"]) && /both texts are kept, one under the other/.test(L235["bra-screens"]) && /Capture this screen and printing leave it out/.test(L235["bra-screens"]),
    "AR user: My note is every account's own sticky note under Feedback; no Save button, saves by itself, retries every 5 seconds, only you see it, same on any computer, up to 10,000 characters (2.235.0)");
  t.check(/The side tabs \(page 2\.272\.0\)/.test(L235["bra-screens"]) && /\*\*Workflow\*\* \(only when you are set on a client card\), \*\*Feedback\*\* and \*\*My note\*\*/.test(L235["bra-screens"]) && /one set: the same size, shape and letters, in your theme's own colour/.test(L235["bra-screens"])
    && /The note itself stays yellow/.test(L235["bra-screens"]) && ["bra-post-access", "bra-sub-access"].every(id => /Workflow, when you have it, sits above Feedback; the three are one set/.test(L235[id]))
    && ["bra-tl-day", "bra-ps-day", "bra-ss-day"].every(id => /Workflow, Feedback and My note, top to bottom/.test(L235[id])),
    "every track: the side tabs Workflow, Feedback and My note are one set in the theme's colour, Workflow above Feedback, My note under it (page 2.272.0)");
  t.check(["bra-tl-day", "bra-ps-day", "bra-ss-day"].every(id => /Only its own person sees it: (a team lead, a manager or the admin cannot open anyone else's|no team lead, manager or admin can open anyone else's)/.test(L235[id]) && /deleted with the account/.test(L235[id]))
    && ["bra-post-access", "bra-sub-access"].every(id => /\*\*There is no Save button\*\*/.test(L235[id]) && /\*\*Only you can see it\*\*, not your team lead or the admin/.test(L235[id])),
    "all six tracks teach My note: no Save button, only its own person sees it (a lead cannot open a team member's), deleted with the account");
  const qok = k => k.qs.every(q => q[2] === 3 && q[3] === 3 && q[4]);
  t.check(r235.ar.n >= 2 && !r235.ar.crit && /saves by itself/.test(r235.ar.canDo) && r235.ar.qs.some(q => /no Save button/.test(q[0]) && /saves by itself/.test(q[1])) && r235.ar.qs.some(q => /cannot open it/.test(q[1]))
    && r235.mf.n >= 1 && r235.p69.n >= 1 && r235.s71.n >= 1 && r235.ps52.n >= 1 && r235.ss51.n >= 1
    && [r235.ar, r235.mf, r235.p69, r235.s71, r235.ps52, r235.ss51].every(qok) && r235.p69.qs[0][6] === "posting" && r235.s71.qs[0][6] === "submission" && r235.ps52.qs[0][6] === "postsup" && r235.ss51.qs[0][6] === "subsup",
    "My note is a skill with questions in all six tracks (4 options, why-nots and an explanation each)", [r235.ar.n, r235.mf.n, r235.p69.n, r235.s71.n, r235.ps52.n, r235.ss51.n]);
  t.check(/One standard workflow \(2\.234\.0, page 2\.270\.0\)/.test(L235["bra-client-setup"]) && /\*\*2\. Workflow\*\*, after Report columns/.test(L235["bra-client-setup"]) && /\*\*See the standard workflow\*\* opens the chart for the work ticked/.test(L235["bra-client-setup"])
    && /\*\*Standard workflow, no changes\*\* or \*\*Changes needed\*\*/.test(L235["bra-client-setup"]) && /sent when you press Create client/.test(L235["bra-client-setup"]) && /Create client stays off until one is picked, and until Changes needed has words/.test(L235["bra-client-setup"]),
    "AR supervisor: Add client's step 2 is Workflow, a needed step with nothing picked to start with: See the standard workflow, Standard or Changes needed with words, sent on Create client (2.234.0, page 2.313.0)");
  t.check(/It sits above People and desks/.test(L235["bra-client-setup"]) && /\*\*Standard workflow\*\*, \*\*Changes asked · waiting\*\* or \*\*Standard \+ changes done\*\*/.test(L235["bra-client-setup"]) && /\*\*Ask a change\*\* \(team leads and up who may edit the client; at most 10 changes waiting/.test(L235["bra-client-setup"])
    && /\*\*Mark done\*\* or \*\*Open it again\*\* \(only the people set to get Feedback, and the admin\)/.test(L235["bra-client-setup"]) && ["bra-ps-setup", "bra-ss-setup"].every(id => /Workflow\*\* line above People and desks/.test(L235[id]) && /\*\*Ask a change\*\* \(a team lead who may edit the client\)/.test(L235[id]) && /only the people set to get Feedback, and the admin/.test(L235[id])),
    "AR, Posting and Submission leads: the client card's Workflow line sits above People and desks, with its badge, Ask a change (leads who may edit) and Mark done (feedback people and the admin)");
  t.check(/goes by email to the people set to get Feedback/.test(L235["bra-client-setup"]) && /No claim or patient data/.test(L235["bra-client-setup"]) && /Feedback inbox as Workflow change for a client/.test(L235["bra-client-setup"]) && /Done in the inbox is done on the card, and the other way round/.test(L235["bra-client-setup"])
    && ["bra-ps-setup", "bra-ss-setup"].every(id => /Feedback inbox as Workflow change for a client; done there is done on the card too/.test(L235[id])) && !/Shreya|Sweety/.test(Object.values(L235).join(" ")),
    "a workflow change goes by email to the people set to get Feedback and into their Feedback inbox; done in one place is done in both (no names written)");
  t.check(r235.cs.crit && r235.cs.n >= 2 && r235.cs.qs.some(q => /Changes needed/.test(q[1])) && r235.cs.qs.some(q => /Who can mark it done/.test(q[0]) && /people set to get Feedback, or the admin/.test(q[1]))
    && r235.ps53.crit && r235.ps53.n >= 2 && r235.ss52.crit && r235.ss52.n >= 2 && [r235.cs, r235.ps53, r235.ss52].every(qok) && r235.ps53.qs.every(q => q[5] === "Team and client setup") && r235.ss52.qs.every(q => q[5] === "Team and client setup"),
    "the standard workflow is a must-know skill with 2+ questions in all three lead tracks", [r235.cs.n, r235.ps53.n, r235.ss52.n]);
  t.check(!r235.critLow.length && !r235.noQ.length, "every Brahmastra skill still has a question, and every must-know skill 2 or more", { critLow: r235.critLow, noQ: r235.noQ });

  /* review fixes on the 2.235.0 update: facts the first pass left out or overstated */
  const r235b = await page.evaluate(() => {
    const L = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || "")).join(" "); })));
    const done = BRAHMASTRA_QUIZ.filter(q => /Who can mark it done/.test(q.q)).map(q => ({ c: q.c || "", wrongs: q.wrongs, whyNot: q.whyNot || [] }));
    return { L, done, ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.233\.0 to 2\.235\.0/.test(u.title)) || BRAHMASTRA_UPDATES[0] };
  });
  t.check(["bra-post-queue", "bra-sub-queue"].every(id => /\*\*A narrow window \(page 2\.269\.0\)\.\*\* On a narrow window, each row's buttons stay in view at the right edge of the list/.test(r235b.L[id]) && /On a narrow window the row's buttons stay in view/.test(r235b.L[id]))
    && /desk list's row buttons stay in view/.test(r235b.up.summary),
    "Posting and Submission users: on a narrow window the desk list's row buttons stay in view (sticky last column, page 2.269.0)");
  t.check(/On a computer, drag it by its top; on a phone it sits along the bottom of the screen/.test(r235b.L["bra-screens"]) && !/Drag it by its top\./.test(r235b.L["bra-screens"])
    && /as you left it the next time you sign in on that computer/.test(r235b.L["bra-screens"]) && /If a save has not gone through and you close the page, the browser asks you first/.test(r235b.L["bra-screens"])
    && ["bra-post-access", "bra-sub-access"].every(id => /On a computer, drag it by its top; on a phone it sits along the bottom/.test(r235b.L[id])),
    "My note: dragged by its top only on a computer (pinned at the bottom on a phone), its open state kept for the next sign-in on that computer, and the browser asks before closing with a failed save");
  t.check(["bra-screens", "bra-post-access", "bra-sub-access"].every(id => /Sarthi › Everything you can do › Your own things lists it too/.test(r235b.L[id])),
    "My note: Sarthi's Everything you can do lists it under Your own things");
  const teamLeadWrong = r235b.done.flatMap(q => q.wrongs.map((w, i) => [w, q.whyNot[i]]).filter(([w]) => /team lead/i.test(w)));
  t.check(r235b.done.length >= 3 && teamLeadWrong.length >= 4 && teamLeadWrong.every(([, why]) => /set to get Feedback/.test(why || "")) && !r235b.done.some(q => q.whyNot.some(w => /^A team lead may ask a change, not mark it done\.$|^Asking is not handling it/.test(w))),
    "Who can mark it done: the why-nots for a team lead say a team lead can mark it done when also set to get Feedback, not that asking never lets them", teamLeadWrong);
  t.check(/docs and owner notes of 25 and 26 December 2026/.test(r235b.ver.label) || r235b.ver.date > "2026-12-26", "the version label names the docs of 25 December (2.234.0, 2.235.0) and the owner note of 26 December (2.272.0)", r235b.ver.label);
  t.check(["brahmastra-submission.js", "brahmastra-subsup.js"].every(f => { const src = fs.readFileSync(path.join(ROOT, f), "utf8"); return !/every lesson of this track is new in this update/.test(src) && /const D=BRAHMASTRA_VERSION\.date; \/\* lessons changed in this update \*\//.test(src); }),
    "the Submission content files no longer say every lesson is new in this update");

  /* 2.236.0 to 2.242.0 (page 2.273.0 to 2.282.0, docs and owner notes of 26 and 27 December 2026, read 27 December 2026): one test per changed fact */
  const r242 = await page.evaluate(() => {
    const L = {}, S = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || ""), l.keywords || []).join(" "); S[l.id] = l.source + " " + l.upd; upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ, comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const pc = (tr, n) => (/-/.test(n) ? comp(n) : BRAHMASTRA_COMPETENCIES.find(c => c.track === tr && c.id.endsWith("-" + n)) || {});
    const sk = (tr, n) => { const c = pc(tr, n); return { crit: !!c.critical, n: Q.filter(q => q.comp === c.id).length, canDo: c.canDo || "", qs: Q.filter(q => q.comp === c.id).map(q => [q.q, q.correct, q.wrongs.length, (q.whyNot || []).length, q.ex || "", q.s, q.c]) }; };
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => /2\.236\.0 to 2\.242\.0/.test(u.title)) || {}, L, S, upd,
      ar22: sk("ar", "AR-ACC-22"), ar20: sk("ar", "AR-ACC-20"), ar04: sk("ar", "AR-ACC-04"), ar23: sk("ar", "AR-ACC-23"), mf13: sk("sup", "SUP-MF-13"), mf11: sk("sup", "SUP-MF-11"), na15: sk("sup", "SUP-NA-15"), rs16: sk("sup", "SUP-RS-16"),
      p70: sk("posting", "70"), p66: sk("posting", "66"), s72: sk("submission", "72"), s73: sk("submission", "73"), ps54: sk("postsup", "54"), ps49: sk("postsup", "49"), ss53: sk("subsup", "53"), ss41: sk("subsup", "41"),
      dayTab: Q.filter(q => /Day summary tab|Needs attention › Day summary|the Day summary tab/.test(q.correct)).map(q => q.q),
      dayWrong: Q.filter(q => q.wrongs.some(w => /Needs attention › Day summary|Day summary tab/.test(w))).map(q => [q.wrongs, q.whyNot]),
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.map(c => c.canDo).join(" ") };
  });
  const L242 = r242.L, vn242 = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0), qok242 = k => k.qs.every(q => q[2] === 3 && q[3] === 3 && q[4]);
  const changed242 = ["bra-signin", "bra-biller-role", "bra-screens", "bra-roles", "bra-tl-day", "bra-needs", "bra-sla", "bra-stack", "bra-post-access", "bra-ps-day", "bra-ps-reports", "bra-sub-access", "bra-ss-day", "bra-ss-reports"];
  t.check(vn242(r242.ver.server) >= vn242("2.242.0") && vn242(r242.ver.page) >= vn242("2.282.0") && r242.ver.date >= "2026-12-27" && verLabel(r242.ver)
    && r242.up.date === "2026-12-27" && r242.up.by === "Gurukul" && !/—/.test(r242.up.title + r242.up.summary)
    && changed242.every(id => r242.up.lessons.includes(id) && updIn(r242.S[id], "2026-12-27", r242.ver))
    && Object.keys(r242.upd).filter(id => r242.upd[id] === "2026-12-27").every(id => changed242.includes(id))
    && ["bra-client-setup", "bra-post-queue", "bra-ps-setup", "bra-sub-queue", "bra-ss-setup"].every(id => r242.upd[id] === "2026-12-26" || r242.upd[id] >= "2026-12-28"),
    "the module follows Brahmastra 2.242.0 (page 2.282.0), dated 27 December 2026, with one Gurukul update naming every changed topic; unchanged topics keep their date", r242.ver);
  t.check(/Ask a doubt \(2\.237\.0, page 2\.274\.0\)/.test(L242["bra-screens"]) && /right after To do/.test(L242["bra-screens"]) && /\*\*Never a manager or above\*\*, even one you report to/.test(L242["bra-screens"])
    && /up to 10 claims/.test(L242["bra-screens"]) && /\*\*Got it\*\*/.test(L242["bra-screens"]) && /\*\*Ask again\*\* \(it goes back to the person you first asked, not to a manager who answered\)/.test(L242["bra-screens"]) && /not the admin\. There are no emails/.test(L242["bra-screens"])
    && ["bra-post-access", "bra-sub-access"].every(id => /Ask a doubt \(2\.237\.0, page 2\.274\.0\)\.\*\* The last tab on your bar, right after To do/.test(L242[id]) && /\*\*never a manager or above\*\*/.test(L242[id])),
    "users: Ask a doubt is the tab after To do; ask about a claim (up to 10), the workflow or anything general; never a manager; Got it or Ask again; no emails, not the admin (2.237.0)");
  t.check(r242.ar22.crit && r242.ar22.n >= 2 && r242.p70.crit && r242.p70.n >= 2 && r242.s72.crit && r242.s72.n >= 2 && [r242.ar22, r242.p70, r242.s72].every(qok242)
    && [r242.ar22, r242.p70, r242.s72].every(k => k.qs.some(q => /never a manager or above/.test(q[1]))) && r242.p70.qs[0][6] === "posting" && r242.s72.qs[0][6] === "submission",
    "Ask a doubt is a must-know skill with 2+ questions in the AR, Posting and Submission user tracks", [r242.ar22.n, r242.p70.n, r242.s72.n]);
  t.check(/Four lists, filters and Delete \(page 2\.276\.0 and 2\.280\.0\)/.test(L242["bra-screens"]) && /There is no All list/.test(L242["bra-screens"]) && /\*\*Undo\*\* brings it back for 8 seconds/.test(L242["bra-screens"])
    && /A deleted task is not in Done, and a repeating one does not come again/.test(L242["bra-screens"]) && /have no Delete: they go when the work is done/.test(L242["bra-screens"])
    && ["bra-post-access", "bra-sub-access"].every(id => /\*\*Undo\*\* brings it back for 8 seconds/.test(L242[id]))
    && r242.ar20.qs.some(q => /Undo/.test(q[1])) && r242.p66.qs.some(q => /Undo/.test(q[1])) && r242.s73.n >= 1 && /Delete/.test(r242.ar20.canDo),
    "users: To do has four lists (no All), filters, and Delete with Undo for 8 seconds on their own tasks; automatic lines have no Delete (page 2.276.0, 2.280.0)");
  t.check(/Find\*\* a name or a word/.test(L242["bra-screens"]) && /\*\*When\*\* \(Late, Today, Next 7 days, No date\)/.test(L242["bra-screens"]) && /never change with a filter/.test(L242["bra-screens"]) && r242.ar20.qs.some(q => /Find/.test(q[1]) && /When/.test(q[1])),
    "users: the To do filters Find, Scope, Issue and When, and the numbers never change with a filter (page 2.276.0)");
  t.check(["bra-tl-day", "bra-ps-day", "bra-ss-day"].every(id => /From my team/.test(L242[id]) && /red after 4 working hours/.test(L242[id]) && /\*\*Send up to\*\* the person you report to/.test(L242[id]) && /not the admin/.test(L242[id]) && /have no Delete: they go only when the work is done/.test(L242[id]))
    && [r242.mf13, r242.ps54, r242.ss53].every(k => k.crit && k.n >= 2 && qok242(k)) && r242.mf11.qs.some(q => /[Ll]ines Brahmastra adds by itself have no Delete/.test(q[1])),
    "all three lead tracks: answer doubts on From my team (red after 4 working hours) or Send up; Delete only on their own tasks, never on the feedback or doubt lines", [r242.mf13.n, r242.ps54.n, r242.ss53.n]);
  t.check(/Reports · \*\*To do\*\* · \*\*Ask a doubt\*\* · Manage/.test(L242["bra-roles"]) && /Ask a doubt\*\* and Manage/.test(L242["bra-tl-day"]) && /\*\*To do\*\*, \*\*Ask a doubt\*\* and \*\*Manage ▾\*\*/.test(L242["bra-ps-day"]) && /Ask a doubt\*\* \(both between Reports and Manage\)/.test(L242["bra-ss-day"])
    && /For a biller, only \*\*Ask a doubt\*\* \(page 2\.274\.0\) comes after it/.test(L242["bra-biller-role"]) && !/the last tab for a biller|The bell is now the last tab|The bell is the last tab|just before Manage|\(the bell, between Reports and Manage\)/.test(Object.values(L242).join(" ") + r242.allText),
    "every bar names Ask a doubt right after To do; no text still says To do is the last tab or just before Manage");
  t.check(/Links are kept \(page 2\.279\.0\)/.test(L242["bra-signin"]) && /that page or claim opens/.test(L242["bra-signin"]) && /After \*\*Sign out\*\*, the next person starts on their own start page/.test(L242["bra-signin"])
    && r242.ar04.qs.some(q => /That claim opens/.test(q[1])) && /opens right after that sign-in/.test(r242.ar04.canDo),
    "AR user: a link opened in a new tab is kept through the sign-in, and after Sign out the next person starts on their own page (page 2.279.0)");
  t.check(/When the server is slow \(2\.242\.0, page 2\.281\.0\)/.test(L242["bra-screens"]) && /grey lines/.test(L242["bra-screens"]) && /one minute for a read and three minutes for a save/.test(L242["bra-screens"])
    && /It may still have been saved: refresh and check before you do it again/.test(L242["bra-screens"]) && /A save sent twice counts once/.test(L242["bra-screens"]) && /Too many requests in one minute\. Wait a minute, then try again/.test(L242["bra-screens"])
    && r242.ar23.n >= 1 && qok242(r242.ar23) && r242.ar23.qs.some(q => /Refresh and check/.test(q[1])) && ["bra-post-access", "bra-sub-access"].every(id => /refresh and check before you do it again/.test(L242[id])),
    "users: grey lines while loading, a save with no answer may still have been saved (refresh and check), a save sent twice counts once, 600 requests a minute (2.242.0)");
  t.check(!r242.dayTab.length && r242.dayWrong.every(([w, why]) => /2\.273\.0|gone/.test(why[w.findIndex(x => /Day summary/.test(x))] || "")) && /No Day summary tab \(page 2\.273\.0/.test(L242["bra-needs"]) && /Preview the email/.test(L242["bra-needs"])
    && !/Tabs beside Claims: Team tasks, Day summary|Day summary is a tab of Needs attention|Day summary, Team tasks, From ledger and Repeat denials are tabs/.test(Object.values(L242).join(" ") + r242.allText)
    && /Preview the email/.test(L242["bra-sla"]) && /no Day summary tab since page 2\.273\.0/.test(r242.na15.canDo) && r242.na15.qs.some(q => /Preview the email/.test(q[1])),
    "AR supervisor: Needs attention has no Day summary tab (page 2.273.0); the day is read in the email or with Preview the email on the client card, and no answer still points to the tab");
  /* review of 27 December 2026: the desk lead tracks, the AR remember line and canDo, Ask again, the four To do lists */
  const dayTabText242 = Object.values(L242).join(" ") + r242.allText;
  t.check(!/Team tasks and Day summary|Team tasks, Day summary|Day summary and From ledger are tabs|\*\*Day summary\*\*: how the day went|Team tasks and Day summary tabs/.test(dayTabText242)
    && ["bra-ps-day", "bra-ss-day"].every(id => /no Day summary tab \(page 2\.273\.0\)/.test(L242[id]) && /Preview the email on the client card/.test(L242[id]))
    && /no Day summary tab since page 2\.273\.0/.test(r242.allText.match(/Know the Needs attention layout[^]*?Download CSV on every list[.;]/)[0])
    && /From ledger is a tab here; no Day summary tab/.test(L242["bra-needs"]),
    "lead tracks (posting and submission too): Needs attention has no Day summary tab in any lesson, skill or question; the lead is told to read the email or Preview the email (page 2.273.0)");
  t.check(/To do \(the bell, page 2\.263\.0\), Ask a doubt and Manage ▾/.test(r242.L["bra-ps-day"]) && !/\(the bell, page 2\.263\.0\) and Manage/.test(dayTabText242),
    "the posting lead's bar line names Ask a doubt between To do and Manage");
  t.check(["bra-screens", "bra-post-access", "bra-sub-access"].every(id => /\*\*Ask again\*\* \(it goes back to the person you first asked/.test(L242[id]))
    && !/Ask again\*\* \(it goes back to your team lead\)|Ask again goes back to your team lead\. Only|Ask again goes back to the team lead, not/.test(dayTabText242),
    "users: Ask again goes back to the person first asked (worker.js: d.first_to), not always the team lead");
  t.check(!/[Tt]hree parts: \*\*To do|with three parts: \*\*To do|To do has three parts/.test(dayTabText242)
    && ["bra-screens", "bra-post-access", "bra-sub-access"].every(id => /[Ff]our lists: \*\*To do\*\*[^]*?\*\*Done\*\*/.test(L242[id])),
    "users: the To do tab has four lists (To do, Reminders, Notifications and Done) everywhere, never three parts");
  t.check(!/, ,/.test(Object.values(r242.S).join(" ")), "no lesson source line has an empty item (a double comma)");
  t.check(/Everyone with a supervisor is on the list \(2\.237\.0\)/.test(L242["bra-stack"]) && /their SMEs, also a team lead with nobody reporting to them in Shastra \(2\.238\.0\)/.test(L242["bra-stack"]) && /\*\*Stack not available\*\*/.test(L242["bra-stack"])
    && /\*\*Missed\*\* means the supervisor did not send it by its due time: the supervisor's miss, not the person's/.test(L242["bra-stack"])
    && ["bra-ps-reports", "bra-ss-reports"].every(id => /\*\*Missed\*\* means you did not send it by its due time/.test(L242[id]) && /\*\*Stack not available\*\*/.test(L242[id]))
    && r242.rs16.qs.some(q => /supervisor's miss/.test(q[1])) && r242.rs16.qs.some(q => /Stack not available/.test(q[1])) && r242.ps49.qs.some(q => /supervisor's/.test(q[1])) && r242.ss41.qs.some(q => /no work or quality is counted/.test(q[1])),
    "lead tracks: Feedback lists everyone with a supervisor (SMEs and leads with nobody under them too), Stack not available where nothing is counted, and Missed is the supervisor's miss (2.237.0, 2.238.0)");

  /* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0, docs and owner notes of 28 December 2026, read 28 December 2026): the owner's
     "update the MCQs of all the scopes, for users and supervisors". Workflow scenarios, and one test per changed fact (AR user and AR supervisor). */
  const r244 = await page.evaluate(() => {
    const L = {}, S = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || ""), l.keywords || []).join(" "); S[l.id] = l.source + " " + l.upd; upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ, comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const sk = id => ({ crit: !!comp(id).critical, canDo: comp(id).canDo || "", qs: Q.filter(q => q.comp === id).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", c: q.c, scen: !!q.scen })) });
    const ids = ["AR-ACC-04", "AR-ACC-08", "AR-ACC-09", "AR-ACC-10", "AR-ACC-17", "AR-ACC-18", "AR-SOD-02", "AR-SAV-03", "AR-SAV-09", "AR-SAV-10", "AR-HND-01", "AR-HND-05", "AR-WRK-07", "AR-WRK-09", "AR-REC-04", "AR-REC-05", "AR-EOD-04", "AR-EOD-05",
      "SUP-RS-06", "SUP-NA-09", "SUP-NA-08", "SUP-NA-03", "SUP-RS-16", "SUP-AU-06", "SUP-MF-01", "SUP-CS-05"], K = {}; ids.forEach(id => { K[id] = sk(id); });
    const eob = []; for (let s = 1; s < 120; s++) BRAHMASTRA_SCEN.make("sup", 30, s).filter(x => x.kind === "eob").forEach(x => eob.push([x.q.replace(/^A biller on your team asks you for help: /, ""), x.correct].concat(x.wrongs, x.whyNot, [x.ex]).join(" | ")));
    const own = tr => Q.filter(q => q.c === tr && !q.scen);
    return { ver: BRAHMASTRA_VERSION, up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-28") || {}, L, S, upd, K, eob, next: BRAHMASTRA_SCEN.next.map(n => ({ c: n.c, q: n.q, correct: n.correct, comp: n.comp || "" })),
      dupAr: own("ar").map(q => q.q).filter((q, i, a) => a.indexOf(q) !== i), dupSup: own("sup").map(q => q.q).filter((q, i, a) => a.indexOf(q) !== i),
      arQ: own("ar").map(q => q.q), supQ: own("sup").map(q => q.q),
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.map(c => c.canDo).join(" ") };
  });
  const L244 = r244.L, K244 = r244.K, vn244 = v => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0), lessonText244 = Object.values(L244).join(" ");
  const qok244 = k => k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && q.ex);
  const has244 = (k, re, field) => k.qs.some(q => re.test(q[field || "correct"]));
  const changed244 = ["bra-signin", "bra-biller-role", "bra-screens", "bra-myday", "bra-recheck", "bra-stuck", "bra-mystack", "bra-roles", "bra-needs", "bra-stack", "bra-sla", "bra-audit-tl"];
  t.check(vn244(r244.ver.server) >= vn244("2.244.0") && vn244(r244.ver.page) >= vn244("2.290.0") && r244.ver.date >= "2026-12-28" && verLabel(r244.ver)
    && r244.up.by === "Gurukul" && !/—/.test(r244.up.title + r244.up.summary) && !/onedrive/i.test(r244.up.summary)
    && changed244.every(id => r244.up.lessons.includes(id) && updIn(r244.S[id], "2026-12-28", r244.ver))
    && Object.keys(r244.upd).filter(id => r244.upd[id] === "2026-12-28").every(id => r244.up.lessons.includes(id))
    && ["bra-followup", "bra-raci"].every(id => r244.upd[id] < "2026-12-28"),
    "the module follows Brahmastra 2.244.0 (page 2.290.0), dated 28 December 2026, with one Gurukul update naming every changed topic; unchanged topics keep their date", r244.ver);
  t.check(/Your stack in the weekly email \(2\.244\.0\)/.test(L244["bra-mystack"]) && /this week and the month so far/.test(L244["bra-mystack"]) && /\*\*Not available\*\* \(PKT too\) counts 0/.test(L244["bra-mystack"]) && /month of its Thursday/.test(L244["bra-mystack"])
    && /weekly review email \(2\.244\.0\)/.test(K244["AR-EOD-05"].canDo) && has244(K244["AR-EOD-05"], /^In your weekly review email/) && has244(K244["AR-EOD-04"], /Not available counts 0/)
    && has244(K244["AR-EOD-04"], /^My performance › the This month card/) && /shows this month so far \(marked So far, not final\) and your locked months/.test(L244["bra-mystack"]) && !/shows locked months only/.test(L244["bra-mystack"]) && qok244(K244["AR-EOD-05"]) && qok244(K244["AR-EOD-04"]),
    "AR user: the weekly review email shows the stack for this week and the month so far (Not available counts 0), and My stack and My performance show this month so far too (2.244.0, page 2.300.0)");
  t.check(/The weekly email is laid out like the stack sheet \(2\.244\.0\)/.test(L244["bra-stack"]) && /a PKT you have not typed shows as 0/.test(L244["bra-stack"]) && /Send says why \(page 2\.290\.0\)/.test(L244["bra-stack"]) && /at least 2 words and 8 letters/.test(L244["bra-stack"])
    && has244(K244["SUP-RS-16"], /^PKT: Not available/) && has244(K244["SUP-RS-16"], /Send names in red what is still needed/) && /Not available \(a PKT not typed too\) counts 0/.test(K244["SUP-RS-16"].canDo) && qok244(K244["SUP-RS-16"]),
    "AR supervisor: a PKT not typed counts 0 in the weekly email, and Send says why it cannot send (2.244.0, page 2.290.0)");
  t.check(K244["AR-HND-05"].crit && K244["AR-HND-05"].qs.filter(q => !q.scen).length >= 2 && has244(K244["AR-HND-05"], /^To the client's Submission person: a rejected claim goes to Rejections first only when the client has one/),
    "AR user: the must-know skill on a client with no desk person (AR-HND-05) has 2 static questions, one on a client with Submission but no Rejections person");
  t.check(!/Bucket Closed, or Effective status Processing-Closed or Payment-Cash In Bank/.test(r244.allText) && has244(K244["AR-SAV-03"], /^Claim Paid › EOB Available › Need to Post\/Posting Correction, bucket Purview, With EOB attached: AR Closed-Pending Posting/)
    && K244["AR-SAV-03"].qs.some(q => q.wrongs.some(w => /Moved To Closed\/Non Workable/.test(w))) && has244(K244["AR-SAV-03"], /^Claim Denied › Medical Records › Need Medical Records: bucket Client, no desk/),
    "AR user: a paid claim is sent to Posting with Need to Post (With EOB), never closed in AR because the money is in the bank; the bucket is a scenario (Need Medical Records stays with the biller, bucket Client)");
  t.check(has244(K244["AR-HND-01"], /^Claim Rejected › Incorrect Mem ID\/DOB\/Demo\/Eligibility › Need to submit/) && K244["AR-HND-01"].qs.some(q => /clearinghouse rejected/.test(q.q) && q.wrongs.some(w => /Need Assistance/.test(w)) && q.wrongs.some(w => /^Claim Denied/.test(w)))
    && !/Save the rejection entry with clear notes on what to fix/.test(r244.allText),
    "AR user: a clearinghouse rejection is saved as Claim Rejected › ... › Need to submit (Rejections person first); the wrong options are real SAAG picks");
  const under244 = r244.next.find(n => /^A part payment came, and one CPT was paid less/.test(n.q)) || {};
  t.check(/^Partially Paid › Under Paid › Recon\/Appeal In Process with the letter attached: bucket Payer/.test(under244.correct || "") && !/separate step| or Need to Appeal/.test(under244.correct || "") && under244.comp === "AR-SAV-15",
    "AR user: the underpayment case has one right action (Recon/Appeal In Process, letter attached, bucket Payer), with no separate posting step", under244);
  t.check(!r244.dupAr.length && !r244.dupSup.length && !r244.arQ.some(q => /^One EFT paid three claims of the same patient|^On a Without EOB line you type allowed \$80/.test(q))
    && has244(K244["AR-SAV-10"], /EOB is attached to each, and all three go to Payment posting/) && has244(K244["AR-SAV-09"], /bulk amount must be at least the paid total/),
    "AR user: no static question repeats a generated EOB case; the With EOB entry applied to siblings and the Bulk amount are asked instead", [r244.dupAr, r244.dupSup]);
  t.check(/claims Posting closed on their clients \(marked posted · closed\)/.test(K244["AR-ACC-09"].canDo) && /claims Posting closed on their clients \(marked \*\*posted · closed\*\*, to read\)/.test(L244["bra-screens"]) && !/finds only claims on their list/.test(lessonText244)
    && has244(K244["AR-ACC-09"], /Search finds claims Posting closed on your clients, marked posted · closed/),
    "AR user: Search also finds claims Posting closed on the biller's clients (posted · closed, read only) and a responsible client's claims (worker.js search.global)");
  t.check(/no new note can be added \(a file still can\)/.test(L244["bra-recheck"]) && /Return to biller/.test(L244["bra-recheck"]) && !/Notes are then locked for everyone, and the claim is read only/.test(lessonText244)
    && has244(K244["AR-WRK-09"], /no new note can be added/),
    "AR user: after Posting closes a claim no new note can be added (a file still can), and only Return to biller or a later file opens it again");
  t.check(!/Skip for now with a reason/.test(lessonText244 + r244.allText) && /The box is optional, but type it/.test(L244["bra-stuck"]) && /optional/.test(K244["AR-WRK-07"].canDo) && has244(K244["AR-WRK-07"], /the box is optional, but your team lead sees it/),
    "AR user: Skip for now asks why, but the box is optional (app.jsx queue.skip)");
  t.check(/\*\*1-minute warning\*\*/.test(L244["bra-signin"]) && /payer portal/.test(L244["bra-signin"]) && /a 1-minute warning shows first/.test(K244["AR-ACC-04"].canDo) && /opens right after that sign-in/.test(K244["AR-ACC-04"].canDo)
    && K244["AR-ACC-04"].qs.some(q => /payer call/.test(q.q) && /type the note again/.test(q.correct)) && !/left Brahmastra open in a meeting/.test(r244.arQ.join(" ")),
    "AR user: the idle sign-out warns 1 minute before, and a payer portal or a call does not count as use (app.jsx IDLE_MIN, IDLE_WARN_SEC)");
  t.check(/\*\*Fix by\*\* time/.test(L244["bra-myday"]) && /red \*\*late\*\*/.test(L244["bra-myday"]) && /Fix by time \(red late once past\)/.test(K244["AR-REC-05"].canDo) && has244(K244["AR-REC-05"], /^It shows red late/),
    "AR user: Return to biller can carry a Fix by time, red late once past (docs/rules/04)");
  t.check(/Close claim: all CPTs paid\*\*, or \*\*Not all paid: keep open\*\* with a reason \(for example Underpaid\)/.test(L244["bra-recheck"]) && K244["AR-REC-04"].qs.some(q => /Posted · balance left · pending AR review/.test(q.q) && /^Press Not all paid: keep open, pick Underpaid/.test(q.correct)),
    "AR user: the Balance left and Credit tags use the ledger card (Close claim or Not all paid: keep open with a reason), and it is asked");
  t.check(/\*\*Eligibility Verification\*\* when you are set as EV supervisor, EV backup or Consulted on an EV client/.test(L244["bra-biller-role"]) && /\*\*Feedback inbox\*\* when you are set to get Feedback/.test(L244["bra-biller-role"])
    && /Eligibility Verification when set as EV supervisor/.test(K244["AR-ACC-17"].canDo) && /Feedback inbox/.test(K244["AR-ACC-17"].canDo) && has244(K244["AR-ACC-17"], /^You were set as EV supervisor, EV backup or Consulted on an EV client/),
    "AR user: a biller's bar can show Eligibility Verification (EV supervisor, backup or Consulted) and Feedback inbox (app.jsx navFor, evTab)");
  t.check(K244["AR-EOD-05"].qs.some(q => /Heads up/.test(q.q) && /next 3 working days are watched/.test(q.correct)) && /Heads up/.test(K244["AR-EOD-05"].canDo),
    "AR user: a Heads up from the team lead is a skill line and a question");
  t.check(!r244.arQ.some(q => /Can you open a second one|How many new claims will allocation give you|Can you change the bucket\?|How does the Stack count it\?|What does the number count\?|delete your own Brahmastra account/.test(q))
    && has244(K244["AR-SOD-02"], /^A goes back on your list exactly as it was/) && has244(K244["AR-ACC-08"], /In after all/) && has244(K244["AR-ACC-10"], /open To do and read them/) && has244(K244["AR-ACC-18"], /^Nothing for you to do: the roster sync switches you off/),
    "AR user: the rule-only questions are now moments of the day (open claim B, Out today by mistake, the To do number, the last day)");
  t.check(!/one email per client|To the Accountable desk (team )?lead/.test(lessonText244 + r244.allText) && /each person gets one digest/.test(L244["bra-sla"]) && /Clients without a manager/.test(L244["bra-sla"]) && /\*\*Email me a copy\*\*/.test(L244["bra-sla"])
    && /one digest a person, by manager's span/.test(K244["SUP-RS-06"].canDo) && has244(K244["SUP-RS-06"], /^One: your manager's span, with only your own clients in it/) && /Team leads and up turn their own digest off/.test(L244["bra-sla"]),
    "AR supervisor: the Monday digest is one email a person, by manager's span, with only a team lead's own clients (worker.js digestSpans)");
  t.check(/comes back on the department's Open list \(Posting, Submission or Rejections\) as \*\*Chase the client\*\*/.test(L244["bra-needs"]) && /the department chases/.test(K244["SUP-NA-09"].canDo)
    && has244(K244["SUP-NA-09"], /Posting desk's Open list as Chase the client/) && !/Follow up with the client again/.test(r244.allText),
    "AR supervisor: Chase the client comes back on the department's Open list, not the AR team lead's (worker.js CHASE_HOURS)");
  t.check(!r244.next.some(n => /^As posting supervisor/.test(n.q)) && r244.next.some(n => n.c === "sup" && /From ledger/.test(n.q) && n.comp === "SUP-NA-08" && /Not all paid: keep open, pick Underpaid/.test(n.correct)),
    "AR supervisor: the posting supervisor's amounts case left the AR lead's next steps; a From ledger balance-left case took its place");
  t.check(r244.eob.length > 20 && !r244.eob.some(x => /\byour (claim|list|numbers|Need to Post claim)\b|\b[Yy]ou (save|pick|type|press|have not|download)|How do the biller|reopens for you\b/.test(x)) && r244.eob.some(x => /the biller/.test(x)),
    "AR supervisor: the EOB scenarios speak of the biller in the third person (the lead is 'you')", r244.eob.filter(x => /\byour claim\b|\byou save\b/.test(x)).slice(0, 2));
  t.check(K244["SUP-CS-05"].qs.some(q => /C \(Consulted\) up to 5, the managers at first/.test(q.ex)) && !K244["SUP-NA-03"].qs.some(q => q.wrongs.includes("Give it to a biller to save Need to Resubmit again")),
    "AR supervisor: the RACI explanation says Consulted is up to 5 (managers at first), and the Review question has no wrong option that also works");
  t.check(!r244.supQ.some(q => /Who can unlock it\?|Who can make them one\?|What must be set first\?|When do they get access\?|Which notes are needed\?|When does it turn red\?|Which colour, and what does it mean\?|What do you need\?$|Which number do you type for SR No\?|Where is Files now\?|Where do you open RACI\?|Can you open Manage › Data health\?|Who can read the words of a doubt your biller sent you\?|Can you Delete that line\?/.test(q) && !/Posting asked for an EOB|Client K's Payment posting person|Monday morning a claim lands/.test(q)),
    "AR supervisor: the 23 rule-only questions are now work moments with a next step", r244.supQ.filter(q => /Who can unlock it\?|Where is Files now\?|Which colour/.test(q)));
  t.check(/within 48 working hours of the audit/.test(L244["bra-audit-tl"]) && /rebuts within 48 working hours/.test(K244["SUP-AU-06"].canDo) && has244(K244["SUP-AU-06"], /within 48 working hours of the audit/),
    "AR supervisor: a biller rebuts within 48 working hours (docs/rules/07)");
  t.check(/The Eligibility Verification page \(page 2\.286\.0\)/.test(L244["bra-roles"]) && /no Today block/i.test(L244["bra-roles"]) && /no Today block; a red Needs attention line on top of Production/.test(K244["SUP-MF-01"].canDo) && has244(K244["SUP-MF-01"], /red Needs attention line on top of Production/),
    "AR supervisor: the EV page has no Today block and a red Needs attention line on top of Production (page 2.286.0)");

  /* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0), the Posting user group of the owner's 28 December request: one test per changed fact */
  const rP244 = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.keywords || []).join(" "); upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "posting" && !q.scen), comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const sk = id => ({ crit: !!comp(id).critical, canDo: comp(id).canDo || "", qs: Q.filter(q => q.comp === id).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "" })) });
    const K = {}; ["POSTING-CMP-13", "POSTING-CMP-15", "POSTING-CMP-71", "POSTING-LED-35", "POSTING-BRD-45", "POSTING-BRD-47", "POSTING-BRD-72", "POSTING-STK-58", "POSTING-STK-73", "POSTING-DSK-04", "POSTING-DSK-06", "POSTING-LED-68"].forEach(id => { K[id] = sk(id); });
    let a = 7; const R = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
    const gen = { pass: [], zero: [], left: [] }; BRAHMASTRA_SCEN.post.done.forEach(f => { for (let i = 0; i < 25; i++) { const x = f(R); if (gen[x.v]) gen[x.v].push(x.q); } });
    return { L, upd, K, gen, qs: Q.map(q => q.q), up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-28") || {}, n: Q.length,
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(c => c.track === "posting").map(c => c.canDo).join(" ") };
  });
  const LP = rP244.L, KP = rP244.K, okP = k => k.qs.length && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && q.ex), hasP = (k, re) => k.qs.some(q => re.test(q.correct));
  const num = t => Number(String(t).replace(/[$,]/g, ""));
  t.check(["bra-post-queue", "bra-post-complete", "bra-post-ledger", "bra-post-board", "bra-post-perf"].every(id => rP244.upd[id] >= "2026-12-28" && rP244.up.lessons.includes(id)) && /Posting users:/.test(rP244.up.summary) && !/—/.test(rP244.up.summary) && rP244.n >= 100,
    "Posting user: the five changed lessons are dated 28 December 2026 or later and named in the one Gurukul update of that day; the track keeps 100 or more questions", rP244.n);
  t.check(/only problems are the sums .{0,140}goes to Supervisor review \('Supervisor review: amounts do not add up'\), not Kept open/.test(LP["bra-post-ledger"]) && /Supervisor review/.test(KP["POSTING-LED-35"].canDo)
    && hasP(KP["POSTING-LED-35"], /sums are its only problem, so it waits for the supervisor/) && !/Patient resp \$20\.00[^"]*It says Kept open/.test(rP244.allText) && okP(KP["POSTING-LED-35"]),
    "Posting user: a Posted - closed row whose only problems are the sums goes to Supervisor review, not Kept open (worker.js LEDGER_CALC, ledgerJudge)");
  t.check(/Balance after posting\.\*\* It is the claim's balance - Paid - Adjustment - Write-off/.test(LP["bra-post-complete"]) && /stays on the balance/.test(LP["bra-post-complete"]) && KP["POSTING-CMP-71"].crit && KP["POSTING-CMP-71"].qs.length >= 2 && okP(KP["POSTING-CMP-71"])
    && hasP(KP["POSTING-CMP-71"], /^\$30\.00 \(250 - 150 - 70\): the patient part stays on the balance/),
    "Posting user: on the desk Balance after posting = balance - Paid - Adjustment - Write-off; the patient part stays and needs a Reason and a Next action (worker.js postingBalanceRule)");
  const zeroOk = q => { const m = q.match(/claim's balance is (\$[\d,]+\.\d\d)[\s\S]*?paid (\$[\d,]+\.\d\d)[\s\S]*?adjustment (\$[\d,]+\.\d\d)/); return !!m && Math.abs(num(m[1]) - num(m[2]) - num(m[3])) < 0.005; };
  const leftOk = q => { const m = q.match(/billed (\$[\d,]+\.\d\d)[\s\S]*?paid (\$[\d,]+\.\d\d)[\s\S]*?adjustment (\$[\d,]+\.\d\d)[\s\S]*?Balance after posting shows (\$[\d,]+\.\d\d): line 2 and the patient part/); return !!m && Math.abs(num(m[1]) - num(m[2]) - num(m[3]) - num(m[4])) < 0.005; };
  t.check(rP244.gen.pass.length && rP244.gen.zero.length && rP244.gen.left.length && rP244.gen.pass.every(zeroOk) && rP244.gen.zero.every(zeroOk) && rP244.gen.left.every(leftOk),
    "Posting user: the Completed scenarios' numbers follow the desk's Balance after posting (pass and zero leave $0.00, left shows line 2 and the patient part)", [rP244.gen.zero[0], rP244.gen.left[0]]);
  t.check(/Mark completed\*\* stays grey until both are filled/.test(LP["bra-post-complete"]) && /stays grey/.test(KP["POSTING-CMP-13"].canDo) && hasP(KP["POSTING-CMP-13"], /^Mark completed stays grey until Check \/ EFT number is filled/) && !/^It is refused: Posted date and Check/.test(KP["POSTING-CMP-13"].qs.map(q => q.correct).join("\n")),
    "Posting user: Mark completed stays grey until Posted date and Check / EFT number are filled; it is not a refusal (app.jsx HandoffCloseModal ok)");
  t.check(/assigned to the client's Payment posting person \(or backup 1, when you are the person\)/.test(LP["bra-post-complete"]) && /ask the admin to set one/.test(LP["bra-post-complete"]) && hasP(KP["POSTING-CMP-15"], /client's Payment posting person \(or backup 1 when that is you\)/)
    && !/with the client's posting supervisor|assigned to the client's posting supervisor/.test(LP["bra-post-complete"] + rP244.allText),
    "Posting user: Send to supervisor review goes to the client's Payment posting person or backup 1, refused when nobody is set (worker.js handoffs.close)");
  t.check(/Five always show: \*\*Search\*\* \(it finds a patient too\), \*\*Next step\*\*, \*\*Supervisor decision\*\*/.test(LP["bra-post-board"]) && /Late to fix/.test(LP["bra-post-board"]) && /Show rows deleted in Excel/.test(LP["bra-post-board"]) && !/More filters has Posted month and Payment status/.test(LP["bra-post-board"])
    && /five filters with the Excel's titles/.test(KP["POSTING-BRD-45"].canDo) && KP["POSTING-BRD-72"].qs.length >= 2 && okP(KP["POSTING-BRD-72"]) && hasP(KP["POSTING-BRD-72"], /Supervisor decision = Not decided yet/) && hasP(KP["POSTING-BRD-72"], /Late to fix/)
    && !/filters as chips|a card and a filter for each|The board also has tabs/.test(rP244.allText),
    "Posting user: the Ledger board's five filters with the Excel's titles and counts, More filters (Late to fix, rows deleted in Excel); Category and the tabs are gone (page 2.289.0)");
  t.check(/The Supervisor decision column\*\*/.test(LP["bra-post-board"]) && /cannot pick it/.test(LP["bra-post-board"]) && !/A poster has no Action box/.test(LP["bra-post-board"]) && /Supervisor decision column/.test(KP["POSTING-BRD-47"].canDo)
    && hasP(KP["POSTING-BRD-47"], /supervisor's Close closed the claim as posted/) && okP(KP["POSTING-BRD-47"]),
    "Posting user: a poster reads the Supervisor decision column (Not decided yet, or the decision and comment) but cannot pick it (page 2.289.0)");
  t.check(/Your stack in the weekly email \(2\.244\.0\)/.test(LP["bra-post-perf"]) && /\*\*Not available\*\* and counts 0/.test(LP["bra-post-perf"]) && /month of its Thursday/.test(LP["bra-post-perf"]) && !/You see only your own locked month/.test(LP["bra-post-perf"] + rP244.allText)
    && /weekly review email/.test(KP["POSTING-STK-58"].canDo) && KP["POSTING-STK-73"].qs.length >= 1 && okP(KP["POSTING-STK-73"]) && hasP(KP["POSTING-STK-73"], /counts 0 for now/),
    "Posting user: the weekly review email shows the posting stack month so far, Not available counts 0 (server 2.244.0)");
  t.check(/Hide claims waiting on the client\*\*/.test(LP["bra-post-queue"]) && hasP(KP["POSTING-DSK-04"], /leave Open and the Past TAT count, but their TAT still runs/) && hasP(KP["POSTING-DSK-06"], /^Pick the client in the client box on top, then Sent to the desk/) && !/^Filter Client, then/.test(rP244.allText),
    "Posting user: Hide claims waiting on the client (docs/rules/04), and the client is picked in the client box on top (page 2.257.0)");
  t.check(hasP(KP["POSTING-LED-68"], /^The AR posting card/) && KP["POSTING-LED-68"].qs.some(q => q.wrongs.includes("More filters › Category"))
    && !rP244.qs.some(q => /^(Where is the bell now|A claim arrives on your desk with action Posting Correction\. What is it\?|A With EOB hand-off is open\. Where is the EOB\?|How is your Posting Stack productivity worked out\?|A Without EOB entry had 3 service lines\. How many rows|The board's badge says Live\. What changes\?)/.test(q)),
    "Posting user: the trivia questions are now work moments (a returned line at lunch, a Posting Correction note, a wrong EOB, the productivity sum, 3 Without EOB rows, a Live ledger)");

  /* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0), the Posting supervisor group of the owner's 28 December request: one test per changed fact */
  const rS244 = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.keywords || []).join(" "); upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "postsup" && !q.scen), comp = n => BRAHMASTRA_COMPETENCIES.find(c => c.track === "postsup" && c.id.endsWith("-" + n)) || {};
    const sk = n => ({ crit: !!comp(n).critical, canDo: comp(n).canDo || "", qs: Q.filter(q => q.comp === comp(n).id).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "" })) });
    const K = {}; ["10", "11", "15", "17", "18", "20", "23", "25", "41", "48", "49", "52", "54", "08", "09", "01"].forEach(n => { K[n] = sk(n); }); K["55"] = sk("55");
    let a = 11; const R = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
    const lead = BRAHMASTRA_SCEN.post.lead.map(f => f(R));
    return { L, upd, K, lead, qs: Q.map(q => q.q), n: Q.length, up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-28") || {},
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(c => c.track === "postsup").map(c => c.canDo).join(" ") };
  });
  const LS4 = rS244.L, KS4 = rS244.K, okS = k => k.qs.length && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && q.ex), hasS = (k, re) => k.qs.some(q => re.test(q.correct)), psL = ["bra-ps-ledger", "bra-ps-review", "bra-ps-rows", "bra-ps-audit", "bra-ps-reports"];
  t.check(psL.every(id => rS244.upd[id] >= "2026-12-28" && rS244.up.lessons.includes(id)) && /Posting supervisors:/.test(rS244.up.summary) && !/—/.test(rS244.up.summary) && rS244.n >= 100,
    "Posting supervisor: the five changed lessons are dated 28 December 2026 or later and named in the one Gurukul update of that day; the track keeps 100 or more questions", rS244.n);
  t.check(/Five always show, with the Excel's titles: \*\*Search\*\* \(it finds a patient too\), \*\*Next step\*\*, \*\*Supervisor decision\*\*/.test(LS4["bra-ps-ledger"]) && /Assigned to \(with Late to fix\) and Show rows deleted in Excel/.test(LS4["bra-ps-ledger"])
    && !/Filters as chips|has a problem, assigned to|assignment open/.test(LS4["bra-ps-ledger"] + rS244.allText) && /five filters with their counts/.test(KS4["10"].canDo)
    && hasS(KS4["10"], /^Next step = Need AR assistance \(its row count shows\) and Supervisor decision = Not decided yet/) && hasS(KS4["10"], /^Type the patient's name in Search/) && okS(KS4["10"]),
    "Posting supervisor: the Ledger board's five filters with counts and the new More filters; Patient, Has a problem and Assignment are gone (page 2.288.0 / 2.289.0)");
  t.check(/Late to work, AR posting, Regular posting, Supervisor review/.test(LS4["bra-ps-ledger"]) && /All rows, Payments posted and Needs fixing always show/.test(LS4["bra-ps-ledger"]) && /Late to work, AR posting, Regular posting/.test(KS4["11"].canDo)
    && KS4["11"].qs.some(q => /Late to work, AR posting, Regular posting/.test(q.ex)),
    "Posting supervisor: the ledger cards include Late to work, AR posting and Regular posting; three always show (app.jsx LEDGER_TABS)");
  t.check(/with a card for each \(AR posting, Regular posting\)/.test(LS4["bra-ps-rows"]) && !/a card and a filter for each|You filter by it; you do not set it/.test(LS4["bra-ps-rows"] + rS244.allText),
    "Posting supervisor: Category has a card each but no filter now (page 2.288.0)");
  t.check(/\*\*Posted by\*\* column of the Ledger board/.test(LS4["bra-ps-rows"]) && !/By column/.test(LS4["bra-ps-rows"] + rS244.allText) && hasS(KS4["20"], /^Posted by column › Return to poster › Error/)
    && hasS(KS4["20"], /^It has no Emp ID, so there is no poster to return it to/) && !rS244.qs.some(q => /you try Return to poster/.test(q)) && okS(KS4["20"]),
    "Posting supervisor: Return to poster sits under the Posted by column and shows only on a line with an Emp ID (app.jsx byWord, r.emp_id)");
  t.check(/\*\*Supervisor decision\*\* column \(Pick an action…\)/.test(LS4["bra-ps-review"]) && /Supervisor decision › Not decided yet\*\* lists every row still waiting for you/.test(LS4["bra-ps-review"]) && /Not decided yet/.test(KS4["17"].canDo)
    && !/You pick an Action and write a comment|Action \+ comment on every row/.test(LS4["bra-ps-review"]) && rS244.lead.some(x => /Not decided yet/.test(x.ex)),
    "Posting supervisor: the column is Supervisor decision, and its Not decided yet filter lists every row still waiting (page 2.288.0)");
  t.check(/offered only on rows in Supervisor review, and there it is set already/.test(LS4["bra-ps-review"]) && /Amounts approved by supervisor/.test(LS4["bra-ps-review"]) && /held only for its sums, closes it with your OK of the amounts/.test(KS4["18"].canDo)
    && hasS(KS4["18"], /^The poster did not send it on: pick Send to AR, Send to client or Close/) && hasS(KS4["18"], /^It closes as posted with your OK of the amounts/) && !rS244.qs.some(q => /on a Poster to check row\. It is skipped/.test(q)) && okS(KS4["18"]),
    "Posting supervisor: As the poster said is offered only on review rows, set already, and closes a sums-only Posted - closed row with the supervisor's OK (worker.js ledgerSupAct)");
  t.check(/Close on a Supervisor review row whose claim is not in AR is recorded only; on any other row it is skipped/.test(LS4["bra-ps-review"]) && rS244.qs.some(q => /^A Supervisor review row \(the poster sent it to AR\) is for a claim not in Brahmastra/.test(q)),
    "Posting supervisor: Close on a claim not in AR is recorded only on a review row and skipped on others (worker.js ledger.decide)");
  t.check(/desk hand-off goes to the same person too/.test(LS4["bra-ps-rows"]) && /desk hand-off goes to the same person/.test(KS4["48"].canDo) && hasS(KS4["48"], /^It is given to poster Y too; do not give it again on the desk/) && /Late to fix shows them/.test(LS4["bra-ps-rows"]) && KS4["48"].qs.length >= 2,
    "Posting supervisor: assigning an AR posting ledger row also gives its desk hand-off to the same person (worker.js ledger.assign)");
  t.check(/More filters › Assigned to › Late to fix shows them/.test(rS244.allText) && /Show rows deleted in Excel/.test(KS4["15"].canDo) && hasS(KS4["15"], /^Ledger board › More filters › Show rows deleted in Excel/) && okS(KS4["15"]),
    "Posting supervisor: late assigned rows are found with Assigned to › Late to fix, and deleted rows with Show rows deleted in Excel");
  t.check(/a posting team lead of the client \(not an SME\)/.test(LS4["bra-ps-audit"]) && /Your clean lines on a check do not stop you/.test(LS4["bra-ps-audit"]) && /not an SME/.test(KS4["23"].canDo) && KS4["23"].qs.some(q => /clean lines on a check do not stop you/.test(q.ex)),
    "Posting supervisor: a posting team lead audits only if not an SME, and your clean line on a check does not stop you (worker.js pqaAuditor, pqa.save)");
  t.check(/The weekly email with the stack \(2\.244\.0\) and Send \(page 2\.290\.0\)/.test(LS4["bra-ps-reports"]) && /\*\*Not available\*\* and counts 0, PKT too/.test(LS4["bra-ps-reports"]) && /month of its Thursday/.test(LS4["bra-ps-reports"]) && /at least 2 words and 8 letters/.test(LS4["bra-ps-reports"])
    && KS4["55"].canDo && KS4["55"].qs.length >= 2 && okS(KS4["55"]) && hasS(KS4["55"], /^Their PKT is not typed yet, so it counts 0/) && hasS(KS4["55"], /month of its Thursday \(1 October\)/) && hasS(KS4["49"], /^It does not send: it says in red under that box/),
    "Posting supervisor: a poster's weekly review email shows the stack month so far (Not available counts 0, the month of its Thursday), and Send says what is missing (server 2.244.0, page 2.290.0)");
  t.check(KS4["41"].qs.some(q => /Reports, To do, Ask a doubt, Manage/.test(q.ex)) && !/Reports, Manage\. Claims went/.test(rS244.allText),
    "Posting supervisor: the bar in the first-day question has To do and Ask a doubt before Manage (app.jsx navFor)");
  t.check(!rS244.qs.some(q => /^(A poster asks you to hold a hand-off for 45 days|On a client card you set a posting backup 2 but leave backup 1 empty|You press Sync now and are told a sync is busy|A poster asks why their stack counts out of 35|A poster's total is 33 of 35 \(94\.29%\)\. What Stack|Every value for the month is typed\. A poster asks you to unlock|Your own team lead stack row \(out of 50\): when|One of your posters asks if you can read their My note|Who can read the words of a doubt|Client C has 1,240 open hand-offs\. The list shows 500 rows\. A poster says)/.test(q))
    && rS244.qs.some(q => /PKT is still empty on Stack Rank/.test(q)) && rS244.qs.some(q => /Backup 2 box is not there/.test(q)) && rS244.qs.some(q => /Your manager asks you to give them one more week of Training/.test(q)),
    "Posting supervisor: the rule and number trivia are now work moments with a next step (hold, backup 2, sync, stack, unlock, My note, doubts, paging, Training)");

  /* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0), the Submission user group of the owner's 28 December request: one test per changed fact */
  const rU244 = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.keywords || []).join(" "); upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "submission" && !q.scen), comp = n => BRAHMASTRA_COMPETENCIES.find(c => c.track === "submission" && c.id.endsWith("-" + n)) || {};
    const sk = n => ({ crit: !!comp(n).critical, canDo: comp(n).canDo || "", qs: Q.filter(q => q.comp === comp(n).id).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "" })) });
    const K = {}; ["03", "04", "05", "08", "09", "10", "15", "22", "27", "31", "44", "48", "50", "51", "53", "54", "56", "62", "63", "65", "66", "79", "68", "71", "74", "75"].forEach(n => { K[n] = sk(n); });
    const S = BRAHMASTRA_SCEN.sub, mk = (list, v) => { for (let i = 1; i < 400; i++) { let a = i; const R = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; const x = list.map(f => f(R)).find(x => x.v === v); if (x) return x; } return {}; };
    const scen = {}; [["desk", "bulkmix"], ["back", "clientans"], ["ledger", "lreason"], ["ledger", "ldone"], ["ledger", "ltwice"], ["ledger", "lfreshpayer"], ["ledger", "lcorr"], ["lead", "fresh"]].forEach(([k, v]) => { scen[v] = mk(S[k], v); });
    return { L, upd, K, scen, qs: Q.map(q => q.q), n: Q.length, up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-28") || {},
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(c => c.track === "submission").map(c => c.canDo).join(" ") };
  });
  const LU4 = rU244.L, KU4 = rU244.K, okU = k => k.qs.length && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && q.ex), hasU = (k, re) => k.qs.some(q => re.test(q.correct)), suL = ["bra-sub-access", "bra-sub-queue", "bra-sub-ledger", "bra-sub-board", "bra-sub-perf"];
  t.check(suL.every(id => rU244.upd[id] >= "2026-12-28" && rU244.up.lessons.includes(id)) && /Submission users:/.test(rU244.up.summary) && !/—/.test(rU244.up.summary) && rU244.n >= 100,
    "Submission user: the five changed lessons are dated 28 December 2026 or later and named in the one Gurukul update of that day; the track keeps 100 or more questions", rU244.n);
  t.check(/Five always show, with the Excel's own titles: \*\*Search\*\*, \*\*Next step\*\*, \*\*Supervisor decision\*\*/.test(LU4["bra-sub-board"]) && /Assigned to \(with Late to fix\) and Show rows deleted in Excel/.test(LU4["bra-sub-board"])
    && !/search, Brahmastra result, next step, location, person, Category/.test(LU4["bra-sub-board"]) && /Category has its cards/.test(LU4["bra-sub-board"]) && /five filters that always show/.test(KU4["51"].canDo)
    && hasU(KU4["51"], /^The Next step filter: each choice shows its row count/) && okU(KU4["51"]),
    "Submission user: the Ledger board's five filters with counts, Location and Submitted by under More filters, and no Category filter (page 2.289.0)");
  t.check(/Supervisor decision\*\* column: it shows the decision and the comment/.test(LU4["bra-sub-board"]) && /Supervisor decided/.test(LU4["bra-sub-board"]) && /Sent to AR and Sent to client show when the ledger has such rows/.test(LU4["bra-sub-board"])
    && /Supervisor decision column/.test(KU4["53"].canDo) && hasU(KU4["53"], /^On the Ledger board: the Supervisor decision column of row 212/) && hasU(KU4["53"], /^The Supervisor decision filter: Not decided yet/) && okU(KU4["53"]),
    "Submission user: a submitter reads the supervisor's decision and comment in the Supervisor decision column, and Not decided yet finds rows still waiting (app.jsx LedgerBoard showDec, LEDGER_STATUS decided)");
  t.check(/a Location, if typed, must be one of the client's/.test(LU4["bra-sub-ledger"]) && !/and a Location that is one of the client's/.test(LU4["bra-sub-ledger"]) && /a Location, if typed, must be one of the client's/.test(KU4["44"].canDo)
    && /a Location, if typed, must be one of the client's/.test(rU244.scen.lcorr.ex) && /a Location, if typed, must be one of the client's/.test(rU244.scen.fresh.correct) && !/client Location/.test(rU244.scen.fresh.ex + rU244.scen.lcorr.ex),
    "Submission user: a Fresh claim needs Patient name, DOS, Payer and Billed over $0; a Location is checked only when typed (worker.js ledgerJudgeRow)");
  t.check(/amber \*\*On hold until\*\* \(date\) tag, are not counted in Past TAT/.test(LU4["bra-sub-queue"]) && hasU(KU4["08"], /^At the bottom of the list with an amber On hold until tag; it is not counted in Past TAT/)
    && !/no longer counted or shown red/.test(rU244.allText) && KU4["08"].qs.some(q => q.wrongs.includes("On top of Open, counted in Past TAT")),
    "Submission user: a held claim sits at the bottom with an amber On hold until tag, out of the Past TAT count and reminders; no claim about its red tag (app.jsx TatTag, HoldCell, handoffDueKey)");
  t.check(/The weekly email with your stack \(2\.244\.0\)/.test(LU4["bra-sub-perf"]) && /\*\*Not available\*\* and counts 0 \(PKT too\)/.test(LU4["bra-sub-perf"]) && /month of its Thursday/.test(LU4["bra-sub-perf"]) && /not while on Training/.test(LU4["bra-sub-perf"])
    && /weekly review email the month so far/.test(KU4["65"].canDo) && /weekly review email/.test(KU4["66"].canDo) && hasU(KU4["65"], /^Your PKT for the month is not typed yet, so it counts 0/) && hasU(KU4["79"], /^My performance: the This month card shows your stack so far, not final/)
    && hasU(KU4["65"], /month of its Thursday \(1 October\)/) && hasU(KU4["66"], /^People on Training keep the short weekly email/) && okU(KU4["65"]) && okU(KU4["66"]),
    "Submission user: the weekly review email shows the Submission stack month so far, Not available counts 0, a week counts in its Thursday's month, Training keeps the short email (worker.js fbStacks, fbStackTable; server 2.244.0)");
  t.check(KU4["22"].qs.some(q => /Tuesday 3 November/.test(q.q) && /^Wednesday 18 November/.test(q.correct)) && !/25 December|10 December/.test(rU244.allText),
    "Submission user: the 15-day follow-up question uses a date whose day + 15 is a plain working day (no Christmas holiday doubt)");
  t.check(KU4["63"].qs.some(q => /How much does today add to your stack Productivity\?/.test(q.q) && /^8\.5/.test(q.correct)) && !/done count on the Team page|desk claims that are not on the ledger/.test(rU244.allText),
    "Submission user: the work-count question asks about the stack Productivity, not the Team page a submitter cannot open (app.jsx navFor)");
  t.check(/\*\*My tasks\.\*\*/.test(LU4["bra-sub-access"]) && /\*\*Needs help\*\*/.test(LU4["bra-sub-access"]) && /\*\*Feedback\.\*\* Every page has a \*\*Feedback\*\* tab on the right edge/.test(LU4["bra-sub-access"])
    && KU4["74"].canDo && hasU(KU4["74"], /^Update the count to 4 and pick Needs help/) && KU4["75"].canDo && hasU(KU4["75"], /^Follow the screen, and send Feedback/) && okU(KU4["74"]) && okU(KU4["75"])
    && hasU(KU4["68"], /^My work: the hand-offs you closed/) && hasU(KU4["68"], /^My clients: it shows who does each desk/) && hasU(KU4["03"], /^Press Start my day/),
    "Submission user: My tasks (count, Needs help, Completed), Feedback, My work, My clients and the morning box are asked as work moments (app.jsx navFor, MyTasksView, TaskUpdateModal)");
  t.check(KU4["54"].qs.length >= 3 && hasU(KU4["54"], /^Assign all to offers only people every ticked claim can go to/) && hasU(KU4["54"], /^You are told who was just given it/) && okU(KU4["54"]),
    "Submission user: giving desk hand-offs is asked (Assign all to offers only people every ticked claim can go to; the second of two assigns is told who has it)");
  t.check(["bulkmix", "clientans", "lreason", "ldone", "ltwice", "lfreshpayer"].every(v => rU244.scen[v].q && rU244.scen[v].wrongs.length === 3 && rU244.scen[v].whyNot.length === 3)
    && /^Needs fixing: Pick the Reason/.test(rU244.scen.lreason.correct) && /already submitted on this day in another row/.test(rU244.scen.ltwice.correct) && /^Kept open: A new claim needs Payer/.test(rU244.scen.lfreshpayer.correct)
    && /^Client answered/.test(rU244.scen.clientans.correct) && /one department at a time/.test(rU244.scen.bulkmix.correct) && /do not file it again/.test(rU244.scen.ldone.correct),
    "Submission claim scenarios add a missing Reason, a row Done on the desk, the same claim filed twice on one day, a Fresh claim with no Payer, Client answered and a mixed bulk Completed (worker.js ledgerJudgeRow)");
  t.check(!rU244.qs.some(q => /^(The desk says 'Rows 1 to 500 of 730'|You also do the recheck work and some Rejections\. Which chips|REC is picked in the client box and its Fax entry ledger box shows|Your team lead wrote a Submission note template|Does the TAT stop while a claim is Waiting on client|Your Submission ledger has been in Test mode for a week\. Who turns it Live|A new biller asks you to give all BCBS claims|You want to upload a new batch of submission claims|My quality says My submission target a day: Not set\. What does it mean|Where do you see your own Submission stack|You write the claim numbers to recheck tomorrow in My note|You were made the Submission backup on a client, and a Workflow tab)/.test(q))
    && hasU(KU4["10"], /Download CSV: it takes every page/) && hasU(KU4["15"], /Assign all to/) && hasU(KU4["31"], /^The TAT still runs, so it will go Past TAT/) && hasU(KU4["48"], /^The ledger is still in Test mode, so nothing was added/)
    && hasU(KU4["56"], /^Type one row each in this month's Submission ledger/) && hasU(KU4["62"], /^Keep working/) && hasU(KU4["71"], /^My note/) && hasU(KU4["04"], /^The Workflow side tab/) && hasU(KU4["27"], /Insert a template/) && hasU(KU4["09"], /^The Rejections chip/) && hasU(KU4["05"], /^Pick REC in the client box/),
    "Submission user: the twelve trivia questions are now work moments with a claim, a row or a next step (paging, chips, fax box, templates, waiting on client, Test mode, routing, upload, target not set, stack, My note, Workflow)");

  /* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0), the Submission supervisor group of the owner's 28 December request: one test per changed fact */
  const rSS4 = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.keywords || []).join(" "); upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "subsup" && !q.scen), comp = n => BRAHMASTRA_COMPETENCIES.find(c => c.track === "subsup" && c.id.endsWith("-" + n)) || {};
    const sk = n => ({ crit: !!comp(n).critical, canDo: comp(n).canDo || "", qs: Q.filter(q => q.comp === comp(n).id).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "" })) });
    const K = {}; ["01", "04", "13", "19", "22", "23", "25", "26", "29", "30", "32", "36", "39", "40", "41", "46", "49", "54", "55", "56"].forEach(n => { K[n] = sk(n); });
    const S = BRAHMASTRA_SCEN.sub, gen = {}; for (let i = 1; i < 300; i++) { let a = i; const R = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; ["lead", "audit", "rebut", "stackq"].forEach(k => S[k].forEach(f => { const x = f(R); (gen[x.v] = gen[x.v] || []).push(x); })); }
    const sets = []; for (let i = 0; i < 60; i++) sets.push(BRAHMASTRA_SCEN.make("subsup", 6, i + 1).map(q => q.kind));
    return { L, upd, K, gen, sets, qs: Q.map(q => q.q), n: Q.length, up: BRAHMASTRA_UPDATES.find(u => u.date === "2026-12-28") || {},
      allText: Q.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(c => c.track === "subsup").map(c => c.canDo).join(" ") };
  });
  const LS5 = rSS4.L, KS5 = rSS4.K, okSS = k => k.qs.length && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && q.ex), hasSS = (k, re) => k.qs.some(q => re.test(q.correct)), ssL5 = ["bra-ss-day", "bra-ss-ledger", "bra-ss-rows", "bra-ss-answers", "bra-ss-reports"];
  t.check(ssL5.every(id => rSS4.upd[id] >= "2026-12-28" && rSS4.up.lessons.includes(id)) && /Submission supervisors:/.test(rSS4.up.summary) && !/—/.test(rSS4.up.summary) && rSS4.n >= 100,
    "Submission supervisor: the five changed lessons are dated 28 December 2026 or later and named in the one Gurukul update of that day; the track keeps 100 or more questions", rSS4.n);
  t.check(/Always shown: \*\*Search\*\*, \*\*Next step\*\*, \*\*Supervisor decision\*\*, \*\*Brahmastra result\*\* and \*\*Payer\*\*, each choice with its row count/.test(LS5["bra-ss-ledger"]) && /\*\*More filters\*\*: Submitted by, Date worked, DOS, Location/.test(LS5["bra-ss-ledger"])
    && !/Filters: search, result, next step, location, worked by, Category/.test(LS5["bra-ss-ledger"]) && !/a card and a filter for each/.test(LS5["bra-ss-ledger"]) && /There is no Category filter since page 2\.289\.0/.test(LS5["bra-ss-ledger"])
    && /five filters with their counts/.test(KS5["23"].canDo) && /there is no Category filter/.test(KS5["22"].canDo) && okSS(KS5["23"]) && okSS(KS5["22"]),
    "Submission supervisor: the Ledger board's five filters with counts, Location and Submitted by under More filters, and no Category filter (page 2.289.0)");
  t.check(hasSS(KS5["22"], /^The AR submission and Regular submission cards on the Ledger board/) && !rSS4.allText.includes("The Category cards and filter") && hasSS(KS5["23"], /^Pick the Needs fixing card, open More filters and pick the Location/),
    "Submission supervisor: AR or Regular submission work is read on the two cards, and a location's file comes from More filters › Location then Download CSV");
  t.check(hasSS(KS5["23"], /^Supervisor decision › Not decided yet \(N\)/) && /Not decided yet\*\* lists the rows still waiting for you/.test(LS5["bra-ss-rows"]) && /Not decided yet/.test(KS5["23"].canDo),
    "Submission supervisor: Supervisor decision › Not decided yet finds every ledger row still waiting for the lead (app.jsx sel1 sup)");
  t.check(/Do each row's action/.test(LS5["bra-ss-rows"]) && /\*\*✓ Close: no help needed\*\*/.test(LS5["bra-ss-rows"]) && /\*\*→ All to AR\*\*/.test(LS5["bra-ss-rows"]) && /Do each row's action/.test(KS5["19"].canDo)
    && hasSS(KS5["19"], /^In each row's Supervisor decision box pick its action/) && KS5["19"].crit && KS5["19"].qs.length >= 4 && okSS(KS5["19"]),
    "Submission supervisor: each ledger row's Supervisor decision box and Do each row's action, and the buttons for all ticked rows (app.jsx LEDGER_ACTS, page 2.289.0)");
  t.check(!/Close with a comment/.test(rSS4.allText + LS5["bra-ss-rows"]) && /it closes in AR as posted, balance \$0, off AR's lists, open for audit only/.test(LS5["bra-ss-rows"]) && /No AR biller checks it after you/.test(LS5["bra-ss-rows"]) && /'the claim is not in Brahmastra'/.test(LS5["bra-ss-rows"])
    && KS5["19"].qs.some(q => /each claim closes in AR as posted, balance \$0/.test(q.correct)) && !/the biller only confirms and closes/.test(rSS4.allText) && !KS5["19"].qs.some(q => q.whyNot.includes("AR has nothing to do with them."))
    && hasSS(KS5["19"], /^Decide it again with Send to AR/) && (rSS4.gen.decide || []).every(x => /skipped for a claim not in Brahmastra/.test(x.whyNot[1]) && !/Close with/.test(x.correct + x.ex)),
    "Submission supervisor: Close is 'Close: no help needed': the claim closes in AR as posted (server 2.260.0), and it is skipped for a claim not in Brahmastra (worker.js ledgerSupAct, ledger.decide)");
  t.check(/8 letters or more/.test(LS5["bra-ss-rows"]) && /8 letters or more/.test(KS5["19"].canDo) && hasSS(KS5["19"], /a comment of 8 letters or more is always a must/),
    "Submission supervisor: a ledger decision's comment needs 8 letters or more (LedgerDecideModal)");
  t.check(/\*\*Feedback inbox\*\* shows under Manage ▾/.test(LS5["bra-ss-day"]) && !/shows on the bar only for someone chosen/.test(LS5["bra-ss-day"]),
    "Submission supervisor: Feedback inbox is under Manage for a team lead (app.jsx navFor manage)");
  t.check(!rSS4.qs.some(q => /late claims, tasks and day summary/.test(q)) && KS5["13"].qs.some(q => /late claims and team tasks/.test(q.q) && /no Day summary tab/.test(q.ex)),
    "Submission supervisor: the Needs attention question no longer names a day summary (no Day summary tab since page 2.273.0)");
  t.check(/MBC responsibility, Office responsibility, Late to work, AR submission, Regular submission, Sent to AR, Sent to client, Needs fixing/.test(LS5["bra-ss-ledger"]) && !/MBC \/ Office responsibility where used/.test(LS5["bra-ss-ledger"]),
    "Submission supervisor: the Ledger board's cards as on screen, Sent to AR and Sent to client too (app.jsx LEDGER_TABS)");
  t.check(/Send says why it cannot send/.test(LS5["bra-ss-reports"]) && /Not sent yet\. Still needed:/.test(LS5["bra-ss-reports"]) && /at least 2 words and 8 letters/.test(KS5["41"].canDo) && hasSS(KS5["41"], /^Write a real goal in that box, at least 2 words and 8 letters or more/),
    "Submission supervisor: Send on Feedback is never grey; it names what is still needed (page 2.290.0)");
  t.check(/laid out like the stack Excel/.test(LS5["bra-ss-reports"]) && /month of its Thursday/.test(LS5["bra-ss-reports"]) && !KS5["55"].crit && KS5["55"].qs.length >= 2 && okSS(KS5["55"])
    && hasSS(KS5["55"], /^It is December's own stack up to last Sunday/) && hasSS(KS5["55"], /^December: a week over two months counts in the month of its Thursday/),
    "Submission supervisor: the weekly review email like the stack Excel, month so far, Not available counts 0, the month of its Thursday (server 2.244.0)");
  t.check(/\*\*A stage's time \(Store Room\)\.\*\*/.test(LS5["bra-ss-reports"]) && /Observation 5 working days; PIP 2 weeks/.test(LS5["bra-ss-reports"]) && KS5["54"].crit && KS5["54"].qs.length >= 4 && okSS(KS5["54"])
    && hasSS(KS5["54"], /the tick that the one-on-one is done/) && hasSS(KS5["54"], /who in Senior Management approved it/) && hasSS(KS5["54"], /^The policy's steps ask for one/) && hasSS(KS5["54"], /under Dates/),
    "Submission supervisor: a stage's time (extend once, Senior Management or the one-on-one, Dates) and one-on-ones that come by themselves are taught and tested (app.jsx FbTime)");
  t.check(KS5["56"].qs.length >= 1 && /Breakdown/.test(LS5["bra-ss-ledger"]) && /Assigned to me/.test(LS5["bra-ss-ledger"]) && KS5["04"].qs.length >= 2 && KS5["39"].qs.length >= 2,
    "Submission supervisor: Breakdown and Assigned to me, Team numbers By day, person, client and the coaching card have questions");
  const g5 = rSS4.gen;
  t.check(["auditscore", "auditcrit", "rebutlate", "rebutin", "rebutfixed", "stackq", "tlstackq"].every(v => (g5[v] || []).length)
    && g5.auditscore.every(x => /^(90\.91|81\.82)% \((10|9) of 11 right\)/.test(x.correct)) && g5.auditcrit.every(x => /^0%, and the error type is Critical by itself/.test(x.correct))
    && g5.rebutlate.every(x => /within 48 working hours/.test(x.correct)) && g5.rebutin.some(x => /^Agree/.test(x.correct)) && g5.rebutin.some(x => /^Disagree/.test(x.correct))
    && g5.stackq.every(x => { const n = +x.q.match(/has (\d+) escalation/)[1]; return x.correct.startsWith((n === 0 ? 10 : n <= 4 ? 8 : n <= 8 ? 6 : 0) + " points"); })
    && g5.tlstackq.every(x => { const n = +x.q.match(/has (\d+) escalation/)[1]; return x.correct.startsWith((n === 0 ? 10 : n <= 8 ? 8 : n <= 16 ? 6 : 0) + " points"); }),
    "Submission supervisor scenarios: the audit score and error type, rebuttals in time, late or after Fixed it, and stack Quality points follow worker.js (sqaScore, QA_REBUT_HOURS, sqa.rebut, SSTACK_RULES)");
  t.check(rSS4.sets.every(k => k.length === 6) && rSS4.sets.some(k => k.includes("audit")) && rSS4.sets.some(k => k.includes("rebut")) && rSS4.sets.some(k => k.includes("stackq")) && rSS4.sets.every(k => k.includes("lead")),
    "Submission supervisor: the 6 scenarios of a paper mix the lead's hand-offs and ledger with the audit, a rebuttal and stack Quality");
  t.check(!rSS4.qs.some(q => /^(Who can audit a client's Submission claims\?|A new fax client needs a Fax entry ledger\. Who makes it\?|A client wants rechecks sooner\. On the client card you set the recheck time|Which of these can a Submission team lead do\?|A submitter asks you to switch on Submission routing by payer|The SLA tab shows a red Submission card\. Can you correct|A submitter asks why she cannot see the Heads up box|Where do you see errors still to fix|You are on the Submission audit Dashboard and try to set your own stage|Your first morning as a Submission team lead)/.test(q))
    && hasSS(KS5["26"], /^Yes: it is not your own row/) && hasSS(KS5["25"], /^Ask the admin to make its Fax entry ledger/) && hasSS(KS5["46"], /^They go at once to the Submission person the card names now/) && hasSS(KS5["49"], /^Can't close yet on claim 6610427/)
    && hasSS(KS5["49"], /^Give it to her on the desk if she works the client/) && hasSS(KS5["40"], /^Sends to Submission/) && hasSS(KS5["36"], /^Your message came to her bell/) && hasSS(KS5["30"], /^She cannot: Fixed it accepts the error/) && hasSS(KS5["32"], /^She cannot: nobody sets their own stage/) && hasSS(KS5["01"], /^The Submission tab, first on your bar: the desk list/),
    "Submission supervisor: the ten trivia questions are now work moments with a claim, a row or a next step");

  /* 2.249.0 to 2.274.0 (page 2.296.0 to 2.320.0), 30 December 2026: closed stays closed, desk claims shared, the desk cards, My performance, Report columns */
  const r274 = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.line, l.remember].concat(l.body || []).join(" "); upd[l.id] = l.upd; })));
    const ups = BRAHMASTRA_UPDATES.filter(u => u.date === "2026-12-30");
    return { ver: BRAHMASTRA_VERSION, L, upd, n: ups.length, up: ups[0] || {}, first: BRAHMASTRA_UPDATES[0].date, day: BRAHMASTRA_UPDATES.filter(u => u.date === "2026-12-31"),
      Q: BRAHMASTRA_QUIZ.map(q => ({ c: q.c, comp: q.comp, q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "" })) };
  });
  t.check(r274.n === 1 && r274.up.by === "Gurukul" && /2\.249\.0 to 2\.274\.0, page 2\.296\.0 to 2\.320\.0/.test(r274.up.title) && !/[\u2013\u2014]|onedrive/i.test(r274.up.title + r274.up.summary)
    && Object.keys(r274.upd).filter(id => r274.upd[id] === "2026-12-30").every(id => r274.up.lessons.includes(id)) && r274.up.lessons.every(id => r274.upd[id] >= "2026-12-30"),
    "the 30 December update (2.249.0 to 2.274.0) is one Gurukul entry naming every topic changed then", r274.up.title);
  /* 2.275.0 to 2.306.0 (page 2.321.0 to 2.353.0), 31 December 2026: the bucket decides who submits or posts, no Submission follow-up, separate claims */
  { const L = r274.L, up = r274.day, n31 = Object.keys(r274.upd).filter(id => r274.upd[id] === "2026-12-31"), Q = (c, re) => r274.Q.filter(q => q.c === c && re.test(q.q + " " + q.correct)), all = JSON.stringify(r274.Q);
    t.check(r274.ver.server === "2.306.0" && r274.ver.page === "2.353.0" && r274.ver.date === "2026-12-31" && verLabel(r274.ver) && up.length === 1 && r274.first === "2026-12-31" && up[0].by === "Gurukul" && /2\.275\.0 to 2\.306\.0, page 2\.321\.0 to 2\.353\.0/.test(up[0].title) && !/[\u2013\u2014]|onedrive/i.test(up[0].title + up[0].summary)
      && n31.sort().join() === up[0].lessons.slice().sort().join(),
      "the module follows Brahmastra 2.306.0 (page 2.353.0), dated 31 December 2026, with one Gurukul update naming exactly the topics that carry that date", r274.ver);
    t.check(/\*\*Purview\*\*/.test(L["bra-scen-ar"]) && /\*\*Client\*\*, the client does it: no desk, Pending-Client Assistance, 15-day follow-up/.test(L["bra-scen-ar"]) && /bucket \*\*Client\*\* it goes to no desk/.test(L["bra-sub-handoff"]) && /\*\*Client\*\*: the client posts it, so it goes to no desk/.test(L["bra-ps-handoffs"]) && Q("subsup", /bucket Client means the client submits it/).length === 1,
      "on Need to submit and Need to Post the bucket decides: Purview goes to our desk, Client goes to no desk (worker.js validateWork, saag.js by client actions)");
    t.check(/no recheck/i.test(L["bra-sub-recheck"]) && /No recheck any more/.test(L["bra-ss-handoffs"]) && Q("submission", /no recheck/i).length >= 1 && Q("subsup", /There is no recheck any more/).length >= 1 && !r274.Q.some(q => /(recheck|follow-up) (opens|comes) (for Submission )?(in |after )?48/i.test(q.correct)),
      "no Submission follow-up: nothing opens at Submission after Completed (server 2.305.0)");
    t.check(/Two insurances or two DOS on one number are separate claims/.test(L["bra-sub-ledger"] + L["bra-sub-board"]) && /One claim number with two insurances or two DOS is two claims/.test(L["bra-upload"]) && Q("subsup", /lists claim 88213 twice/).length === 1,
      "one claim number with two insurances or two dates of service is separate claims (server 2.302.0), in the upload and ledger lessons");
    t.check(!/Completed (and|or) Rejected|Completed \(and Rejected\)/.test(L["bra-sub-complete"] + all) && !/Only numbers you type yourself go above/.test(L["bra-allocate"] + all), "the bulk bar has no Rejected choice, and urgent claims may go above the day's limit too"); }
  { const L = r274.L, Q = (c, re) => r274.Q.filter(q => q.c === c && re.test(q.q + " " + q.correct));
    t.check(["bra-client-setup", "bra-post-queue", "bra-ps-handoffs"].every(id => /Responsible/.test(L[id])) && /by all of them when nobody is in/.test(L["bra-client-setup"]) && !/each claim's ledger row has the Emp ID/.test(JSON.stringify(r274.Q)) && Q("posting", /4 to each of you/).length === 1,
      "claims AR sent that nobody has go to the Responsible people by themselves (worker.js deskShareRun): shared by those in today, by all when nobody is in");
    t.check(["bra-post-queue", "bra-sub-queue", "bra-ps-day", "bra-ss-day"].every(id => /Past TAT/.test(L[id]) && /Closed/.test(L[id])) && !/come back on Open when it is time to chase/.test(JSON.stringify(r274.Q) + L["bra-post-queue"]),
      "the desk cards are Total, Past TAT, Open and Closed in all four desk tracks; a hidden waiting claim does not come back by itself (worker.js deskStateSql openall)");
    t.check(["bra-mystack", "bra-post-perf", "bra-sub-perf", "bra-ev-start"].every(id => /My performance/.test(L[id])) && /a manager locks it/.test(L["bra-ev-start"]) && !/team lead locks/.test(L["bra-ev-start"]),
      "billers, posters, submitters and verifiers read their own stack on My performance; managers lock the month (worker.js stack.lock)");
    t.check(/Report columns/.test(L["bra-client-setup"]) && /Report columns/.test(L["bra-evs-setup"]) && Q("sup", /only hidden, so it comes back with its data/).length === 1, "Add client needs the Report columns; a column taken off is hidden, never deleted"); }

  /* the Posting user track (22 December 2026): the owner's rules a poster must know */
  t.check(/A passing Posted - closed row closes the claim/.test(r["L_bra-post-ledger"]) && /closes as posted: balance 0, off every list, open for audit only/.test(r["L_bra-post-ledger"]) && /EOB folder/.test(r["L_bra-post-ledger"]) && !/Denial EOBs? folder/.test(r["L_bra-post-ledger"] + r["L_bra-post-board"]) && /Test mode/.test(r["L_bra-post-board"]) && /Supervisor review/.test(r["L_bra-post-board"]) && /cannot decide ledger rows/.test(r["L_bra-post-access"]) && /Allowed = Paid \+ Patient responsibility/.test(r["L_bra-post-complete"]), "Posting lessons: a passing Posted - closed row closes the AR claim (server 2.260.0), the EOB folder (not Denial EOBs), Test mode, Supervisor review, a backup cannot decide ledger rows, the amounts check");
  t.check(Object.values(r.qNew).every(n => n >= 1), "questions test Without EOB, Return to biller, rebuttal to the auditor, Audit › Claims, AR backup claim powers and Need Portal Access", r.qNew);
  t.check(r.steps && r.steps.ar.length >= 6 && r.steps.sup.includes("AR backup") && !r.stepBad.length, "every live question names a step of its track's work day (BRAHMASTRA_STEPS)", r.stepBad.slice(0, 5));
  t.check(Object.values(r.stepCount).every(n => n >= 5), "every step of the work day has at least 5 questions", r.stepCount);
  t.check(r.backupMod && /AR backup/.test(r.backupMod.short) && r.backupQ >= 8, "the supervisor track has an AR backup module with at least 8 backup questions", r.backupQ);
  t.check(Object.values(r.scen).every(([n, all]) => n / all >= 0.7), "each live bank is mostly scenarios (what you do, pick or press), not screen trivia", r.scen);
  t.check(!r.trivia.length, "the dropped trivia questions (bare numbers, menu places, limits) are gone", r.trivia);
  t.check(!r.rules.noFile && r.rules.wrongFile === 1 && r.rules.missed.length && r.rules.missed.every(c => /^From tomorrow/.test(c)) && !r.rules.outLeave, "scenarios can happen under today's rules: Need to Post with the wrong file, missed tasks from the next day, no Out today for someone Shastra has out", r.rules);
  t.check(r.stray.every(x => !x.stray && !x.bad) && r.stray.slice(0, -1).every(x => x.n === 30) && r.stray[r.stray.length - 1].n === r.stray[r.stray.length - 1].want, "a question with no step or an unknown step is never asked, and the paper is still full", r.stray.slice(-2));
  t.check(!r.fileTL.length && /From the file: TL takes care is gone/.test(r["L_bra-upload"]) && !/go to Needs attention › From the file/.test(r["L_bra-upload"]) && !/\), From the file,/.test(r["L_bra-needs"]), "From the file: TL takes care is gone (page 2.201.0) in the lessons and the questions", r.fileTL);
  t.check(/Need to allow some time/.test(r["L_bra-entry"]) && /2\.199\.0/.test(r["L_bra-entry"]) && !/It takes only 3 actions/.test(r["L_bra-entry"]), "the entry lesson says Unable to Get Status also takes Need to allow some time (page 2.199.0)");
  t.check(r.built.length === 8 && r.built.every(b => b.n === 30 && b.ordered && b.cat && b.extra && b.steps.length === r.steps[b.k.slice(4)].length && /follow the work day/.test(b.about)), "each Brahmastra assessment takes 30 questions from every step, asks them in the order of the work day (Step n of N), and shows the score by step", r.built.map(b => ({ k: b.k, n: b.n, steps: b.steps.length, ordered: b.ordered })));
  t.check(r.built.every(b => !b.lessonsMissing.length && !b.modsMissing.length && !b.dup), "each Brahmastra assessment asks every topic (lesson) and every module of its track, with no question twice", r.built.map(b => ({ k: b.k, les: b.lessonsMissing, mods: b.modsMissing, dup: b.dup })));
  t.check(r.short.every(x => x.n === 15 && x.steps && x.ordered), "a short round of 15 still covers every step, in the order of the day", r.short);
  t.check(r.stepMin.every(x => x.low === 0), "every paper of 30 has at least 2 questions in every step of the work day (40 papers per track)", r.stepMin);
  t.check(r.own.every(n => n >= 100) && r.q99 === 25 && r.p99 === 25 && r.q100 === 30 && r.p100 === 30, "length rule: 30 questions when the bank has at least 100 of its own (claim scenarios do not count), else 25; the paper is that long", { own: r.own, q99: r.q99, p99: r.p99, q100: r.q100, p100: r.p100 });
  const gAR = r.guide.find(g => /^AR backups/.test(g.who)), gBill = r.guide.find(g => /Billers/.test(g.who)), gTL = r.guide.find(g => /Team leads/.test(g.who) && /account leaders/.test(g.who));
  t.check(gAR && gAR.take.join() === "ar,sup" && gBill && gBill.take.join() === "ar" && gTL && gTL.take.join() === "sup" && (gTL.also || []).join() === "ar" && r.supFirst === "ar", "the certificate guide: billers take AR user; AR backups take AR user, then the supervisor one; team leads and account leaders take the supervisor one, AR user recommended first", r.guide);
  t.check(/TFL or AFL ends within 15 days/.test(r.fu) && /2\.154\.0/.test(r.fu), "the follow-up topic teaches the 2.154.0 rule: a TFL or AFL within 15 days moves the follow-up to today", r.fu.slice(0, 200));
  t.check(/Need to submit/.test(r.route) && /Client to refile/.test(r.route) && /Sent to reprocess/.test(r.route) && /Resubmission Completed by AR/.test(r.route), "the routing topic names the 4 resubmission actions of 2.155.0", r.route.slice(0, 200));
  t.check(!/—/.test(r.text), "no em dash anywhere in the Brahmastra lessons, questions or updates");
  t.check(!/@|https?:|www\./.test(r.text), "no email address or web address in the Brahmastra lessons or questions");
  const ids = r.tracks.map(x => x.id + (x.soon ? "*" : "")).join(",");
  t.check(ids === "ar,sup,posting,postsup,submission,subsup,ev,evsup", "role tracks: AR users, AR supervisors, Posting users, Posting supervisors, Submission users, Submission supervisors, EV verifiers and EV supervisors are all live", ids);
  t.check(["ar", "sup", "posting", "postsup", "submission", "subsup", "ev", "evsup"].every(k => r.tracks.find(x => x.id === k).n >= 30), "each live track has at least 30 questions", r.tracks.map(x => x.id + " " + x.n));
  t.check(r.soonQ === 0, "Coming soon tracks have no questions yet", r.soonQ);
  t.check(r.tracks.find(x => x.id === "ar").cert === "Brahmastra: AR user" && r.tracks.find(x => x.id === "sup").cert === "Brahmastra: AR supervisor, account leader and AR backup", "the two certificates have the names asked for (the supervisor one names account leaders and AR backups)");
  t.check(r.tracks.find(x => x.id === "posting").cert === "Brahmastra: Posting user", "the posting certificate is Brahmastra: Posting user");
  t.check(r.tracks.find(x => x.id === "submission").cert === "Brahmastra: Submission user" && r.tracks.find(x => x.id === "submission").n >= 100, "the Submission certificate is Brahmastra: Submission user, with 100 or more questions of its own", r.tracks.find(x => x.id === "submission"));
  t.check(r.tracks.find(x => x.id === "subsup").cert === "Brahmastra: Submission supervisor and team lead" && r.tracks.find(x => x.id === "subsup").first === "submission" && r.tracks.find(x => x.id === "subsup").n >= 100, "the Submission lead certificate is Brahmastra: Submission supervisor and team lead, with Submission user recommended first and 100 or more questions of its own", r.tracks.find(x => x.id === "subsup"));
  t.check(r.tracks.find(x => x.id === "ev").cert === "Brahmastra: EV user" && r.tracks.find(x => x.id === "ev").name === "EV verifiers" && !r.tracks.find(x => x.id === "ev").first && r.tracks.find(x => x.id === "ev").n >= 100, "the EV certificate is Brahmastra: EV user, for EV verifiers, with 100 or more questions of its own", r.tracks.find(x => x.id === "ev"));
  t.check(r.guide.some(g => /EV verifiers/.test(g.who) && g.take.join() === "ev"), "the certificate guide: EV verifiers take EV user", r.guide.map(g => g.who));
  { const es = r.tracks.find(x => x.id === "evsup");
    t.check(es && es.cert === "Brahmastra: EV supervisor and team lead" && es.name === "EV supervisors and team leads" && es.first === "ev" && es.n >= 100, "the EV lead certificate is Brahmastra: EV supervisor and team lead, with EV user recommended first and 100 or more questions of its own", es);
    t.check(r.guide.some(g => /EV supervisors/.test(g.who) && g.take.join() === "evsup" && (g.also || []).join() === "ev"), "the certificate guide: EV supervisors, team leads and leads over AR and EV take EV supervisor, EV user too", r.guide.map(g => g.who)); }
  t.check(r.tracks.find(x => x.id === "postsup").cert === "Brahmastra: Posting supervisor and team lead" && r.tracks.find(x => x.id === "postsup").first === "posting", "the posting lead certificate is Brahmastra: Posting supervisor and team lead, with Posting user recommended first");
  t.check(r.version && /^\d+\.\d+\.\d+$/.test(r.version.server) && /^\d{4}-\d{2}-\d{2}$/.test(r.version.date) && r.updates >= 1, "BRAHMASTRA_VERSION names the source version and date, and there is an updates list", r.version);
  t.check(r.defs.length === 8 && r.defs.every(d => d.n === 30), "eight Brahmastra assessments (bra:ar, bra:sup, bra:posting, bra:postsup, bra:submission, bra:subsup, bra:ev, bra:evsup), each a round of 30 drawn from its bank", r.defs);

  /* 29 December 2026, AR team leads: three screens that had no questions (read in the code at server 2.248.0, page 2.295.0):
     Work › My tasks for a task given to the lead, Manage › Feedback inbox, and the Ledger board filters, numbers and CSV. */
  const rLead = await page.evaluate(() => {
    const L = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.keywords || []).join(" "); upd[l.id] = l.upd; })));
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, K = {};
    ["SUP-MF-01", "SUP-MF-15", "SUP-MF-16", "SUP-NA-19", "SUP-NA-20"].forEach(id => {
      K[id] = { n: BRAHMASTRA_COMPETENCIES.filter(c => c.id === id).length, track: comp(id).track, area: comp(id).area, crit: !!comp(id).critical, l: comp(id).l || [], canDo: comp(id).canDo || "",
        qs: BRAHMASTRA_QUIZ.filter(q => q.comp === id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs || [], whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const up = BRAHMASTRA_UPDATES.filter(u => u.date === "2026-12-29");
    return { L, upd, K, steps: BRAHMASTRA_STEPS.sup, ver: BRAHMASTRA_VERSION, nUp: up.length, up: up[0] || {} };
  });
  const LL = rLead.L, KL = rLead.K, newIds = ["SUP-MF-15", "SUP-MF-16", "SUP-NA-19", "SUP-NA-20"];
  const qL = (id, re) => KL[id].qs.find(q => re.test(q.q)) || { q: "", correct: "", wrongs: [], whyNot: [], ex: "" };
  const newText = newIds.map(id => KL[id].canDo + " " + KL[id].qs.map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot).join(" ")).join(" ")).join(" ") + " " + LL["bra-tasks-tl"] + " " + LL["bra-ledger"] + " " + LL["bra-roles"] + " " + rLead.up.summary;
  t.check(newIds.every(id => KL[id].n === 1 && KL[id].track === "sup" && !KL[id].crit && rLead.steps.includes(KL[id].area))
    && KL["SUP-MF-15"].area === "Morning floor" && KL["SUP-MF-15"].l.join() === "bra-tasks-tl" && KL["SUP-MF-16"].area === "Morning floor" && KL["SUP-MF-16"].l.join() === "bra-roles"
    && KL["SUP-NA-19"].area === "Needs attention" && KL["SUP-NA-19"].l.join() === "bra-ledger" && KL["SUP-NA-20"].area === "Needs attention" && KL["SUP-NA-20"].l.join() === "bra-ledger",
    "AR team lead: four new skills (SUP-MF-15 My tasks, SUP-MF-16 Feedback inbox, SUP-NA-19 Ledger board filters, SUP-NA-20 Ledger board numbers), each once, in a real step and taught by its lesson", newIds.map(id => [id, KL[id].n, KL[id].area, KL[id].l]));
  t.check(newIds.every(id => KL[id].qs.length >= 3 && KL[id].qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex && !q.wrongs.includes(q.correct) && new Set(q.wrongs).size === 3 && q.s === KL[id].area && KL[id].l.includes(q.l))),
    "AR team lead: each new skill has 3 or more work-moment questions, each with one right answer, 3 different wrong ones with a reason each, an explanation, the skill's step and the skill's lesson", newIds.map(id => KL[id].qs.length));
  t.check(!/—/.test(newText) && !/onedrive/i.test(newText) && !/https?:|@[a-z]+\./i.test(newText), "AR team lead: the new lesson lines, skills and questions have no em dash, no banned word, no link and no email address");
  t.check(rLead.nUp === 1 && ["bra-roles", "bra-ledger", "bra-tasks-tl"].every(id => rLead.up.lessons.includes(id) && rLead.upd[id] >= "2026-12-29")
    && /AR team leads, three more screens: My tasks/.test(rLead.up.summary) && /the Feedback inbox under Manage \(only for the people set to get Feedback/.test(rLead.up.summary) && /the Ledger board \(Work › Posting & submission, then Ledger/.test(rLead.up.summary),
    "the 29 December update (still one entry) names My tasks, the Feedback inbox and the Ledger board, and its three lessons carry that date or a later one", [rLead.nUp, rLead.upd["bra-ledger"], rLead.upd["bra-tasks-tl"]]);
  /* the client list of the Ledger board (app.jsx LedgerClients): Supervisor review is a column only when the ledger type is Posting ledger */
  t.check(/a client list \(Rows, Needs fixing, Last read, and Supervisor review on a Posting ledger\): press Open on one/.test(LL["bra-ledger"]) && !/\(Rows, Supervisor review, Needs fixing, Last read\)/.test(LL["bra-ledger"]),
    "AR team lead: the Ledger board's client list has Rows, Needs fixing and Last read, and Supervisor review only on a Posting ledger");
  /* the Work and Manage menus (navFor): Posting & submission is there for every AR team lead, My tasks and Feedback inbox only for some */
  t.check(!/when you are on a desk of a client/.test(LL["bra-roles"]) && /Posting & submission \(the claims of your clients that sit on a desk, and the Ledger board\)/.test(LL["bra-roles"]) && /and My tasks \(last, only when a task is given to you\)/.test(LL["bra-roles"])
    && /and Feedback inbox last \(only the people set to get Feedback\)/.test(LL["bra-roles"]) && /My tasks when a task is given to you/.test(KL["SUP-MF-01"].canDo) && /Feedback inbox only for the people set to get Feedback/.test(KL["SUP-MF-01"].canDo),
    "AR team lead: Where each page is no longer ties Posting & submission to a desk, and lists My tasks (Work, last) and Feedback inbox (Manage, last) with who has them; SUP-MF-01 says the same");
  /* My tasks: a task given to the lead (MyTasksView, TaskUpdateModal, tasks.update, tasks.count) */
  const mt1 = qL("SUP-MF-15", /you have done 25/), mt2 = qL("SUP-MF-15", /need a portal login you do not have/), mt3 = qL("SUP-MF-15", /the count jumps to 50/);
  t.check(/\*\*When a task is given to you\.\*\*/.test(LL["bra-tasks-tl"]) && /\*\*My tasks\*\* shows last under Work, with a number \(red = past the TAT, teal = new, amber = to do\)/.test(LL["bra-tasks-tl"]) && /To do, Due today, Past TAT and Done · 7 days/.test(LL["bra-tasks-tl"])
    && /never more than your share/.test(LL["bra-tasks-tl"]) && /Need help needs a comment/.test(LL["bra-tasks-tl"]) && /Completed with no comment fills the count to your full share/.test(LL["bra-tasks-tl"]) && /Completed with some left needs a comment that says why/.test(LL["bra-tasks-tl"])
    && /After Completed you cannot update your share again/.test(LL["bra-tasks-tl"]) && /On an internal task you have only Open and Update/.test(LL["bra-tasks-tl"]) && /leaves the menu 7 days after your last task is done/.test(LL["bra-tasks-tl"])
    && /finished one in the last 7 days/.test(KL["SUP-MF-15"].canDo) && /Completed locks your share/.test(KL["SUP-MF-15"].canDo),
    "AR team lead: the lesson teaches a task given to you: My tasks last under Work with its badge, the four cards, Update and its save rules, Completed locks the share, the giver's buttons, and the 7 days");
  t.check(/^Press Update, type 25, keep In progress and save/.test(mt1.correct) && mt1.whyNot.some(w => /Completed locks your share/.test(w)) && /^Update: 45 done, Need help from team lead, and a comment/.test(mt2.correct) && mt2.whyNot.some(w => /not saved without a comment/.test(w))
    && mt2.whyNot.some(w => /Can't close yet shows only to the person who gave the task/.test(w)) && /^Set the count back to 48 and write why the other 2 are not done/.test(mt3.correct) && /Save update stays grey until a comment says why the rest is not done/.test(mt3.ex)
    && [mt1, mt2, mt3].every(q => /internal task/.test(q.q)),
    "AR team lead: My tasks questions: update the count as you go, Need help with a comment, and Completed below the share needs the true count and a comment (all on an internal task)", [mt1.correct, mt2.correct, mt3.correct]);
  /* Feedback inbox (FeedbackInbox, feedback.list, feedback.setStatus, isFeedbackReader) */
  const fi1 = qL("SUP-MF-16", /you have fixed it with the admin/), fi2 = qL("SUP-MF-16", /says Not emailed/), fi3 = qL("SUP-MF-16", /the same problem is back/), fi4 = qL("SUP-MF-16", /Your Manage menu has no Feedback inbox/);
  t.check(/\*\*Feedback inbox \(Manage › Feedback inbox\)\.\*\* Only the people set to get Feedback, and the admin, have it\. Most team leads do not/.test(LL["bra-roles"]) && /It is not Reports › Feedback/.test(LL["bra-roles"]) && /Three buttons: New, Done, All/.test(LL["bra-roles"])
    && /Something is wrong, I have an idea, This helped me, or Workflow change for a client/.test(LL["bra-roles"]) && /\*\*Mark done\*\*/.test(LL["bra-roles"]) && /\*\*reopen\*\* on a done card puts it back in New/.test(LL["bra-roles"]) && /\*\*Respond\*\* \(page 2\.333\.0\) sends your answer to the person by email and on their To do/.test(LL["bra-roles"]) && /Mark done alone sends nothing\. There is no delete/.test(LL["bra-roles"])
    && /Not emailed and why; the feedback is in the inbox either way/.test(LL["bra-roles"]) && /Files are removed after 90 days; the message stays/.test(LL["bra-roles"]) && /Only the admin changes who gets Feedback/.test(LL["bra-roles"]),
    "AR team lead: the lesson teaches the Feedback inbox: who has it, New, Done and All, the card, Mark done and reopen, Respond, Not emailed, the 90 days and the admin's pick");
  t.check(/^Respond: write what was fixed, then Send and mark done/.test(fi1.correct) && fi1.whyNot.some(w => /Mark done alone sends nothing/.test(w)) && /^The email did not go out, but the feedback is here/.test(fi2.correct) && /^Open Done, find the card and press reopen/.test(fi3.correct)
    && /^You are not set to get Feedback/.test(fi4.correct) && fi4.whyNot.some(w => /Reports › Feedback is the feedback you give your people/.test(w)),
    "AR team lead: Feedback inbox questions: Respond, a Not emailed card is still there, reopen from Done, and a team lead not set to get Feedback has no inbox", [fi1.correct, fi2.correct, fi3.correct, fi4.correct]);
  /* the Ledger board (LedgerBoard: LEDGER_F0, optsOf from the whole ledger, cards from the filtered rows, csv(), the 1,000 rows) */
  const lb1 = qL("SUP-NA-19", /They are not in Needs attention yet/), lb2 = qL("SUP-NA-19", /worked last week that were given to someone to fix/), lb3 = qL("SUP-NA-19", /there is no Location list/);
  const ln1 = qL("SUP-NA-20", /still says Need AR assistance \(5\)/), ln2 = qL("SUP-NA-20", /Showing 40 of 900 rows/), ln3 = qL("SUP-NA-20", /has 2,400 rows/);
  t.check(/\*\*The Ledger board\.\*\* Work › Posting & submission, then the \*\*Regular claims\*\* tab/.test(LL["bra-ledger"]) && /a client list \(Rows, Needs fixing, Last read, and Supervisor review on a Posting ledger\)/.test(LL["bra-ledger"]) && /\*\*Ledger type\*\* switches between Posting ledger and Submission ledger/.test(LL["bra-ledger"])
    && /starts with clean filters/.test(LL["bra-ledger"]) && /Five always show: \*\*Search\*\*/.test(LL["bra-ledger"]) && ["**Next step**", "**Supervisor decision**", "**Brahmastra result**", "**Payer**", "**More filters.**"].every(w => LL["bra-ledger"].includes(w))
    && /Every list starts at All/.test(LL["bra-ledger"]) && /Assigned to \(Nobody, Late to fix, a person\) and Show rows deleted in Excel/.test(LL["bra-ledger"]) && /A list with only one value is not shown/.test(LL["bra-ledger"]) && /Clear all takes them all off/.test(LL["bra-ledger"])
    && /Date worked \(a DOW box: Today, Yesterday, This week, Last week, This month, Custom dates\)/.test(LL["bra-ledger"]),
    "AR team lead: the lesson teaches where the Ledger board is, the client list, Ledger type, the five filters always on show and every filter under More filters");
  t.check(/follow every filter and the card picked/.test(LL["bra-ledger"]) && /A card's count follows the other filters/.test(LL["bra-ledger"]) && /is for the whole ledger and does not change when you filter/.test(LL["bra-ledger"]) && /EOB missing chip and Assigned to me/.test(LL["bra-ledger"])
    && /only the first 1,000 rows/.test(LL["bra-ledger"]) && /Ticked rows do not change the download/.test(LL["bra-ledger"]) && /written in the Audit trail/.test(LL["bra-ledger"]) && /Breakdown shows the filtered rows by month, top carriers/.test(LL["bra-ledger"])
    && /first 1,000 rows and the CSV has them all/.test(KL["SUP-NA-20"].canDo) && /Search, Next step, Supervisor decision, Brahmastra result, Payer/.test(KL["SUP-NA-19"].canDo),
    "AR team lead: the lesson says which Ledger board numbers follow the filters and which are for the whole ledger, the 1,000 rows on screen, Download CSV and Breakdown");
  t.check(/Next step: Need AR assistance$/.test(lb1.correct) && /Date worked › DOW: Last week, and Assigned to › Late to fix/.test(lb2.correct) && lb2.whyNot.some(w => /DOS is the date of service/.test(w)) && /a list with nothing to choose between is not shown/.test(lb3.correct)
    && /^The cards follow the other filters\. The number beside a choice in a list is for the whole ledger/.test(ln1.correct) && /^The 40 rows shown/.test(ln2.correct) && ln2.whyNot.some(w => /Two rows can name one claim/.test(w)) && /^Press Download CSV: it has every row the filters keep/.test(ln3.correct),
    "AR team lead: Ledger board questions: Next step finds what a desk wants from AR, Date worked and Late to fix, a one-value list is not shown, list counts are for the whole ledger, the CSV has the filtered rows and all of them", [lb1.correct, lb2.correct, ln1.correct, ln2.correct, ln3.correct]);

  /* 2.245.0 to 2.248.0 (page 2.291.0 to 2.295.0, read 29 December 2026): one test per changed fact, AR user and AR supervisor.
     Received date on Needs attention, EV Expected on the DOW days, the Dates box on the EV audit, the EV page's Client and Date,
     downloads and removed claim files in the Audit trail, Sign out ends the file sign-in. */
  const r248 = await page.evaluate(() => {
    const L = {}, S = {}, upd = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = [l.title, l.line, l.remember].concat(l.body || [], l.tips || [], JSON.stringify(l.compare || ""), l.keywords || []).join(" "); S[l.id] = l.source + " " + l.upd; upd[l.id] = l.upd; })));
    const Q = BRAHMASTRA_QUIZ, comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {};
    const K = {}; ["AR-ACC-04", "AR-ACC-13", "AR-WRK-05", "SUP-MF-01", "SUP-MF-14", "SUP-NA-01", "SUP-AU-11", "SUP-RS-12", "SUP-IA-01"].forEach(id => {
      K[id] = { track: comp(id).track, crit: !!comp(id).critical, l: comp(id).l || [], canDo: comp(id).canDo || "", qs: Q.filter(q => q.comp === id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const all = BRAHMASTRA_UPDATES.filter(u => u.date === "2026-12-29");
    return { ver: BRAHMASTRA_VERSION, n29: all.length, first: BRAHMASTRA_UPDATES[0].date, up: all[0] || {}, L, S, upd, K };
  });
  const L248 = r248.L, K248 = r248.K;
  const q248 = (id, re) => K248[id].qs.find(q => re.test(q.q)) || { q: "", correct: "", wrongs: [], whyNot: [], ex: "" };
  const full248 = q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex;
  const changed248 = ["bra-signin", "bra-screens", "bra-entry", "bra-roles", "bra-team", "bra-needs", "bra-stack", "bra-audit-tl", "bra-upload"];
  t.check(r248.ver.date >= "2026-12-30" && verLabel(r248.ver)
    && r248.n29 === 1 && r248.up.by === "Gurukul" && /2\.245\.0 to 2\.248\.0, page 2\.291\.0 to 2\.295\.0/.test(r248.up.title) && !/—/.test(r248.up.title + r248.up.summary) && !/onedrive/i.test(r248.up.title + r248.up.summary)
    && changed248.every(id => r248.up.lessons.includes(id) && r248.upd[id] >= "2026-12-29" && verLine(r248.ver, r248.S[id]))
    && Object.keys(r248.upd).filter(id => r248.upd[id] === "2026-12-29").every(id => r248.up.lessons.includes(id))
    && Object.keys(r248.S).every(id => verLine(r248.ver, r248.S[id]))
    && ["bra-stuck", "bra-sla"].every(id => r248.upd[id] === "2026-12-28"),
    "the 29 December update (2.245.0 to 2.248.0) is one Gurukul entry naming every topic changed then; topics not changed since keep 28 December", r248.ver);
  t.check(/Received date narrows|Received date box/.test(r248.up.summary) && /days worked \(DOW\)/.test(r248.up.summary) && /Dates box/.test(r248.up.summary) && /Audit trail/.test(r248.up.summary) && /file sign-in for the client's folder/.test(r248.up.summary),
    "the 29 December update tells team leads and users what changed: Received date, EV targets on the days worked, the Dates box, downloads in the Audit trail, the file sign-in");
  /* Needs attention: Received date (page 2.294.0) */
  const na1 = q248("SUP-NA-01", /Nothing received on these dates/), na2 = q248("SUP-NA-01", /sent back to AR last week only/);
  t.check(/\*\*Received date \(page 2\.294\.0\)\.\*\*/.test(L248["bra-needs"]) && /Flagged by billers, every Sent back list and Client requests have a \*\*Received date\*\* box/.test(L248["bra-needs"])
    && /Any date \(it opens on this and shows all\), Today, Yesterday, This week, Last week, This month, Custom/.test(L248["bra-needs"]) && /they start as the last 7 days; a day after today cannot be picked/.test(L248["bra-needs"]) && /India dates/.test(L248["bra-needs"]),
    "AR supervisor: Needs attention has a Received date box on Flagged by billers, Sent back and Client requests, with its seven choices in order and Custom's two date boxes (page 2.294.0)");
  t.check(/The pick stays when you move from list to list/.test(L248["bra-needs"]) && /The counts on the left do not follow it/.test(L248["bra-needs"]) && /Flagged by billers shows N of M/.test(L248["bra-needs"]) && /Download CSV gives only the rows shown/.test(L248["bra-needs"])
    && /Nothing received on these dates\. Pick Any date to see all\./.test(L248["bra-needs"]) && /set it back to Any date/.test(L248["bra-needs"]) && /received date/.test(L248["bra-needs"]),
    "AR supervisor: the Received date pick stays from list to list, the left counts do not follow it, the CSV has the rows shown, and the empty text says Pick Any date to see all");
  t.check(K248["SUP-NA-01"].crit && /Received date box on Flagged by billers, Sent back and Client requests/.test(K248["SUP-NA-01"].canDo) && /Any date/.test(na1.correct) && full248(na1) && /Received date to Last week, then Download CSV/.test(na2.correct) && full248(na2) && na2.wrongs.includes("Set Received date to Last week and send the manager the count shown on the left") && !na2.whyNot.some(w => /^It works/.test(w)) && na1.l === "bra-needs" && na2.s === "Needs attention",
    "Received date is in the Needs attention layout skill and asked twice as a work moment (an empty list with 7 on the left; a file of last week's sent back claims)", K248["SUP-NA-01"].canDo);
  /* EV Expected counts on the DOW days (2.248.0) */
  const rs12 = q248("SUP-RS-12", /16 days present, but the EV sheets show work on only 4 days/);
  t.check(/\*\*EV is different \(2\.248\.0\)\.\*\*/.test(L248["bra-team"]) && /Expected counts only the DOW days: the days with work on the EV sheets \(a half day in Shastra counts half\)/.test(L248["bra-team"]) && /25 a day on 4 DOW days is 100 expected/.test(L248["bra-team"])
    && /\*\*N days worked\*\*, not N days present/.test(L248["bra-team"]) && /N% of target · N days worked/.test(L248["bra-team"]) && /AR, Payment posting and Submission still use the days present/.test(L248["bra-team"]) && /Locked months do not change/.test(L248["bra-team"]),
    "AR supervisor: on Manage › Team an EV verifier's Expected counts the DOW days (25 a day on 4 DOW days is 100), shown as N days worked; the other desks keep the days present (2.248.0)");
  t.check(/\*\*EV on the stack \(2\.248\.0\)\.\*\*/.test(L248["bra-stack"]) && /Counted from the EV sheets, against the daily target for the days worked \(DOW\)/.test(L248["bra-stack"]) && /The person's box still says N of M working days present, from Shastra \(Total Present Day in the Stack Excel\)/.test(L248["bra-stack"]) && !/Present days column/.test(L248["bra-stack"]) && !/Present days column/.test(q248("SUP-RS-12", /16 days present/).ex)
    && /shows Expected 0 and no percent/.test(L248["bra-stack"]) && /Heads up reads EV people the same way/.test(L248["bra-stack"]) && /for an EV verifier, on the days worked \(DOW\)/.test(L248["bra-stack"]),
    "AR supervisor: the stack reads an EV verifier against the days worked (DOW), with the row's hint, the days present still from Shastra in the person's box (the stack has no Present days column), Expected 0 with no counted work, and Heads up the same");
  t.check(/for an EV verifier it counts only the DOW days, the days with work on the EV sheets \(2\.248\.0\)/.test(K248["SUP-RS-12"].canDo) && /^100: for EV, Expected is the daily target for the days worked \(DOW\)/.test(rs12.correct) && rs12.wrongs.some(w => /^400/.test(w)) && full248(rs12)
    && K248["SUP-RS-12"].qs.some(q => /Expected is 500 \(300 \+ 200\)/.test(q.correct)),
    "the Expected skill names the EV rule and asks it (25 a day, 16 days present, 4 DOW days = 100, not 400); the AR biller question on days present stays", K248["SUP-RS-12"].canDo);
  /* the EV audit's Dates box and the EV page (page 2.291.0, 2.292.0) */
  const au11 = q248("SUP-AU-11", /you pick Week wise for last week/);
  t.check(/One row per dental EV verifier for the dates picked/.test(L248["bra-audit-tl"]) && /Filters: client, \*\*Dates\*\* \(Day wise, Week wise, Month wise or From and to dates; it opens on Month wise\), team lead, show, search/.test(L248["bra-audit-tl"]) && !/client, month, team lead/.test(L248["bra-audit-tl"])
    && /Red rows show only with Month wise/.test(L248["bra-audit-tl"]) && /No audit dated on these dates in grey/.test(L248["bra-audit-tl"]) && /the card reads No audit on the dates/.test(L248["bra-audit-tl"]),
    "AR supervisor: the EV audit has a Dates box (Day wise, Week wise, Month wise, From and to dates); red QA not done rows show only with Month wise, other dates say No audit dated on these dates (page 2.291.0)");
  t.check(/Dates box: Day wise, Week wise, Month wise, From and to dates/.test(K248["SUP-AU-11"].canDo) && /with other dates no row is red/.test(K248["SUP-AU-11"].canDo) && /^Pick Month wise in the Dates box/.test(au11.correct) && full248(au11)
    && K248["SUP-AU-11"].qs.every(q => !/QA for the month[.?]/.test(q.q + " " + q.ex)) && K248["SUP-AU-11"].qs.some(q => /red rows show with Month wise/.test(q.ex)) && K248["SUP-AU-11"].qs.some(q => /for a month, a week or a day\?/.test(q.q)),
    "the EV audit skill names the Dates box and asks the grey No audit line (pick Month wise); no answer still says the audit is for the month only", K248["SUP-AU-11"].canDo);
  const mf01 = q248("SUP-MF-01", /see what waits on you/);
  t.check(/only \*\*Client\*\* and \*\*Date\*\* on top \(Day wise, Week wise, Month wise, From and to dates\)/.test(L248["bra-roles"]) && /The red line shows only when the dates picked are in this month/.test(L248["bra-roles"]) && /Production is two tables only, Verifier performance and Production breakdown/.test(L248["bra-roles"])
    && /The EV stack rank is not on this page: read it in Reports › People - Stack Rank/.test(L248["bra-roles"]) && /while the dates picked are in this month/.test(K248["SUP-MF-01"].canDo)
    && mf01.whyNot.some(w => /as long as the dates picked are in this month/.test(w)) && /set the Date box back to this month/.test(mf01.ex),
    "AR supervisor: the EV page has Client and Date on top, two tables on Production, no stack rank card, and the red Needs attention line only while the dates picked are in this month (page 2.291.0)");
  /* downloads and removed claim files in the Audit trail (2.247.0) */
  const mf14 = q248("SUP-MF-14", /who took a copy of its claims list/), acc13 = q248("AR-ACC-13", /download My allocations as CSV/), wrk05 = q248("AR-WRK-05", /another patient's EOB to a claim by mistake/);
  t.check(/\*\*Downloads and removed files are in the Audit trail \(2\.247\.0\)\.\*\*/.test(L248["bra-roles"]) && /Downloaded a file, with who, when, the file's name, how many rows and which client/.test(L248["bra-roles"]) && /never keeps what is inside the file/.test(L248["bra-roles"])
    && /Removed a claim file, with the claim number, never the file's name/.test(L248["bra-roles"]) && /Print \/ PDF and files made inside Third Eye and Drishti are not recorded/.test(L248["bra-roles"]) && /its filter has \*\*Downloads\*\* and \*\*Claim files removed\*\*/.test(L248["bra-roles"])
    && /every CSV or Excel download and every file removed from a claim is in it/.test(L248["bra-roles"]),
    "AR supervisor: every CSV or Excel download and every file removed from a claim is a line in the Audit trail (never the contents or the file's name), read by the admin and the VP with the Downloads and Claim files removed filters (2.247.0)");
  t.check(K248["SUP-MF-14"].track === "sup" && !K248["SUP-MF-14"].crit && K248["SUP-MF-14"].l.includes("bra-roles") && /Downloads and Claim files removed filters/.test(K248["SUP-MF-14"].canDo) && /^Ask the admin or the VP to open Manage › Audit trail and pick Downloads/.test(mf14.correct) && full248(mf14) && mf14.s === "Morning floor",
    "the Audit trail's downloads are a new team lead skill (SUP-MF-14) with a work-moment question", K248["SUP-MF-14"].canDo);
  t.check(/Every CSV or Excel file you download from Brahmastra is recorded \(2\.247\.0\): your name, the time, the file's name, how many rows and the client/.test(L248["bra-screens"]) && /What is inside the file is not recorded/.test(L248["bra-screens"])
    && /know every CSV or Excel download is recorded with your name/.test(K248["AR-ACC-13"].canDo) && /^Do not send it/.test(acc13.correct) && /the download is recorded under your name/.test(acc13.correct) && full248(acc13) && acc13.l === "bra-screens",
    "AR user: every CSV or Excel download is recorded with your name, the file's name, the rows and the client, taught under patient data and asked (2.247.0)");
  t.check(/\*\*Wrong file attached\.\*\* You can remove a file you attached within 24 hours\. After that only a team lead can/.test(L248["bra-entry"]) && /A file on a claim Posting closed cannot be removed/.test(L248["bra-entry"]) && /Each removal is recorded with your name and the claim number \(2\.247\.0\), never the file's name/.test(L248["bra-entry"])
    && /remove a wrong file you attached within 24 hours/.test(K248["AR-WRK-05"].canDo) && /^Remove the file from the claim yourself/.test(wrk05.correct) && /removal is recorded/.test(wrk05.correct) && full248(wrk05),
    "AR user: a wrong file can be removed by the person who attached it within 24 hours (then a team lead; never on a claim Posting closed), and the removal is recorded with the claim number (2.247.0)");
  /* Sign out ends the file sign-in (page 2.293.0) */
  const acc04 = q248("AR-ACC-04", /share a computer with the next shift/), ia01 = q248("SUP-IA-01", /asks you to sign in to the folder once more/);
  t.check(/\*\*Sign out on a shared computer \(page 2\.293\.0\)\.\*\* Sign out also ends the file sign-in for the client's folder in that browser/.test(L248["bra-signin"]) && /So does the 30-minute sign-out/.test(L248["bra-signin"]) && /Closing the tab without Sign out does not do this/.test(L248["bra-signin"])
    && /also end the file sign-in for the client's folder in that browser, closing the tab does not/.test(K248["AR-ACC-04"].canDo) && /^Press Sign out/.test(acc04.correct) && acc04.whyNot.some(w => /Closing the tab without Sign out does not forget the file sign-in/.test(w)) && full248(acc04) && acc04.l === "bra-signin",
    "AR user: Sign out and the 30-minute sign-out also end the file sign-in for the client's folder in that browser; closing the tab does not (page 2.293.0)");
  t.check(/the cloud folder asks you to sign in again \(page 2\.293\.0\)/.test(L248["bra-upload"]) && /the file sign-in ends with your Brahmastra sign-in/.test(L248["bra-upload"]) && /also ended the file sign-in: sign in to the folder again with your own account/.test(ia01.correct) && full248(ia01),
    "AR supervisor: after a sign-out the cloud folder asks for the file sign-in again, taught on upload and asked (page 2.293.0)");
  t.check(!/onedrive/i.test(Object.values(L248).join(" ") + JSON.stringify(K248)) && !/—/.test(changed248.map(id => L248[id]).join(" ") + JSON.stringify(K248)),
    "the changed AR and AR supervisor text has no em dash and never names the file product");
  /* 2.247.0 (page 2.293.0), Posting user and Posting supervisor: downloads and removed claim files are lines in the Audit trail,
     a wrong proof file can be removed within 24 hours, Sign out ends the file sign-in. One test per changed fact. */
  const rPo248 = await page.evaluate(() => {
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, K = {};
    ["POSTING-FIL-74", "POSTING-CMP-21", "POSTSUP-FIL-56", "POSTSUP-FIL-57", "POSTSUP-BKP-58"].forEach(id => {
      K[id] = { track: comp(id).track, critical: comp(id).critical, l: comp(id).l || [], canDo: comp(id).canDo || "", qs: BRAHMASTRA_QUIZ.filter(q => q.comp === id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const txt = c => BRAHMASTRA_QUIZ.filter(q => q.c === c && !q.scen).map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(k => k.track === c).map(k => k.canDo).join(" ");
    const steps = c => { const n = {}; BRAHMASTRA_QUIZ.filter(q => q.c === c && !q.scen).forEach(q => { n[q.s] = (n[q.s] || 0) + 1; }); return BRAHMASTRA_STEPS[c].map(s => n[s] || 0); };
    const floor = BR_BY_ID["bra-ps-floor"] || {}, psTrack = braTracks().find(c => c.id === "postsup") || {};
    return { K, floor: [(floor.body || []).join(" "), floor.remember || ""], psWho: [psTrack.who || "", psTrack.blurb || ""], text: txt("posting") + " " + txt("postsup"), steps: { posting: steps("posting"), postsup: steps("postsup") } };
  });
  const KPo = rPo248.K, fullPo = k => k.qs.length >= 2 && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex), posting248 = ["bra-post-queue", "bra-post-complete", "bra-ps-day", "bra-ps-team"];
  t.check(posting248.every(id => r248.upd[id] >= "2026-12-29" && r248.up.lessons.includes(id) && verLine(r248.ver, r248.S[id])) && /Posting: posters and posting leads/.test(r248.up.summary)
    && ["bra-post-access", "bra-post-ledger", "bra-post-board", "bra-post-perf", "bra-ps-reports", "bra-ps-ledger"].every(id => !r248.up.lessons.includes(id)),
    "Posting user and Posting supervisor: the four lessons changed for 2.247.0 are dated 29 December 2026 or later and named in that day's Gurukul update; the others are not", posting248.map(id => r248.upd[id]));
  t.check(/\*\*Downloads are kept \(2\.247\.0\)\.\*\* Every CSV or Excel file you download is a line in the Audit trail: who, when, the file's name, how many rows and which client/.test(L248["bra-post-queue"]) && /never keeps what is in the file/.test(L248["bra-post-queue"]) && /does not block or slow the download/.test(L248["bra-post-queue"]) && /Print \/ PDF is not kept/.test(L248["bra-post-queue"]) && /Only the admin and the Vice President can read the Audit trail/.test(L248["bra-post-queue"])
    && KPo["POSTING-FIL-74"].track === "posting" && KPo["POSTING-FIL-74"].l.join() === "bra-post-queue" && fullPo(KPo["POSTING-FIL-74"]) && KPo["POSTING-FIL-74"].qs.every(q => q.l === "bra-post-queue" && q.s === "Desk queue")
    && KPo["POSTING-FIL-74"].qs.some(q => /^A line in the Audit trail: your name, the time, the file's name, how many rows and the client\. Not what is in the file/.test(q.correct) && q.whyNot.some(w => /blocks nobody/.test(w)))
    && KPo["POSTING-FIL-74"].qs.some(q => /^The admin or the Vice President, in the Audit trail with the filter Downloads/.test(q.correct)),
    "Posting user: every CSV or Excel download is a line in the Audit trail (who, when, name, rows, client; never what is in the file; nothing is blocked; Print / PDF not kept) read only by the admin and the Vice President, taught on the desk list and asked twice (2.247.0)", KPo["POSTING-FIL-74"].qs.length);
  t.check(/Attached the wrong file\? Before you save, Remove just takes the picked file off the box\. Once it is saved on the claim, open the claim: Remove is next to the file there\. You can remove it within 24 hours \(after that a team lead can\), but not once Posting has closed the claim/.test(L248["bra-post-complete"]) && /the removal is a line in the Audit trail: who, when and which claim, never the file's name/.test(L248["bra-post-complete"])
    && /removed within 24 hours and that the removal is kept in the Audit trail/.test(KPo["POSTING-CMP-21"].canDo) && KPo["POSTING-CMP-21"].qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex)
    && KPo["POSTING-CMP-21"].qs.some(q => /^Press Remove next to the file and attach the right one\. The Audit trail keeps who removed a file, when and the claim number, not the file's name/.test(q.correct) && q.whyNot.some(w => /Removed a claim file is a line in the Audit trail since 2\.247\.0/.test(w)))
    && KPo["POSTING-CMP-21"].qs.some(q => /^Ask your team lead to remove it: you can remove your own file only within 24 hours/.test(q.correct)),
    "Posting user: a wrong proof file can be removed by the person who attached it within 24 hours (then by a team lead, never once Posting closed the claim), and the removal is a line in the Audit trail without the file's name (2.247.0)", KPo["POSTING-CMP-21"].qs.length);
  t.check(/\*\*Downloads are kept \(2\.247\.0\)\.\*\* Every CSV or Excel file you or your posters download is a line in the Audit trail: Downloaded a desk file \(the desk list: name, rows, client, and part X of Y for a big list\), Downloaded a production file \(from Files\) or Downloaded a file/.test(L248["bra-ps-day"]) && /never what is in the file/.test(L248["bra-ps-day"]) && /You cannot open the Audit trail: only the admin and the Vice President can, with the filter Downloads/.test(L248["bra-ps-day"])
    && !/Opened a production file/.test(L248["bra-ps-day"] + rPo248.text)
    && KPo["POSTSUP-FIL-56"].track === "postsup" && KPo["POSTSUP-FIL-56"].l.join() === "bra-ps-day" && fullPo(KPo["POSTSUP-FIL-56"]) && KPo["POSTSUP-FIL-56"].qs.every(q => q.l === "bra-ps-day" && q.s === "Morning desk check")
    && KPo["POSTSUP-FIL-56"].qs.some(q => /^Ask the admin or the Vice President to open Manage › Audit trail with the filter Downloads/.test(q.correct) && q.whyNot.some(w => /for admins and the Vice President only/.test(w))),
    "Posting supervisor: desk file, production file and every other CSV or Excel download are lines in the Audit trail (Downloaded a desk file, Downloaded a production file, Downloaded a file); a posting lead cannot open it and asks the admin or the Vice President (filter Downloads) (2.247.0)", KPo["POSTSUP-FIL-56"].qs.length);
  t.check(/\*\*The file sign-in ends with yours \(page 2\.293\.0\)\.\*\*/.test(L248["bra-ps-team"]) && /forgotten in that browser when you press Sign out, when Brahmastra signs you out after 30 minutes without use, or when the server ends your session/.test(L248["bra-ps-team"]) && /Closing the tab without Sign out does not forget it, so on a shared computer always press Sign out/.test(L248["bra-ps-team"])
    && KPo["POSTSUP-FIL-57"].track === "postsup" && KPo["POSTSUP-FIL-57"].l.join() === "bra-ps-team" && fullPo(KPo["POSTSUP-FIL-57"]) && KPo["POSTSUP-FIL-57"].qs.every(q => q.l === "bra-ps-team" && q.s === "Team and client setup")
    && KPo["POSTSUP-FIL-57"].qs.some(q => /^Press Sign out: it also ends the file sign-in in that browser/.test(q.correct) && q.whyNot.some(w => /Closing the tab without Sign out does not forget the file sign-in/.test(w))),
    "Posting supervisor: Sign out, the 30-minute sign-out and a session the server ended forget the file sign-in in that browser; closing the tab does not, so a lead presses Sign out on a shared computer (page 2.293.0)", KPo["POSTSUP-FIL-57"].qs.length);
  t.check(/\*\*Files removed from a claim \(2\.247\.0\)\.\*\*/.test(L248["bra-ps-team"]) && /Removed a claim file, with who, when and Claim and its number, never the file's name/.test(L248["bra-ps-team"]) && /with the filter Claim files removed/.test(L248["bra-ps-team"])
    && KPo["POSTSUP-FIL-57"].qs.some(q => /Audit trail with the filter Claim files removed: the line says who, when and the claim number/.test(q.correct) && q.whyNot.some(w => /never keeps a file's name/.test(w))),
    "Posting supervisor: a file removed from a claim is a line in the Audit trail (Removed a claim file, the claim number, never the file's name), read by the admin and the Vice President with the filter Claim files removed (2.247.0)");
  t.check(!/onedrive/i.test(posting248.map(id => L248[id]).join(" ") + rPo248.text) && !/—/.test(posting248.map(id => L248[id]).join(" ") + rPo248.text)
    && rPo248.steps.posting.every(n => n >= 2) && rPo248.steps.postsup.every(n => n >= 2),
    "the Posting user and Posting supervisor text has no em dash and never names the file product, and every step of both certificates still has 2 or more questions", rPo248.steps);
  /* owner rule (29 December 2026): a posting backup must take both certificates, Posting user first, then Posting supervisor.
     It is stated in the certificate guide, in the Posting supervisor track (who it is for, the lesson, a must-know skill and
     two questions) and on the Certification page. Text only: nothing blocks a test. */
  const gPB = r.guide.find(g => /^Posting backups/.test(g.who)), gPL = r.guide.find(g => /^Posting supervisors/.test(g.who));
  t.check(gPB && gPB.take.join() === "posting,postsup" && !(gPB.also || []).length && /^You must take both: Posting user first, then the posting supervisor certificate\./.test(gPB.note) && gPL && gPL.take.join() === "postsup" && (gPL.also || []).join() === "posting",
    "the certificate guide: posting backups must take Posting user, then Posting supervisor (both in take, none optional); posting leads take Posting supervisor, Posting user recommended first", r.guide);
  const kBk = KPo["POSTSUP-BKP-58"];
  t.check(kBk.track === "postsup" && kBk.l.join() === "bra-ps-floor" && /Posting user first, then the Posting supervisor certificate; posting backups must take both/.test(kBk.canDo)
    && kBk.critical === true && fullPo(kBk) && kBk.qs.every(q => q.l === "bra-ps-floor" && q.s === "Floor and assigning")
    && kBk.qs.some(q => /^Posting user first, then the Posting supervisor certificate$/.test(q.correct) && q.wrongs.includes("Only the Posting supervisor certificate") && q.wrongs.includes("Only Posting user"))
    && kBk.qs.some(q => /^Take the Posting supervisor certificate too: posting backups must have both$/.test(q.correct) && q.wrongs.some(w => /Posting user is enough for a backup/.test(w))),
    "Posting supervisor track: the backup certificate path is a must-know skill (POSTSUP-BKP-58) asked twice on the floor step: Posting user first, then Posting supervisor, never one alone", kBk.qs.length);
  t.check(/\*\*Certificates for backups\.\*\* A posting backup must take both certificates: Posting user first, then Posting supervisor\. A certificate does not change what your sign-in can do\./.test(rPo248.floor[0])
    && /Backups take both certificates: Posting user, then Posting supervisor\.$/.test(rPo248.floor[1]) && !/—/.test(rPo248.floor.join(" ")) && !/onedrive/i.test(rPo248.floor.join(" "))
    && /posting backups/.test(rPo248.psWho[0]) && /posting backups/.test(rPo248.psWho[1]),
    "Posting supervisor track: it is for posting backups too, and its floor lesson and Remember line say a posting backup must take both certificates, Posting user first", rPo248.floor[1]);
  /* 2.247.0 (page 2.293.0), Submission user and Submission supervisor: every CSV or Excel download and every file removed from a
     claim is a line in the Audit trail; a wrong proof can be removed within 24 hours (later by a team lead); only the admin and the
     Vice President read the Audit trail. Nothing else changed for Submission: Expected stays on the days present in Shastra, and
     the Received date box is on the AR lead's lists only. One test per changed fact. */
  const rSu248 = await page.evaluate(() => {
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, K = {};
    ["SUBMISSION-FIL-76", "SUBMISSION-CMP-24", "SUBSUP-SET-57", "SUBSUP-TGT-37"].forEach(id => {
      K[id] = { track: comp(id).track, l: comp(id).l || [], canDo: comp(id).canDo || "", qs: BRAHMASTRA_QUIZ.filter(q => q.comp === id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const txt = c => BRAHMASTRA_QUIZ.filter(q => q.c === c).map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" ") + " " + BRAHMASTRA_COMPETENCIES.filter(k => k.track === c).map(k => k.canDo).join(" ");
    const steps = c => { const n = {}; BRAHMASTRA_QUIZ.filter(q => q.c === c && !q.scen).forEach(q => { n[q.s] = (n[q.s] || 0) + 1; }); return BRAHMASTRA_STEPS[c].map(s => n[s] || 0); };
    const les = re => { const o = []; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { if (re.test(l.id)) o.push(l.id); }))); return o; };
    return { K, sub: txt("submission"), ss: txt("subsup"), steps: { submission: steps("submission"), subsup: steps("subsup") }, subL: les(/^bra-sub-/), ssL: les(/^bra-ss-/) };
  });
  const KSu = rSu248.K, fullSu = k => k.qs.length >= 2 && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex), sub248 = ["bra-sub-queue", "bra-sub-complete", "bra-ss-setup"];
  const subAll = rSu248.subL.map(id => L248[id]).join(" ") + " " + rSu248.sub, ssAll = rSu248.ssL.map(id => L248[id]).join(" ") + " " + rSu248.ss;
  t.check(sub248.every(id => r248.upd[id] >= "2026-12-29" && r248.up.lessons.includes(id) && verLine(r248.ver, r248.S[id])) && /Submission: submitters and Submission leads/.test(r248.up.summary)
    && rSu248.subL.concat(rSu248.ssL).filter(id => !sub248.includes(id)).every(id => !r248.up.lessons.includes(id)) && rSu248.subL.length === 10 && rSu248.ssL.length === 10,
    "Submission user and Submission supervisor: the three lessons changed for 2.247.0 are dated 29 December 2026 or later and named in that day's Gurukul update; the other 17 are not", sub248.map(id => r248.upd[id]));
  t.check(/\*\*Every download is noted \(2\.247\.0\)\.\*\* Each CSV or Excel file you download, here, on the Ledger board, on My quality or in Files, is a line in the Audit trail: who, when, the file's name, how many rows and which client/.test(L248["bra-sub-queue"])
    && /never keeps what is in the file and it does not slow or stop the download/.test(L248["bra-sub-queue"]) && /Only the admin and the Vice President can read the Audit trail/.test(L248["bra-sub-queue"]) && /Print \/ PDF is not noted/.test(L248["bra-sub-queue"])
    && /Every CSV or Excel download is noted in the Audit trail \(name, rows, client\), never its contents/.test(L248["bra-sub-queue"]) && !/Opened a production file/.test(subAll + ssAll)
    && KSu["SUBMISSION-FIL-76"].track === "submission" && KSu["SUBMISSION-FIL-76"].l.join() === "bra-sub-queue" && fullSu(KSu["SUBMISSION-FIL-76"]) && KSu["SUBMISSION-FIL-76"].qs.every(q => q.l === "bra-sub-queue" && q.s === "Desk queue")
    && KSu["SUBMISSION-FIL-76"].qs.some(q => /^A line in the Audit trail: you, the time, the file's name, 500 rows and the client\. Not what is in the file/.test(q.correct) && q.whyNot.some(w => /blocks nobody/.test(w)) && q.whyNot.some(w => /team lead cannot open the Audit trail/.test(w)))
    && KSu["SUBMISSION-FIL-76"].qs.some(q => /^Every CSV or Excel download is noted with the person, time, file name, rows and client/.test(q.correct) && q.whyNot.some(w => /Print \/ PDF is not noted, but client data still must not leave the work/.test(w))),
    "Submission user: every CSV or Excel download (desk, Ledger board, My quality, Files) is a line in the Audit trail (who, when, name, rows, client; never what is in the file; nothing is slowed or stopped; Print / PDF not noted) read only by the admin and the Vice President, taught on the desk list and asked twice (2.247.0)", KSu["SUBMISSION-FIL-76"].qs.length);
  t.check(/Attached the wrong file\? Before you save, Remove just takes the picked file off the box\. Once it is saved on the claim, open the claim: Remove is next to the file there\. You can remove your own file for 24 hours; after that only a team lead can, and never once Posting has closed the claim/.test(L248["bra-sub-complete"])
    && /noted in the Audit trail as Removed a claim file, with your name, the time and the claim number, never the file's name \(2\.247\.0\)/.test(L248["bra-sub-complete"]) && /Wrong proof: remove it within 24 hours \(later a team lead\)/.test(L248["bra-sub-complete"])
    && /remove a wrong file within 24 hours \(later a team lead does\) and know the removal is noted in the Audit trail/.test(KSu["SUBMISSION-CMP-24"].canDo) && KSu["SUBMISSION-CMP-24"].qs.length >= 4 && fullSu(KSu["SUBMISSION-CMP-24"])
    && KSu["SUBMISSION-CMP-24"].qs.some(q => /^Open the claim and press Remove next to your file \(you can for 24 hours\), then attach the right one; the removal is noted in the Audit trail with the claim number/.test(q.correct) && /never the file's name/.test(q.ex))
    && KSu["SUBMISSION-CMP-24"].qs.some(q => /you open the claim and see no Remove next to the file/.test(q.q) && /^Ask your team lead to remove it, then attach the right proof/.test(q.correct) && q.whyNot.some(w => /a line is written only when a file is really removed/.test(w)) && /Remove no longer shows for you/.test(q.ex)) && !KSu["SUBMISSION-CMP-24"].qs.some(q => /you press Remove and read/.test(q.q)),
    "Submission user: a wrong proof can be removed by the person who attached it for 24 hours (then by a team lead, never once Posting closed the claim); the removal is a line in the Audit trail (Removed a claim file, the claim number, never the file's name); after the 24 hours no Remove shows and a team lead is asked (2.247.0)", KSu["SUBMISSION-CMP-24"].qs.length);
  t.check(/\*\*Downloads and removed files are noted \(2\.247\.0\)\.\*\* Every CSV or Excel file you or your people download \(the desk CSV, the Ledger board CSV, the Stack Excel, the audit Excel, a production file\) is a line in the Audit trail: who, when, the file's name, how many rows and the client/.test(L248["bra-ss-setup"])
    && /The lines read Downloaded a desk file, Downloaded a production file or Downloaded a file/.test(L248["bra-ss-setup"]) && /Nothing of what is in a file is kept, and no download waits for it\. Print \/ PDF is not noted/.test(L248["bra-ss-setup"])
    && /The Audit trail is for admins and the Vice President: if you must know who downloaded or removed something, ask the admin/.test(L248["bra-ss-setup"]) && /Open the Audit trail \(admins and the Vice President\)/.test(L248["bra-ss-setup"])
    && KSu["SUBSUP-SET-57"].track === "subsup" && KSu["SUBSUP-SET-57"].l.join() === "bra-ss-setup" && fullSu(KSu["SUBSUP-SET-57"]) && KSu["SUBSUP-SET-57"].qs.every(q => q.l === "bra-ss-setup" && q.s === "Team and client setup")
    && KSu["SUBSUP-SET-57"].qs.some(q => /^Ask the admin: each download is a line in the Audit trail \(Downloaded a production file, with who, when, rows and client\), and only the admin and the Vice President can open it/.test(q.correct) && q.whyNot.some(w => /A team lead is refused: the Audit trail is for admins and the Vice President/.test(w))),
    "Submission supervisor: desk, ledger, stack, audit and production file downloads are lines in the Audit trail (name, rows, client; never the contents; no download waits); a Submission lead cannot open it and asks the admin (2.247.0)", KSu["SUBSUP-SET-57"].qs.length);
  t.check(/Taking a file off a claim is a line too: Removed a claim file, with the claim number, never the file's name/.test(L248["bra-ss-setup"]) && /The person who attached a file can remove it for 24 hours; a team lead of the client can after that, but nobody once Posting has closed the claim/.test(L248["bra-ss-setup"])
    && /every removed claim file is noted in the Audit trail; only the admin and the VP read it/.test(L248["bra-ss-setup"])
    && KSu["SUBSUP-SET-57"].qs.some(q => /^A line in the Audit trail: Removed a claim file, your name, the time, the client and the claim number; the file's name is not kept/.test(q.correct) && q.whyNot.some(w => /can hold a patient's name/.test(w)) && q.whyNot.some(w => /unless Posting closed the claim/.test(w))),
    "Submission supervisor: a file a team lead takes off a claim is a line in the Audit trail (Removed a claim file, the claim number, never the file's name); a lead can remove it after the submitter's 24 hours, not once Posting closed the claim (2.247.0)");
  t.check(!/Received date/.test(ssAll + subAll) && !/days worked \(DOW\)|N days worked/.test(ssAll + subAll)
    && /Expected is the working days present in Shastra before today x each day's target/.test(L248["bra-ss-setup"]) && /Expected = days present in Shastra x each day's target/.test(KSu["SUBSUP-TGT-37"].canDo),
    "Submission supervisor: nothing else changed: the Received date box is on the AR lead's lists only (not taught here), and Submission's Expected still counts the days present in Shastra, not the DOW days (2.248.0 is for EV only)");
  t.check(!/onedrive/i.test(subAll + ssAll) && !/—/.test(sub248.map(id => L248[id]).join(" ") + rSu248.sub + rSu248.ss)
    && rSu248.steps.submission.every(n => n >= 2) && rSu248.steps.subsup.every(n => n >= 2),
    "the Submission user and Submission supervisor text has no em dash and never names the file product, and every step of both certificates still has 2 or more questions", rSu248.steps);
  /* 2.245.0 to 2.248.0 (page 2.291.0 to 2.295.0), EV user (brahmastra-ev.js and the verifier scenarios in brahmastra-evsup.js):
     Client and Date on top, DOW wise or Appointment date wise, More filters, Production as two tables, Present days and Days
     worked, the target on the days worked, what stays the whole month, Quality with a day or dates picked, downloads in the
     Audit trail. One test per changed fact. */
  const rEv248 = await page.evaluate(() => {
    const comp = id => BRAHMASTRA_COMPETENCIES.find(c => c.id === id) || {}, K = {};
    BRAHMASTRA_COMPETENCIES.filter(c => c.track === "ev").forEach(c => {
      K[c.id] = { crit: !!c.critical, l: c.l || [], canDo: c.canDo || "", qs: BRAHMASTRA_QUIZ.filter(q => q.comp === c.id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const qtxt = BRAHMASTRA_QUIZ.filter(q => q.c === "ev").map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" "), skills = BRAHMASTRA_COMPETENCIES.filter(k => k.track === "ev").map(k => k.canDo).join(" ");
    const n = {}; BRAHMASTRA_QUIZ.filter(q => q.c === "ev" && !q.scen).forEach(q => { n[q.s] = (n[q.s] || 0) + 1; });
    const ids = []; BRAHMASTRA_TRACKS.filter(c => c.id === "ev").forEach(c => c.modules.forEach(m => m.lessons.forEach(l => ids.push(l.id))));
    const pend = []; for (let i = 0; i < 400; i++) BRAHMASTRA_SCEN.make("ev", 6, i).forEach(q => { if (q.v === "pending" || /no Status and no DOW\. What are they/.test(q.q)) pend.push(q.correct + " | " + q.ex); });
    const gen = []; for (let i = 0; i < 400; i++) BRAHMASTRA_SCEN.make("ev", 6, i).forEach(q => gen.push([q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")));
    return { K, qtxt, skills, steps: BRAHMASTRA_STEPS.ev.map(s => n[s] || 0), ids, pend: [...new Set(pend)], gen: gen.join(" "), blurb: BRAHMASTRA_TRACKS.find(c => c.id === "ev").modules.map(m => m.blurb).join(" ") };
  });
  const KE = rEv248.K, LE = id => L248[id] || "", evAll = rEv248.ids.map(LE).join(" ") + " " + rEv248.qtxt + " " + rEv248.skills + " " + rEv248.blurb + " " + rEv248.gen;
  const fullE = k => k && k.qs.length >= (k.crit ? 2 : 1) && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex);
  const qE = (id, re) => ((KE[id] || { qs: [] }).qs.find(q => re.test(q.q)) || { q: "", correct: "", wrongs: [], whyNot: [], ex: "" });
  const ev248 = ["bra-ev-access", "bra-ev-start", "bra-ev-sheet", "bra-ev-folders", "bra-ev-count", "bra-ev-prod", "bra-ev-issues", "bra-ev-quality", "bra-ev-help"];
  t.check(rEv248.ids.length === 10 && ev248.every(id => r248.upd[id] >= "2026-12-29" && r248.up.lessons.includes(id) && verLine(r248.ver, r248.S[id])) && r248.upd["bra-ev-claims"] === "2026-12-31" && !r248.up.lessons.includes("bra-ev-claims")
    && /EV verifiers: the Eligibility Verification page now has only Client and Date on top/.test(r248.up.summary) && /Production is two tables/.test(r248.up.summary) && /average a day uses Days worked, not Present days/.test(r248.up.summary),
    "EV user: the nine lessons changed for 2.245.0 to 2.248.0 are dated 29 December 2026 or later and named in that day's Gurukul update; Claims sent to EV is not in it (it changed on 31 December)", ev248.map(id => r248.upd[id]));
  /* REMOVED from the EV page (page 2.291.0): the number cards, the charts, Insights, the Stack rank card, the month rows, '(sheet)', the pencil */
  t.check(!/Stack rank card|the \*\*Stack rank\*\*|Lead-only: Needs attention, Stack rank/.test(evAll) && !/[Ss]ix cards|every card|Sample card|Pending appointments\*\* card|Pending appointments card counts|The Production card says/.test(evAll)
    && !/\(sheet\)|last 3, 6 or 12 months|pick Last 3 months;|Appointment status by verifier|✎|form type pill|Short Form pill|A day, Target, Achieved, Audited/.test(evAll) && !/insights, weekly production and the insurance mix/.test(evAll)
    && qE("EV-PRD-37", /how many rows are still not counted/).wrongs.includes("The number cards on top of Production") && qE("EV-PRD-39", /this month with last month's/).wrongs.includes("Pick Last 3 months on the Production breakdown")
    && /Production has only two tables, Verifier performance and Production breakdown; the stack rank is in Reports/.test(qE("EV-SOD-09", /how your stack is going/).whyNot.join(" ")),
    "EV user: nothing teaches the removed cards, charts, Insights, Stack rank card, month rows, '(sheet)' days or the pencil on Production; they appear only as wrong answers (page 2.291.0)");
  t.check(/^Production: client and date, your row and your target/.test(LE("bra-ev-prod")) && /'Pick the client and the dates\. Everything on the page follows them\.'/.test(LE("bra-ev-prod")) && /\*\*Client and Date\.\*\* Only two filters are on show/.test(LE("bra-ev-prod"))
    && /\*\*Day wise\*\*, \*\*Week wise\*\* \(Monday to Sunday; this week ends today\), \*\*Month wise\*\* \(the page opens on it\) and \*\*From and to dates\*\* \(it opens on the last 7 days; one year at most, or the page says 'Pick at most one year\.'\)/.test(LE("bra-ev-prod"))
    && /The arrows ‹ and › go to the day, week or month before or after\. DOW wise you cannot pick a day after today/.test(LE("bra-ev-prod"))
    && KE["EV-PRD-55"].crit && KE["EV-PRD-55"].l.join() === "bra-ev-prod" && /Day wise, Week wise \(Monday to Sunday; this week ends today\), Month wise \(the page opens on it\) or From and to dates/.test(KE["EV-PRD-55"].canDo) && fullE(KE["EV-PRD-55"]) && KE["EV-PRD-55"].qs.length >= 3
    && KE["EV-PRD-55"].qs.every(q => q.l === "bra-ev-prod" && q.s === "Production and targets")
    && /^In the Date box pick Day wise: it starts on today/.test(qE("EV-PRD-55", /At 5 PM/).correct) && /^No: DOW wise this week ends today/.test(qE("EV-PRD-55", /Week wise on a Wednesday/).correct) && /^From and to dates, with the 24th and the 6th: the dates can cross two months \(one year at most\)/.test(qE("EV-PRD-55", /24th of last month/).correct)
    && /^The client in the Client box, and the Date box: Month wise, then the ‹ arrow to last month/.test(qE("EV-PRD-36", /two clients/).correct),
    "EV user: the Date box (Day wise, Week wise ending today, Month wise as the start choice, From and to dates on the last 7 days, one year at most, the arrows) is taught with a must-know skill and three work questions (page 2.291.0)", KE["EV-PRD-55"].qs.length);
  t.check(/\*\*DOW wise or Appointment date wise\.\*\* Two buttons next to the Date box, on Production and Data issues, not on Quality/.test(LE("bra-ev-prod")) && /\*\*Appointment date wise\*\* shows the same counted rows by the date of the appointment, and dates after today can be picked/.test(LE("bra-ev-prod"))
    && /Then Verifier performance shows only User, Production, Days worked and Worked on \(DOW\), and says: 'Time, target, achieved and quality belong to a working day: pick DOW wise to see them\.'/.test(LE("bra-ev-prod"))
    && /never on the appointment date/.test(LE("bra-ev-sheet")) && /The \*\*Appointment date wise\*\* button on the EV page only shows the same counted rows by the date of the appointment; your production, target and achieved still count on the DOW/.test(LE("bra-ev-sheet"))
    && /Appointment date wise on the EV page is only another way to look at the same rows/.test(KE["EV-APT-19"].canDo)
    && KE["EV-PRD-56"].crit && fullE(KE["EV-PRD-56"]) && /Quality has no such choice/.test(KE["EV-PRD-56"].canDo)
    && /^Appointment date wise is picked: time, target, achieved and quality belong to a working day, so press DOW wise to see them/.test(qE("EV-PRD-56", /Target and Achieved are gone/).correct)
    && /^Press Appointment date wise and pick that week in the Date box \(dates after today can be picked\)/.test(qE("EV-PRD-56", /In November you verified 40/).correct) && /still pending on those dates/.test(qE("EV-PRD-56", /In November you verified 40/).correct),
    "EV user: DOW wise (the start choice) and Appointment date wise (same counted rows by appointment date, dates after today, only four columns on Verifier performance, not on Quality) are taught with a must-know skill and two questions; work still counts on the DOW (page 2.292.0)");
  t.check(/\*\*More filters\.\*\* The link More filters \(it turns to Fewer filters\) opens Every location, Every team, Everyone \(one verifier\), Every insurance, Every status and a button for each form type with its count/.test(LE("bra-ev-prod"))
    && /\*\*Clear the filters\*\* takes them off\. Changing the client clears them too/.test(LE("bra-ev-prod")) && /Client and Date, and More filters \(location, team, verifier, insurance, status, form type\) with Clear the filters/.test(KE["EV-PRD-36"].canDo)
    && KE["EV-PRD-36"].qs.length >= 4 && fullE(KE["EV-PRD-36"]) && /^Under More filters you pressed Short Form/.test(qE("EV-PRD-36", /Short Form/).q) && /^More filters, then Everyone › your name/.test(qE("EV-PRD-36", /only your own work/).correct)
    && /^Date: Week wise; More filters: Every insurance › that insurance and Everyone › your name; then Data issues › Counted rows/.test(qE("EV-PRD-36", /A payer changed its portal/).correct) && /A blank status reads 'No status'/.test(qE("EV-PRD-36", /A payer changed its portal/).ex),
    "EV user: location, team, verifier, the new insurance and status filters and the form type buttons are under More filters (Fewer filters, Clear the filters), and they narrow the counted rows too (page 2.291.0)");
  t.check(/Production shows two tables for the client and the dates picked on top: Verifier performance and the Production breakdown/.test(LE("bra-ev-prod"))
    && /One row a person and a Total row: User \(with the employee ID; 'not in Shastra' when Shastra does not know the ID\), Days worked, Time on floor, Break, Idle time, Production, Target, Achieved, Quality score and Quality \(\*\*Done\*\* with the number of audits, or \*\*Not done\*\*\)/.test(LE("bra-ev-prod"))
    && /Time, target and achieved are only for the days with work on the sheets\. \*\*⬇ Excel\*\* saves it/.test(LE("bra-ev-prod")) && /Know Production is two tables for the client and dates picked, Verifier performance and Production breakdown, each with ⬇ Excel/.test(KE["EV-PRD-37"].canDo)
    && /User with your employee ID, Days worked, Time on floor, Break, Idle time, Production, Target \(your daily target times the days worked\), Achieved, Quality score and Quality \(Done with the audits, or Not done\), with a Total row/.test(KE["EV-PRD-38"].canDo)
    && fullE(KE["EV-PRD-37"]) && fullE(KE["EV-PRD-38"]) && /^Production with Month wise: the Total row of Production breakdown is the counted work, and the line on top says 'Not counted: N pending, N rows to fix'; See Data issues opens them/.test(qE("EV-PRD-37", /still not counted/).correct)
    && /^Date: Week wise with ‹ for last week, then ⬇ Excel on Verifier performance or on Production breakdown/.test(qE("EV-PRD-37", /old Download button/).correct)
    && /Days worked 20, Production 420, Target 500, Achieved 84%/.test(qE("EV-PRD-38", /420/).q) && /^Target is 25 a day for your 20 days worked \(500\), and 420 is 84% of it \(red under 90%\)/.test(qE("EV-PRD-38", /420/).correct),
    "EV user: Production is two tables with ⬇ Excel; Verifier performance has User, Days worked, Time on floor, Break, Idle time, Production, Target, Achieved, Quality score, Quality and a Total row, taught and asked (page 2.291.0)");
  t.check(/One line a person for the dates picked, with a Total row: Location \(short, like BM 12\), a column for every form type \(a click on its title filters the page\), \*\*Present days\*\* \(from Shastra: every day you were in, a half day is 0\.5; a dash when Shastra has nothing for you yet\), \*\*Days worked\*\* \(the days with work on the EV sheets\)/.test(LE("bra-ev-prod"))
    && /The average a day is the total divided by \*\*Days worked\*\*, never by Present days: 51 done on 4 days worked is about 12\.8 a day/.test(LE("bra-ev-prod")) && /For another period change the Date box: there are no month rows/.test(LE("bra-ev-prod"))
    && /Present days \(from Shastra\), Days worked \(days with work on the sheets, a half day is 0\.5\)/.test(KE["EV-PRD-39"].canDo) && /the average a day is over Days worked, never Present days/.test(KE["EV-PRD-39"].canDo) && KE["EV-PRD-39"].qs.length >= 3 && fullE(KE["EV-PRD-39"])
    && /Present days 16\.5, Days worked 4, Total incl\. RV 51 and Avg \/ day incl\. RV 12\.8/.test(qE("EV-PRD-39", /16\.5/).q) && /^No: the average a day is the total divided by Days worked \(51 on 4 days\), never by Present days/.test(qE("EV-PRD-39", /16\.5/).correct)
    && Math.round(51 / 4 * 10) / 10 === 12.8 && Math.round(51 / 16.5 * 10) / 10 === 3.1 && qE("EV-PRD-39", /16\.5/).wrongs.some(w => /51 divided by 16\.5, about 3\.1/.test(w))
    && /^Shastra has no attendance for you on those dates yet, so Present days is empty, not 0/.test(qE("EV-PRD-39", /shows a dash/).correct) && /^Date box: Month wise, then the ‹ arrow/.test(qE("EV-PRD-39", /last month's/).correct),
    "EV user: the Production breakdown is one line a person for the dates picked (no month rows), with Present days from Shastra (a dash when empty) and Days worked; the average a day is over Days worked: 51 on 4 days is 12.8, not 3.1 (2.245.0, 2.246.0)", KE["EV-PRD-39"].qs.length);
  t.check(/\*\*Target\*\* on your row is your daily target times your Days worked \(a half day is half\): 25 a day on 4 days worked is 100/.test(LE("bra-ev-prod")) && /Rest the pointer on it to read 'N a day, N days' and the reason/.test(LE("bra-ev-prod"))
    && /A day in the office with no work on the EV sheets does not add to the target/.test(LE("bra-ev-prod")) && /\*\*Achieved\*\* is your Production against that Target \(green at 100%, amber from 90%, red under 90%\)/.test(LE("bra-ev-prod"))
    && /For EV, Productivity counts your work against your daily target for the days with work on the EV sheets \(the DOW days\), not the days present \(2\.248\.0\)/.test(LE("bra-ev-start"))
    && /Target is the daily target times your Days worked \(a half day is half\), and Achieved is your Production against it/.test(KE["EV-TGT-40"].canDo) && KE["EV-TGT-40"].qs.length >= 5 && fullE(KE["EV-TGT-40"])
    && /16 days/.test(qE("EV-TGT-40", /verified 90 in all/).q) && /^Target 100 \(25 x 4 days worked\) and Achieved 90%/.test(qE("EV-TGT-40", /verified 90 in all/).correct) && 25 * 4 === 100 && 90 / 100 === 0.9
    && qE("EV-TGT-40", /verified 90 in all/).wrongs.some(w => /Target 400 \(25 x 16 days present\)/.test(w)) && /^Half a day's target \(12\.5\): a half day in Shastra counts 0\.5 in Days worked/.test(qE("EV-TGT-40", /half day in Shastra you verified 15/).correct)
    && /'30 a day, 12 days' with a reason/.test(qE("EV-TGT-40", /30 a day/).q) && /25 x your 6 days worked = 150/.test(qE("EV-TGT-40", /new client/).ex),
    "EV user: the target counts on the days worked (DOW), not the days present: 25 a day on 4 days worked is 100, a half day is half, the reason is in the hover of Target, taught and asked (2.248.0)", KE["EV-TGT-40"].qs.length);
  t.check(/These are always for the whole month of the last day picked, whatever the dates\. With a day, a week or dates picked the page says: 'Not counted until put right in the sheet\. All of \(month\), whatever the dates picked\.'/.test(LE("bra-ev-issues"))
    && /\*\*Counted rows\*\* \(every counted production and QA row for the dates and filters picked, with a \*\*DOW\*\* column and an \*\*Appointment date\*\* column/.test(LE("bra-ev-issues")) && /An appointment date typed with the wrong year in the sheet makes the row go missing from Appointment date wise \(it still counts DOW wise\): pick DOW wise, find the row in Counted rows by its Appointment date column, and correct the year in the sheet/.test(LE("bra-ev-issues")) && !/under that wrong year/.test(LE("bra-ev-issues"))
    && /'Not counted: N pending, N rows to fix' with \*\*See Data issues\*\*; with a day, a week or dates picked it says 'Not counted \(whole month\)'/.test(LE("bra-ev-prod")) && /Production breakdown says 'Not counted: N pending' with \*\*See Data issues\*\*/.test(LE("bra-ev-count")) && /They are always for the whole month, whatever dates are picked/.test(LE("bra-ev-count"))
    && /Production breakdown says 'Not counted: N pending' with See Data issues/.test(KE["EV-CNT-35"].canDo) && /the DOW and Appointment date columns/.test(KE["EV-DIS-44"].canDo)
    && KE["EV-DIS-57"].l.join() === "bra-ev-issues,bra-ev-prod" && KE["EV-DIS-57"].qs.length >= 2 && fullE(KE["EV-DIS-57"]) && KE["EV-DIS-57"].qs.every(q => q.l === "bra-ev-issues" && q.s === "Data issues")
    && /^Rows to fix are always for the whole month, whatever the dates picked/.test(qE("EV-DIS-57", /Day wise for today/).correct) && /^No: counted rows follow the dates picked/.test(qE("EV-DIS-57", /Week wise picked/).correct)
    && /'Not counted: 40 pending, 6 rows to fix\.'/.test(qE("EV-CNT-35", /40 pending/).q) && /press See Data issues, open Pending appointments by date/.test(qE("EV-CNT-35", /40 pending/).correct)
    && rEv248.pend.length >= 1 && rEv248.pend.every(x => /Pending appointments by date on Data issues lists them/.test(x) && /Production breakdown says 'Not counted: N pending' with the link See Data issues/.test(x)),
    "EV user: rows to fix, pending appointments and Files are always the whole month of the last day picked; counted rows follow the dates and show DOW and Appointment date; the Not counted line with See Data issues replaces the count cards, in the lessons, skills, questions and the fresh pending scenario (page 2.291.0, 2.292.0)", rEv248.pend.slice(0, 2));
  t.check(/Quality shows the QA for the client and the dates picked/.test(LE("bra-ev-quality")) && /\*\*A day, a week or dates picked\.\*\* Work counts on its DOW and an audit on its audit date\. So nobody is shown in red: the cell says 'No audit dated on this day' \(or 'on these dates'\) in grey, and \*\*Needed at 5%\*\* and \*\*Still to audit\*\* are hidden/.test(LE("bra-ev-quality"))
    && /Quality has no DOW wise or Appointment date wise buttons: an audit has its own date/.test(LE("bra-ev-quality")) && /\*\*QA not done\.\*\* With Month wise picked, a verifier with production and no audit yet/.test(LE("bra-ev-quality")) && /never 0%/.test(LE("bra-ev-quality"))
    && /these two show with Month wise only/.test(KE["EV-QUA-46"].canDo) && /with a day or dates picked the grey 'No audit dated on this day' is not a fail either/.test(KE["EV-QUA-47"].canDo)
    && KE["EV-QUA-47"].qs.length >= 3 && fullE(KE["EV-QUA-46"]) && fullE(KE["EV-QUA-47"]) && KE["EV-QUA-47"].qs.filter(q => /QA not done/.test(q.q)).every(q => /^With Month wise picked/.test(q.q))
    && /^Neither: an audit counts on its audit date, so a day with no audit is not 'QA not done'; pick Month wise to see QA not done and the 5%/.test(qE("EV-QUA-47", /Day wise for yesterday/).correct)
    && /^With Month wise picked, on Quality your row says Production 300/.test(qE("EV-QUA-46", /Production 300/).q) && /the Audited card says '3% of the work · minimum 5%'/.test(qE("EV-QUA-46", /Audited card/).q) && qE("EV-QUA-46", /Audited card/).l === "bra-ev-quality",
    "EV user: on Quality with a day, a week or dates picked nobody is red ('No audit dated on this day' in grey) and Needed at 5% and Still to audit are hidden; QA not done and the 5% show with Month wise; Quality has no DOW wise or Appointment date wise buttons (page 2.291.0)");
  t.check(/Its \*\*Production breakdown\*\* has a column for every EV Status, then Total and Avg \/ day, in place of the form types and the RV totals/.test(LE("bra-ev-folders")) && /its Production breakdown has a column for each status with Total and Avg \/ day, in place of the form types/.test(KE["EV-PMS-29"].canDo)
    && /Production breakdown has a column for each status/.test(qE("EV-PMS-29", /no Patient column/).ex),
    "EV user: a PMS-upload client has a column for each status with Total and Avg / day inside the Production breakdown, not a table of its own (page 2.291.0)");
  t.check(/the \*\*Stack report\*\* \(Reports, People - Stack Rank, a team lead page; it is no longer on the EV page\)/.test(LE("bra-ev-access")) && /team leads and up, only when the dates picked are in this month/.test(LE("bra-ev-access")) && /Needs attention, the Stack report, All EV clients/.test(LE("bra-ev-help"))
    && /the red Needs attention line \(team leads, only when the dates picked are in this month\), the Stack report in Reports/.test(KE["EV-LDO-53"].canDo) && KE["EV-LDO-53"].qs.length >= 4 && fullE(KE["EV-LDO-53"])
    && /^Nothing is wrong: the Needs attention line is only for team leads \(and only when the dates picked are in this month\), and the Stack report is in Reports, a team lead page/.test(qE("EV-LDO-53", /reads the EV stack rank in Reports/).correct),
    "EV user: the stack rank is no longer on the EV page (it is the Stack report in Reports, a team lead page), and the red Needs attention line shows to team leads only while the dates picked are in this month (page 2.291.0)");
  t.check(/Every Excel or CSV file you download is noted in the Audit trail \(who, when, the file's name, how many rows and the client\), never what is in it; it does not block or slow you\. Only the admin and the Vice President read the Audit trail/.test(LE("bra-ev-prod"))
    && KE["EV-PRD-58"].l.join() === "bra-ev-prod" && fullE(KE["EV-PRD-58"]) && /^It downloads at once; a line with your name, the time, the file's name and the rows goes to the Audit trail, which the admin and the Vice President read; nothing of what is inside is kept/.test(qE("EV-PRD-58", /⬇ Excel on Production breakdown/).correct)
    && qE("EV-PRD-58", /⬇ Excel/).whyNot.some(w => /EV too/.test(w)),
    "EV user: every Excel or CSV download is a line in the Audit trail (who, when, name, rows, client; never the contents; nothing waits), read by the admin and the Vice President, taught where ⬇ Excel is and asked (2.247.0)");
  t.check(!/onedrive/i.test(evAll) && !/—/.test(evAll) && rEv248.steps.every(n => n >= 2) && Object.keys(KE).length === 60 && Object.values(KE).every(fullE),
    "the EV user text has no em dash and never names the file product; 60 skills, each with its questions (2+ for a must-know one), and every step of the certificate has 2 or more questions", rEv248.steps);
  /* 2.245.0 to 2.248.0 (page 2.291.0 to 2.295.0), EV supervisor and team lead (brahmastra-evsup.js and its fresh scenarios):
     Client and Date, DOW wise or Appointment date wise, More filters, Production as two tables, Present days and Days worked,
     Expected on the days worked (DOW), the stack only in Reports, what stays the whole month, Quality and the Audit dashboard
     with dates picked, Needs attention only for dates in this month, downloads recorded and the file sign-in ending at
     Sign out. One test per changed fact. */
  const rEs248 = await page.evaluate(() => {
    const K = {};
    BRAHMASTRA_COMPETENCIES.filter(c => c.track === "evsup").forEach(c => {
      K[c.id] = { crit: !!c.critical, l: c.l || [], canDo: c.canDo || "", qs: BRAHMASTRA_QUIZ.filter(q => q.comp === c.id && !q.scen).map(q => ({ q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex || "", l: q.l, s: q.s })) }; });
    const qtxt = BRAHMASTRA_QUIZ.filter(q => q.c === "evsup").map(q => [q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" ")).join(" "), skills = BRAHMASTRA_COMPETENCIES.filter(k => k.track === "evsup").map(k => k.canDo).join(" ");
    const n = {}; BRAHMASTRA_QUIZ.filter(q => q.c === "evsup" && !q.scen).forEach(q => { n[q.s] = (n[q.s] || 0) + 1; });
    const tr = BRAHMASTRA_TRACKS.find(c => c.id === "evsup"), ids = []; tr.modules.forEach(m => m.lessons.forEach(l => ids.push(l.id)));
    const gen = [], exp = [], dow = [];
    for (let i = 0; i < 400; i++) BRAHMASTRA_SCEN.make("evsup", 6, i).forEach(q => { gen.push([q.q, q.correct, q.ex].concat(q.wrongs, q.whyNot || []).join(" "));
      if (/What is her Expected/.test(q.q)) exp.push(q.q + " | " + q.correct + " | " + q.whyNot.join(" ") + " | " + q.ex);
      if (/In which month's production do they count/.test(q.q)) dow.push(q.q + " | " + q.ex); });
    return { K, qtxt, skills, steps: BRAHMASTRA_STEPS.evsup.map(s => n[s] || 0), ids, gen: gen.join(" "), exp, dow, blurb: tr.blurb, can: BRAHMASTRA_STEP_CAN.evsup["Stack, feedback and emails"] };
  });
  const KS = rEs248.K, LS8 = id => L248[id] || "", esLessons = rEs248.ids.map(LS8).join(" "), esAll = esLessons + " " + rEs248.qtxt + " " + rEs248.skills + " " + rEs248.blurb + " " + rEs248.gen;
  const fullS = k => k && k.qs.length >= (k.crit ? 2 : 1) && k.qs.every(q => q.wrongs.length === 3 && q.whyNot.length === 3 && !!q.ex);
  const qS = (id, re) => ((KS[id] || { qs: [] }).qs.find(q => re.test(q.q)) || { q: "", correct: "", wrongs: [], whyNot: [], ex: "" });
  const es248 = ["bra-evs-access", "bra-evs-morning", "bra-evs-count", "bra-evs-issues", "bra-evs-quality", "bra-evs-floor", "bra-evs-people"];
  t.check(rEs248.ids.length === 12 && es248.every(id => r248.upd[id] >= "2026-12-29" && r248.up.lessons.includes(id) && verLine(r248.ver, r248.S[id]))
    && ["bra-evs-claims", "bra-evs-emails", "bra-evs-pms"].every(id => r248.upd[id] === "2026-12-28") && ["bra-evs-claims", "bra-evs-emails", "bra-evs-setup", "bra-evs-folders", "bra-evs-pms"].every(id => !r248.up.lessons.includes(id))
    && /EV supervisors and team leads: your lessons now follow the same page/.test(r248.up.summary) && /the stack for EV people is only in Reports, People - Stack Rank/.test(r248.up.summary) && /Expected counts the days worked on the EV sheets, not the days present/.test(r248.up.summary)
    && /Every fact was checked against Brahmastra 2\.306\.0 \(page 2\.353\.0\) on 31 December 2026/.test(EVSSRC) && !/EvStackCard|dentalev\.stack|2\.244\.0 \(page 2\.290\.0\) on 28 December/.test(EVSSRC)
    && /StackAssocRow, StackPersonModal/.test(r248.S["bra-evs-people"]) && /evDowDays/.test(r248.S["bra-evs-people"]) && /EvWhen/.test(r248.S["bra-evs-count"]),
    "EV supervisor: the seven lessons changed for 2.245.0 to 2.248.0 are dated 29 December 2026 or later and named in that day's Gurukul update; the other five are not; the file names its sources at 2.306.0 and no longer the removed stack card", es248.map(id => r248.upd[id]));
  /* REMOVED from the EV page (page 2.291.0): the number cards, charts, Insights, the Stack rank card, the months box, '(sheet)' days */
  t.check(!/[Ss]ix cards|every card|Every card changed|Pending appointments card|Rows with data issues cards|Appointment status by verifier|\(sheet\)|3, 6 or 12 months|pick 3 months|Whole EV team|How it is worked out|not on the EV card|Production breakdown and Insights|Insights name who|A day, Target, Achieved, Audited|Download gives the Excel/.test(esAll)
    && !/Stack rank card|Last 3 months/.test(esLessons.replace(/The EV page has no Stack rank card any more/g, "") + " " + rEs248.skills)
    && /\*\*Two tables only\.\*\* Production is two tables for the client and the dates picked, each with \*\*⬇ Excel\*\*: Verifier performance, then Production breakdown\. There are no number cards, no graph, no Insights and no stack rank on this page any more: do not ask for them back/.test(LS8("bra-evs-count"))
    && qS("EVSUP-PRD-18", /1 July to 30 September/).wrongs.includes("Production breakdown: pick Last 3 months in its box") && qS("EVSUP-STK-36", /Stack rank card on the EV page/).wrongs.includes("Ask the admin to bring the card back"),
    "EV supervisor: nothing teaches the removed cards, charts, Insights, Stack rank card, months box or '(sheet)' days on Production; they appear only as wrong answers or as gone (page 2.291.0)");
  t.check(/\*\*Client and Date\.\*\* The page says: 'Pick the client and the dates\. Everything on the page follows them\.' Only these two filters are on show/.test(LS8("bra-evs-count"))
    && /\*\*More filters\.\*\* The link \*\*More filters\*\* \(it turns to Fewer filters\) opens the rest: Every location, Every team, Everyone \(one verifier\), \*\*Every insurance\*\*, \*\*Every status\*\* \(the appointment status\) and a pill for each form type with its count\. It stays open while one is on/.test(LS8("bra-evs-count"))
    && /\*\*Clear the filters\*\* takes them all off/.test(LS8("bra-evs-count")) && /Use the two filters on show, Client and Date/.test(KS["EVSUP-PRD-16"].canDo) && /More filters \(location, team, verifier, insurance, appointment status, form type pills\)/.test(KS["EVSUP-PRD-16"].canDo)
    && fullS(KS["EVSUP-PRD-16"]) && /^A form type picked changes both tables on the page; press Clear the filters/.test(qS("EVSUP-PRD-16", /Short Form pill/).correct) && qS("EVSUP-PRD-16", /one location/).wrongs.includes("Change the Date box")
    && /On show: Client and Date\. Under More filters: location, team, verifier, insurance, status and the form type pills/.test(qS("EVSUP-PRD-16", /one location/).ex)
    && /^Under More filters you picked the Recently Verified pill and one verifier\. Both tables changed/.test(qS("EVSUP-MRN-09", /Recently Verified pill/).q),
    "EV supervisor: only Client and Date are on show; location, team, verifier, the new insurance and status filters and the form type pills are under More filters, with Clear the filters, taught and asked (page 2.291.0)");
  t.check(/The \*\*Date\*\* box has \*\*Day wise\*\*, \*\*Week wise\*\* \(Monday to Sunday; this week ends today\), \*\*Month wise\*\* \(the page opens on it\) and \*\*From and to dates\*\* \(it opens on the last 7 days; at most one year, else the page says 'Pick at most one year\.'\)/.test(LS8("bra-evs-count"))
    && /The arrows ‹ and › go to the day, week or month before or after\. DOW wise, a day after today cannot be picked/.test(LS8("bra-evs-count"))
    && /\*\*DOW wise or Appointment date wise\.\*\* Two buttons next to the Date box, on Production, Data issues and Upload appointments \(not on Quality\)\. \*\*DOW wise\*\* is the start/.test(LS8("bra-evs-count"))
    && /\*\*Appointment date wise\*\* only shows the same counted rows by the date of the appointment, so work done on 22 December for January appointments shows under January\. Dates after today can be picked then/.test(LS8("bra-evs-count"))
    && /Verifier performance then shows only User, Production, Days worked and Worked on \(DOW\), and says: 'Time, target, achieved and quality belong to a working day: pick DOW wise to see them\.' Production breakdown then has no Present days and can say 'Still pending on these appointment dates: N\.'/.test(LS8("bra-evs-count"))
    && /never on the appointment date\*\*: targets, achieved and quality are always by DOW/.test(LS8("bra-evs-count")) && /Appointment date wise only shows the same counted rows by the appointment date/.test(KS["EVSUP-CNT-13"].canDo)
    && KS["EVSUP-PRD-59"].crit && KS["EVSUP-PRD-59"].l.join() === "bra-evs-count" && fullS(KS["EVSUP-PRD-59"]) && KS["EVSUP-PRD-59"].qs.length >= 3 && KS["EVSUP-PRD-59"].qs.every(q => q.l === "bra-evs-count" && q.s === "Sync and counting")
    && /^Pick Appointment date wise and set Date to next week/.test(qS("EVSUP-PRD-59", /next week's appointments/).correct) && /Still pending on these appointment dates: N\./.test(qS("EVSUP-PRD-59", /next week's appointments/).correct)
    && /^Pick DOW wise: time, target, achieved and quality belong to a working day/.test(qS("EVSUP-PRD-59", /asks for Achieved/).correct) && /^Set Date to Day wise \(it starts on today\)/.test(qS("EVSUP-PRD-59", /At 6 PM/).correct)
    && rEs248.dow.length >= 1 && rEs248.dow.every(x => /^With DOW wise picked, a verifier's rows/.test(x) && /Appointment date wise shows the same rows under [A-Z][a-z]+, but the target and achieved stay on the DOW/.test(x)),
    "EV supervisor: the Date box (Day wise, Week wise ending today, Month wise to start, From and to dates, one year at most) and DOW wise or Appointment date wise (same counted rows by appointment date, dates after today, four columns, not on Quality) are taught with a must-know skill, three work questions and the fresh DOW scenario (page 2.291.0, 2.292.0)", KS["EVSUP-PRD-59"].qs.length);
  t.check(/\*\*Verifier performance\.\*\* One row a person: \*\*User\*\* \(the employee ID under the name, and 'not in Shastra' under an ID Shastra does not know\), \*\*Days worked\*\*, \*\*Time on floor\*\*, \*\*Break\*\*, \*\*Idle time\*\*, \*\*Production\*\*, \*\*Target\*\*, \*\*Achieved\*\*, \*\*Quality score\*\* and \*\*Quality\*\* \(a green Done with the number of audits, or a grey Not done\), then a \*\*Total\*\* row/.test(LS8("bra-evs-count"))
    && /Time, target and achieved are only for the days with work on the sheets\. Target is the daily target for each day worked: 25 a day on 4 days worked is 100, and a half day in Shastra is half \(rest the pointer on Target to read 'N a day, N days'\)\. Quality counts the audits dated in the dates picked/.test(LS8("bra-evs-count"))
    && /Read Verifier performance \(DOW wise\): User with the employee ID, Days worked, Time on floor, Break, Idle time, Production, Target \(the daily target for each day worked\), Achieved, Quality score and Quality Done or Not done, with a Total row/.test(KS["EVSUP-PRD-17"].canDo)
    && fullS(KS["EVSUP-PRD-17"]) && /^The Shastra floor feed, only for the days with work on the sheets in the dates picked/.test(qS("EVSUP-PRD-17", /Time on floor, Break and Idle time come from/).correct)
    && /'Not counted: 48 pending, 6 rows to fix\.'/.test(qS("EVSUP-PRD-17", /48 pending/).q) && /^Press See Data issues: Pending appointments by date shows the sheets; chase the red dates first, and get the 6 rows fixed in the sheet/.test(qS("EVSUP-PRD-17", /48 pending/).correct)
    && /'Not counted \(whole month\)'/.test(qS("EVSUP-PRD-17", /48 pending/).ex),
    "EV supervisor: Verifier performance has User, Days worked, Time on floor, Break, Idle time, Production, Target, Achieved, Quality score, Quality and a Total row, for the days with work on the sheets; the Not counted line with See Data issues replaces the count cards (page 2.291.0)");
  t.check(/\*\*Production breakdown\.\*\* One line a person for the client and the dates picked on top, with a \*\*Total\*\* row\. No month rows: for another day, week or month change the Date box/.test(LS8("bra-evs-count"))
    && /\*\*Present days\*\* come from Shastra: every day in, with or without EV work \(a dash when Shastra has nothing\)\. \*\*Days worked\*\* are the days with work on the sheets \(a half day is 0\.5\)\. \*\*The average a day uses Days worked\*\*: 51 done on 4 days worked is about 12\.8 a day, not 3\.1 over 16\.5 days present/.test(LS8("bra-evs-count"))
    && /A client whose sheets have no form type \(NAEC\) gets a column for each status, with Total and Avg \/ day/.test(LS8("bra-evs-count")) && Math.round(51 / 4 * 10) / 10 === 12.8 && Math.round(51 / 16.5 * 10) / 10 === 3.1
    && /one line a person for the dates picked, with a Total/.test(KS["EVSUP-PRD-18"].canDo) && /the average a day is the total divided by Days worked, never Present days/.test(KS["EVSUP-PRD-18"].canDo) && fullS(KS["EVSUP-PRD-18"])
    && /^On the EV page set Date to From and to dates, 1 July to 30 September: Production breakdown shows one line a person for those dates; ⬇ Excel downloads it/.test(qS("EVSUP-PRD-18", /^It is December\..*1 July to 30 September/).correct) && /DOW wise no day after today can be picked/.test(qS("EVSUP-PRD-18", /1 July to 30 September/).ex)
    && /^No: a client whose sheets have no form type gets a column for each status, with Total and Avg \/ day/.test(qS("EVSUP-PRD-18", /NAEC's Production breakdown/).correct)
    && KS["EVSUP-PRD-60"].crit && fullS(KS["EVSUP-PRD-60"]) && /Tell Present days \(Shastra, every day in, a half day 0\.5\) from Days worked \(days with work on the EV sheets\); know Avg \/ day is the total divided by Days worked and Target is the daily target for each day worked/.test(KS["EVSUP-PRD-60"].canDo)
    && /^About 12\.8: the average a day uses Days worked/.test(qS("EVSUP-PRD-60", /Present days 16\.5, Days worked 4, Total incl\. RV 51/).correct) && qS("EVSUP-PRD-60", /16\.5/).wrongs.some(w => /About 3\.1: 51 over 16\.5 days present/.test(w))
    && /^Target is the daily target for each day worked: she has work on the sheets on 4 days \(the hover says '25 a day, 4 days'\)/.test(qS("EVSUP-PRD-60", /reads 100/).correct) && 25 * 4 === 100,
    "EV supervisor: the Production breakdown is one line a person for the dates picked (no month rows), with Present days from Shastra and Days worked; the average a day is over Days worked (51 on 4 days is 12.8, not 3.1) and Target is the daily target for each day worked; a client with no form type gets status columns (2.245.0, 2.246.0, 2.248.0)", KS["EVSUP-PRD-60"].qs.length);
  t.check(/Only for team leads and up, and only when the dates picked on top end in this month\. Pick last month, or a day or week in another month, and the line is not there: set Date back to this month/.test(LS8("bra-evs-morning")) && /leads only, dates in this month, whole client/.test(LS8("bra-evs-morning"))
    && /team leads and up, only when the dates picked are in this month, the whole client whatever the filters/.test(KS["EVSUP-MRN-09"].canDo) && KS["EVSUP-MRN-09"].qs.length >= 4 && fullS(KS["EVSUP-MRN-09"])
    && /only team leads and up see it, while the dates picked are in this month/.test(qS("EVSUP-MRN-09", /4 waiting on you/).correct)
    && /^Nothing is wrong: the line shows only while the dates picked end in this month; set Date back to this month to see it/.test(qS("EVSUP-MRN-09", /last week of last month/).correct),
    "EV supervisor: the red Needs attention line shows only while the dates picked are in this month; a day, week or dates in another month hide it, taught and asked (page 2.291.0, 2.292.0)");
  t.check(/\*\*Whole month, whatever the dates\.\*\* Rows to fix, Pending appointments and Files are always for the whole month of the last day picked\. With a day, week or dates picked the page says: 'Not counted until put right in the sheet\. All of \(month\), whatever the dates picked\.'/.test(LS8("bra-evs-issues"))
    && /\*\*Counted rows\*\* do follow the dates and the filters, and each production row shows two dates: \*\*DOW\*\* and \*\*Appointment date\*\*\. Appointment date wise finds work done up to 4 months before the appointment\. A row whose appointment date was typed with the wrong year in the sheet is missing from Appointment date wise \(it still counts DOW wise\): pick DOW wise, find it in Counted rows by its Appointment date column, and get the year corrected in the sheet/.test(LS8("bra-evs-issues")) && !/under that wrong year/.test(LS8("bra-evs-issues"))
    && /know Rows to fix, pending and Files are the whole month whatever the dates, and Counted rows follow the dates and show DOW and Appointment date/.test(KS["EVSUP-DIS-19"].canDo) && KS["EVSUP-DIS-19"].qs.length >= 6 && fullS(KS["EVSUP-DIS-19"])
    && /^Rows to fix, pending appointments and Files are always the whole month of the last day picked; only the counted rows follow the dates/.test(qS("EVSUP-DIS-19", /Day wise for today/).correct)
    && /^Pick DOW wise for December and open Counted rows: the Appointment date column shows the wrong year on the 15 rows; get the year corrected in the sheet, then Sync now/.test(qS("EVSUP-DIS-19", /shows only 25 of them/).correct) && qS("EVSUP-DIS-19", /shows only 25 of them/).wrongs.includes("Pick January 2026 in Appointment date wise: the 15 rows show there") && qS("EVSUP-DIS-19", /shows only 25 of them/).whyNot.some(w => /a row with a wrong year shows under no month/.test(w))
    && [qS("EVSUP-DIS-19", /Day wise for today/), qS("EVSUP-DIS-19", /shows only 25 of them/)].every(q => q.l === "bra-evs-issues" && q.s === "Data issues"),
    "EV supervisor: rows to fix, pending appointments and Files are always the whole month of the last day picked; counted rows follow the dates and show DOW and Appointment date; a wrong year takes the row out of Appointment date wise (worker.js evApptWhere: only work done from 4 months before to 2 months after), found DOW wise and corrected in the sheet, taught and asked (page 2.291.0, 2.292.0)");
  t.check(/Quality shows the QA for the client and the dates picked/.test(LS8("bra-evs-quality")) && /\*\*The table\.\*\* With \*\*Month wise\*\*: Production, Audited and sample %/.test(LS8("bra-evs-quality")) && /\*\*QA not done\.\*\* With Month wise picked, a verifier with production and no audit gets a red row/.test(LS8("bra-evs-quality"))
    && /\*\*Dates on Quality\.\*\* Work counts on its DOW and an audit on its \*\*audit date\*\*\. QA not done and the 5% belong to a whole month\. So with Day wise, Week wise or From and to dates nobody is red: the row says 'No audit dated on this day' \(or 'on these dates'\) in grey, the card reads \*\*No audit on the dates\*\*, and Needed at 5%, Still to audit and its card are hidden\. To plan the sample, set Date to \*\*Month wise\*\*\. Quality has no DOW wise or Appointment date wise choice/.test(LS8("bra-evs-quality"))
    && /^Read Quality with Month wise:/.test(KS["EVSUP-QUA-24"].canDo) && /with a day, week or dates picked nobody is red \(No audit dated on these dates\) and Needed at 5% and Still to audit are hidden/.test(KS["EVSUP-QUA-24"].canDo)
    && KS["EVSUP-QUA-24"].qs.length >= 4 && fullS(KS["EVSUP-QUA-24"]) && KS["EVSUP-QUA-24"].qs.filter(q => /red row 'QA not done'/.test(q.q)).every(q => /^With Month wise picked/.test(q.q))
    && /^With Month wise picked, click the Still to audit card/.test(qS("EVSUP-QUA-24", /still short of audits/).correct)
    && /^Set Date to Month wise: QA not done and the 5% still to audit are worked out on the whole month/.test(qS("EVSUP-QUA-24", /Week wise on Quality/).correct)
    && !/On Quality, PHC/.test(rEs248.gen) && /On Quality, with Month wise picked, PHC\d+ has \d+ verifications counted this month/.test(rEs248.gen) && /On Quality, with Month wise picked, PHC\d+ has \d+ verifications this month and a red row/.test(rEs248.gen),
    "EV supervisor: on Quality with a day, week or dates picked nobody is red ('No audit dated on these dates' in grey, the card No audit on the dates) and Needed at 5% and Still to audit are hidden; QA not done and the 5% sample are read with Month wise, in the lesson, skill, questions and the fresh scenarios (page 2.291.0)");
  t.check(/Its \*\*Dashboard\*\* shows every verifier with their production and QA across your EV clients, with filters for client, \*\*Dates\*\* \(Day wise, Week wise, Month wise, From and to dates\), \*\*team lead\*\*, show and search, and a CSV\. With Month wise \*\*QA not done\*\* is red; with a day, week or dates it reads \*\*No audit on the dates\*\* and no row is red/.test(LS8("bra-evs-quality"))
    && /the Dashboard: client, dates, team lead, show and search filters, QA not done in red on a whole month, CSV/.test(KS["EVSUP-QUA-58"].canDo) && KS["EVSUP-QUA-58"].qs.length >= 3 && fullS(KS["EVSUP-QUA-58"])
    && /^Audit › Dashboard with Month wise in its Dates box/.test(qS("EVSUP-QUA-58", /across all your EV clients/).correct) && /filters for client, dates, team lead, show and search/.test(qS("EVSUP-QUA-58", /across all your EV clients/).ex)
    && /^One day cannot say: an audit counts on its audit date; pick Month wise, where QA not done is red and worked out on the whole month/.test(qS("EVSUP-QUA-58", /Day wise for yesterday/).correct),
    "EV supervisor: Audit › Dashboard has a Dates box (Day wise, Week wise, Month wise, From and to dates); with dates picked the card reads No audit on the dates and no row is red, taught and asked (page 2.291.0)");
  t.check(/\*\*Expected\.\*\* For EV the target counts on the \*\*DOW days\*\*: the days the person has work on the EV sheets\. Expected is each such day's target added up; a day that is a half day in Shastra counts 0\.5\. So 25 a day on 4 DOW days is 100, whatever the days present\. A day in the office with no work on the EV sheets does not add to Expected and does not lower the score/.test(LS8("bra-evs-floor"))
    && /The Stack report, Manage › Team, the coaching card, Heads up and the EV page's Target count the same days\. A locked month does not change\. AR, Posting and Submission still use the days present/.test(LS8("bra-evs-floor"))
    && /The month column reads done of expected · \*\*N days worked\*\*: the days with work on the EV sheets before today, by DOW\. Other desks read N days present/.test(LS8("bra-evs-floor")) && !/half day counts 0\.5, a day on leave 0|days present x the day's target/.test(LS8("bra-evs-floor"))
    && /the daily target of each day with work on the EV sheets before today \(the DOW days; a half day in Shastra 0\.5\), not the days present; 25 a day on 4 DOW days is 100/.test(KS["EVSUP-TGT-32"].canDo) && KS["EVSUP-TGT-32"].qs.length >= 3 && fullS(KS["EVSUP-TGT-32"])
    && /^287\.5 \(11\.5 days worked x 25\)/.test(qS("EVSUP-TGT-32", /present 18 days in Shastra/).correct) && 11.5 * 25 === 287.5 && qS("EVSUP-TGT-32", /present 18 days in Shastra/).wrongs.join() === "450,300,275" && 18 * 25 === 450
    && /30 of 30 · 2 days worked/.test(qS("EVSUP-TGT-32", /Submission lead/).q) && /^No: for EV the month counts the target of the DOW days, the days with work on the EV sheets; other desks use days present/.test(qS("EVSUP-TGT-32", /Submission lead/).correct)
    && rEs248.exp.length >= 5 && rEs248.exp.every(x => /has work on the EV sheets on \d+ days; \d of them (was a half day|were half days) in Shastra\. She was also in the office \d more days? with no work on the EV sheets/.test(x) && / days worked x \d+\)/.test(x) && /not the days present/.test(x) && !/on leave/.test(x)),
    "EV supervisor: EV's Expected counts the days worked on the EV sheets (DOW; a half day in Shastra 0.5), not the days present: 25 a day on 4 DOW days is 100, 11.5 days x 25 is 287.5; Manage › Team says N days worked; taught, asked and in the fresh Expected scenario (2.248.0)", rEs248.exp.slice(0, 1));
  t.check(/\*\*The EV stack is in Reports\.\*\* Reports › People - Stack Rank/.test(LS8("bra-evs-people")) && /The EV page has no Stack rank card any more/.test(LS8("bra-evs-people"))
    && /\*\*Expected\*\* is the daily target for the \*\*days worked \(DOW\)\*\*: the hint says 'Counted from the EV sheets, against the daily target for the days worked \(DOW\)', and the person's line says 'expected is N a day for the N days worked \(DOW\)'\. The person's box still says N of M working days present, from Shastra \(Total Present Day in the Stack Excel\)/.test(LS8("bra-evs-people")) && !/Present days column/.test(LS8("bra-evs-people"))
    && /no audit is an empty quality and scores 0/.test(LS8("bra-evs-people")) && /EV stack: Reports › People - Stack Rank only, out of 40: Achieved from sheets, Expected = targets x days worked \(DOW\)/.test(LS8("bra-evs-people"))
    && /^Read the EV people on Reports › People - Stack Rank \(out of 40; the EV page has no stack rank any more\)/.test(KS["EVSUP-STK-36"].canDo) && /Expected the daily target for the days worked \(DOW\)/.test(KS["EVSUP-STK-36"].canDo)
    && /is ranked on the stack in Reports/.test(KS["EVSUP-STK-37"].canDo) && fullS(KS["EVSUP-STK-36"]) && fullS(KS["EVSUP-STK-37"]) && KS["EVSUP-STK-36"].qs.length >= 4
    && /^Reports › People - Stack Rank: the EV stack is only there now, and PKT is typed in the yellow cell/.test(qS("EVSUP-STK-36", /Stack rank card on the EV page/).correct)
    && /^Expected is the daily target for the days she has work on the EV sheets \(DOW\)/.test(qS("EVSUP-STK-36", /lower than her colleague's/).correct) && qS("EVSUP-STK-36", /lower than her colleague's/).wrongs.includes("Her days present in Shastra were fewer")
    && /Expected: the daily target for the days worked \(DOW\)/.test(qS("EVSUP-STK-36", /Where does the EV stack's Quality come from/).ex)
    && /^On the one AR & EV stack in Reports › People - Stack Rank, with a tag that says AR or EV/.test(qS("EVSUP-STK-37", /works both AR and EV/).correct)
    && /the stack in Reports, Heads up, feedback and the day summary/.test(rEs248.blurb) && rEs248.can === "use the Reports stack, Heads up, feedback, emails",
    "EV supervisor: the EV stack is only in Reports › People - Stack Rank (no card on the EV page); Expected is the daily target for the days worked (DOW) and the person's box still shows Shastra's days present; only PKT is typed there; taught and asked (page 2.291.0, 2.248.0)", KS["EVSUP-STK-36"].qs.length);
  t.check(/For EV the week's target is the target of the days worked on the EV sheets \(DOW\), so a day in the office with no EV work does not make a low week/.test(LS8("bra-evs-people")) && /On an EV person's coaching card, Done · 30 days reads 'X% of target · N days worked'/.test(LS8("bra-evs-people"))
    && /for EV the target of the days worked on the EV sheets/.test(KS["EVSUP-HUF-38"].canDo) && KS["EVSUP-HUF-38"].qs.length >= 4 && fullS(KS["EVSUP-HUF-38"])
    && /^No: for EV the week's target is the target of the days worked on the EV sheets \(2 x 25 = 50\), and 52 is over 95% of it/.test(qS("EVSUP-HUF-38", /3 days in training/).correct) && 52 / (2 * 25) >= 0.95 && Math.round(52 / 125 * 100) === 42
    && qS("EVSUP-HUF-38", /3 days in training/).wrongs.some(w => /52 against 125 for the 5 days present is 42%/.test(w)),
    "EV supervisor: Heads up and the coaching card count the days worked on the EV sheets for EV (52 on 2 days at 25 is not a low week; the card says N days worked), taught and asked (2.248.0)");
  t.check(/\*\*Shared computer\.\*\* The file sign-in for the cloud folder ends when you press \*\*Sign out\*\*, at the automatic sign-out after 30 minutes without use, and when the server ends your session\. The next person at that computer does the file sign-in with their own account and cannot open your files\. Closing the tab without Sign out does not end it, so always press Sign out/.test(LS8("bra-evs-access"))
    && /\*\*Excel\.\*\* Each table has ⬇ Excel; the file is named for the dates picked \(it ends 'by appointment date' in that view\)\. Every CSV or Excel file you download in Brahmastra is recorded for the admin and the VP: who, when, the file's name, how many rows and the client, never what is inside\. It does not block or slow the download/.test(LS8("bra-evs-count"))
    && KS["EVSUP-ACC-61"].l.join() === "bra-evs-access,bra-evs-count" && KS["EVSUP-ACC-61"].qs.length >= 2 && fullS(KS["EVSUP-ACC-61"]) && /Sign out also ends the file sign-in for the cloud folder: press Sign out on a shared computer/.test(KS["EVSUP-ACC-61"].canDo)
    && /^Press Sign out: it also ends the file sign-in, so she must do the file sign-in with her own account/.test(qS("EVSUP-ACC-61", /shared computer/).correct) && qS("EVSUP-ACC-61", /shared computer/).whyNot.some(w => /Closing the tab without Sign out does not forget the file sign-in/.test(w))
    && /^A line for the admin and the VP: your name, the time, the file's name, how many rows and the client, never what is in the file; the download does not wait/.test(qS("EVSUP-ACC-61", /⬇ Excel on Production breakdown/).correct),
    "EV supervisor: Sign out (and the 30-minute and server sign-out, not a closed tab) ends the file sign-in on a shared computer, and every CSV or Excel download is recorded for the admin and the VP (name, rows, client; never the contents), taught and asked (2.247.0)");
  t.check(!/onedrive/i.test(esAll) && !/—/.test(esAll) && rEs248.steps.every(n => n >= 2) && Object.keys(KS).length === 63 && Object.values(KS).every(fullS),
    "the EV supervisor text has no em dash and never names the file product; 63 skills, each with its questions (2+ for a must-know one), and every step of the certificate has 2 or more questions", rEs248.steps);
  /* ── 1a. skills: passing the AR user certificate means using Brahmastra in full. Every skill in
     BRAHMASTRA_COMPETENCIES is taught (its lessons exist in its track) and asked; a must-know skill has 2+ questions ── */
  const cp = await page.evaluate(() => {
    const out = { bad: [] }, C = typeof BRAHMASTRA_COMPETENCIES !== "undefined" ? BRAHMASTRA_COMPETENCIES : null;
    if (!C) return { none: true };
    const les = {}; BRAHMASTRA_TRACKS.forEach(t => t.modules.forEach(m => m.lessons.forEach(l => { les[l.id] = t.id; })));
    const fixed = BRAHMASTRA_QUIZ.concat(BRAHMASTRA_SCEN.next.filter(n => !BRAHMASTRA_QUIZ.some(q => q.q === n.q)), BRAHMASTRA_SCEN.eob || []);
    const ids = new Set(), steps = BRAHMASTRA_STEPS;
    out.n = C.length; out.critical = C.filter(c => c.critical).length; out.tracks = [...new Set(C.map(c => c.track))];
    C.forEach(c => {
      if (!/^[A-Z]+-[A-Z]{2,3}-\d{2}$/.test(c.id) || !c.id.startsWith(c.track.toUpperCase() + "-") || ids.has(c.id)) out.bad.push(c.id + ": id must be unique, like AR-SAV-01 or SUP-MF-01"); ids.add(c.id);
      if (!steps[c.track] || !String(c.canDo || "").trim() || !String(c.area || "").trim() || typeof c.critical !== "boolean") out.bad.push(c.id + ": track, area, canDo and critical");
      if (!c.l || !c.l.length || c.l.some(l => les[l] !== c.track)) out.bad.push(c.id + ": every skill is taught in a lesson of its own track " + JSON.stringify(c.l));
      const n = fixed.filter(q => q.comp === c.id).length;
      if (n < 1) out.bad.push(c.id + ": no question");
      if (c.critical && n < 2) out.bad.push(c.id + ": a must-know skill needs at least 2 questions, has " + n);
    });
    /* every AR question names a known skill of its own track, the generated claim scenarios too */
    const tracked = new Set(C.map(c => c.track));
    fixed.filter(q => tracked.has(q.c)).forEach(q => { if (!ids.has(q.comp) || !q.comp.startsWith(q.c.toUpperCase() + "-")) out.bad.push("question has no skill of its track: " + String(q.q).slice(0, 60)); });
    for (let i = 0; i < 30; i++) BRAHMASTRA_SCEN.make("ar", 9).forEach(q => { if (!ids.has(q.comp)) out.bad.push("generated " + q.scen + " has no skill"); });
    for (let i = 0; i < 30; i++) BRAHMASTRA_SCEN.make("sup", 7).forEach(q => { if (!ids.has(q.comp) || !q.comp.startsWith("SUP-")) out.bad.push("generated supervisor " + q.scen + " has no supervisor skill"); });
    for (const tr of ["posting", "postsup"]) for (let i = 0; i < 30; i++) BRAHMASTRA_SCEN.make(tr, 6).forEach(q => { if (!ids.has(q.comp) || !q.comp.startsWith(tr.toUpperCase() + "-")) out.bad.push("generated " + tr + " EOB scenario has no skill of its track"); });
    /* the supervisor certificate: every critical skill is taught in a lesson and has 2+ questions, every skill 1+ (checked above for
       both tracks); its tests of 30 work the same way as the AR user's */
    const S = C.filter(c => c.track === "sup"); out.sup = { n: S.length, critical: S.filter(c => c.critical).length, areas: [...new Set(S.map(c => c.area))], stepsAll: steps.sup.every(st => S.some(c => c.area === st)) };
    out.sup.weak = S.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id);
    const supT = braLive().find(c => c.id === "sup"); out.supRuns = [];
    /* dup: a hand-written question that asks a skill already asked, by another hand-written question or by a fresh claim
       scenario of the same paper (two fresh scenarios may share a skill: they are made from the SAAG matrix, not picked) */
    const dupOf = (qs, cs) => { const fc = new Set(qs.filter(q => q.gen).map(q => q.comp)); return cs.length - new Set(cs).size + cs.filter(c => fc.has(c)).length; };
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(supT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.supRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("SUP-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length }); }
    /* a 30-question test asks must-know skills first and no skill twice when it can help it; the result lists missed skills */
    const arT = braLive().find(c => c.id === "ar"); out.runs = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(arT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.runs.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp)), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length }); }
    /* the Posting user certificate works the same way: every poster skill taught and asked, tests of 30, must-know first */
    const P = C.filter(c => c.track === "posting"); out.post = { n: P.length, critical: P.filter(c => c.critical).length, weak: P.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const postT = braLive().find(c => c.id === "posting"); out.postRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(postT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.postRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("POSTING-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    /* the Posting supervisor and team lead certificate: the same rules for the posting lead's skills (POSTSUP-...) */
    const PS = C.filter(c => c.track === "postsup"); out.psup = { n: PS.length, critical: PS.filter(c => c.critical).length, weak: PS.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const psT = braLive().find(c => c.id === "postsup"); out.psRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(psT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.psRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("POSTSUP-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    /* the Submission user certificate: every submitter skill taught and asked, tests of 30 with 6 fresh claim scenarios, must-know first */
    const SU = C.filter(c => c.track === "submission"); out.sub = { n: SU.length, critical: SU.filter(c => c.critical).length, weak: SU.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const subT = braLive().find(c => c.id === "submission"); out.subRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(subT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.subRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("SUBMISSION-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    /* the Submission supervisor certificate: every Submission lead skill taught and asked, tests of 30 with 6 fresh claim scenarios, must-know first */
    const SS = C.filter(c => c.track === "subsup"); out.ssup = { n: SS.length, critical: SS.filter(c => c.critical).length, weak: SS.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const ssT = braLive().find(c => c.id === "subsup"); out.ssRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(ssT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.ssRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("SUBSUP-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    /* the EV user certificate: every verifier skill taught and asked, tests of 30 with 6 fresh EV scenarios, must-know first */
    const EV = C.filter(c => c.track === "ev"); out.ev = { n: EV.length, critical: EV.filter(c => c.critical).length, weak: EV.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const evT = braLive().find(c => c.id === "ev"); out.evRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(evT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.evRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("EV-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    /* the EV supervisor certificate: every EV lead skill taught and asked, tests of 30 with 6 fresh EV scenarios, must-know first */
    const ES = C.filter(c => c.track === "evsup"); out.evsup = { n: ES.length, critical: ES.filter(c => c.critical).length, weak: ES.filter(c => fixed.filter(q => q.comp === c.id).length < (c.critical ? 2 : 1) || !c.l.length).map(c => c.id) };
    const esT = braLive().find(c => c.id === "evsup"); out.esRuns = [];
    for (let i = 0; i < 100; i++) { const qs = buildBraCert(esT), own = qs.filter(q => !q.gen), cs = own.map(q => q.comp).filter(Boolean);
      out.esRuns.push({ n: qs.length, comp: qs.every(q => ids.has(q.comp) && q.comp.startsWith("EVSUP-")), dup: dupOf(qs, cs), must: own.filter(q => BRAHMASTRA_MUST(q)).length, own: own.length, gen: qs.filter(q => q.gen).length }); }
    const one = buildBraCert(arT), picks = one.map((q, i) => ({ q: q, pick: i < 3 ? "a wrong answer" : q.correct }));
    out.missed = BRAHMASTRA_SKILLS_MISSED(picks).map(c => c.id); out.html = braStepsHTML(picks);
    out.allRight = BRAHMASTRA_SKILLS_HTML(one.map(q => ({ q: q, pick: q.correct })));
    out.text = JSON.stringify(C);
    return out;
  });
  t.check(!cp.none, "brahmastra.js lists the skills of a certified user (BRAHMASTRA_COMPETENCIES)");
  t.check(!cp.none && cp.tracks.includes("ar") && cp.n >= 70 && cp.critical >= 30, "the AR user skills cover the whole biller day (70+ skills, 30+ must-know)", { n: cp.n, critical: cp.critical });
  t.check(!cp.none && !cp.bad.length, "every skill is taught in a lesson of its track and has a question; every must-know skill has at least 2; every AR question names its skill", (cp.bad || []).slice(0, 10));
  t.check(!cp.none && cp.runs.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own)), "each AR test of 30 names a skill on every question, asks no skill twice (a fresh claim scenario counts) and asks must-know skills first", (cp.runs || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.missed.length >= 1 && /Skills to practise in Brahmastra/.test(cp.html) && cp.allRight === "", "the result lists the skills behind the missed questions (none when all are right)", { missed: cp.missed });
  t.check(!cp.none && !/—/.test(cp.text) && !/@|https?:|www\./.test(cp.text), "the skill list has no em dash, email or web address");
  t.check(!cp.none && cp.tracks.includes("sup") && cp.sup.n >= 90 && cp.sup.critical >= 50 && cp.sup.stepsAll && !cp.sup.weak.length, "the supervisor skills cover the whole team lead, account leader and AR backup day (90+ skills, 50+ must-know, every step); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.sup);
  t.check(!cp.none && cp.supRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own)), "each supervisor test of 30 names a supervisor skill on every question, asks no skill twice (a fresh claim scenario counts) and asks must-know skills first", (cp.supRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.post && cp.post.n >= 60 && cp.post.critical >= 40 && !cp.post.weak.length, "the Posting user skills cover the poster's whole day (60+ skills, 40+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.post);
  t.check(!cp.none && cp.postRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each Posting user test of 30 names a poster skill on every question, asks no skill twice and asks must-know skills first, with 6 fresh EOB scenarios (no SAAG: posters do not pick SAAG)", (cp.postRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.psup && cp.psup.n >= 40 && cp.psup.critical >= 25 && !cp.psup.weak.length, "the Posting supervisor skills cover the posting lead's whole day (40+ skills, 25+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.psup);
  t.check(!cp.none && cp.psRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each Posting supervisor test of 30 names a posting lead skill on every question, asks no skill twice and asks must-know skills first, with 6 fresh EOB scenarios (no SAAG)", (cp.psRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.sub && cp.sub.n >= 60 && cp.sub.critical >= 35 && !cp.sub.weak.length, "the Submission user skills cover the submitter's whole day (60+ skills, 35+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.sub);
  t.check(!cp.none && cp.subRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each Submission user test of 30 names a submitter skill on every question, asks no skill twice (a fresh claim scenario counts) and asks must-know skills first, with 6 fresh claim scenarios (no SAAG: submitters do not pick SAAG)", (cp.subRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.ssup && cp.ssup.n >= 45 && cp.ssup.critical >= 30 && !cp.ssup.weak.length, "the Submission supervisor skills cover the Submission lead's whole day (45+ skills, 30+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.ssup);
  t.check(!cp.none && cp.ssRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each Submission supervisor test of 30 names a Submission lead skill on every question, asks no skill twice (a fresh claim scenario counts) and asks must-know skills first, with 6 fresh claim scenarios (no SAAG)", (cp.ssRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10)).slice(0, 3));
  t.check(!cp.none && cp.ev && cp.ev.n >= 50 && cp.ev.critical >= 25 && !cp.ev.weak.length, "the EV user skills cover the verifier's whole day (50+ skills, 25+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.ev);
  t.check(!cp.none && cp.evRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each EV user test of 30 names a verifier skill on every question, asks no skill twice (a fresh EV scenario counts) and asks must-know skills first, with 6 fresh EV scenarios", (cp.evRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10 && r.gen === 6)).slice(0, 3));
  t.check(!cp.none && cp.evsup && cp.evsup.n >= 50 && cp.evsup.critical >= 30 && !cp.evsup.weak.length, "the EV supervisor skills cover the EV lead's whole day (50+ skills, 30+ must-know); every must-know skill has a lesson and 2+ questions, every skill 1+", cp.evsup);
  t.check(!cp.none && cp.esRuns.every(r => r.n === 30 && r.comp && r.dup === 0 && r.must >= Math.min(10, r.own) && r.gen === 6), "each EV supervisor test of 30 names an EV lead skill on every question, asks no skill twice (a fresh EV scenario counts) and asks must-know skills first, with 6 fresh EV scenarios", (cp.esRuns || []).filter(r => !(r.n === 30 && r.comp && r.dup === 0 && r.must >= 10 && r.gen === 6)).slice(0, 3));
  /* facts the skill review found: billers have no Email section in Settings; nobody deletes their own account; DOW is not a My day filter */
  t.check(!/Monday digest off or on/.test(r["L_bra-biller-role"]) && /Billers have no Email section/.test(r["L_bra-biller-role"]) && !/state and DOW/.test(r["L_bra-myday"]) && /Continue my open claim/.test(r["L_bra-myday"]) && /call start and end time/.test(r["L_bra-entry"]) && /TFL or AFL deadline/.test(r["L_bra-priority"]), "lessons match the app: no digest switch for billers, the real My day filters, Continue my open claim, call times, and TFL / AFL deadline points");

  /* ── 1b. claim scenarios from the SAAG matrix (brahmastra-saag.js) ── */
  const SAAGSRC = fs.readFileSync(path.join(ROOT, "brahmastra-saag.js"), "utf8");
  t.check(/lib\/saag\.js/.test(SAAGSRC.slice(0, 1500)) && /Brahmastra 2\.\d+\.\d+/.test(SAAGSRC.slice(0, 1500)) && /HOW TO REFRESH/.test(SAAGSRC.slice(0, 1500)) && !/—/.test(SAAGSRC) && !/https?:\/\/|www\.|@[a-z0-9-]+\./i.test(SAAGSRC),
    "brahmastra-saag.js starts with the Brahmastra version it came from and how to refresh it, and has no em dash, web or email address");
  t.check(/"\.\/brahmastra-saag\.js"/.test(sw) && /<script src="brahmastra-saag\.js"><\/script>\s*<script src="brahmastra\.js"><\/script>/.test(html), "the SAAG matrix is cached for offline use and loaded just before brahmastra.js");
  const sc = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, M = BRAHMASTRA_SAAG, out = { bad: [], kinds: {}, amounts: [], ready: S.ready };
    const rowOk = (s, u, a) => { const si = M.statuses.indexOf(s), ui = M.subStatuses.indexOf(u), ai = M.actions.indexOf(a); return M.rows.some(r => r[0] === si && r[1] === ui && (a == null || r[2] === ai)) || (M.add || []).some(x => x[0] === s && x[1] === u && rowOk(s, x[2], a)); };
    out.rows = M.rows.length; out.counts = [M.statuses.length, M.subStatuses.length, M.actions.length, M.effective.length];
    out.pairs = new Set(S.stories.map(x => x.s + "|" + x.u)).size;
    S.stories.forEach(x => { if (!rowOk(x.s, x.u)) out.bad.push("story pair " + x.s + " › " + x.u); if (x.act && !rowOk(x.s, x.u, x.act)) out.bad.push("story action " + x.act); x.near.forEach(p => { if (!rowOk(p[0], p[1])) out.bad.push("near pair " + p.join(" › ")); }); });
    const all = [], steps = BRAHMASTRA_STEPS;
    for (const tr of ["ar", "sup"]) for (let i = 0; i < 150; i++) S.make(tr, 8).forEach(q => all.push(q));
    all.forEach(q => {
      const id = q.scen + ": " + q.q.slice(0, 70); out.kinds[q.c + " " + q.scen] = (out.kinds[q.c + " " + q.scen] || 0) + 1;
      const opts = [q.correct].concat(q.wrongs);
      if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size !== 4 || q.whyNot.length !== 3 || q.whyNot.some(w => !w)) out.bad.push(id + ": 4 options, a why-not for each wrong one");
      if (!q.ex || !q.l || q.l !== "bra-scen-" + q.c || !(steps[q.c] || []).includes(q.s)) out.bad.push(id + ": explanation, lesson link and work-day step");
      if (/—|undefined|NaN|\$-/.test(JSON.stringify(q))) out.bad.push(id + ": em dash or broken text");
      if (q.saag && !rowOk(q.saag[0], q.saag[1], q.saag[2])) out.bad.push(id + ": right SAAG is not a matrix row");
      if (q.scen === "pair") { if (q.correct !== q.saag[0] + " › " + q.saag[1]) out.bad.push(id + ": right pair"); q.wrongs.forEach(w => { const p = w.split(" › "); if (!rowOk(p[0], p[1]) || w === q.correct) out.bad.push(id + ": wrong pair " + w + " is not a real other pair"); }); }
      if (q.scen === "act") { if (q.correct !== q.saag[2]) out.bad.push(id + ": right action"); q.wrongs.forEach((w, j) => { if (w === q.correct || (!rowOk(q.saag[0], q.saag[1], w) && !/does not offer/.test(q.whyNot[j]))) out.bad.push(id + ": wrong action " + w); if (rowOk(q.saag[0], q.saag[1], w) && S.outcome(q.saag[0], q.saag[1], w) === S.outcome(q.saag[0], q.saag[1], q.correct) && ["post", "submit", "rej"].includes(S.outcome(q.saag[0], q.saag[1], w))) out.bad.push(id + ": wrong action " + w + " does the same as the right one"); }); }
      if (q.scen === "out") { const o = S.outcome(q.saag[0], q.saag[1], q.saag[2]); const want = { post: /Payment posting/, submit: /Submission desk/, rej: /Rejections person/, clientlock: /client refiles/, close: /closes in AR/, payer: /Bucket Payer/, client: /Bucket Client \(you may/, purview: /Bucket Purview/ }[o]; if (!want.test(q.correct) || q.wrongs.some(w => want.test(w))) out.bad.push(id + ": outcome " + o); }
      (q.q + " " + q.correct + " " + q.wrongs.join(" ")).replace(/\$([\d,]+\.\d\d)/g, (m, n) => { out.amounts.push(+n.replace(/,/g, "")); return m; });
    });
    /* the same seed gives the same set; another seed gives new amounts and dates (made up each time) */
    const a1 = JSON.stringify(S.make("ar", 8, 7)), a2 = JSON.stringify(S.make("ar", 8, 7)), a3 = JSON.stringify(S.make("ar", 8, 8));
    out.seeded = a1 === a2 && a1 !== a3;
    const nums = s => (s.match(/\$[\d,]+\.\d\d|\d\d\/\d\d\/2026/g) || []).join();
    const p1 = S.make("ar", 30).filter(q => /\$|\/2026/.test(q.q)).map(q => nums(q.q)), p2 = S.make("ar", 30).filter(q => /\$|\/2026/.test(q.q)).map(q => nums(q.q));
    out.fresh = p1.filter(x => p2.includes(x)).length < p1.length / 2;
    out.static = ["ar", "sup"].map(tr => BRAHMASTRA_QUIZ.filter(q => q.c === tr && q.scen).length);
    /* every next-step case of both tracks is in the bank, with the lesson of its track */
    out.next = S.next.length; out.nextIn = S.next.every(n => BRAHMASTRA_QUIZ.some(q => q.q === n.q && q.c === n.c && q.l === "bra-scen-" + n.c));
    out.lessons = ["ar", "sup"].map(tr => { const c = BRAHMASTRA_TRACKS.find(x => x.id === tr), l = c.modules.flatMap(m => m.lessons).find(x => x.id === "bra-scen-" + tr); return l ? l.title : ""; });
    /* the certificate test and the practice round take a fixed share, made fresh each time */
    out.share = braLive().map(c => { const runs = []; for (let i = 0; i < 60; i++) { const qs = buildBraCert(c); runs.push(qs.filter(q => q.gen === c.id).length); } const p = buildBraCert(c).filter(q => q.gen === c.id).length; return { id: c.id, runs: [...new Set(runs)], practice: p }; });
    const two = braLive().filter(c => BRAHMASTRA_SCEN.share[c.id]).map(c => [buildBraCert(c), buildBraCert(c)].map(qs => qs.filter(q => q.gen).map(q => q.q).join("|")));
    out.differ = two.every(([x, y]) => x !== y);
    return out;
  });
  t.check(sc.ready && sc.rows === 6008 && sc.counts.join() === "8,93,59,6", "the SAAG matrix copy has its 8 statuses, 93 sub-statuses, 59 actions, 6 Effective values and all 6008 rows (263 of them the by client actions)", { rows: sc.rows, counts: sc.counts });
  t.check(sc.pairs >= 40, "at least 40 status and sub-status pairs have a claim story", sc.pairs);
  t.check(!sc.bad.length, "every claim scenario: 4 options, one right, a why-not for each wrong one, a lesson link and a step; every right SAAG is a matrix row; wrong pairs are other real pairs; wrong actions are near misses that do not fit; the outcome matches the action", sc.bad.slice(0, 8));
  t.check(["pair", "act", "out", "eob", "fu", "next"].every(k => sc.kinds["ar " + k] && sc.kinds["sup " + k]), "both tracks get every kind of claim scenario (SAAG pair, action, what happens, EOB path, follow-up date, next step)", sc.kinds);
  t.check(sc.amounts.length > 100 && sc.amounts.every(n => n > 0 && n < 6000) && new Set(sc.amounts).size > 50 && sc.seeded && sc.fresh, "amounts and dates are made up: positive, varied, new each time (the same only with the same seed)", { n: sc.amounts.length, kinds: new Set(sc.amounts).size, seeded: sc.seeded, fresh: sc.fresh });
  t.check(sc.static[0] >= 20 && sc.static[1] >= 15 && sc.nextIn, "the bank holds a fixed sample of claim scenarios for the module assessment, with every next-step case", { static: sc.static, next: sc.next });
  t.check(sc.lessons.every(x => x === "Claim scenarios: picking SAAG and what happens next"), "each track has the topic Claim scenarios: picking SAAG and what happens next", sc.lessons);
  t.check(sc.share.find(x => x.id === "ar").runs.join() === "9" && sc.share.find(x => x.id === "sup").runs.join() === "7" && sc.share.filter(x => x.id === "ar" || x.id === "sup").every(x => x.practice >= 7) && sc.share.filter(x => x.id === "submission" || x.id === "subsup").every(x => x.runs.join() === "6" && x.practice === 6) && sc.share.find(x => x.id === "posting").runs.join() === "6" && sc.share.find(x => x.id === "postsup").runs.join() === "6" && sc.share.filter(x => x.id === "posting" || x.id === "postsup").every(x => x.practice === 6) && sc.share.filter(x => x.id === "ev" || x.id === "evsup").every(x => x.runs.join() === "6" && x.practice === 6), "each certificate test has a fixed share of fresh claim scenarios (9 of 30 for AR user, 7 of 30 for the supervisor, 6 of 30 EOB scenarios for each Posting certificate, 6 of 30 claim scenarios for each Submission certificate, 6 of 30 EV scenarios for each EV certificate), and the practice round has them too", sc.share);
  t.check(sc.differ, "the claim scenarios of two tests are not the same (drawn fresh each time)");

  /* ── 1b2. Posting EOB scenarios (brahmastra-postsup.js): an EOB with made-up amounts, then what the poster or the
     posting lead picks and what happens next. They link to the track's own lessons and skills. ── */
  const ps = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, out = { bad: [], kinds: {}, variants: {}, amounts: [] }, les = {};
    BRAHMASTRA_TRACKS.forEach(t => t.modules.forEach(m => m.lessons.forEach(l => { les[l.id] = { t: t.id, m: m.short }; })));
    for (const tr of ["posting", "postsup"]) for (let i = 0; i < 200; i++) { const qs = S.make(tr, 6); if (qs.length !== 6) out.bad.push(tr + ": a set of " + qs.length);
      qs.forEach(q => { const id = tr + ": " + q.q.slice(0, 80), opts = [q.correct].concat(q.wrongs);
        out.kinds[tr + " " + q.kind] = 1; out.variants[tr + " " + q.ex] = 1;
        if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size !== 4 || q.whyNot.length !== 3 || q.whyNot.some(w => !w) || !q.ex) out.bad.push(id + ": 4 options, a why-not for each wrong one, an explanation");
        if (q.c !== tr || !BRAHMASTRA_STEPS[tr].includes(q.s) || !les[q.l] || les[q.l].t !== tr || les[q.l].m !== q.t) out.bad.push(id + ": step, lesson and module of its own track");
        if (/—|undefined|NaN|\$-|\[object/.test(JSON.stringify(q))) out.bad.push(id + ": em dash or broken text");
        (q.q + " " + q.correct + " " + q.wrongs.join(" ")).replace(/\$([\d,]+\.\d\d)/g, (m, n) => { out.amounts.push(+n.replace(/,/g, "")); return m; });
        /* an EOB that is said to pass or to show $0.00 left really adds up: allowed = paid + patient responsibility, billed = paid + adjustment + patient responsibility */
        const m = q.q.match(/billed \$([\d,.]+)\..*allowed \$([\d,.]+), paid \$([\d,.]+), (?:co-insurance|deductible|co-pay) \$([\d,.]+) and adjustment \$([\d,.]+) \(CO-45\)/), n = x => +x.replace(/,/g, "");
        if (m && !/two lines|Line 1 is paid/.test(q.q)) { const [B, A, P, PR, ADJ] = m.slice(1).map(n); if (Math.abs(A - P - PR) > 0.001 || Math.abs(B - P - PR - ADJ) > 0.001) out.bad.push(id + ": the EOB amounts do not add up"); }
        if (/payer cut \$([\d,.]+)/.test(q.q)) { const a = q.q.match(/[Aa]llowed \$([\d,.]+), paid \$([\d,.]+),? (?:and )?(?:co-insurance|deductible|co-pay) \$([\d,.]+)/); if (!a || Math.abs(n(a[1]) - n(a[2]) - n(a[3])) < 0.001) out.bad.push(id + ": a payer cut that adds up"); }
      }); }
    const a1 = JSON.stringify(S.make("posting", 6, 5)), a2 = JSON.stringify(S.make("posting", 6, 5)), a3 = JSON.stringify(S.make("posting", 6, 6));
    out.seeded = a1 === a2 && a1 !== a3;
    out.about = braLive().filter(c => c.id === "posting" || c.id === "postsup").map(c => braAbout(c));
    return out;
  });
  t.check(!ps.bad.length, "every Posting EOB scenario: 4 options, a why-not for each wrong one, an explanation, a step, lesson and module of its own track, and EOB amounts that add up", ps.bad.slice(0, 8));
  t.check(["posting done", "posting ledger", "posting more", "postsup lead", "postsup done"].every(k => ps.kinds[k]) && Object.keys(ps.variants).filter(k => k.startsWith("posting ")).length >= 16 && Object.keys(ps.variants).filter(k => k.startsWith("postsup ")).length >= 12, "Posting EOB scenarios cover Completed, the ledger Next step and the More choices for posters, and amounts reviews and Supervisor review rows for posting leads", { kinds: ps.kinds, n: Object.keys(ps.variants).length });
  t.check(ps.amounts.length > 100 && ps.amounts.every(x => x >= 0 && x < 6000) && new Set(ps.amounts).size > 50 && ps.seeded, "Posting EOB amounts are made up, varied and new each time (the same only with the same seed)", { n: ps.amounts.length, seeded: ps.seeded });
  t.check(ps.about.length === 2 && ps.about.every(x => /6 of them EOB scenarios made fresh each time/.test(x)), "the Posting certificate panes say 6 of the 30 are EOB scenarios made fresh each time", ps.about);
  /* ── 1b2b. Submission claim scenarios (brahmastra-subsup.js): a claim with a made-up number, DOS and amount, then what the
     submitter or the Submission lead picks and what happens next. They link to the track's own lessons and skills. ── */
  const ss = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, out = { bad: [], kinds: {}, variants: {}, repeat: [], amounts: [] }, les = {};
    BRAHMASTRA_TRACKS.forEach(t => t.modules.forEach(m => m.lessons.forEach(l => { les[l.id] = { t: t.id, m: m.short }; })));
    for (const tr of ["submission", "subsup"]) for (let i = 0; i < 200; i++) { const qs = S.make(tr, 6), comps = qs.map(q => q.comp); if (qs.length !== 6) out.bad.push(tr + ": a set of " + qs.length);
      if (new Set(comps).size !== comps.length) out.repeat.push(tr + ": " + comps.join(","));
      qs.forEach(q => { const id = tr + ": " + q.q.slice(0, 80), opts = [q.correct].concat(q.wrongs);
        out.kinds[tr + " " + q.kind] = 1; out.variants[tr + " " + q.ex] = 1;
        if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size !== 4 || q.whyNot.length !== 3 || q.whyNot.some(w => !w) || !q.ex) out.bad.push(id + ": 4 options, a why-not for each wrong one, an explanation");
        if (q.c !== tr || q.scen !== "sub" || !BRAHMASTRA_STEPS[tr].includes(q.s) || !les[q.l] || les[q.l].t !== tr || les[q.l].m !== q.t || !q.comp.startsWith(tr.toUpperCase() + "-") || !BRAHMASTRA_COMPETENCIES.some(k => k.id === q.comp)) out.bad.push(id + ": step, lesson, module and skill of its own track");
        if (/—|undefined|NaN|\$-|\[object/.test(JSON.stringify(q))) out.bad.push(id + ": em dash or broken text");
        (q.q + " " + q.correct).replace(/\$([\d,]+\.\d\d)/g, (m, n) => { out.amounts.push(+n.replace(/,/g, "")); return m; });
      }); }
    const a1 = JSON.stringify(S.make("submission", 6, 5)), a2 = JSON.stringify(S.make("submission", 6, 5)), a3 = JSON.stringify(S.make("submission", 6, 6));
    out.seeded = a1 === a2 && a1 !== a3;
    out.about = braLive().filter(c => c.id === "submission" || c.id === "subsup").map(c => braAbout(c));
    /* the facts the scenarios rest on are taught in the lessons they link to */
    const txt = id => { const l = BRAHMASTRA_TRACKS.flatMap(t => t.modules.flatMap(m => m.lessons)).find(x => x.id === id) || {}; return [l.line, l.remember].concat(l.body || []).join(" "); };
    out.facts = [[/Rejection code/, "bra-sub-complete"], [/Pending-Collectible Insurance, bucket Payer/, "bra-sub-complete"], [/Sent to Submission by mistake/, "bra-sub-handoff"], [/AR notes missing/, "bra-sub-handoff"],
      [/No payer ID \/ address/, "bra-sub-choices"], [/Client answered/, "bra-sub-choices"], [/Payer has no record yet/, "bra-sub-recheck"], [/Rejected - fix and resubmit/, "bra-sub-ledger"], [/only a Fresh claim is added by itself/, "bra-sub-ledger"],
      [/Waiting on a portal or the clearinghouse/, "bra-ss-handoffs"], [/Share evenly/, "bra-ss-rows"], [/a Location that is one of the client's/, "bra-ss-ledger"]].filter(([re, l]) => !re.test(txt(l))).map(x => x[1]);
    return out;
  });
  t.check(!ss.bad.length && !ss.repeat.length, "every Submission claim scenario: 4 options, a why-not for each wrong one, an explanation, a step, lesson, module and skill of its own track, no skill twice in one set", ss.bad.concat(ss.repeat).slice(0, 8));
  t.check(["submission desk", "submission back", "submission recheck", "submission ledger", "subsup lead"].every(k => ss.kinds[k]) && Object.keys(ss.variants).filter(k => k.startsWith("submission ")).length >= 15 && Object.keys(ss.variants).filter(k => k.startsWith("subsup ")).length >= 8, "Submission claim scenarios cover hand-offs, the desk choices, the recheck and the ledger for submitters, and holds and ledger rows for the lead", { kinds: Object.keys(ss.kinds) });
  t.check(ss.amounts.length > 100 && ss.amounts.every(x => x > 0 && x < 2000) && new Set(ss.amounts).size > 30 && ss.seeded, "Submission claim amounts are made up, varied and new each time (the same only with the same seed)", { n: ss.amounts.length, seeded: ss.seeded });
  t.check(ss.about.length === 2 && ss.about.every(x => /6 of them claim scenarios made fresh each time/.test(x)), "the Submission certificate panes say 6 of the 30 are claim scenarios made fresh each time", ss.about);
  t.check(!ss.facts.length, "the facts the Submission claim scenarios rest on are in the lessons they link to", ss.facts);
  /* ── 1b2c. EV scenarios (made at the end of brahmastra-evsup.js): an appointment row, a day's rows, a claim sent to EV or a
     verifier's month, with made-up dates, counts and EMP IDs, then what the verifier or the EV lead picks. They link to the
     track's own lessons and skills, and the numbers they ask for are worked out right. ── */
  const es = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, out = { bad: [], kinds: {}, variants: {}, repeat: [], math: [] }, les = {};
    BRAHMASTRA_TRACKS.forEach(t => t.modules.forEach(m => m.lessons.forEach(l => { les[l.id] = { t: t.id, m: m.short }; })));
    for (const tr of ["ev", "evsup"]) for (let i = 0; i < 300; i++) { const qs = S.make(tr, 6), comps = qs.map(q => q.comp); if (qs.length !== 6) out.bad.push(tr + ": a set of " + qs.length);
      if (new Set(comps).size !== comps.length) out.repeat.push(tr + ": " + comps.join(","));
      qs.forEach(q => { const id = tr + ": " + q.q.slice(0, 80), opts = [q.correct].concat(q.wrongs);
        out.kinds[tr + " " + q.kind] = 1; out.variants[tr + " " + q.ex] = 1;
        if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size !== 4 || q.whyNot.length !== 3 || q.whyNot.some(w => !w) || !q.ex) out.bad.push(id + ": 4 options, a why-not for each wrong one, an explanation");
        if (q.c !== tr || q.scen !== "ev" || !BRAHMASTRA_STEPS[tr].includes(q.s) || !les[q.l] || les[q.l].t !== tr || les[q.l].m !== q.t || !q.comp.startsWith(tr.toUpperCase() + "-") || !BRAHMASTRA_COMPETENCIES.some(k => k.id === q.comp)) out.bad.push(id + ": step, lesson, module and skill of its own track");
        if (/—|undefined|NaN|\[object|onedrive/i.test(JSON.stringify(q))) out.bad.push(id + ": em dash or broken text");
        /* the numbers: incl. and excl. RV, the 5% sample rounded up, EV's Expected on the days worked (DOW) with half days 0.5 */
        let m = q.q.match(/worked (\d+) rows as Full Breakdown, (\d+) as Short Form and (\d+) as Recently Verified/);
        if (m) { const [a, b, c] = m.slice(1).map(Number); if (q.correct !== (a + b + c) + " incl. RV and " + (a + b) + " excl. RV") out.math.push(id); }
        m = q.q.match(/has (\d+) verifications counted this month and (\d+) audits? done/);
        if (m) { const P = +m[1], a = +m[2], need = Math.ceil(P * 0.05); if (q.correct.indexOf((need - a) + " more: " + need + " needed") !== 0) out.math.push(id); }
        m = q.q.match(/has work on the EV sheets on (\d+) days; (\d+) of them (?:was a half day|were half days) in Shastra\. She was also in the office (\d+) more days? with no work on the EV sheets\. (?:Her target is (\d+) a day|She has no target of her own)/);
        if (m) { const E = (+m[1] - m[2] / 2) * (m[4] ? +m[4] : 25); if (q.correct.indexOf(E + " (") !== 0) out.math.push(id); }
        if (/What is her Expected/.test(q.q) && !m) out.math.push(id);
        m = q.q.match(/sent claim \d+ to EV (\d+) working hours ago/);
        if (m && ((+m[1] > 24) !== /^Yes/.test(q.correct) || !/the EV card's Due is 24 working hours from the send/.test(q.q) || /working hours are left of/.test(q.correct))) out.math.push(id);
        /* a daily sheet's duplicate key is EMP ID, DOW, patient, form type and appointment DATE (worker.js dentalev.sync): two
           appointments count twice only on different dates; the same date is the same work twice */
        m = q.q.match(/one for the appointment on (\S+) and one for the follow-up appointment on (\S+)\./);
        if (m && (m[1] === m[2] || !/^Two/.test(q.correct))) out.math.push(id);
        if (/two rows for one patient/.test(q.q) && !m && !(/both for the same appointment on/.test(q.q) && /^One/.test(q.correct))) out.math.push(id);
      }); }
    const a1 = JSON.stringify(S.make("ev", 6, 5)), a2 = JSON.stringify(S.make("ev", 6, 5)), a3 = JSON.stringify(S.make("ev", 6, 6));
    out.seeded = a1 === a2 && a1 !== a3;
    out.about = braLive().filter(c => c.id === "ev" || c.id === "evsup").map(c => braAbout(c));
    /* the facts the scenarios rest on are taught in the lessons they link to */
    const txt = id => { const l = BRAHMASTRA_TRACKS.flatMap(t => t.modules.flatMap(m => m.lessons)).find(x => x.id === id) || {}; return [l.line, l.remember].concat(l.body || []).join(" "); };
    out.facts = [[/Form Type Terminated, Status Not Eligible/, "bra-ev-sheet"], [/never on the appointment date/, "bra-ev-sheet"], [/exactly \*\*one\*\* person/, "bra-ev-sheet"], [/'PHC 245' or 'phc-245'/, "bra-ev-sheet"],
      [/excl\. RV/, "bra-ev-count"], [/the same work twice/, "bra-ev-count"], [/two appointments/, "bra-ev-count"], [/no Status and no DOW/, "bra-ev-count"], [/Urgent \(FYI\)/, "bra-ev-count"], [/no sheet has changed/, "bra-ev-count"],
      [/EV: needs AR/, "bra-ev-claims"], [/Another desk is refused while one desk still has the claim/, "bra-ev-claims"], [/A Due in red is already late/, "bra-ev-claims"], [/under 8 characters/, "bra-ev-claims"],
      [/DOW after today/, "bra-ev-issues"], [/Fix in the sheet, never in Brahmastra/, "bra-ev-issues"],
      [/rounded up/, "bra-evs-quality"], [/never 0%/, "bra-evs-quality"], [/3 points or more/, "bra-evs-quality"], [/2 or more times/, "bra-evs-quality"],
      [/a day that is a half day in Shastra counts 0\.5/, "bra-evs-floor"], [/does not add to Expected/, "bra-evs-floor"], [/Targets of people from another desk/, "bra-evs-floor"], [/one day's target/, "bra-evs-floor"],
      [/no audit is an empty quality and scores 0/, "bra-evs-people"], [/Dipping/, "bra-evs-people"], [/excl\. RV/, "bra-evs-emails"], [/24 working hours/, "bra-evs-claims"],
      [/get their record fixed in Shastra/, "bra-evs-issues"], [/a second copy of a day's sheet is removed from the folder/, "bra-evs-issues"], [/never on the appointment date/, "bra-evs-count"]].filter(([re, l]) => !re.test(txt(l))).map(x => x[1] + " " + x[0]);
    return out;
  });
  t.check(!es.bad.length && !es.repeat.length, "every EV scenario: 4 options, a why-not for each wrong one, an explanation, a step, lesson, module and skill of its own track, no skill twice in one set", es.bad.concat(es.repeat).slice(0, 8));
  t.check(["ev row", "ev count", "ev claim", "ev issue", "evsup qual", "evsup team", "evsup stack", "evsup lclaim", "evsup lrows"].every(k => es.kinds[k]) && Object.keys(es.variants).filter(k => k.startsWith("ev ")).length >= 14 && Object.keys(es.variants).filter(k => k.startsWith("evsup ")).length >= 14, "EV scenarios cover the appointment row, counting, claims sent to EV and data issues for verifiers, and the sample, targets, stack, claims and rows for the EV lead", { kinds: Object.keys(es.kinds), n: Object.keys(es.variants).length });
  t.check(!es.math.length && es.seeded, "EV scenario numbers are worked out right (incl. and excl. RV, the 5% sample rounded up, Expected, the 24 working hour TAT) and new each time (the same only with the same seed)", { math: es.math.slice(0, 4), seeded: es.seeded });
  t.check(es.about.length === 2 && es.about.every(x => /6 of them EV scenarios made fresh each time/.test(x)), "the EV certificate panes say 6 of the 30 are EV scenarios made fresh each time", es.about);
  t.check(!es.facts.length, "the facts the EV scenarios rest on are in the lessons they link to", es.facts);
  /* ── 1b2d. review fixes checked against Brahmastra 2.244.0: the EV duplicate key has the appointment date, not the time; the EV
     card has its own Due; Needs attention's Claims tab and the EV Audit tab are taught; a claim not sent to EV says so; and the
     AR, AR supervisor and Posting supervisor questions the review found wrong ── */
  const rf = await page.evaluate(() => {
    const out = {}, Q = BRAHMASTRA_QUIZ, lt = l => [l.title, l.line, l.remember].concat(l.body || []).join(" ");
    const all = c => JSON.stringify(Q.filter(q => q.c === c)) + BRAHMASTRA_TRACKS.filter(t => t.id === c).flatMap(t => t.modules.flatMap(m => m.lessons.map(lt))).join(" ") + JSON.stringify(BRAHMASTRA_COMPETENCIES.filter(k => k.track === c));
    const txt = id => lt(BRAHMASTRA_TRACKS.flatMap(t => t.modules.flatMap(m => m.lessons)).find(x => x.id === id) || {});
    const ev = all("ev") + all("evsup");
    out.twoAppt = /two appointments(\*\*)? worked on (one|the same) DOW/i.test(ev) || /two appointments on the same day/i.test(ev) || /morning and afternoon, and you verified both/.test(ev);
    out.apptDate = /different appointment dates/.test(txt("bra-ev-count")) && /different appointment dates/.test(txt("bra-evs-count")) && /Appt Time/.test(txt("bra-ev-count"))
      && BRAHMASTRA_COMPETENCIES.filter(k => k.id === "EV-CNT-34" || k.id === "EVSUP-CNT-15").every(k => /different appointment dates/.test(k.canDo));
    out.evDue = /own \*\*Due\*\*/.test(txt("bra-evs-claims")) && /own \*\*Due\*\*/.test(txt("bra-ev-claims")) && !/working hours are left of/.test(ev);
    const mrn = BRAHMASTRA_COMPETENCIES.find(k => k.track === "evsup" && /Almost due/.test(k.canDo)), aud = BRAHMASTRA_COMPETENCIES.find(k => k.track === "evsup" && /Rebuttals and Rework/.test(k.canDo));
    out.needs = !!mrn && /Past TAT/.test(txt("bra-evs-morning")) && /Almost due/.test(txt("bra-evs-morning")) && /Open now/.test(txt("bra-evs-morning")) && Q.filter(q => q.comp === (mrn && mrn.id)).length >= 1;
    out.audit = !!aud && /Rebuttals/.test(txt("bra-evs-quality")) && /in process/.test(txt("bra-evs-quality")) && /Third Eye/.test(txt("bra-evs-quality")) && /Note templates/.test(txt("bra-evs-quality")) && Q.filter(q => q.comp === (aud && aud.id)).length >= 2;
    out.bar = !/\(or an EV supervisor or backup whose verifiers report to someone else\) has the AR bar/.test(ev) && /keeps the bar of their own department/.test(ev);
    out.notQueue = Q.filter(q => q.c === "ev" && /claim/i.test(q.q) && /That is AR's work/.test(q.q)).length === 0 && /This claim is not in your queue: EV sees the claims sent to EV/.test(txt("bra-ev-access"));
    out.upload = !/are for leads \(only for a client with no folder\)/.test(ev) && /the client's EV supervisors and backups, and the admin/.test(txt("bra-ev-issues"));
    out.summary = !/Production shows \d+% incl\. RV/.test(ev);
    for (let i = 0; i < 400; i++) BRAHMASTRA_SCEN.make("evsup", 6, i).forEach(q => { if (/Production shows \d+% incl\. RV/.test(q.q)) out.summary = false; });
    const SUMS = /Billed - Paid - Adj|Balance left is|is more than Allowed|Patient resp \$/;
    out.keptOpen = Q.filter(q => q.c === "postsup" && /Kept open: '[^']*'/.test(q.q)).filter(q => SUMS.test(q.q.match(/Kept open: '([^']*)'/)[1])).map(q => q.q.slice(0, 80));
    const one = (comp, re) => Q.filter(q => q.comp === comp && re.test(q.q));
    out.reopen = one("AR-ACC-09", /Posting closed a claim of yours/).every(q => !/cannot reopen/.test(q.whyNot.join(" "))) && one("AR-ACC-09", /Posting closed a claim of yours/).length === 1;
    out.fixBy = one("SUP-ER-05", /Need to Submit Paper Claim/).every(q => /Fix by time if you want one/.test(q.correct)) && one("SUP-ER-05", /Need to Submit Paper Claim/).length === 1;
    out.idle = one("AR-ACC-04", /35 minutes on a payer call/).every(q => /mouse/.test(q.whyNot.join(" "))) && /A mouse move, key, click, scroll or touch in any Brahmastra tab/.test(all("ar"));
    return out;
  });
  t.check(!rf.twoAppt && rf.apptDate, "EV counting: two appointments are two pieces of work only on different appointment dates (or a different Appt Time on the PMS sheet); the same date on a DOW sheet is the same work twice (worker.js dentalev.sync key)", rf);
  t.check(rf.evDue, "a claim sent to EV has its own Due, 24 working hours from the send by default; no question counts the sending desk's TAT from the send", rf);
  t.check(rf.needs && rf.audit, "the EV lead is taught Needs attention's Claims tab (Past TAT, Almost due, Chase the client, Open now) and the EV Audit tab, with the screens that say 'in process' for EV, each with a skill and questions", rf);
  t.check(rf.bar && rf.notQueue && rf.upload && rf.summary, "EV wording matches Brahmastra: the bar comes from the person's own department, a claim not sent to EV says it is not in the queue, upload and Remove are for team leads, EV supervisors and the admin, and Production is not said to show a day's % incl. RV", rf);
  t.check(!rf.keptOpen.length, "no Posting supervisor question says a Posted - closed row was Kept open for a sums problem alone (sums-only rows go to Supervisor review)", rf.keptOpen);
  { const AR = fs.readFileSync(path.join(ROOT, "brahmastra.js"), "utf8");
    rf.ledgerWait = /\(Need AR or client assistance, Denial, balance left, credit\) or a Posted - closed row whose sums do not add up wait for the supervisor/.test(AR) && !/credit\) wait for the supervisor/.test(AR); }
  t.check(rf.reopen && rf.fixBy && rf.idle && rf.ledgerWait, "AR facts: a claim Posting closed can be returned to the biller, Fix by is optional, mouse use in a Brahmastra tab counts as use, and a sums-only Posted - closed row also waits for the supervisor", rf);
  /* ── 1b3. Posting facts checked against Brahmastra (worker.js ledgerJudge / ledgerSupAct, handoffs.close, LEDGER_EOB_MISSING,
     docs/rules/09 Return to biller, app.jsx PLEAD_TABS and navFor) ── */
  const pf = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, out = { repeat: [], voice: [], poster: [], text: {} };
    for (const tr of ["posting", "postsup"]) for (let i = 0; i < 300; i++) { const qs = S.make(tr, 6, 1000 + i), comps = qs.map(q => q.comp);
      if (new Set(comps).size !== comps.length) out.repeat.push(tr + " " + i + ": " + comps.join(","));
      qs.forEach(q => {
        /* the posting lead is asked about a poster's posting: the poster acts, so no "you" in the question */
        if (tr === "postsup" && q.kind === "done") { const body = q.q.replace(/^A poster on your desk asks you to check their posting\. /, ""); if (body === q.q || /\byou\b/i.test(body)) out.voice.push(q.q.slice(0, 120)); }
        /* As the poster said on a row the poster sent to AR (Denial, Need AR assistance, balance left, credit) does what Send to AR does: never a wrong answer */
        if (/Denial row|Need AR assistance|balance left row|Credit \/ overpayment row/.test(q.q) && q.wrongs.some(w => /^As the poster said/.test(w))) out.poster.push(q.q.slice(0, 120));
      }); }
    const all = []; BRAHMASTRA_TRACKS.forEach(t => (t.modules || []).forEach(m => m.lessons.forEach(l => all.push({ id: l.id, t: [l.line, l.remember].concat(l.body || []).join(" ") }))));
    BRAHMASTRA_QUIZ.forEach(q => all.push({ id: "quiz " + q.comp, t: [q.q, q.correct].concat(q.wrongs, q.whyNot || [], q.ex || "").join(" ") }));
    BRAHMASTRA_COMPETENCIES.forEach(c => all.push({ id: c.id, t: c.canDo }));
    const txt = all.map(x => x.t).join(" "), les = id => (all.find(x => x.id === id) || {}).t || "";
    /* the amounts tick posts only for the person, backup 1 (h.lead_id, h.backup_id) or a posting supervisor, not for backup 2 */
    out.text.tick = all.filter(x => x.t.split(/[.;]/).some(s => /(backups 1 and 2|both backups|and backups\b)[^.;]*(amounts tick|the tick|I checked the amounts)/.test(s))).map(x => x.id);
    out.text.backup2 = /backup 2[^.]*supervisor review/i.test(les("bra-post-access")) && /backup 2[^.]*supervisor review/i.test(les("bra-ps-floor"));
    /* the EOB missing result is quoted as worker.js LEDGER_EOB_MISSING says it */
    out.text.eob = !/denial EOB missing/.test(txt) && /Supervisor review: EOB missing \(save it in the EOB folder, Claim # in the file name\)/.test(les("bra-post-board"));
    /* any Return to biller opens a Posting-closed claim again (docs/rules/09), not only Where is the error? = Payment posting */
    out.text.reopen = !/reopens only by upload, Return to biller \(Payment posting\)/.test(txt) && !/only a later inventory file can reopen it/.test(txt) && /With AR or Submission it opens again for the biller/.test(les("bra-post-choices"));
    /* the posting lead's Team numbers box (the Desk dashboard until page 2.250.0) and Claims (inside Work) are taught and asked */
    const psq = BRAHMASTRA_QUIZ.filter(q => q.c === "postsup");
    out.text.desk = /\*\*Team numbers \(page 2\.250\.0\)\.\*\*/.test(les("bra-ps-floor")) && psq.some(q => /Team numbers/.test(q.q + q.correct) && /-27$/.test(q.comp));
    out.text.claims = /\*\*Claims\.\*\*/.test(les("bra-ps-day")) && psq.some(q => /^Work › Claims/.test(q.correct) && /-41$/.test(q.comp));
    return out;
  });
  t.check(!pf.repeat.length, "no fresh Posting EOB scenario in one paper asks a skill another fresh one already asks", pf.repeat.slice(0, 5));
  t.check(!pf.voice.length, "a poster's posting asked of the posting lead speaks of what the poster does, not 'you'", pf.voice.slice(0, 3));
  t.check(!pf.poster.length, "As the poster said is never a wrong answer on a row the poster sent to AR (it does what Send to AR does)", pf.poster.slice(0, 3));
  t.check(!pf.text.tick.length && pf.text.backup2, "the amounts tick is taught for the person and backup 1, and backup 2 with a poster's role goes to supervisor review", pf.text);
  t.check(pf.text.eob && pf.text.reopen, "the EOB missing text is quoted as Brahmastra shows it, and any Return to biller opens a Posting-closed claim again", pf.text);
  t.check(pf.text.desk && pf.text.claims, "the posting lead's Team numbers box and Work › Claims each have a lesson paragraph and a question on their skill", pf.text);

  /* ── 1c. the claim scenarios match Brahmastra's rules, and every paper deals them well (review fixes) ── */
  const fx = await page.evaluate(() => {
    const S = BRAHMASTRA_SCEN, out = { bad: [] }, papers = { ar8: [], sup6: [], ar5: [], sup4: [] };
    for (let i = 0; i < 400; i++) { papers.ar8.push(S.make("ar", 8)); papers.sup6.push(S.make("sup", 6)); papers.ar5.push(S.make("ar", 5)); papers.sup4.push(S.make("sup", 4)); }
    const KINDS = ["pair", "act", "out", "eob", "fu", "next"];
    out.kinds = {}; Object.keys(papers).forEach(k => { const seen = new Set(); papers[k].forEach(p => p.forEach(q => seen.add(q.scen))); out.kinds[k] = KINDS.filter(x => !seen.has(x)); });
    out.mixes = Object.keys(papers).map(k => new Set(papers[k].map(p => p.map(q => q.scen).join())).size);
    out.repeat = 0; Object.values(papers).forEach(ps => ps.forEach(p => { const st = p.filter(q => q.saag).map(q => q.saag[0] + "|" + q.saag[1]); if (new Set(st).size !== st.length) out.repeat++; }));
    const all = Object.values(papers).flat(2);
    const PAYER_ONLY = ["Adjustment / Write-off", "Need Adjustment/Write Off Approval", "Approval to Bill Patient", "Billed Patient", "Need to Appeal", "Appeal Sent", "Recon/Appeal In Process", "Sent to WQ", "Sent to reprocess", "Reissue check", "Need Medical Records", "Need Authorization/Referral", "Need to contact Patient"];
    all.forEach(q => {
      const id = q.scen + ": " + q.q.slice(0, 90);
      if (q.scen === "out") {
        const o = S.outcome(q.saag[0], q.saag[1], q.saag[2]);
        const who = { post: "active Posting person", submit: "active Submission person", rej: "active Rejections person" }[o];
        if (who && q.q.indexOf("(the client has an " + who + ")") < 0) out.bad.push(id + ": desk action without the person set on the client");
        if (q.saag[0] === "Claim Rejected" && PAYER_ONLY.includes(q.saag[2])) out.bad.push(id + ": a payer-only action on a clearinghouse rejection");
        if (q.saag[2] === "Need Portal Access" && q.saag[1] !== "Required portal Login") out.bad.push(id + ": Need Portal Access off Required portal Login");
        if (q.saag[2] === "Need Client Assistance" && q.saag[1] === "CLAIM INQUIRY SENT") out.bad.push(id + ": client assistance on a claim inquiry");
      }
      const opts = [q.correct].concat(q.wrongs).join(" ");
      if (/Rejections[^.]*then Submission/.test(opts + " " + q.ex)) out.bad.push(id + ": Rejections then Submission (the Rejections person resubmits it)");
      if (q.scen === "eob" && q.c === "sup" && !/^A biller/.test(q.q)) out.bad.push(id + ": a supervisor EOB question written to the biller");
      if (/Patient Balance/.test(q.correct) && /co-insurance|deductible|co-pay/i.test(q.q)) out.bad.push(id + ": Patient Balance story reads like Applied to Ded/Copay/Coins");
      if (q.scen === "pair" && /full allowed amount/.test(q.q)) { const m = q.q.match(/billed \$([\d,.]+)\..*paid \$([\d,.]+), the full.*The \$([\d,.]+) left/); const n = x => +x.replace(/,/g, "");
        if (!m || Math.abs(n(m[1]) - n(m[2]) - n(m[3])) > 0.005) out.bad.push(id + ": contract cut numbers do not add up"); else out.cut = (out.cut || 0) + 1; }
      if (/is refused: paid \+ patient responsibility is more than allowed/.test(q.correct) && !/DOS and CPT.*adjustment 0\./.test(q.q)) out.bad.push(id + ": Without EOB sum line misses a field checked first");
      if (q.scen === "pair" && q.correct === "Claim Paid › EOB Available" && !/every line/.test(q.q)) out.bad.push(id + ": EOB Available story does not say every line was paid");
    });
    const pb = S.stories.find(x => x.s === "Claim Paid" && x.u === "Patient Balance");
    if (pb.near.some(p => p[1] === "Applied to Ded/Copay/Coins")) out.bad.push("Patient Balance story offers Applied to Ded/Copay/Coins as a wrong pair");
    const ed = S.next.find(n => /saw the claim needs to be corrected and sent again/.test(n.q));
    if (!ed || !/no active Posting person/.test(ed.q) || !/active Submission person/.test(ed.q) || /Waiting leaves it at the wrong desk/.test(ed.whyNot.join())) out.bad.push("the edit next-step case has a claim still with a desk");
    /* a small bank: the paper is as long as braQCount says */
    const keep = BRAHMASTRA_QUIZ.slice(); out.small = [];
    try {
      for (const n of [5, 12, 30]) {
        const c = braLive().find(x => x.id === "ar"), rest = keep.filter(x => x.c === "ar" && !x.scen).slice(0, n);
        BRAHMASTRA_QUIZ.length = 0; keep.filter(x => x.c !== "ar" || x.scen).concat(rest).forEach(x => BRAHMASTRA_QUIZ.push(x));
        out.small.push([n, braQCount(c), buildBraCert(c).length]);
      }
    } finally { BRAHMASTRA_QUIZ.length = 0; keep.forEach(x => BRAHMASTRA_QUIZ.push(x)); }
    return out;
  });
  t.check(!fx.bad.length, "claim scenarios follow Brahmastra: desk actions say who is set on the client, the Rejections person resubmits, entries read like real work, stories fit only their pair and their numbers add up, and an edit re-routes only a claim no desk has", fx.bad.slice(0, 8));
  t.check(Object.values(fx.kinds).every(x => !x.length) && fx.mixes.every(n => n > 3), "every kind of claim scenario shows up in the certificate and practice papers of both tracks, in more than one mix", { missing: fx.kinds, mixes: fx.mixes });
  t.check(fx.repeat === 0, "no paper asks two questions on the same claim story (one would give away the other)", fx.repeat);
  t.check(fx.cut > 0, "the contract cut story was checked", fx.cut);
  t.check(fx.small.every(([n, want, got]) => want === got), "with a small bank the paper is still as long as braQCount says", fx.small);

  /* ── 2. the tab ── */
  await page.click('.navtab[data-panel="braPanel"]'); await page.waitForTimeout(150);
  const tab = await page.evaluate(() => ({
    ver: document.getElementById("braVer").textContent, upd: document.querySelectorAll("#braUpd .upd").length,
    days: [...document.querySelectorAll("#braTree details.day")].map(d => d.querySelector(".dtitle").textContent),
    guide: (document.getElementById("braGuide") || {}).textContent || "", guideOpen: !!document.querySelector("#braGuide details[open]"),
    soonQuiz: document.querySelectorAll('#braTree details.day.soon .dayquiz').length, liveQuiz: document.querySelectorAll('#braTree details.day:not(.soon) .dayquiz').length
  }));
  t.check(tab.ver.includes(r.version.server) && tab.ver.includes(r.version.label.split(", read on")[0].replace(/^Brahmastra [^,]+, /, "")), "the module page shows the Brahmastra version and date", tab.ver);
  t.check(tab.upd >= 1, "the module page shows the updates list");
  t.check(/Which Brahmastra certificate do I take\?/.test(tab.guide) && /AR backups: “Brahmastra: AR user”, then “Brahmastra: AR supervisor, account leader and AR backup”/.test(tab.guide) && /Billers and AR callers: “Brahmastra: AR user”/.test(tab.guide) && /account leaders: “Brahmastra: AR supervisor, account leader and AR backup”\. Recommended first: “Brahmastra: AR user”/.test(tab.guide) && /Submission backups 1 and 2: “Brahmastra: Submission user”, then “Brahmastra: Submission supervisor and team lead”/.test(tab.guide) && /Posting backups 1 and 2: “Brahmastra: Posting user”, then “Brahmastra: Posting supervisor and team lead”\. You must take both: Posting user first, then the posting supervisor certificate/.test(tab.guide) && !/Posting backups 1 and 2:[^.]*Recommended first/.test(tab.guide) && !/coming soon/i.test(tab.guide) && !/—/.test(tab.guide), "the Brahmastra tab says which certificate each role takes (AR, Posting and Submission backups take both, user first)", tab.guide);
  t.check(!tab.guideOpen && !/recommended first, so/i.test(tab.guide) && !/\(coming soon\)”\. Coming soon/.test(tab.guide) && /So you know the biller's day/.test(tab.guide), "the certificate guide starts closed and says each thing once", tab.guide);
  t.check(/^AR users/.test(tab.days[0]) && /^AR supervisors, account leaders and AR backups/.test(tab.days[1]) && /^Posting users/.test(tab.days[2]) && !/Coming soon/.test(tab.days[2]) && /^Posting supervisors and team leads/.test(tab.days[3]) && !/Coming soon/.test(tab.days[3]) && /^Submission users/.test(tab.days[4]) && !/Coming soon/.test(tab.days[4]) && /^Submission supervisors and team leads/.test(tab.days[5]) && !/Coming soon/.test(tab.days[5]), "the tab groups the topics by role, every track live (Posting and Submission users and leads too)", tab.days);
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
  const prac = await page.evaluate(() => {
    const real = window.buildBraCert; let built = 0; window.buildBraCert = function () { built++; return real.apply(this, arguments); };
    const box = document.querySelector('#braTree .dayquiz[data-ytrack="ar"]'), rule = /80% or more in total and 50% or more in every step/.test(box.textContent); box.querySelector("[data-start]").click(); window.buildBraCert = real;
    const area = box.querySelector(".dqarea"), cats = [];
    for (let i = 0; i < 40 && area.querySelector(".opt"); i++) { cats.push(area.querySelector(".qmeta .cat").textContent);
      const opts = area.querySelectorAll(".opt"); opts[i % 2 ? 0 : 1].click(); area.querySelector(".dqnext").click(); }
    const rows = [...area.querySelectorAll(".missrow")];
    return { n: cats.length, stepCats: cats.every(c => /^Step \d+ of \d+ · /.test(c)), steps: !!area.querySelector(".areas h4"), rows: rows.length, miss: +((area.querySelector(".misslist h4") || {}).textContent || "").replace(/\D/g, "") || 0,
      full: rows.every(r => r.querySelector(".ans") && /Your answer:/.test(r.textContent) && /Why the right answer:/.test(r.textContent) && r.querySelector("[data-les]")),
      whyNot: rows.some(r => /Why not your answer:/.test(r.textContent)), les: rows.length ? rows[0].querySelector("[data-les]").dataset.les : "",
      built, rule, notYet: /Not yet\./.test((area.querySelector(".verdict.no") || {}).textContent || ""),
      stepLow: /below 50%/.test((area.querySelector(".verdict.no") || {}).textContent || ""), head: (area.querySelector(".result h3") || {}).textContent || "" };
  });
  t.check(prac.n === 30 && prac.stepCats && prac.steps && prac.built === 1 && prac.notYet && prac.rule && (!prac.stepLow || prac.head === "Not yet"), "the practice round uses the certificate's build and rule: 30 questions by step of the day, the score by step and the same Cleared / Not yet verdict (a step under 50% makes the headline Not yet too)", prac);
  t.check(prac.rows > 0 && prac.rows === prac.miss && prac.full && prac.whyNot, "after a Brahmastra round, each missed question shows your answer, the right answer, why, and a button to open its topic", prac);
  await page.click('#braTree .dayquiz[data-ytrack="ar"] .missrow [data-les]'); await page.waitForTimeout(150);
  const opened = await page.evaluate(id => { const d = document.querySelector('#braTree details.les[data-id="' + id + '"]'); return !!(d && d.open) && document.querySelector(".panel.on").id === "braPanel"; }, prac.les);
  t.check(opened, "Open the topic opens that Brahmastra lesson", prac.les);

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
  /* ── review of the two Submission tracks against Brahmastra 2.232.0 (page 2.268.0): holds, the AR bar, the recheck pool case,
     the DOW filter, who audits, on-purpose hand-offs, who rechecks, Feedback inbox and the EV tab, the Updates list ── */
  {
    const rv = await page.evaluate(() => {
      const L = {}; BRAHMASTRA_TRACKS.forEach(c => c.modules.forEach(m => m.lessons.forEach(l => { L[l.id] = { body: (l.body || []).join(" "), line: l.line, remember: l.remember }; })));
      const Q = BRAHMASTRA_QUIZ.filter(q => q.c === "submission" || q.c === "subsup");
      const up = BRAHMASTRA_UPDATES.filter(u => u.date === "2026-12-25").map(u => u.summary);
      return { L, Q: Q.map(q => ({ l: q.l, q: q.q, correct: q.correct, wrongs: q.wrongs, whyNot: q.whyNot || [], ex: q.ex })), up };
    });
    const h = rv.L["bra-ss-handoffs"], acc = rv.L["bra-sub-access"];
    t.check(h && !/act on its Rejections claims \([^)]*Can't close yet/.test(h.body) && /Can't close yet stays with a team lead with edit access/.test(h.body),
      "Submission lead: the Submission person and backups act on Rejections claims, but Can't close yet stays with a team lead with edit access (worker.js can_hold)", h && h.body.slice(0, 200));
    t.check(acc && /department is AR/.test(acc.body) && /keep the AR bar/.test(acc.body) && /My day/.test(acc.body) && /\*\*Posting & submission\*\* tab at the end/.test(acc.body) && /Submission work is on that tab/.test(acc.body)
      && /both Posting and Submission sees \*\*Posting & submission\*\* first, then \*\*My performance\*\*/.test(acc.body) && /Posting & submission/.test(acc.remember),
      "Submission user: someone whose department is AR (an AR backup or the follow-up biller) keeps the AR bar and My day, with the desk on Posting & submission; a both-desks person also gets My performance (app.jsx deskOf, navFor)");
    const noDay = rv.Q.filter(q => /has no My day/.test(JSON.stringify(q)));
    const noDayAt = s => s.split(/(?<=[.!?])\s+/).filter(x => /has no My day/.test(x));
    t.check(noDay.length >= 1 && noDay.every(q => noDayAt([q.q, q.correct].concat(q.wrongs, q.whyNot, q.ex || "").join(" ")).every(x => /Submission-department person/.test(x))) && !rv.Q.some(q => /A submitter has no My day/.test(JSON.stringify(q))),
      "Submission user questions say 'a Submission-department person has no My day', never 'a submitter' (an AR-department backup keeps My day)", noDay.map(q => q.q));
    const arBarQ = rv.Q.filter(q => q.l === "bra-sub-access" && /Posting & submission/.test(q.correct));
    t.check(arBarQ.length >= 1 && arBarQ.every(q => /department is AR|follow-up person/.test(q.q)), "Submission user: a question asks where an AR-department backup or follow-up biller finds the recheck (Posting & submission)", arBarQ.map(q => q.q));
    const csv = rv.Q.find(q => q.l === "bra-sub-queue" && /today's completed claims/.test(q.q));
    t.check(csv && /Completed chip/.test(csv.correct) && /in the file by its DOW column/.test(csv.correct) && !/and the dates/.test(csv.correct), "Submission user: today's completed claims are found with the Completed chip and the file's own DOW column (the DOW box does not narrow the file), not the Sent to the desk dates", csv && csv.correct);
    const rcU = rv.Q.find(q => q.l === "bra-sub-recheck" && /nobody active for Rejections or Submission/.test(q.q));
    t.check(!rcU, "Submission user: the old question on a rejected recheck with nobody set is gone (there is no recheck)", rcU && rcU.q);
    const SSRC = fs.readFileSync(path.join(ROOT, "brahmastra-subsup.js"), "utf8"), USRC = fs.readFileSync(path.join(ROOT, "brahmastra-submission.js"), "utf8");
    t.check(!/rcnobody/.test(SSRC), "Submission lead: the rejected recheck scenario is gone (there is no recheck)");
    const au = rv.L["bra-ss-audit"];
    t.check(au && /An SME audits only when picked as the auditor on the client card \(Edit profile step 8\) or set as the client's Submission supervisor/.test(au.body) && /the picked auditor for Submission can be any team member/.test(au.body) && /Nobody audits their own work/.test(au.body),
      "Submission lead: an SME audits only when picked on the client card or set as Submission supervisor (worker.js sqaAuditor)");
    t.check(/or one EV sent back to the desk is never 'by mistake'/.test(rv.L["bra-sub-handoff"].body), "Submission user: a hand-off EV sent back is never 'by mistake' (DESK_ON_PURPOSE_SQL)");
    t.check(!/recheck person|recheck time|Recheck after/.test(rv.L["bra-ss-setup"].body) && /Completed is the end of the desk's work, and the biller follows up in 15 days/.test(rv.L["bra-ss-handoffs"].body),
      "Submission lead: no recheck person or hours on the client card; the biller follows up 15 days after Completed");
    t.check(/\*\*Feedback inbox\*\* shows on the bar only for someone chosen to read Feedback/.test(acc.body) && /\*\*Feedback inbox\*\* shows under Manage ▾ only for someone chosen to read Feedback/.test(rv.L["bra-ss-day"].body)
      && /EV supervisor or EV backup of a client sees \*\*Eligibility Verification\*\* under Work/.test(rv.L["bra-ss-day"].body),
      "Submission tracks: Feedback inbox only for a Feedback reader, and Eligibility Verification under Work for a lead who is EV supervisor or backup");
    t.check(rv.up.length >= 3 && !rv.up.some(s => /Submission[^.]*Coming soon|Coming soon[^.]*Submission/.test(s)), "Updates list: no 25 December update says Submission is still Coming soon", rv.up.filter(s => /Coming soon/.test(s)).map(s => s.slice(-160)));
    t.check(![USRC, SSRC].some(s => /—|onedrive/i.test(s)), "the Submission track files have no em dash and never name the cloud drive");
  }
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
      pane: (document.querySelector(".certpane:not([hidden])") || { dataset: {} }).dataset.k || null, pick: !document.getElementById("certBraPick").hidden, ask: document.querySelector("#certBraRow > label").textContent, hint: document.querySelector("#certBraRow > span").textContent, keys: CERT_DEFS.map(d => d.k).filter(k => /^bra:/.test(k)),
      guide: document.getElementById("certBraGuide").textContent, guideOpen: !!document.querySelector("#certBraGuide details[open]"), tile: document.querySelector('#certTiles .certtile[data-t="bra"] .cts').textContent }));
    t.check(!st.guideOpen, "on Certification the guide starts closed, so the track tiles come first", st.guideOpen);
    t.check(/Which Brahmastra certificate do I take\?/.test(st.guide) && /AR backups: “Brahmastra: AR user”, then “Brahmastra: AR supervisor, account leader and AR backup”/.test(st.guide) && /Posting backups 1 and 2: “Brahmastra: Posting user”, then “Brahmastra: Posting supervisor and team lead”/.test(st.guide), "the Certification Brahmastra row shows the certificate guide, with AR backups and posting backups taking both", st.guide);
    t.check(/AR user Not started · AR supervisor Not started/.test(st.tile), "the main Brahmastra tile shows the status of both role tracks", st.tile);
    t.check(st.row && st.pane === null && st.pick && /Which certificate do you want to start\?/.test(st.ask), "the Brahmastra tile asks which certificate to start and opens none until one is picked", st);
    t.check(st.tiles.filter(x => !x.soon).map(x => x.t).join() === "AR user,AR supervisor,Posting user,Posting supervisor,Submission user,Submission supervisor,EV user,EV supervisor", "the eight choices are AR user, AR supervisor, Posting user, Posting supervisor, Submission user, Submission supervisor and EV user", st.tiles);
    t.check(st.hint === "Pick one: AR user, AR supervisor, Posting user, Posting supervisor, Submission user, Submission supervisor, EV user or EV supervisor. AR, Posting and Submission backups take both: the user certificate first, then the supervisor one.", "the hint under the question names all eight certificates and says AR, Posting and Submission backups take both, the user one first", st.hint);
    await p.click('#certBra .certtile[data-bra="ar"]'); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k === "bra:ar" && document.getElementById("certBraPick").hidden), "picking AR user shows its test and hides the pick hint");
    const soon = st.tiles.filter(x => x.soon);
    t.check(soon.length === 0 && st.tiles.every(x => !x.dis) && st.tiles.some(x => /Submission supervisor/.test(x.t)), "no Coming soon tile is left: Submission user and Submission supervisor are live tiles", st.tiles);
    t.check(st.keys.join() === "bra:ar,bra:sup,bra:posting,bra:postsup,bra:submission,bra:subsup,bra:ev,bra:evsup", "every Brahmastra track has an assessment to start", st.keys);
    await p.click('#certBra .certtile[data-bra="posting"]'); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k) === "bra:posting", "the Posting user tile shows the Posting user assessment");
    await p.click('#certBra .certtile[data-bra="ar"]'); await p.waitForTimeout(80);
    await p.click('#certBra .certtile[data-bra="subsup"]'); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k) === "bra:subsup" && await p.evaluate(() => CERT_BRA) === "subsup", "the Submission supervisor tile shows the Submission supervisor assessment");
    await p.click('#certBra .certtile[data-bra="ar"]'); await p.waitForTimeout(80);
    await p.evaluate(() => certOpen("bra", "subsup")); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => CERT_BRA) === "subsup", "opening the Submission supervisor track from elsewhere selects it");
    await p.click('#certBra .certtile[data-bra="ar"]'); await p.waitForTimeout(80);
    await p.click('#certBra .certtile[data-bra="sup"]'); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => document.querySelector(".certpane:not([hidden])").dataset.k) === "bra:sup", "the supervisor tile shows the supervisor assessment");
    const hint = await p.evaluate(() => { const e = document.querySelector('.certpane[data-k="bra:sup"] .brafirst'); return { shown: !e.hidden, text: e.textContent, start: !document.querySelector('.certpane[data-k="bra:sup"] .cstart').disabled,
      arHint: !!document.querySelector('.certpane[data-k="bra:ar"] .brafirst:not([hidden])') }; });
    t.check(hint.shown && /Recommended first: Brahmastra: AR user \(your status: Not started\)/.test(hint.text) && hint.start && !hint.arHint, "the supervisor pane recommends AR user first with its status, as a reminder that does not block the start", hint);
    t.check(/\)\. AR backups take both\.$/.test(hint.text), "the AR supervisor pane still ends with: AR backups take both", hint.text);
    const paneFirst = async id => { await p.click('#certBra .certtile[data-bra="' + id + '"]'); await p.waitForTimeout(80);
      return p.evaluate(k => { const e = document.querySelector('.certpane[data-k="bra:' + k + '"] .brafirst'); return { shown: !e.hidden, text: e.textContent, start: !document.querySelector('.certpane[data-k="bra:' + k + '"] .cstart').disabled }; }, id); };
    const hPS = await paneFirst("postsup"), hSS = await paneFirst("subsup"), hES = await paneFirst("evsup");
    t.check(hPS.shown && hPS.text === "Recommended first: Brahmastra: Posting user (your status: Not started). Posting backups must take both." && !/AR backups/.test(hPS.text) && hPS.start,
      "the Posting supervisor pane names Posting user first and says Posting backups must take both (not AR backups), as a reminder that does not block the start", hPS);
    t.check(hSS.shown && /Recommended first: Brahmastra: Submission user \(your status: Not started\)\. Submission backups take both\.$/.test(hSS.text) && hES.shown && /Recommended first: Brahmastra: EV user \(your status: Not started\)\.$/.test(hES.text) && !/backups take both/.test(hES.text),
      "the Submission supervisor pane says Submission backups take both; the EV supervisor pane names no backups (EV backups take the supervisor one only)", [hSS.text, hES.text]);
    await p.click('#certBra .certtile[data-bra="sup"]'); await p.waitForTimeout(80);
    // all wrong: no certificate
    await p.click('#certBra .certtile[data-bra="ar"]');
    const r0 = await C.takeTest(p, "Asha Rao", 0);
    t.check(r0.n === 30 && !(await p.evaluate(() => certLoad().train["bra:ar"])) && !a.calls.some(c => c.action === "cert-log"), "AR user: all wrong gives no certificate and logs nothing", r0.n);
    const rev = await p.evaluate(() => { const rows = [...document.querySelectorAll(".certpane:not([hidden]) .missrow")]; return { n: rows.length, full: rows.every(r => /Your answer:/.test(r.textContent) && /Why the right answer:/.test(r.textContent) && r.querySelector("[data-les]")), last: certLoad().last["bra:ar"] }; });
    t.check(rev.n === 30 && rev.full && rev.last && rev.last.n === 30, "AR user: after the test (result saved first), all 30 missed questions are reviewed with the right answer, why, and the topic", { n: rev.n, full: rev.full });
    const tile2 = await p.evaluate(() => document.querySelector('#certTiles .certtile[data-t="bra"] .cts').textContent);
    t.check(/AR user Last try 0% · AR supervisor Not started/.test(tile2), "the main Brahmastra tile shows the last try of AR user and the supervisor status", tile2);
    t.check(!a.errors.length, "certification tiles: no page errors", a.errors);
    await a.browser.close();
  }
  for (const [id, title] of [["ar", "Brahmastra: AR user"], ["sup", "Brahmastra: AR supervisor, account leader and AR backup"], ["posting", "Brahmastra: Posting user"], ["postsup", "Brahmastra: Posting supervisor and team lead"], ["submission", "Brahmastra: Submission user"], ["subsup", "Brahmastra: Submission supervisor and team lead"], ["ev", "Brahmastra: EV user"], ["evsup", "Brahmastra: EV supervisor and team lead"]]) {
    const a = await C.openCert({ signedIn: false });
    const acc = Object.assign(C.accessFor(a.g), { trainee: "Asha Rao", once: true, used: false });
    const p = a.page;
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    await p.evaluate(b => { showPanel("certPanel"); certOpen("bra", b); }, id);
    const res = await C.takeTest(p, "Asha Rao", "all"); await p.waitForTimeout(800);
    const tr = await p.evaluate(k => certLoad().train[k], "bra:" + id);
    const gen = await p.evaluate(b => (window.__qs || []).filter(q => q.gen === b).length, id);
    const wantGen = { ar: 9, sup: 7, posting: 6, postsup: 6, submission: 6, subsup: 6, ev: 6, evsup: 6 }[id];
    t.check(gen === wantGen, title + ": the paper taken to the certificate has " + wantGen + " fresh claim scenarios", gen);
    t.check(res.n === 30 && tr && tr.pct === 100 && /^GK-B-[A-Z0-9]+-[A-Z0-9]{6}$/.test(tr.id) && tr.ver === r.version.server && /\d+\/\d+/.test(tr.areas || ""), title + ": 30 of 30 issues a certificate with a number, the Brahmastra version and the score by step", tr);
    const logs = a.calls.filter(c => c.action === "cert-log"), mails = a.calls.filter(c => c.action === "cert-mail");
    t.check(logs.length === 1 && logs[0].k === "bra:" + id && JSON.parse(a.g.props.get("CERTS_bra:" + id) || "{}").n === 1, title + ": the certificate is counted by the email script under its key", logs.map(l => l.k));
    t.check(await p.evaluate(() => /By step of the work day/.test((document.querySelector(".certpane:not([hidden]) .areas h4") || {}).textContent || "")), title + ": the result shows the score by step of the work day");
    t.check(mails.length === 1 && mails[0].k === "bra:" + id && a.g.sent.some(m => /Gurukul certificate/.test(m.subject || "") && (m.subject || "").indexOf(title) >= 0), title + ": the certificate is emailed", mails.map(m => m.k));
    t.check(await p.evaluate(() => certAccess().used), title + ": the approval is used up (one approval, one assessment)");
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    const text = await C.sheetText(p);
    t.check(/Certificate of Training/.test(text) && text.indexOf(title) >= 0 && /Asha Rao/.test(text) && /100% \(30 of 30 questions\)/.test(text) && /Pass mark 80%\./.test(text) && /Every step of the work day at 50% or more\. Can do in Brahmastra:/.test(text) && text.indexOf("Brahmastra " + r.version.server) >= 0 && new RegExp("the work day in " + r.steps[id].length + " steps").test(text) && !/By area/.test(text), title + ": the printout names the certificate, the person, the score, the number of steps and the Brahmastra version (the score by step stays on screen)", text.slice(0, 400));
    const can = await p.evaluate(b => Object.values(BRAHMASTRA_STEP_CAN[b]), id);
    t.check(can.length === r.steps[id].length && can.every(x => text.indexOf(x) >= 0), title + ": the printout lists what the certificate shows the holder can do, one short line per step of the work day", can.filter(x => text.indexOf(x) < 0));
    const scr = await p.evaluate(b => { const box = document.querySelector(".certpane:not([hidden]) .bracan"), crit = BRAHMASTRA_COMPETENCIES.filter(k => k.track === b && k.critical);
      return { box: !!box, title: box ? box.querySelector("summary").textContent : "", li: box ? box.querySelectorAll("li").length : 0, crit: crit.length, all: !!box && crit.every(k => box.textContent.indexOf(k.canDo) >= 0),
        steps: !!box && BRAHMASTRA_STEPS[b].every(st => [...box.querySelectorAll("p b")].some(e => e.textContent === st)), ok: /Cleared\./.test((document.querySelector(".certpane:not([hidden]) .verdict.ok") || {}).textContent || "") }; }, id);
    t.check(scr.box && scr.title === "What this certificate shows you can do in Brahmastra" && scr.li === scr.crit && scr.all && scr.steps && scr.ok, title + ": the result says Cleared and lists every must-know skill the certificate shows, grouped by step", scr);
    const old = await p.evaluate(k => { const c = certLoad(); c.train[k].ver = "2.100.0"; certSave(c); certRefresh(); const e = document.querySelector('.certpane[data-k="' + k + '"] .braver2'); return { shown: !e.hidden, text: e.textContent, hint: !!document.querySelector('.certpane[data-k="' + k + '"] .brafirst:not([hidden])') }; }, "bra:" + id);
    t.check(old.shown && /Brahmastra has changed since your certificate/.test(old.text) && /still counts/.test(old.text) && !old.hint, title + ": a certificate from an older Brahmastra shows a note for information only", old);
    /* a certificate issued before the step rule (no stepRule on its record) never met it: the print makes no such claim */
    t.check(tr.stepRule === 0.5, title + ": the certificate record says it was earned under the 50% step rule", tr.stepRule);
    await p.evaluate(k => { const c = certLoad(); delete c.train[k].stepRule; certSave(c); certRefresh(); }, "bra:" + id);
    await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200);
    const oldText = await C.sheetText(p);
    t.check(/Certificate of Training/.test(oldText) && /100% \(30 of 30 questions\)/.test(oldText) && !/Every step of the work day/.test(oldText) && !/Can do in Brahmastra/.test(oldText), title + ": an older certificate (before the step rule) prints without the step and can-do claims", oldText.slice(0, 300));
    const sup = C.dashAccessFor(a.g);
    const dg = a.g.post({ action: "dash-get", token: sup.token });
    t.check(dg.ok && dg.counts["bra:" + id] && dg.counts["bra:" + id].n === 1 && dg.holders.bra === 1, title + ": the Dashboard data counts it, with its own holders group", { c: dg.counts, h: dg.holders });
    t.check(!a.errors.length, title + ": no page errors", a.errors);
    await a.browser.close();
  }
  /* ── 4b. each Brahmastra certificate fits on one page: the printout (A4 landscape) and the PDF picture (inside the border).
     Served over http so the logo loads, as on the website. ── */
  {
    const { serveApp } = require("./helpers"), web = await serveApp();
    /* every live track, the Posting ones too */
    for (const id of ["ar", "sup", "posting", "postsup", "submission", "subsup", "ev", "evsup"]) {
      const a = await C.openCert({ signedIn: false, url: web.url });
      const acc = Object.assign(C.accessFor(a.g), { trainee: "Asha Rao", once: true, used: false });
      const p = a.page;
      await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
      await p.evaluate(b => { showPanel("certPanel"); certOpen("bra", b); }, id);
      await C.takeTest(p, "Asha Rao", "all"); await p.waitForTimeout(800);
      await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(300);
      await p.emulateMedia({ media: "print" });
      const tall = await p.evaluate(() => document.querySelector("#printSheet .certsheet").getBoundingClientRect().height * 25.4 / 96);
      const pdf = await p.pdf({ preferCSSPageSize: true });
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
      await p.emulateMedia({ media: "screen" });
      t.check(pages === 1 && tall <= 184, "bra:" + id + ": the printed certificate is one A4 landscape page, with room to spare (184 mm or less)", { pages, mm: Math.round(tall * 10) / 10 });
      const cv = await p.evaluate(async () => { const pane = document.querySelector(".certpane:not([hidden])"), s = certSpec(CERT_BY[pane.dataset.k], pane), mm = n => n * 150 / 25.4, px = n => n * 150 / 96; let lo = 1e9, hi = 0;
        const of = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x, X, Y) { lo = Math.min(lo, Y); hi = Math.max(hi, Y); return of.apply(this, arguments); };
        try { await certCanvas(s); } finally { CanvasRenderingContext2D.prototype.fillText = of; }
        return { lo: Math.round(lo), hi: Math.round(hi), top: Math.round(mm(12) + px(20)), bottom: Math.round(mm(12) + mm(182) - px(5) - px(10)) }; });
      t.check(cv.lo > cv.top && cv.hi < cv.bottom, "bra:" + id + ": in the PDF and email picture every line, the footer too, sits inside the double border", cv);
      t.check(!a.errors.length, "bra:" + id + ": one page check, no page errors", a.errors);
      await a.browser.close();
    }
    await web.close();
  }
  /* ── 4c. the step rule: 80% in total is not enough when a step of the work day is under 50% ── */
  {
    const a = await C.openCert({ signedIn: false });
    const acc = Object.assign(C.accessFor(a.g), { trainee: "Asha Rao", once: true, used: false });
    const p = a.page;
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    await p.evaluate(() => { showPanel("certPanel"); certOpen("bra", "ar"); });
    const rule = await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .fintext").textContent);
    t.check(/30 scenario questions/.test(rule) && /at least 2 questions in every step/.test(rule) && /80% or more in total AND 50% or more in every step/.test(rule) && /Not yet/.test(rule), "the certificate pane shows the pass rule before the start: 80% in total and 50% in every step", rule.slice(0, 300));
    /* unit: a paper of 30 at 85% or more with one step at 0% is Not yet; all right is Cleared */
    const u = await p.evaluate(() => {
      const c = braLive().find(x => x.id === "ar"), qs = buildBraCert(c), by = {}; qs.forEach(q => { by[q.area] = (by[q.area] || 0) + 1; });
      const step = Object.keys(by).sort((x, y) => by[x] - by[y])[0], picks = qs.map(q => ({ q: q, pick: q.area === step ? (q.correct + 1) % 4 : q.correct }));
      const ok = picks.filter(x => x.pick === x.q.correct).length, html = braStepsHTML(picks), right = qs.map(q => ({ q: q, pick: q.correct }));
      return { n: qs.length, step, k: by[step], pct: Math.round(ok / qs.length * 100), passed: braPassed(picks), weak: braWeakSteps(picks).map(a => a.area), notYet: /Not yet\./.test(html) && html.indexOf(step + " (0%)") >= 0, revise: /Steps to revise/.test(html) && /data-les=/.test(html.slice(html.indexOf("Steps to revise"))),
        cleared: braPassed(right) && /Cleared\./.test(braStepsHTML(right)), minStep: Math.min(...Object.values(by)),
        /* a step under 50% is named once, under Steps to revise, not also in the "read again" line */
        twice: ((html.match(/Read the Brahmastra topics for ([^<]*) again/) || [])[1] || "").indexOf(step) >= 0,
        verdict: (braVerdict(picks) || [])[0] || "", verdictRight: braVerdict(right),
        /* a paper saved before questions carried tr (resumed after the update) still finds its track */
        oldTrack: braPicksTrack(picks.map(x => ({ q: Object.assign({}, x.q, { tr: undefined }), pick: x.pick }))), oldCan: /bracan/.test(braStepsHTML(picks.map(x => ({ q: Object.assign({}, x.q, { tr: undefined }), pick: x.pick })))) };
    });
    t.check(u.n === 30 && u.pct >= 85 && !u.passed && u.weak.join() === u.step && u.notYet && u.revise && u.cleared && u.minStep >= 2 && !u.twice && u.verdict === "Not yet" && u.verdictRight === null && u.oldTrack === "ar" && u.oldCan, "step minimum: a paper of " + u.n + " at " + u.pct + "% with one step at 0% is Not yet (headline too), names the step once and its topics to revise; all right is Cleared; an old paper without tr still finds its track", u);
    /* the real flow: every question of the last step wrong, the rest right: no certificate, nothing counted */
    const res = await C.takeTest(p, "Asha Rao", { wrongLastArea: true }); await p.waitForTimeout(500);
    const st = await p.evaluate(() => ({ train: certLoad().train["bra:ar"] || null, last: certLoad().last["bra:ar"], v: (document.querySelector(".certpane:not([hidden]) .verdict.no") || {}).textContent || "",
      revise: document.querySelectorAll(".certpane:not([hidden]) .brarevise [data-les]").length, used: certAccess() && certAccess().used, head: (document.querySelector(".certpane:not([hidden]) .result h3") || {}).textContent || "" }));
    t.check(res.n === 30 && st.last && st.last.pct >= 80 && !st.train && /Not yet\./.test(st.v) && /below 50%/.test(st.v) && st.head === "Not yet" && st.revise > 0 && !a.calls.some(c => c.action === "cert-log") && st.used, "a real attempt at " + (st.last || {}).pct + "% with the last step all wrong gives no certificate, says Not yet (in the headline too, never Excellent) with the step and its topics, logs nothing, and uses the approval", st);
    t.check(!a.errors.length, "step rule: no page errors", a.errors);
    await a.browser.close();
  }
  /* ── 5. the Dashboard shows Brahmastra like the other areas ── */
  {
    const a = await C.openCert();
    const p = a.page;
    /* each certificate under a one-assessment approval of its own (an approval records one certificate) */
    const ones = Array.from({ length: 8 }, () => a.g.oneToken(C.EMAIL, "Live Person"));
    await p.evaluate(tk => { [["bra:ar", 95], ["bra:sup", 90], ["bra:posting", 92], ["bra:postsup", 91], ["bra:submission", 93], ["bra:subsup", 94], ["bra:ev", 96], ["bra:evsup", 97]].forEach((c, i) => certLog(c[0], "Live Person", c[1], "", tk[i])); }, ones);
    await p.waitForTimeout(600);
    await p.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await p.waitForTimeout(500);
    const d = await p.evaluate(() => ({ tile: [...document.querySelectorAll("#dashStats .dstat")].map(e => [e.querySelector(".dl").textContent, e.querySelector("b").textContent, e.querySelector("em").textContent]).find(x => x[0] === "Brahmastra"),
      bars: [...document.querySelectorAll("#dashCerts .drow")].map(e => [e.querySelector(".dn").textContent, e.querySelector("b").textContent]).filter(x => /Brahmastra/.test(x[0])),
      card: (document.querySelector('.dcard[data-id="brahmastra"]') || {}).textContent || "",
      row: [...document.querySelectorAll("#dashByProject tbody tr")].map(e => [...e.children].map(c => c.textContent)).find(x => x[0] === "Brahmastra"),
      sum: dashSummaryText(), recent: document.getElementById("dashRecent").textContent }));
    t.check(d.tile && d.tile[1] === "8" && d.tile[2] === "1 person", "Dashboard: a Brahmastra tile counts 8 certificates (bra:posting, bra:postsup, bra:submission, bra:subsup, bra:ev and bra:evsup included) held by 1 person", d.tile);
    t.check(d.bars.length === 8 && d.bars.every(x => x[1] === "1"), "Dashboard: one bar per Brahmastra track under By step", d.bars);
    t.check(/Brahmastra/.test(d.card) && /Tool training/.test(d.card), "Dashboard: Brahmastra has its own material card", d.card.slice(0, 120));
    t.check(d.row && d.row[4] === "8", "Dashboard: the project table has a Brahmastra column", d.row);
    t.check(/Brahmastra 8\)/.test(d.sum) && /Brahmastra: AR user/.test(d.recent), "Dashboard: the summary text and the recent list name Brahmastra", d.sum.split("\n")[1]);
    t.check(!a.errors.length, "Dashboard: no page errors", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  brahmastra test crashed  ->  " + e.stack); process.exitCode = 1; });
