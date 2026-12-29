/* Security checks for the email script (tools/gurukul-email.gs), second round.
   Each block first plays the attack, then checks that honest use still works.
   Requests "side by side" are played by starting the next request in the middle of the one before.
   Nothing is sent anywhere: mail is only recorded. Made-up data only. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const t = suite("Email script: second security round");
const A = "asha@example.com", B = "bala@example.com", OUT = "nobody@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", " + B); return g; };
const sec = n => n * 1000, HOUR = 3600000;
const tname = i => "Trainee " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
const cacheN = (g, k) => { const e = g.cacheMap.get(k); return e ? JSON.parse(e.v).n : 0; };
const hookMail = (g, f) => g.run("(function(f){ const o = MailApp.sendEmail; MailApp.sendEmail = function(m){ f(m); return o.call(MailApp, m); }; })")(f);
const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(300, 65)]).toString("base64");
const supTok = (g, e) => g.exp.token_(e || A, g.clock.now + 12 * HOUR, "sup", "", "");
const num = (g, name) => g.run(name);

/* ── 1. made-up email IDs cannot switch OTPs off for everyone with a few requests ── */
{
  const g = fresh(); let ok = 0;
  for (let i = 0; i < 40; i++) if (g.post({ action: "otp-send", email: "x" + i + "@example.org", name: "N " + i }).ok) ok++;
  const real = g.post({ action: "otp-send", email: A, name: "Real Trainee" });
  t.check(ok === 40 && real.ok === true && g.sent.length === 1, "attack: 40 requests with made-up email IDs no longer stop a real team member's OTP", real);
  let ok2 = 0;
  for (let i = 0; i < 20; i++) if (g.post({ action: "otp-send", email: "y" + i + "@example.org", purpose: "self" }).ok) ok2++;
  const sup = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(ok2 === 20 && sup.ok === true, "attack: 20 Dashboard requests with made-up email IDs no longer stop a real supervisor's sign-in", sup);
  t.check(num(g, "OTP_BURST") >= 300 && num(g, "OTP_BURST_SELF") >= 100, "the two counts for everyone are a high safety stop only", [num(g, "OTP_BURST"), num(g, "OTP_BURST_SELF")]);
}
{
  /* the stop is still there, and it answers the same for listed and not listed */
  const g = fresh(), N = num(g, "OTP_BURST");
  for (let i = 0; i < N; i++) g.post({ action: "otp-send", email: "x" + i + "@example.org", name: "N " + i });
  const a = g.post({ action: "otp-send", email: A, name: "Real Trainee" }), b = g.post({ action: "otp-send", email: OUT, name: "Real Trainee" });
  t.check(a.error === "busy" && JSON.stringify(a) === JSON.stringify(b) && g.sent.length === 0, "past the safety stop the answer is busy, the same for listed and not listed", { a, b });
  g.clock.now += sec(601);
  t.check(g.post({ action: "otp-send", email: A, name: "Real Trainee" }).ok === true, "and it clears after 10 minutes");
}

/* ── 2. one known email ID cannot be sent mail hour after hour ── */
{
  const g = fresh({ quotaLeft: 1000, quotaCounts: true }), LONG = num(g, "OTP_PER_SUPERVISOR_LONG"), PER = num(g, "OTP_PER_SUPERVISOR");
  let n = 0; const errs = {}, t0 = g.clock.now;
  /* 65 made-up names an hour, for 5 hours */
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 65; i++) { const r = g.post({ action: "otp-send", email: A, name: "Z" + round + " " + i }); if (r.ok) n++; else errs[r.error] = (errs[r.error] || 0) + 1; }
    g.clock.now = t0 + (round + 1) * (HOUR + 1000);
  }
  t.check(n === LONG && LONG <= 80 && g.sent.length === LONG && Object.keys(errs).join() === "limit", "attack: made-up names get at most " + LONG + " OTP mails to one supervisor in 6 hours (before: " + PER + " every hour)", { n, errs });
  t.check(g.post({ action: "otp-send", email: B, name: "Honest One" }).ok === true && g.post({ action: "otp-send", email: A, purpose: "self" }).ok === true, "another supervisor's team members and the Dashboard sign-in are not touched by that limit");
  g.clock.now = t0 + 6 * HOUR + 1000;
  t.check(g.post({ action: "otp-send", email: A, name: "Honest Two" }).ok === true, "the 6 hour count starts again 6 hours after its first request");
}
{
  /* the same count and the same answers for an email ID that is not on the list */
  const play = email => { const g = fresh({ quotaLeft: 1000 }); const out = [], t0 = g.clock.now;
    for (let round = 0; round < 3; round++) { for (let i = 0; i < 62; i++) out.push(g.post({ action: "otp-send", email, name: "Z" + round + " " + i }).error || "ok"); g.clock.now = t0 + (round + 1) * (HOUR + 1000); }
    return { out: out.join(), day: cacheN(g, "otpday:" + email), mails: g.sent.length, logs: g.logs.map(l => l.text).join("|") }; };
  const li = play(A), un = play(OUT);
  t.check(li.out === un.out && li.day === un.day && li.logs === un.logs && li.mails === 80 && un.mails === 0 && /limit/.test(li.out), "an email ID not on the list meets the 6 hour limit at the same request, with the same answers and log lines, and no mail", { li: li.day, un: un.day });
}
{
  /* honest: a batch of 60 in one hour passes as before; a mail that fails gives the 6 hour count back */
  const g = fresh(); let okN = 0;
  for (let i = 0; i < 60; i++) { if (g.post({ action: "otp-send", email: A, name: tname(i) }).ok) okN++; g.clock.now += sec(20); }
  t.check(okN === 60 && g.sent.length === 60, "honest: 60 team members can ask one supervisor inside one hour, as before", okN);
  const f = fresh({ mailFails: true }); const r = f.post({ action: "otp-send", email: A, name: "Ravi Kumar" });
  t.check(r.error === "send failed" && !f.cacheMap.has("otpday:" + A) && !f.cacheMap.has("otpcount:" + A) && !f.cacheMap.has("mailpending"), "honest: a mail that did not go leaves no count behind", [...f.cacheMap.keys()]);
  /* a refusal for another reason does not count toward the 6 hours */
  const h = fresh(); for (let i = 0; i < 9; i++) { h.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); h.clock.now += sec(61); }
  t.check(cacheN(h, "otpday:" + A) === 6, "a request that was refused (limit-person) is not counted toward the 6 hours", cacheN(h, "otpday:" + A));
}

/* ── 3. certificate mails side by side cannot spend the share kept for OTPs ── */
{
  const g = fresh({ quotaCounts: true, quotaLeft: 200 }); const tok = supTok(g); g.quota.left = 31;
  let depth = 0; const res = [];
  const send = () => res.push(g.post({ action: "cert-mail", token: tok, k: "qa:abc", name: "P", title: "T", pdf }));
  hookMail(g, m => { if (/certificate/.test(m.subject)) while (depth < 29) { depth++; send(); } });
  send();
  const oks = res.filter(r => r.ok).length;
  t.check(oks === 1 && g.quota.left === 30 && res.filter(r => !r.ok).every(r => r.error === "quota"), "attack: 30 certificate mails started at the same moment with 31 emails left: one goes, the others answer quota", { oks, left: g.quota.left });
  t.check(g.post({ action: "otp-send", email: B, name: "Honest" }).ok === true && !g.cacheMap.has("mailpending") && g.lock.held === false && g.lock.heldInMail === 0, "the OTP share is whole, nothing stays marked, and the lock was never held during a mail", [...g.cacheMap.keys()]);
}
{
  /* honest: certificate mail works as before, and a failed mail gives everything back */
  const g = fresh({ quotaCounts: true }); const tok = supTok(g);
  const r = g.post({ action: "cert-mail", token: tok, k: "qa:abc", name: "Neha Shah", title: "Quality", pdf });
  t.check(r.ok === true && r.to === A && g.sent.length === 1 && !g.cacheMap.has("mailpending"), "honest: a certificate is mailed and the reply is {ok, to}", r);
  g.quota.left = 30;
  t.check(g.post({ action: "cert-mail", token: tok, k: "qa:abc", name: "Neha Shah", title: "Quality", pdf }).error === "quota", "honest: with 30 emails left the answer is quota, as before");
  const f = fresh({ mailFails: true }); const fr = f.post({ action: "cert-mail", token: supTok(f), k: "qa:abc", name: "Neha Shah", title: "Quality", pdf });
  t.check(fr.error === "send failed" && !f.cacheMap.has("mailpending") && !f.cacheMap.has("certmailburst") && f.lock.held === false, "honest: a certificate mail that did not go leaves no count and no mark", [...f.cacheMap.keys()]);
}

/* ── 4. a mark for a mail "about to go" always ends after 2 minutes ── */
{
  const g = fresh({ quotaCounts: true, quotaLeft: 100 }); let failNext = 0, calls = 0; const waits = [];
  g.run("(function(f){ const o = LockService.getScriptLock; LockService.getScriptLock = function(){ const l = o(); return { waitLock(ms){ f(ms); return l.waitLock(ms); }, releaseLock(){ return l.releaseLock(); } }; }; })")(ms => { calls++; waits.push(ms); if (failNext && calls === failNext) throw new Error("Exception: Lock timeout"); });
  /* 5 runs whose second lock (the tidy-up after the mail) times out: each leaves its mark behind */
  for (let i = 0; i < 5; i++) { calls = 0; failNext = 2; g.post({ action: "otp-send", email: "s" + i + "@example.org", name: "S " + i }); g.clock.now += sec(20); }
  failNext = 0;
  const left5 = g.run("pending_(CacheService.getScriptCache())");
  /* one accepted request a minute for 30 minutes: before, each one renewed the whole stale number */
  for (let i = 0; i < 30; i++) { g.clock.now += sec(60); g.post({ action: "otp-send", email: "u" + i + "@example.org", name: "U " + i }); }
  const after = g.run("pending_(CacheService.getScriptCache())");
  t.check(left5 === 5 && after === 0, "attack: marks left behind by runs that never took them back are gone 2 minutes later, however busy the script is", { left5, after, raw: g.cache.get("mailpending") });
  g.quota.left = 14;
  t.check(g.post({ action: "otp-send", email: B, name: "Honest" }).ok === true, "honest: with 14 emails left an assessment OTP still goes (10 are kept back)");
  t.check(waits.length > 0 && waits.every(ms => ms > 0 && ms <= 10000) && waits.some(ms => ms <= 2000), "the tidy-up after a mail waits only a short time for the lock, so the answer is never held up by it", Array.from(new Set(waits)));
}
{
  /* marks count one by one, each with its own end */
  const g = fresh(); const add = (n, at) => g.run("(function(n, at){ return pendingAdd_(CacheService.getScriptCache(), n, at); })")(n, at), p = () => g.run("pending_(CacheService.getScriptCache())");
  const m1 = add(2); g.clock.now += sec(100); const m2 = add(1);
  const a = p(); g.clock.now += sec(30); const b = p(); add(-1, m1); const b2 = p(); add(-1, m2); const c = p(); g.clock.now += sec(100); const d = p();
  t.check(a === 3 && b === 1 && b2 === 1 && c === 0 && d === 0 && !g.cacheMap.has("mailpending"), "each mark ends 120 seconds after it was made; a run takes back only its own mark, and that one is gone at once", { a, b, b2, c, d });
  g.cache.put("mailpending", "7", 120);
  t.check(p() === 0 && (add(1), p()) === 1, "a count left in the cache by the version before is read as nothing, never as an error");
}

/* ── 5. made-up Quality keys cannot take the room of the other certificates ── */
{
  const g = fresh(), QA = num(g, "CERT_KEYS_QA_MAX"), MAX = num(g, "CERT_KEYS_MAX"); let ok = 0;
  for (let h = 0; h < 9; h++) { const tok = supTok(g); for (let i = 0; i < 30; i++) if (g.post({ action: "cert-log", token: tok, k: "qa:junk-" + h + "-" + i, name: "J", pct: 1 }).ok) ok++; g.clock.now += HOUR + 1000; }
  const keys = [...g.props.keys()].filter(k => k.indexOf("CERTS_") === 0);
  t.check(ok === QA && keys.length === QA && QA < MAX, "attack: one supervisor sign-in can make at most " + QA + " Quality keys, not all " + MAX, { ok, keys: keys.length });
  const honest = g.post({ action: "cert-log", token: g.oneToken(B, "Honest Person"), k: "rcm", name: "Honest Person", pct: 90 });
  t.check(honest.ok === true && g.props.has("CERTS_rcm"), "after that a team member's first certificate of another kind is still recorded", honest);
  const newQa = g.post({ action: "cert-log", token: supTok(g, B), k: "qa:real-project", name: "Honest", pct: 95 });
  const oldQa = g.post({ action: "cert-log", token: supTok(g, B), k: "qa:junk-0-0", name: "Honest", pct: 95 });
  t.check(newQa.error === "too-large" && oldQa.ok === true, "a new Quality key is refused (too-large) while the Quality share is full; a key that has a count still works", { newQa, oldQa });
  /* the owner deletes the junk in Script Properties, as the header says: new Quality keys work again */
  keys.filter(k => /junk-[1-8]-/.test(k)).forEach(k => g.props.delete(k));
  t.check(g.post({ action: "cert-log", token: supTok(g, B), k: "qa:real-project", name: "Honest", pct: 95 }).ok === true, "after the junk keys are deleted a new Quality key is recorded again");
  t.check(/cert-log too-large/.test(g.run("''") + require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8").split("*/")[0]) && g.logs.some(l => l.text === "gurukul event: cert-log too-large"), "the header tells the owner what the log line 'cert-log too-large' means, and that line is written");
}

/* ── 6. marks that change the reading direction of text do not reach a mail ── */
{
  const BIDI = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
  const g = fresh(); const tok = supTok(g);
  g.post({ action: "cert-mail", token: tok, k: "qa:abc", name: "Neha\u202E Shah", title: "Quality \u202Egnp.exe \u2066x\u2069", file: "cert\u202Efdp.exe", pdf });
  g.post({ message: "The denial list has a typo.", where: "Denials \u202Etxet \u200Fx", name: "Ravi\u202E Kumar", type: "Suggestion", page: "p\u2067q" });
  const all = g.sent.map(m => m.subject + "\n" + m.body + "\n" + (m.attachments || []).map(a => a.name).join()).join("\n");
  t.check(g.sent.length === 2 && !BIDI.test(all), "attack: U+202E and the like in a certificate title, a name or the feedback 'where' are not in the subject, the body or the file name", JSON.stringify(g.sent.map(m => m.subject)));
  t.check(g.sent[0].subject === "Gurukul certificate: Neha Shah - Quality gnp. exe x" && /^Gurukul feedback: Suggestion . Denials txet x$/.test(g.sent[1].subject), "the rest of the text is kept", g.sent.map(m => m.subject));
  const h = fresh(); h.post({ action: "otp-send", email: A, name: "Ravi\u202E Kumar" });
  t.check(h.sent[0].subject === "Purview Gurukul OTP for Ravi Kumar" && !BIDI.test(h.sent[0].body + h.sent[0].htmlBody), "the OTP mail has none either", h.sent[0].subject);
  /* honest text is not changed */
  const k = fresh(); k.post({ message: "Line one.\nLine two.", where: "Denials > CO 45", name: "Ravi Kumar", type: "Suggestion" });
  t.check(/Where: Denials > CO 45\n/.test(k.sent[0].body) && /From: Ravi Kumar\n/.test(k.sent[0].body) && /Line one\.\nLine two\./.test(k.sent[0].body), "honest: ordinary feedback text is mailed unchanged");
  const v = k.login(A);
  t.check(v.ok === true && v.kind === "one" && v.trainee === "Test Person", "honest: sign-in still works after these changes", v);
}

/* ── 7. the lock is held for one cache read, and the notes for the owner say one thing ── */
{
  const g = fresh(); let reads = 0, many = 0;
  const realGet = g.cache.get, realAll = g.cache.getAll;
  g.cache.getAll = function (keys) { many++; return realAll.call(this, keys); };
  g.cache.get = function (k) { if (g.lock.held) reads++; return realGet.call(this, k); };
  const r = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" });
  /* the harness getAll goes through get, once for each key (6 for an assessment request); the tidy-up after the mail reads once more */
  t.check(r.ok === true && many === 1 && reads <= 6 + 2, "an OTP request reads all its counts in one cache call while it holds the lock", { many, reads });
  const gs = require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8"), head = gs.split("*/")[0];
  t.check(/Nobody is signed out/.test(head) && !/everyone signs in\s+once more/.test(head) && !/Tokens from older versions are refused, so/.test(head), "the header no longer tells the owner that everyone must sign in again");
  t.check(/at most 60 assessment OTPs an hour/.test(head) && /80 in any 6 hours/.test(head.replace(/\s+/g, " ")) && /needs no\s+new Script Property/.test(head), "the header names the limits that are in the code and says no new Script Property is needed");
  const tok = g.exp.token_(A, g.clock.now + HOUR, "sup", "", "");
  t.check(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_=-]+$/.test(tok) && Buffer.from(tok.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString().indexOf("v2|" + A + "|") === 0 && g.exp.tokenInfo_({ token: tok }).kind === "sup", "the token format is the one of version 88 (nobody is signed out)");
}
t.done();
