/* Security checks for script 90.1 (tools/gurukul-email.gs): joining results by email, sign out,
   Dashboard row limits and removal, and the certificate check code.
   Each block plays the attack and then checks that honest use still works.
   Runs in the local harness (see gas-harness.js): nothing is sent anywhere, mail is only recorded.
   Made-up people and email IDs on example.com only. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const t = suite("Email script 90.1: joining results, sign out, Dashboard rows, check code");
const A = "asha.trainer@example.com", B = "bala@example.com", OUT = "mallory@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", " + B); return g; };
const HOUR = 3600000, MIN = 60000;
const cacheN = (g, k) => { const e = g.cacheMap.get(k); return e && e.exp > g.clock.now ? JSON.parse(e.v).n : 0; };
const lockClean = g => g.lock.held === false && g.lock.heldInMail === 0 && g.lock.heldInSleep === 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const supTok = (g, email, ms) => g.exp.token_(email || A, g.clock.now + (ms || 12 * HOUR), "sup", "", "");
const GS = fs.readFileSync(path.join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8"), HEAD = GS.split("*/")[0];
const PAPERS = { "fresher-first": 40, "fresher-second": 39, "exp1-first": 20, "exp1p-first": 20, "exp1-second": 17, "exp1p-second": 20 };
/* a joining result as the page sends it */
const jr = (g, o) => g.post(Object.assign({ action: "join-result", trainer: A, name: "Test Candidate", paper: "exp1-first", score: 16, n: 20, startedAt: g.clock.now - 11 * MIN, at: g.clock.now - MIN, tries: 1 }, o));
const joinMails = g => g.sent.filter(m => /joining assessment/.test(m.subject));
const joins = g => JSON.parse(g.props.get("JOIN_RECENT") || '{"n":0,"list":[]}');

/* ── 1. join-result: what is accepted and what is refused ── */
{
  const g = fresh();
  const ok = Object.keys(PAPERS).map(p => jr(g, { paper: p, n: PAPERS[p], score: PAPERS[p] }));
  t.check(ok.every(r => same(r, { ok: true })) && joinMails(g).length === 6, "honest: each of the six joining assessments, with its own number of questions, is accepted and mailed", ok);
  const src = fs.readFileSync(path.join(__dirname, "..", "joining.js"), "utf8");
  const J = new Function("certCleanName", src + ";return {JOINING}")(s => s).JOINING;
  const mine = g.run("JSON.stringify(JOIN_PAPERS)"), theirs = {};
  J.papers.forEach(p => { theirs[p.id] = [p.sections.reduce((a, s) => a + s.qs.length, 0), p.title]; });
  t.check(mine === JSON.stringify(theirs), "the script knows the same six assessments as joining.js: same ids, question counts and titles", { mine, theirs });
  const before = g.sent.length, e = o => jr(g, o).error;
  t.check(["nope", "", "constructor", "__proto__", "toString", "EXP1-FIRST", null, 7, ["exp1-first"]].every(p => e({ paper: p }) === "bad-paper"), "attack: an assessment the script does not know (also constructor and __proto__) is refused as bad-paper");
  t.check([19, 21, 40, "20", null, undefined, 20.5].every(n => e({ n }) === "bad-score"), "attack: a number of questions that is not the one of that assessment is refused as bad-score");
  t.check([-1, 21, 1.5, "16", null, undefined, NaN, Infinity, [16], true].every(s => e({ score: s }) === "bad-score"), "attack: a score below 0, above the number of questions, not whole or not a number is refused as bad-score");
  t.check(["", "not an email", "a@b", "x@example.com, " + A, A + "\n" + B, "<" + A + ">", null, { a: 1 }, "a".repeat(120) + "@example.com"].every(x => e({ trainer: x }) === "bad-email"), "attack: a trainer email ID that is not one plain address (two addresses, a line break, too long) is refused as bad-email");
  t.check(["", "!!! ???", "   ", null, { a: 1 }].every(x => e({ name: x }) === "no-name"), "a name of only symbols, or no name, is refused as no-name");
  t.check(g.sent.length === before && lockClean(g), "none of the refused requests sent a mail or left the lock held", g.lock);
  const h = load(); h.props.set("CERT_EMAILS", "");
  t.check(jr(h).error === "no-list" && jr(h, { trainer: OUT }).error === "no-list", "with no approved list set up the answer is no-list for every email ID");
  /* the pass mark and the result are the script's own: the request cannot set them */
  const k = fresh(); jr(k, { score: 3, pct: 100, passed: true, result: "Passed" });
  t.check(/Score: 3 of 20 \(15%\)/.test(k.sent[0].body) && /Result: Not passed/.test(k.sent[0].body), "attack: a made-up pct or passed field in the request is ignored: the script works out the result", k.sent[0].body);
}

/* ── 2. join-result: the mail ── */
{
  const g = fresh(); jr(g);
  const m = g.sent[0];
  t.check(g.sent.length === 1 && m.to === A && !m.cc && !m.bcc && !m.replyTo && !m.htmlBody && m.name === "Purview Gurukul", "honest: one plain text mail goes to the trainer and to nobody else", m);
  t.check(/Name \(as typed\): Test Candidate\n/.test(m.body) && /Assessment: Experienced, up to 1 year: first assessment\n/.test(m.body) && /Score: 16 of 20 \(80%\)\n/.test(m.body) && /Result: Passed\n/.test(m.body) && /Pass mark: 80%\n/.test(m.body), "the mail names the person, the assessment, the score, Passed and the pass mark", m.body);
  t.check(/Started: 2026-11-25 09:49 UTC\n/.test(m.body) && /Finished: 2026-11-25 09:59 UTC\n/.test(m.body) && /Attempt on that device: 1\n/.test(m.body), "the mail shows the start and finish time and the attempt number", m.body);
  t.check(/reported by the candidate's browser/.test(m.body) && /not verified/.test(m.body) && /show you the result screen/.test(m.body) && /typed by the candidate and is not checked/.test(m.body), "the mail says the score is reported by the candidate's browser, is not verified, and to ask for the result screen");
  t.check(m.subject === "Gurukul joining assessment result", "the subject is a fixed text: no name, no score and no result", m.subject);
  {
    /* a typed name cannot read like a result in the subject, and is kept short */
    const f = fresh(); jr(f, { name: "Test Candidate. PASSED 40 of 40. Verified by Gurukul 2026 12345", score: 0 });
    const fm = f.sent[0], kept = joins(f).list[0].name;
    t.check(fm.subject === "Gurukul joining assessment result" && /Score: 0 of 20 \(0%\)\nResult: Not passed/.test(fm.body), "attack: a name written like a result never reaches the subject, and the body shows the true score", fm.subject);
    t.check(kept === "Test Candidate. PASSED 40 of 40. Verified by Gurukul" && (kept.match(/\d/g) || []).length === 4, "attack: the name keeps at most 4 digits", kept);
    jr(f, { name: "N".repeat(200) });
    t.check(joins(f).list[0].name === "N".repeat(60), "attack: a long name is cut to 60 characters");
    t.check(jr(f, { name: "\u0301".repeat(80) }).error === "no-name" && jr(f, { name: "a" + "\u0301".repeat(30) }).error === "no-name" && jr(f, { name: "12345" }).error === "no-name", "attack: a name of accent marks only, of mostly accent marks, or of digits only is refused as no-name");
    t.check(jr(f, { name: "\u0906\u0936\u093e \u0936\u094d\u0930\u0940 Jos\u00e9 \u0e19\u0e35\u0e49" }).ok === true, "honest: names in Hindi, Thai and with accents are accepted");
  }
  jr(g, { score: 15 });
  t.check(/Score: 15 of 20 \(75%\)/.test(g.sent[1].body) && /Result: Not passed\n/.test(g.sent[1].body), "15 of 20 is Not passed", g.sent[1].body);
  jr(g, { paper: "exp1-second", n: 17, score: 14 }); jr(g, { paper: "exp1-second", n: 17, score: 13 });
  t.check(/Result: Passed/.test(g.sent[2].body) && /Result: Not passed/.test(g.sent[3].body), "14 of 17 (82%) passes and 13 of 17 (76%) does not: the pass mark is 80% of the questions");
  jr(g, { name: "Evil\u202e www.evil.example.com/login\nBcc: x@example.com <b>https://evil.example.com</b>", tries: 3 });
  const x = g.sent[4];
  t.check(!/[\u202e<>@]/.test(x.subject) && !/\n/.test(x.subject) && !/www\.evil|evil\.example|https:\/\/|Bcc: x@/.test(x.subject + x.body) && x.body.split("\n").filter(l => /^Bcc/i.test(l)).length === 0 && x.to === A, "attack: a name with a link, a line break, a mail header and a reading-direction mark arrives as plain text on one line", { s: x.subject });
  t.check(/Attempt on that device: 3\n/.test(x.body), "the attempt number is shown as sent when it is a whole number from 1 to 99");
  /* odd times and attempt numbers never refuse */
  const odd = [{ startedAt: "x", at: null }, { startedAt: g.clock.now, at: g.clock.now - 5 }, { startedAt: 1, at: g.clock.now }, { at: g.clock.now + 3 * 24 * HOUR, startedAt: g.clock.now + 3 * 24 * HOUR - MIN }, { startedAt: undefined, at: undefined }, { startedAt: Infinity, at: NaN }];
  const before = g.sent.length, rs = odd.map(o => jr(g, Object.assign({ tries: 1000 }, o)));
  t.check(rs.every(r => same(r, { ok: true })) && g.sent.slice(before).every(m2 => /Started: not given\nFinished: not given\nAttempt on that device: 1\n/.test(m2.body)), "odd times or an odd attempt number never refuse the result: the mail says not given and attempt 1", rs);
  t.check(lockClean(g) && g.lock.taken > 0, "the lock was never held while a mail went out or during the wait", g.lock);
}

/* ── 3. join-result: an email ID that is not approved gets exactly the same answer ── */
{
  const a = fresh(), u = fresh();
  const ra = jr(a), ru = jr(u, { trainer: OUT });
  t.check(same(ra, { ok: true }) && same(ra, ru) && Object.keys(ru).join() === "ok", "attack: the reply for an email ID that is not approved is the same as for one that is, and holds only ok", { ra, ru });
  t.check(a.sent.length === 1 && u.sent.length === 0, "the unlisted email ID gets no mail", u.sent);
  t.check(joins(a).list.length === 1 && !u.props.has("JOIN_RECENT"), "only the result for an approved trainer is kept: the unlisted one stores nothing", [...u.props.keys()]);
  t.check(cacheN(a, "joinper:" + A) === 1 && cacheN(u, "joinper:" + OUT) === 1 && cacheN(a, "joinday:" + A) === 1 && cacheN(u, "joinday:" + OUT) === 1 && cacheN(a, "joinburst") === 1 && cacheN(u, "joinburst") === 1, "both are counted the same way: per email ID for an hour and for 6 hours, and for everyone");
  t.check(a.slept.length === 1 && u.slept.length === 1 && a.slept[0] >= 2500 && a.slept[0] < 3000 && u.slept[0] >= 2500 && u.slept[0] < 3000, "both answer after the same padded wait", { a: a.slept, u: u.slept });
  t.check(!a.cacheMap.has("mailpending") && !u.cacheMap.has("mailpending"), "the mark for a mail on its way is taken back in both cases");
  t.check(a.lock.taken === u.lock.taken && lockClean(a) && lockClean(u), "both take the lock the same number of times and let it go", { a: a.lock, u: u.lock });
  t.check(same(a.logs, u.logs) && a.logs.length === 0, "nothing is written to the log for either", { a: a.logs, u: u.logs });
  t.check([...a.cacheMap.keys()].concat([...u.cacheMap.keys()]).every(k => /^(joinper:|joinday:)/.test(k) || k === "joinburst" || k === "mailpending"), "typed text is only ever after the colon of a cache key name", [...u.cacheMap.keys()]);
  /* refusals are the same too */
  for (const o of [{ paper: "x" }, { score: 99 }, { name: "" }]) t.check(same(jr(a, o), jr(u, Object.assign({ trainer: OUT }, o))), "a refused request (" + Object.keys(o)[0] + ") answers the same for both");
}

/* ── 4. join-result: limits ── */
for (const who of [A, OUT]) {
  const tag = who === A ? "approved" : "not approved";
  {
    const g = fresh(); let ok = 0;
    for (let i = 0; i < 40; i++) if (jr(g, { trainer: who, name: "Test Candidate " + String.fromCharCode(65 + i % 26) }).ok) ok++;
    const r = jr(g, { trainer: who });
    t.check(ok === 40 && r.ok === false && r.error === "limit", "attack (" + tag + "): the 41st joining result for one trainer email ID in an hour is refused as limit", { ok, r });
    t.check(jr(g, { trainer: who === A ? B : "other@example.com" }).ok === true, "(" + tag + ") another trainer email ID is not held up by it");
    t.check(g.logs.length === 1 && g.logs[0].text === "gurukul event: join-result limit", "(" + tag + ") the log line holds only the action and the answer", g.logs);
    g.clock.now += 61 * MIN; for (let i = 0; i < 40; i++) if (jr(g, { trainer: who }).ok) ok++;
    g.clock.now += 61 * MIN;
    const r2 = jr(g, { trainer: who });
    t.check(ok === 80 && r2.error === "limit", "attack (" + tag + "): the 81st in 6 hours is refused as limit, even in a new hour", { ok, r2 });
    g.clock.now += 6 * HOUR;
    t.check(jr(g, { trainer: who }).ok === true, "(" + tag + ") after 6 hours results go through again");
    t.check((who === A ? joinMails(g).filter(m => m.to === A).length === 81 : g.sent.length === 0) && lockClean(g), "(" + tag + ") mail went out only for the approved email ID", joinMails(g).length);
  }
  {
    const g = fresh(); let ok = 0;
    for (let i = 0; i < 150; i++) if (jr(g, { trainer: "t" + i + "@example.com" }).ok) ok++;
    t.check(ok === 150 && jr(g, { trainer: who }).ok === true, "attack (" + tag + "): 150 results in 10 minutes from made-up email IDs do not switch joining results off for an honest candidate");
    for (let i = 151; i < 300; i++) if (jr(g, { trainer: "t" + i + "@example.com" }).ok) ok++;
    const r = jr(g, { trainer: who });
    t.check(ok === 299 && r.error === "busy" && g.sent.length === (who === A ? 1 : 0), "attack (" + tag + "): after 300 results in 10 minutes the next one is refused as busy (a safety stop), and the made-up ones sent no mail", { ok, r });
    t.check(g.post({ action: "otp-send", email: A, name: "Test Candidate" }).ok === true && g.post({ action: "otp-send", email: A, purpose: "self" }).ok === true, "(" + tag + ") a flood of joining results does not stop OTPs");
    g.clock.now += 11 * MIN;
    t.check(jr(g, { trainer: who }).ok === true, "(" + tag + ") 10 minutes later results go through again");
  }
  {
    const low = fresh({ quotaLeft: 40 }), fine = fresh({ quotaLeft: 41 });
    const r = jr(low, { trainer: who }), r2 = jr(fine, { trainer: who });
    t.check(same(r, { ok: true }) && same(r2, { ok: true }) && low.sent.length === 0 && fine.sent.length === (who === A ? 1 : 0), "(" + tag + ") with 40 of the day's emails left a joining result gets the same answer as always and no mail goes out; with 41 the mail goes", { r, r2 });
    t.check(low.slept.length === 1 && low.slept[0] >= 2500 && cacheN(low, "joinper:" + who) === 1 && cacheN(low, "joinburst") === 1 && !low.cacheMap.has("mailpending") && lockClean(low), "(" + tag + ") ...after the same wait, counted the same, with no mail mark left", low.slept);
  }
}
{
  /* joining mail can never take the day's mail below 40, and OTPs still go out afterwards */
  const g = fresh({ quotaLeft: 100, quotaCounts: true }); let ok = 0, last = null;
  for (let i = 0; i < 70; i++) { last = jr(g, { trainer: i % 2 ? A : B }); if (last.ok) ok++; }
  t.check(ok === 70 && g.quota.left === 40 && joinMails(g).length === 60 && same(last, { ok: true }), "attack: joining mail stops when 40 of the day's emails are left (60 sent of 100), and the answer never changes", { ok, left: g.quota.left });
  /* the day's mail must not tell who is approved: the same 70 requests to an email ID that is not approved read the same */
  const u = fresh({ quotaLeft: 100, quotaCounts: true }), ra = [], ru = [], a2 = fresh({ quotaLeft: 100, quotaCounts: true });
  for (let i = 0; i < 70; i++) { if (i === 35) { a2.clock.now += 61 * MIN; u.clock.now += 61 * MIN; } ra.push(jr(a2, { trainer: A })); ru.push(jr(u, { trainer: OUT })); }
  t.check(same(ra, ru) && joinMails(a2).length === 60 && u.sent.length === 0 && same(a2.slept.map(x => x >= 2500), u.slept.map(x => x >= 2500)), "attack: 70 results to an approved and to an unapproved email ID get the same answers and waits when the day's mail runs short", { a: ra.filter(r => r.ok).length, u: ru.filter(r => r.ok).length });
  t.check(a2.logs.every(l => l.text === "gurukul event: join-result no-mail") && a2.logs.length === 10 && joins(a2).list.filter(e => e.m === 0).length === 10, "the 10 results that got no mail are still listed for the Dashboard (marked) and the owner's log says so");
  const o1 = g.post({ action: "otp-send", email: A, name: "Test Candidate" }), o2 = g.post({ action: "otp-send", email: B, purpose: "self" });
  t.check(o1.ok === true && o2.ok === true && g.quota.left === 38, "an assessment OTP and a Dashboard OTP still go out afterwards", { o1, o2 });
}
{
  /* the mail fails: the answer, the wait and the counts are those of every other request (also of an email ID that is not approved) */
  const g = fresh({ mailFails: true }), u = fresh({ mailFails: true });
  const r = jr(g), ru = jr(u, { trainer: OUT });
  t.check(same(r, { ok: true }) && same(ru, r) && g.slept.length === 1 && u.slept.length === 1 && cacheN(g, "joinper:" + A) === 1 && cacheN(g, "joinday:" + A) === 1 && cacheN(g, "joinburst") === 1 && cacheN(u, "joinper:" + OUT) === 1 && !g.cacheMap.has("mailpending") && !u.cacheMap.has("mailpending"), "when the mail cannot be sent the answer is the same as always, for an approved and an unapproved email ID", { r, ru });
  t.check(joins(g).list.length === 1 && joins(g).list[0].m === 0 && !u.props.has("JOIN_RECENT") && g.logs.some(l => l.text === "gurukul event: join-result no-mail") && u.logs.length === 0, "the result is still listed for the Dashboard, marked as not mailed, and the owner's log says so");
  t.check(lockClean(g), "the lock is free afterwards", g.lock);
}
{
  /* two results at the same moment: the second starts while the first mail is going out */
  const g = fresh(); const M = g.run("MailApp"), real = M.sendEmail; let inner = null, went = false;
  M.sendEmail = function (m) { if (!went) { went = true; inner = jr(g, { name: "Second Candidate" }); } return real.call(this, m); };
  const r = jr(g);
  t.check(r.ok === true && inner && inner.ok === true && cacheN(g, "joinper:" + A) === 2 && cacheN(g, "joinburst") === 2 && joins(g).n === 2 && !g.cacheMap.has("mailpending"), "two results at the same moment are both counted, mailed and kept", { r, inner, n: cacheN(g, "joinper:" + A) });
  t.check(lockClean(g) && g.lock.refused === 0, "the lock was not held during either mail", g.lock);
  /* 41 at the same moment cannot all pass: each one is checked and counted under the lock before its mail */
  const h = fresh(); const M2 = h.run("MailApp"), real2 = M2.sendEmail; let depth = 0, oks = 0;
  M2.sendEmail = function (m) { if (depth < 45) { depth++; if (jr(h).ok) oks++; } return real2.call(this, m); };
  if (jr(h).ok) oks++;
  t.check(oks === 40 && joinMails(h).length === 40, "attack: 46 results started inside one another still stop at 40 for one trainer", { oks, mails: joinMails(h).length });
}

/* ── 5. join-result: what is kept for the Dashboard ── */
{
  const g = fresh();
  for (let i = 0; i < 45; i++) { if (i === 40) g.clock.now += 61 * MIN; jr(g, { name: "Test Candidate " + String.fromCharCode(65 + i % 26) + String.fromCharCode(65 + Math.floor(i / 26)), score: i % 21 }); }
  const o = joins(g);
  t.check(o.n === 45 && o.list.length === 20 && o.list[0].s === 44 % 21 && o.list[19].s === 25 % 21, "45 results for one trainer keep the newest 20, newest first, and the count says 45", { n: o.n, len: o.list.length });
  {
    /* many made-up results for one trainer cannot push out the rows of another trainer */
    const f = fresh();
    for (let i = 0; i < 5; i++) jr(f, { trainer: B, name: "Real Candidate " + "ABCDE"[i] });
    for (let i = 0; i < 40; i++) jr(f, { name: "Made Up" });
    const l = joins(f).list;
    t.check(l.length === 25 && l.filter(e => e.by === "bala").length === 5 && l.filter(e => e.by === "asha.trainer").length === 20, "attack: 40 made-up results for one trainer leave the 5 rows of another trainer in the list", l.length);
    for (const w of ["c", "d"]) { f.setList(A + ", " + B + ", c@example.com, d@example.com"); for (let i = 0; i < 20; i++) jr(f, { trainer: w + "@example.com" }); }
    t.check(joins(f).list.length === 40, "the list never holds more than 40 rows");
  }
  t.check(same(Object.keys(o.list[0]).sort(), ["by", "n", "name", "p", "s", "t"]) && o.list[0].by === "asha.trainer" && o.list[0].p === "exp1-first" && o.list[0].n === 20 && /^\d{4}-\d{2}-\d{2}T/.test(o.list[0].t), "an entry holds the time, assessment, name, score, number of questions and 12 characters of the trainer email ID, and nothing else", o.list[0]);
  for (let i = 0; i < 300; i++) jr(g, { trainer: "s" + i + "@example.com", name: "Stranger " + i });
  t.check(same(joins(g), o), "attack: results for email IDs that are not approved never reach the stored list", joins(g).n);
  const d = g.post({ action: "dash-get", token: supTok(g) });
  t.check(d.ok === true && same(d.joins, o) && ["email", "projects", "counts", "holders", "recent", "version"].every(k => k in d), "dash-get carries the joining list next to what it showed before", Object.keys(d));
  t.check(g.post({ action: "dash-get", token: g.oneToken(A, "Test Candidate") }).error === "no-access" && g.post({ action: "dash-get" }).error === "no-access", "the list is not shown without a supervisor's own sign-in");
  /* long names in a script that needs 4 bytes a letter: the property stays under its limit */
  const h = fresh(), long = "\u{20000}".repeat(60);
  for (let i = 0; i < 40; i++) jr(h, { name: "\u{20000}".repeat(80), trainer: i % 2 ? A : B });
  const raw = h.props.get("JOIN_RECENT"), p = JSON.parse(raw);
  t.check(Buffer.byteLength(raw) <= 8 * 1024 && p.n === 40 && p.list.length >= 10 && p.list.length < 40 && p.list.every(e => e.name === long), "attack: 40 results with long names of 4 bytes a letter stay under 8 KB (the oldest are dropped, a name is cut to 60 whole characters)", { bytes: Buffer.byteLength(raw), len: p.list.length });
  /* an odd stored value does not break the Dashboard or the next result */
  for (const bad of ["not json", "[1,2]", "null", '{"n":"x","list":7}', '"text"']) {
    const k = fresh(); k.props.set("JOIN_RECENT", bad);
    const dg = k.post({ action: "dash-get", token: supTok(k) });
    t.check(dg.ok === true && Array.isArray(dg.joins.list) && dg.joins.list.length === 0 && typeof dg.joins.n === "number" && jr(k).ok === true && joins(k).list.length === 1, "an odd stored value (" + bad + ") reads as an empty list and the next result is kept", dg.joins);
  }
}

/* ── 6. sign out: the token is refused from then on ── */
{
  const g = fresh(); g.props.set("STAFF_ROSTER", "{}");
  const tok = supTok(g), tok2 = supTok(g, A, 11 * HOUR), one = g.oneToken(A, "Test Candidate"), one2 = g.oneToken(A, "Second Candidate");
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(300, 32)]).toString("base64");
  const calls = (tk, name) => ({
    "dash-get": { action: "dash-get", token: tk }, "dash-save": { action: "dash-save", token: tk, id: "abw", status: "yes" }, "dash-delete": { action: "dash-delete", token: tk, id: "abw" },
    "cert-log": { action: "cert-log", token: tk, k: "rcm", name: name, pct: 90 }, "cert-mail": { action: "cert-mail", token: tk, k: "rcm", name: name, title: "RCM", file: "c.pdf", pdf: pdf },
    "cert-check": { action: "cert-check", token: tk, name: name, k: "rcm", pct: 90, day: "2026-11-25", code: "AAAAA-AAAAA" } });
  t.check(g.post(calls(tok)["dash-get"]).ok === true && g.exp.tokenInfo_({ token: one }) !== null, "honest: before sign out the tokens work");
  const so = g.post({ action: "sign-out", token: tok }), so1 = g.post({ action: "sign-out", token: one });
  t.check(same(so, { ok: true }) && same(so1, { ok: true }), "sign-out answers ok", { so, so1 });
  const after = Object.keys(calls(tok)).map(a => g.post(calls(tok, "Test Candidate")[a]).error);
  t.check(after.every(e => e === "no-access") && after.length === 6, "attack: a signed-out supervisor token is refused on dash-get, dash-save, dash-delete, cert-log, cert-mail and cert-check", after);
  const after1 = ["cert-log", "cert-mail", "dash-get"].map(a => g.post(calls(one, "Test Candidate")[a]).error);
  t.check(after1.every(e => e === "no-access") && !g.props.has("CERTS_rcm") && g.sent.length === 0, "attack: a signed-out one-assessment token records no certificate and mails none", after1);
  t.check(g.exp.tokenInfo_({ token: tok }) === null && g.exp.tokenInfo_({ token: one }) === null, "tokenInfo_ gives nothing for both");
  t.check(g.post(calls(tok2)["dash-get"]).ok === true && g.post(calls(one2, "Second Candidate")["cert-log"]).ok === true, "honest: another sign-in of the same supervisor, and another person's approval, still work");
  const raw = g.props.get("TOKEN_DENY"), m = JSON.parse(raw);
  t.check(Object.keys(m).length === 2 && Object.keys(m).every(k => /^[A-Za-z0-9+/]{16}$/.test(k)) && raw.indexOf(tok.split(".")[1].slice(0, 12)) < 0 && raw.indexOf(tok.split(".")[0].slice(0, 12)) < 0 && raw.indexOf("asha") < 0, "what is kept is a fingerprint and an end time: no token, no email ID", raw);
  t.check(Object.keys(m).map(k => m[k]).sort().join() === [g.clock.now + 4 * HOUR, g.clock.now + 12 * HOUR].join(), "each mark lasts until the token would have ended anyway", m);
  t.check(![...g.cacheMap.keys()].some(k => /deny/i.test(k)), "the mark is not in the cache, where it could be pushed out or end early");
  g.clock.now += 7 * HOUR;
  t.check(g.post(calls(tok)["dash-get"]).error === "no-access", "7 hours later (past the 6 hours a cache entry lasts) the signed-out supervisor token is still refused");
  g.cacheMap.clear();
  t.check(g.post(calls(tok)["dash-get"]).error === "no-access", "attack: emptying the cache does not bring a signed-out token back");
  t.check(lockClean(g), "the lock is free", g.lock);
}
{
  /* tokens that are not valid add nothing */
  const g = fresh(); const good = supTok(g); g.post({ action: "sign-out", token: good });
  const before = g.props.get("TOKEN_DENY"), taken = g.lock.taken;
  const outTok = g.exp.token_(OUT, g.clock.now + HOUR, "sup", "", ""), oldTok = g.exp.token_(A, g.clock.now - 1, "sup", "", "");
  const bad = [undefined, "", "garbage", "a.b", good + "x", good.split(".")[0] + ".AAAA", outTok, oldTok, good, { a: 1 }, 12345, "x".repeat(50000)];
  const rs = bad.map(x => g.post({ action: "sign-out", token: x }));
  t.check(rs.every(r => same(r, { ok: true })), "a bad, ended, unlisted or already signed-out token gets the same ok answer", rs);
  t.check(g.props.get("TOKEN_DENY") === before && g.lock.taken === taken, "attack: none of them stored anything or took the lock: strangers cannot fill the list");
  /* marks past their end are dropped at the next sign out */
  const h = fresh(); const short = supTok(h, A, 2 * MIN), longer = supTok(h, A, HOUR);
  h.post({ action: "sign-out", token: short }); h.clock.now += 3 * MIN; h.post({ action: "sign-out", token: longer });
  const m = JSON.parse(h.props.get("TOKEN_DENY"));
  t.check(Object.keys(m).length === 1 && m[Object.keys(m)[0]] === h.clock.now - 3 * MIN + HOUR, "a mark past its end is dropped at the next sign out", m);
  /* an odd stored value does not break sign-in or sign out */
  for (const odd of ["not json", "[]", "null", '{"x":"y","__proto__":{"a":1}}', "7"]) {
    const k = fresh(); k.props.set("TOKEN_DENY", odd); const tk = supTok(k);
    const ok1 = k.post({ action: "dash-get", token: tk }).ok === true; k.post({ action: "sign-out", token: tk });
    t.check(ok1 && k.post({ action: "dash-get", token: tk }).error === "no-access" && Object.keys(JSON.parse(k.props.get("TOKEN_DENY"))).length === 1, "an odd stored value (" + odd + ") refuses nobody and is cleaned at the next sign out");
  }
}
{
  /* the list is bounded */
  const g = fresh(); const toks = [];
  for (let i = 0; i < 205; i++) toks.push(supTok(g, i % 2 ? A : B, (i + 1) * MIN));
  toks.forEach(x => g.post({ action: "sign-out", token: x }));
  const raw = g.props.get("TOKEN_DENY"), m = JSON.parse(raw);
  t.check(Object.keys(m).length === 200 && Buffer.byteLength(raw) < 9 * 1024, "205 sign outs leave 200 marks, under 9 KB", { n: Object.keys(m).length, bytes: Buffer.byteLength(raw) });
  t.check(Math.min.apply(null, Object.keys(m).map(k => m[k])) === g.clock.now + 6 * MIN && toks.slice(5).every(x => g.exp.tokenInfo_({ token: x }) === null), "the 5 that were dropped are the ones closest to their end; the other 200 stay refused");
}
{
  /* the token form and the secret are unchanged: a token built by hand the version 88 way is accepted */
  const g = fresh(); g.exp.token_(A, 1, "sup", "", "");   // makes the secret
  const secret = g.props.get("GK_SECRET"), until = g.clock.now + HOUR;
  const body = Buffer.from(["v2", A, until, "sup", "", ""].join("|")).toString("base64").replace(/\+/g, "-").replace(/\//g, "_");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64").replace(/\+/g, "-").replace(/\//g, "_");
  const info = g.exp.tokenInfo_({ token: body + "." + sig });
  t.check(info && info.email === A && info.kind === "sup" && info.until === until && g.exp.token_(A, until, "sup", "", "") === body + "." + sig, "the token form is the one of version 88: v2, the same fields, the same signature (nobody is signed out by the update)", info);
  t.check(!g.props.has("TOKEN_DENY") && [...g.props.keys()].sort().join() === "CERT_EMAILS,GK_SECRET", "checking a token writes nothing");
}

/* ── 7. dash-save: sizes and counts ── */
{
  const g = fresh(), tok = supTok(g);
  const save = o => g.post(Object.assign({ action: "dash-save", token: tok, id: "abw", status: "no", reason: "pending" }, o));
  const exact = save({ reason: "r".repeat(600), manager: "m".repeat(80), tl: "t".repeat(80), scope: Array(12).fill("s".repeat(20)), id: "a".repeat(40) });
  t.check(exact.ok === true && exact.row.reason.length === 600 && exact.row.scope.length === 12 && exact.id.length === 40, "honest: a reason of 600, names of 80, 12 scope items and an id of 40 are saved", exact.error);
  {
    /* every text inside its own limit, but together too much for one row: all rows share about 9 KB */
    const f = fresh(), ft = supTok(f), sv = o => f.post(Object.assign({ action: "dash-save", token: ft, status: "no" }, o));
    const all = sv({ id: "big", reason: "r".repeat(600), manager: "m".repeat(80), tl: "t".repeat(80), scope: Array(12).fill("s".repeat(60)) });
    const hindi = sv({ id: "hin", reason: "\u0905".repeat(500) });
    t.check(all.error === "too-large" && hindi.error === "too-large" && !f.props.has("DASH_PROJECTS"), "attack: a row with every text at its limit, or over 1400 bytes in another script, is refused as too-large", { all, hindi });
    let n = 0; for (let i = 0; i < 6; i++) if (sv({ id: "fill-" + i, reason: "r".repeat(600), scope: Array(12).fill("s".repeat(50)) }).ok) n++;
    const small = sv({ id: "abw", reason: "pending", manager: "Test Manager", scope: "AR follow-up, EV" });
    t.check(n === 6 && small.ok === true && Buffer.byteLength(f.props.get("DASH_PROJECTS")) < 9000, "attack: 6 rows of the largest size cannot fill the storage: an honest save still goes in", { n, small });
  }
  t.check(save({ scope: "s".repeat(60) + "," + Array(11).fill("x".repeat(60)).join(",") }).ok === true && save({ scope: ["a", "", " ", "b"].concat(Array(30).fill("")) }).ok === true, "honest: a comma separated scope at the limit, and a list with empty items, are saved");
  const before = g.props.get("DASH_PROJECTS");
  const big = { "reason of 601": { reason: "r".repeat(601) }, "manager of 81": { manager: "m".repeat(81) }, "team lead of 81": { tl: "t".repeat(81) }, "13 scope items": { scope: Array(13).fill("s") },
    "a scope item of 61": { scope: ["s".repeat(61)] }, "a scope text of 1,001": { scope: "s,".repeat(500) + "s" }, "51 raw scope items": { scope: Array(51).fill("") }, "a huge reason": { reason: "r".repeat(200000) } };
  for (const k of Object.keys(big)) { const r = save(big[k]); t.check(r.ok === false && r.error === "too-large", "attack: " + k + " is refused as too-large, not cut", r); }
  const longId = save({ id: "a".repeat(41) });
  t.check(longId.error === "bad-id", "attack: an id of 41 characters is refused as bad-id, not cut into another id", longId);
  t.check(g.props.get("DASH_PROJECTS") === before && lockClean(g), "none of the refused saves changed what is stored");
  t.check(g.logs.some(l => l.text === "gurukul event: dash-save too-large") && !g.logs.some(l => /rrrr|mmmm/.test(l.text)), "the log line holds only the action and the answer");
}
{
  const g = fresh(), tok = supTok(g), tokB = supTok(g, B);
  const save = (id, tk) => g.post({ action: "dash-save", token: tk || tok, id: id, status: "yes" });
  let ok = 0; for (let i = 0; i < 40; i++) if (save("p-" + i).ok) ok++;
  const r41 = save("p-40"), rB = save("made-up", tokB), rCtor = save("constructor");
  t.check(ok === 40 && r41.error === "too-large" && rB.error === "too-large" && rCtor.error === "too-large" && Object.keys(JSON.parse(g.props.get("DASH_PROJECTS"))).length === 40, "attack: the 41st different row is refused as too-large, for any supervisor and for the id constructor", { ok, r41, rB, rCtor });
  t.check(save("p-3").ok === true, "honest: a row that is already there can still be saved when the store is full");
  t.check(g.post({ action: "dash-delete", token: tok, id: "p-0" }).ok === true && save("p-40").ok === true, "honest: after one row is removed a new one fits");
}

/* ── 8. dash-delete ── */
{
  const g = fresh(), tok = supTok(g), one = g.oneToken(A, "Test Candidate");
  const save = id => g.post({ action: "dash-save", token: tok, id: id, status: "no", reason: "pending" });
  const del = (id, tk) => g.post({ action: "dash-delete", token: tk === undefined ? tok : tk, id: id });
  save("abw"); save("hagion");
  const before = g.props.get("DASH_PROJECTS");
  t.check(del("abw", one).error === "no-access" && del("abw", "").error === "no-access" && del("abw", "garbage.token").error === "no-access" && g.post({ action: "dash-delete", id: "abw" }).error === "no-access" && g.props.get("DASH_PROJECTS") === before, "attack: removing a row needs a supervisor's own sign-in (a one-assessment approval, no token and a bad token are refused)");
  t.check(["Bad Id!", "", "../x", "a".repeat(41), null].every(id => del(id).error === "bad-id") && g.props.get("DASH_PROJECTS") === before, "a bad id is refused as bad-id");
  const r = del("ABW");
  t.check(same(r, { ok: true, id: "abw" }) && same(Object.keys(JSON.parse(g.props.get("DASH_PROJECTS"))), ["hagion"]) && !("abw" in g.post({ action: "dash-get", token: tok }).projects), "honest: a supervisor removes a row and dash-get no longer shows it", r);
  const mid = g.props.get("DASH_PROJECTS"), n = cacheN(g, "dashsave:" + A);
  const unk = [del("never-saved"), del("constructor"), del("abw")];
  t.check(unk.every((x, i) => x.ok === true) && g.props.get("DASH_PROJECTS") === mid && cacheN(g, "dashsave:" + A) === n, "an id that is not stored (also constructor) answers ok and writes nothing", unk);
  t.check(lockClean(g), "the lock is free", g.lock);
  /* shares the hourly count with dash-save */
  const h = fresh(), tk = supTok(h); let ok = 0;
  for (let i = 0; i < 30; i++) { if (h.post({ action: "dash-save", token: tk, id: "abw", status: "yes" }).ok) ok++; if (h.post({ action: "dash-delete", token: tk, id: "abw" }).ok) ok++; }
  const s61 = h.post({ action: "dash-save", token: tk, id: "abw", status: "yes" }), d61 = h.post({ action: "dash-delete", token: tk, id: "abw" });
  t.check(ok === 60 && s61.error === "busy" && d61.error === "busy", "saves and removals share one count of 60 an hour for one supervisor: the 61st is refused as busy", { ok, s61, d61 });
  h.clock.now += 61 * MIN;
  t.check(h.post({ action: "dash-save", token: tk, id: "abw", status: "yes" }).ok === true, "an hour later saving works again");
}

/* ── 9. the certificate check code ── */
{
  const g = fresh(), sup = supTok(g), TODAY = "2026-11-25";
  const log = (name, o) => g.post(Object.assign({ action: "cert-log", token: g.oneToken(A, name), k: "rcm", name: name, pct: 90, day: TODAY }, o));
  const r = log("Test Candidate");
  t.check(r.ok === true && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(r.code) && r.day === TODAY && "sign" in r && "managerSign" in r, "honest: a recorded certificate comes back with a check code like XXXXX-XXXXX and its date", r);
  const chk = o => g.post(Object.assign({ action: "cert-check", token: sup, name: "Test Candidate", k: "rcm", pct: 90, day: TODAY, code: r.code }, o));
  t.check(same(chk(), { ok: true, genuine: true }), "honest: the supervisor types the five details and the script says genuine", chk());
  t.check(chk({ name: "  test   CANDIDATE " }).genuine === true && chk({ code: r.code.toLowerCase() }).genuine === true && chk({ code: r.code.replace("-", "") }).genuine === true && chk({ code: " " + r.code.replace("-", " ") + " " }).genuine === true && chk({ code: r.code.replace(/0/g, "O").replace(/1/g, "l") }).genuine === true, "the name in other capitals and spacing, and the code in small letters, without the dash, or with O for 0, still check as genuine");
  const flip = r.code[0] === "A" ? "B" + r.code.slice(1) : "A" + r.code.slice(1);
  const wrong = { name: { name: "Test Candidatte" }, certificate: { k: "denials" }, score: { pct: 91 }, date: { day: "2026-11-24" }, code: { code: flip }, "short code": { code: r.code.slice(0, 9) }, "long code": { code: r.code + "A" }, "no code": { code: "" }, "code as a list": { code: [r.code, "x"] } };
  for (const k of Object.keys(wrong)) { const x = chk(wrong[k]); t.check(x.ok === true && x.genuine === false, "attack: a changed " + k + " is not genuine", x); }
  /* a certificate made up in the browser: 100% under another name, with the code of a real one */
  t.check(chk({ name: "Forged Person", pct: 100 }).genuine === false && chk({ pct: 100 }).genuine === false, "attack: the code of a real certificate does not fit a made-up name or a better score");
  /* who may check, and what is refused */
  t.check(chk({ token: g.oneToken(A, "Test Candidate") }).error === "no-access" && chk({ token: "" }).error === "no-access" && chk({ token: g.exp.token_(OUT, g.clock.now + HOUR, "sup", "", "") }).error === "no-access", "attack: a check needs a supervisor's own sign-in: an approval for one assessment cannot test codes");
  t.check(chk({ k: "qa:abw" }).error === "bad-key" && chk({ k: "nope" }).error === "bad-key" && ["90", 101, -1, 89.5, null, NaN].every(p => chk({ pct: p }).error === "bad-score") && ["25/11/2026", "2026-11-25T10:00", "", null, 20261125, ["2026-11-25"]].every(d => chk({ day: d }).error === "bad-date"), "a QA key is bad-key, a score that is not a whole number from 0 to 100 is bad-score, a date not written year-month-day is bad-date");
  t.check(!g.props.has("CERT_CHECK") && [...g.props.keys()].sort().join() === "APPROVAL_USED,CERTS_rcm,CERT_EMAILS,CERT_RECENT,GK_CERT_SECRET,GK_SECRET", "a check stores nothing (the other properties are from the certificate itself)", [...g.props.keys()]);
  /* the date: the person's own day if it is near, else the script's day */
  const near = log("Near Day", { day: "2026-11-26" }), far = log("Far Day", { day: "2026-11-20" }), odd = log("Odd Day", { day: "25/11/2026" }), none = log("No Day", { day: undefined }), fut = log("Future Day", { day: "2027-01-01" }), nan = log("Nan Day", { day: "2026-13-45" });
  t.check(near.day === "2026-11-26" && far.day === TODAY && odd.day === TODAY && none.day === TODAY && fut.day === TODAY && nan.day === TODAY, "the date sent by the page is used only within a day and a half; otherwise (or when it is missing or odd) the script's own day is used", [near.day, far.day, odd.day, none.day, fut.day, nan.day]);
  t.check(chk({ name: "Far Day", day: TODAY, code: far.code }).genuine === true && chk({ name: "Far Day", day: "2026-11-20", code: far.code }).genuine === false, "attack: a certificate cannot be dated back: the code fits only the day the script used");
  t.check(none.ok === true && /^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(none.code), "a page that sends no date (an older page) still gets a code");
  /* different certificates have different codes; the same details give the same code */
  const codes = [r.code, near.code, far.code, odd.code, none.code, fut.code, nan.code];
  t.check(new Set(codes).size === codes.length && g.run("certCode_('Test Candidate','rcm',90,'" + TODAY + "')") === r.code && g.run("certCode_('Test Candidate','rcm',91,'" + TODAY + "')") !== r.code, "each certificate has its own code, and the same details always give the same code");
  /* a refused cert-log gives no code */
  const low = log("Low Score", { pct: 79 }), used = (() => { const tk = g.oneToken(A, "Twice Person"); g.post({ action: "cert-log", token: tk, k: "rcm", name: "Twice Person", pct: 90 }); return g.post({ action: "cert-log", token: tk, k: "rcm", name: "Twice Person", pct: 100 }); })();
  t.check(low.error === "low" && !("code" in low) && used.error === "used" && !("code" in used), "attack: a score under the pass mark, or a second certificate on one approval, gets no code", { low, used });
  /* QA certificates get no code */
  const qa = g.post({ action: "cert-log", token: sup, k: "qa:abw", name: "Test Auditor", pct: 95, day: TODAY });
  t.check(same(qa, { ok: true, sign: "", managerSign: "" }), "a QA certificate is recorded as before and gets no code", qa);
  /* a check code is not a token signature */
  const body = sup.split(".")[0];
  t.check(g.exp.tokenInfo_({ token: body + "." + r.code }) === null && g.exp.tokenInfo_({ token: body + "." + r.code.replace("-", "") }) === null && g.post({ action: "dash-get", token: body + "." + r.code }).error === "no-access", "attack: a check code is not accepted as the signature of a token");
  /* another secret gives another code: a code cannot be made without the script's secret */
  const other = fresh(); other.exp.token_(A, 1, "sup", "", "");
  t.check(other.run("certCode_('Test Candidate','rcm',90,'" + TODAY + "')") !== r.code, "the code depends on the script's own secret");
  t.check(lockClean(g), "the lock is free", g.lock);
}
{
  /* guessing is limited */
  const g = fresh(), sup = supTok(g), supB = supTok(g, B); let ok = 0;
  const guess = (i, tk) => g.post({ action: "cert-check", token: tk || sup, name: "Test Candidate", k: "rcm", pct: 100, day: "2026-11-25", code: ("0000000000" + i).slice(-10) });
  for (let i = 0; i < 60; i++) if (guess(i).ok) ok++;
  const r61 = guess(61);
  t.check(ok === 60 && r61.ok === false && r61.error === "limit" && !("genuine" in r61), "attack: the 61st check by one supervisor in an hour is refused as limit", { ok, r61 });
  t.check(guess(1, supB).ok === true, "another supervisor can still check");
  g.clock.now += 61 * MIN;
  t.check(guess(2).ok === true, "an hour later checks work again");
  /* a refused request (bad key, bad score, no access) costs nothing */
  const h = fresh(), tk = supTok(h);
  for (let i = 0; i < 100; i++) h.post({ action: "cert-check", token: tk, name: "x", k: "nope", pct: 1, day: "2026-11-25", code: "x" });
  t.check(cacheN(h, "certcheck:" + A) === 0, "a refused check is not counted");
}

/* ── 10. the old actions answer as before, and the release notes ── */
{
  const g = fresh();
  t.check(g.get().version === "92.1" && g.post({ action: "dash-get", token: supTok(g) }).version === "92.1", "the script says it is version 92.1, on its URL and in dash-get", g.get());
  t.check(same(Object.keys(g.get()).sort(), ["dash", "feedback", "ok", "otp", "service", "version"]), "the script URL shows nothing new");
  t.check(g.post({ action: "join-results" }).error === "bad-action" && g.post({ action: "signout" }).error === "bad-action" && g.sent.length === 0, "a misspelled new action is refused as bad-action and mails nothing");
  /* a join-result or sign-out request never becomes feedback, even with a message field */
  const r = g.post({ action: "join-result", trainer: OUT, name: "Test Candidate", paper: "exp1-first", score: 20, n: 20, message: "This would be mailed as feedback by a very old script." });
  t.check(same(r, { ok: true }) && g.sent.length === 0, "a joining result never reaches the feedback mail");
  const v = g.login(A);
  t.check(v.ok === true && v.kind === "one" && same(Object.keys(v).sort(), ["email", "hours", "kind", "manager", "name", "ok", "token", "trainee"]), "OTP sign-in answers as before", Object.keys(v));
  const acts = [...GS.matchAll(/d\.action === "([a-z-]+)"/g)].map(m => m[1]).sort();
  t.check(same(acts, ["cert-check", "cert-log", "cert-mail", "dash-delete", "dash-get", "dash-save", "join-result", "otp-send", "otp-verify", "sign-out"]), "the script has its six old actions and the four new ones", acts);
  t.check(g.run("JSON.stringify(LOG_EVENTS)") === JSON.stringify(["too-many", "limit", "limit-person", "busy", "quota", "no-access", "used", "too-large", "bad-action"]), "the list of answers that are logged is unchanged");
  const code = GS.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  t.check(!/\b(Session|UrlFetchApp|DriveApp|SpreadsheetApp|GmailApp|ScriptApp|HtmlService|formatDate)\b/.test(code), "no new Google service and nothing that needs a new permission");
  t.check(/Version 90\.1/.test(HEAD) && /JOIN_RECENT/.test(HEAD) && /TOKEN_DENY/.test(HEAD) && /join-result/.test(HEAD) && /sign-out/.test(HEAD) && /dash-delete/.test(HEAD) && /cert-check/.test(HEAD), "the notes at the top list what changed in version 90.1 and name the two new stored values");
  const flat = HEAD.replace(/\s+/g, " ");
  t.check(/reported by the candidate's browser and is not verified/.test(flat) && /ONLY if that email ID is on the approved list/.test(flat) && /40 joining results an hour/.test(flat) && /80 in any 6 hours/.test(flat) && /300 in any 10 minutes/.test(flat) && /40 or fewer of the day's emails/.test(flat) && /misses real results/.test(flat) && /1400 bytes/.test(flat) && /10 minutes with no activity/.test(flat), "the notes say who gets a joining mail, that the score is not verified, and the limits");
  t.check(/does NOT show: that the score is true/.test(flat) && /still sent by the person's browser and is not verified/.test(flat) && /is still sent by the browser and is not verified/.test(flat), "the notes say plainly that the check code does not verify the score");
  t.check(/Nobody is signed out/.test(HEAD) && /no new permission/.test(HEAD) && /needs no\s+new Script Property/.test(HEAD), "the notes say nobody is signed out, no new permission, no new Script Property to set by hand");
  const added = GS.split("\n").filter(l => /join|deny|TOKEN_DENY|JOIN_|certCode_|certCheck_|dashDelete_|signOut_|check code|90\.1/i.test(l)).join("\n");
  t.check(!/[\u2013\u2014]/.test(HEAD) && !/[\u2013\u2014]/.test(added) && !/onedrive/i.test(GS), "no long dash in the notes or in the new code, and not the banned word");
  t.check(!/@(?!example\.com)[a-z0-9-]+\.[a-z]/i.test(fs.readFileSync(__filename, "utf8").replace(/purview-healthcare|purviewservices/g, "")), "this test file uses only example.com addresses");
}
t.done();
