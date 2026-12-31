/* Script 93.1 (tools/gurukul-email.gs): the QA sign-in ("qa"), the joining OTP ("join") and the deletion dates.
   Every refused use of the two new purposes and every honest path. Everything runs in the local harness: nothing is
   sent anywhere, and every name and email ID is made up. The clock starts in 2028: an entry dated before 2026 is kept on purpose. */
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { load } = require("./gas-harness.js");
const { suite } = require("./helpers.js");
const t = suite("Email script 93.1: QA sign-in, joining OTP, deletion dates");
const A = "asha@example.com", B = "vikram@example.com", OUT = "stranger@example.com", MIN = 60000, HOUR = 3600000, DAY = 86400000;
const ROOT = path.join(__dirname, ".."), GS = fs.readFileSync(path.join(ROOT, "tools", "gurukul-email.gs"), "utf8"), HEAD = GS.split("*/")[0], flat = HEAD.replace(/\s+/g, " ");
const START = Date.UTC(2028, 4, 10, 10, 0, 0), WHO = "Ravi Kumar", P = "exp1-first";
const fresh = o => { const g = load(Object.assign({ quotaLeft: 1500, start: START }, o)); g.setList(A + ", " + B); return g; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prop = (g, k) => JSON.parse(g.props.get(k) || "null");
const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(300, 0x41)]).toString("base64");
const log = (g, token, k, o) => g.post(Object.assign({ action: "cert-log", token, k, name: WHO, pct: 96 }, o));
const mail = (g, token, k, o) => g.post(Object.assign({ action: "cert-mail", token, k, name: WHO, title: "Quality", file: "x.pdf", pdf }, o));
const result = (g, approval, o) => g.post(Object.assign({ action: "join-result", trainer: A, name: WHO, paper: P, score: 18, n: 20, startedAt: g.clock.now - 20 * MIN, at: g.clock.now, tries: 1 }, approval === undefined ? {} : { approval }, o));
const last = g => g.sent[g.sent.length - 1];
const tok = (g, kind, rid, who, e, h) => g.exp.token_(e || A, g.clock.now + (h || 2) * HOUR, kind, rid || "", who || "");
const RID = "0123456789abcdef";

/* ── 1. the QA sign-in ── */
{
  const g = fresh(), r = g.post({ action: "otp-send", email: A, purpose: "qa", name: "" });
  t.check(r.ok === true && same(Object.keys(r), ["ok", "minutes", "rid"]) && r.minutes === 10, "qa: otp-send answers as for every purpose", r);
  const m = last(g);
  t.check(m.to === A && m.subject === "Do NOT share: your own Gurukul QA sign-in code" && !/\d{6}/.test(m.subject), "qa: the mail goes to the supervisor and its subject says do not share, with no code in it", m.subject);
  t.check(/for 2 hours/.test(m.body) && /to record Quality \(QA\) certificates and to email them to you/.test(m.body) && /does not open the Dashboard or any staff records/.test(m.body) && /DO NOT SHARE/.test(m.body), "qa: the mail says plainly what the code allows");
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf() });
  t.check(v.ok && v.kind === "qa" && v.hours === 2 && v.email === A && same(Object.keys(v).sort(), ["email", "hours", "kind", "name", "ok", "token"]), "qa: otp-verify gives kind qa for 2 hours", v);
  t.check(/ UTC, asha, qa-sign-in$/.test(prop(g, "ACTIVITY_RECENT")[0]), "qa: the owner's list says qa-sign-in", prop(g, "ACTIVITY_RECENT"));
  t.check(same(log(g, v.token, "qa:ar"), { ok: true, sign: "", managerSign: "" }) && prop(g, "CERTS_qa:ar").n === 1 && prop(g, "CERT_RECENT")[0].by === "asha", "honest: qa records a QA certificate, traced to the supervisor");
  const s = mail(g, v.token, "qa:ar", { to: OUT, email: OUT });
  t.check(s.ok && s.to === A && last(g).to === A && last(g).attachments.length === 1, "honest: qa emails it, only to the supervisor of the sign-in", s);
  const before = JSON.stringify([...g.props]), n = g.sent.length;
  const no = ["rcm", "final", "denials", "bra:ar", "spec:x", "proc:x"].flatMap(k => [log(g, v.token, k), mail(g, v.token, k)])
    .concat([{ action: "dash-get" }, { action: "dash-save", id: "abw", status: "yes" }, { action: "dash-delete", id: "abw" }, { action: "cert-check", k: "rcm", name: WHO, pct: 96, day: "2028-05-10", code: "00000-00000" }].map(x => g.post(Object.assign({ token: v.token }, x))));
  t.check(no.length === 16 && no.every(x => same(x, { ok: false, error: "no-access" })), "attack: qa is refused for every other certificate, the Dashboard and the certificate check", no);
  t.check(JSON.stringify([...g.props]) === before && g.sent.length === n, "attack: and the refused calls store and mail nothing");
  g.clock.now += 2 * HOUR - 1000; t.check(log(g, v.token, "qa:ar").ok, "qa: works until just before 2 hours");
  g.clock.now += 2000; t.check(log(g, v.token, "qa:ar").error === "no-access" && mail(g, v.token, "qa:ar").error === "no-access", "qa: ends after 2 hours");
}
{
  const g = fresh(), v = g.loginQa(A);
  t.check(same(g.post({ action: "sign-out", token: v.token }), { ok: true }) && log(g, v.token, "qa:ar").error === "no-access" && mail(g, v.token, "qa:ar").error === "no-access", "qa: sign-out ends it at once");
  g.clock.now += 61000; const w = g.loginQa(A); g.setList(B);
  t.check(log(g, w.token, "qa:ar").error === "no-access", "qa: refused when the supervisor is taken off the list");
}
{
  const g = fresh(), q = tok(g, "qa"), s = tok(g, "sup", "", "", A, 12); let ok = 0;
  for (let i = 0; i < 34; i++) if (log(g, i % 2 ? q : s, "qa:ar", { name: "Person " + i }).ok) ok++;
  t.check(ok === 30 && log(g, q, "qa:ar").error === "limit" && log(g, s, "qa:ar").error === "limit", "qa and the Dashboard sign-in share the 30 QA certificates an hour", ok);
  t.check(log(fresh(), "", "qa:ar").error === "no-access", "no token, no QA record");
  const h = fresh(), qa = tok(h, "qa"); let sent = 0;
  for (let i = 0; i < 34; i++) if (mail(h, qa, "qa:ar").ok) sent++;
  t.check(sent === 30, "qa certificate mails keep the limit of 30 an hour to one email ID", sent);
}

/* ── 2. the joining OTP ── */
{
  const g = fresh(), r = g.post({ action: "otp-send", email: A, purpose: "join", name: WHO, paper: P, title: "Made up title" });
  t.check(r.ok === true && same(Object.keys(r), ["ok", "minutes", "rid"]), "join: otp-send answers as for every purpose", r);
  const m = last(g);
  t.check(m.to === A && m.subject === "Purview Gurukul joining OTP for " + WHO && m.body.includes('"' + WHO + '"') && m.body.includes(g.run("JOIN_PAPERS")[P][1]) && !/Made up title/.test(m.body), "join: the trainer's mail names the person and the assessment (the script's own title)", m.body);
  t.check(/one attempt/.test(m.body) && /does not open certificates or the Dashboard/.test(m.body) && !m.subject.includes(g.codeOf()), "join: the mail says what the OTP allows and hides the code from the subject");
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), purpose: "self", paper: "fresher-first" });
  t.check(v.ok && v.kind === "join" && v.hours === 4 && v.trainee === WHO && !("token" in v) && same(Object.keys(v).sort(), ["approval", "email", "hours", "kind", "ok", "trainee"]), "join: otp-verify gives an approval and never a token; purpose and paper come from the stored record", v);
  t.check(v.approval.length <= 1200 && !prop(g, "ACTIVITY_RECENT"), "join: the approval fits the page's limit and is no Dashboard sign-in in the owner's list");
  const before = JSON.stringify([...g.props]), n = g.sent.length;
  const no = ["qa:ar", "rcm", "final", "bra:ar"].flatMap(k => [log(g, v.approval, k), mail(g, v.approval, k)])
    .concat([{ action: "dash-get" }, { action: "dash-save", id: "abw", status: "yes" }, { action: "dash-delete", id: "abw" }, { action: "cert-check", k: "rcm", name: WHO, pct: 96, day: "2028-05-10", code: "0" }].map(x => g.post(Object.assign({ token: v.approval }, x))));
  t.check(no.length === 12 && no.every(x => same(x, { ok: false, error: "no-access" })) && JSON.stringify([...g.props]) === before && g.sent.length === n, "attack: a joining approval is refused for every certificate, the Dashboard and the check, and nothing is stored or mailed", no);
  const wrong = [result(g, v.approval, { name: "Meera Shah" }), result(g, v.approval, { trainer: B }), result(g, v.approval, { trainer: OUT }), result(g, v.approval, { paper: "exp1p-first" })];
  t.check(wrong.every(x => same(x, { ok: false, error: "no-access" })) && g.sent.length === n && !prop(g, "JOIN_RECENT"), "attack: another name, trainer or assessment is refused", wrong);
  t.check(result(g, v.approval, { score: 21 }).error === "bad-score", "a score that does not fit is refused and does not use up the approval");
  t.check(same(result(g, v.approval, { name: "  ravi   KUMAR " }), { ok: true }) && last(g).to === A && /OTP approval: yes, this person started with an OTP from you\n/.test(last(g).body), "honest: the result goes to that trainer and the mail says there was an approval", last(g).body);
  t.check(same(result(g, v.approval), { ok: false, error: "used" }) && prop(g, "JOIN_RECENT").n === 1, "one approval sends one result");
  g.cacheMap.clear(); t.check(result(g, v.approval).error === "used", "attack: and it stays used when the short-term memory is emptied");
}
{
  const g = fresh(), v = g.loginJoin(A, WHO, P);
  g.clock.now += 4 * HOUR + 1000;
  t.check(result(g, v.approval).ok && /OTP approval: none came with this result/.test(last(g).body), "an approval that ended after 4 hours: the result still goes, marked as without approval");
  const h = fresh();
  for (const x of [undefined, "", "made.up", 7, null, {}, ["a"], "x".repeat(200000), tok(h, "sup"), tok(h, "qa"), tok(h, "one", RID, WHO), tok(h, "join:" + P, RID, WHO) + "A"]) {
    const n = h.sent.length, r = result(h, x);
    t.check(same(r, { ok: true }) && h.sent.length === n + 1 && /OTP approval: none/.test(last(h).body), "join-result with " + (x === undefined ? "no approval" : "approval " + String(JSON.stringify(x)).slice(0, 24)) + " is taken as one without", r);
  }
  t.check(!h.props.get("APPROVAL_USED"), "none of them marks an approval as used");
}
{
  /* the certificate approval of the same person is not touched, and the other way round */
  const g = fresh(), one = g.oneToken(A, WHO), v = g.loginJoin(A, WHO, P);
  t.check(result(g, v.approval).ok && log(g, one, "rcm").ok && log(g, one, "rcm").error === "used", "a joining result and a certificate each use their own approval");
  const w = tok(g, "join:" + P, "fedcba9876543210", WHO);
  t.check(g.post({ action: "sign-out", token: w }).ok && result(g, w).ok && /approval: none/.test(last(g).body), "a joining approval that was signed out counts as none");
}
{
  const g = fresh({ mailFails: true }), a = tok(g, "join:" + P, RID, WHO, A, 4);
  t.check(result(g, a).ok && prop(g, "JOIN_RECENT").list[0].m === 0 && result(g, a).error === "used", "when no mail can go the result is still listed once, and the page is not told");
  const h = fresh(), b = tok(h, "join:" + P, RID, WHO, A, 4);
  for (let i = 0; i < 40; i++) result(h, undefined, { name: "Person X" });
  t.check(result(h, b).error === "limit" && (h.clock.now += HOUR + 1000, result(h, b).ok), "a result refused by a limit does not use up the approval: it goes an hour later");
}
/* a name with other letters, dots or many digits still matches itself after the script's own cleaning */
for (const nm of ["R.Kumar", "Asha 123456789", "José O\u2019Neil", "\u0930\u0935\u093f \u0915\u0941\u092e\u093e\u0930", "Abc ".repeat(30), "A | B"]) {
  const g = fresh(), v = g.loginJoin(A, nm, P);
  t.check(v.ok && result(g, v.approval, { name: v.trainee }).ok && /approval: yes/.test(last(g).body), "honest: the name " + JSON.stringify(nm.slice(0, 20)) + " works from OTP to result", v);
  const h = fresh(), w = h.loginJoin(A, nm, P); t.check(result(h, w.approval, { name: nm }).ok && /approval: yes/.test(last(h).body), "honest: also when the page sends it as typed");
}
{
  const g = fresh(), bad = p => g.post(Object.assign({ action: "otp-send", email: A, purpose: "join", name: WHO, paper: P }, p)).error;
  t.check(bad({ paper: "nope" }) === "bad-paper" && bad({ paper: undefined }) === "bad-paper" && bad({ paper: ["exp1-first"] }) === "bad-paper" && bad({ paper: "constructor" }) === "bad-paper" && bad({ paper: "__proto__" }) === "bad-paper", "join: an unknown assessment is refused as bad-paper");
  t.check(bad({ name: "" }) === "no-name" && bad({ name: "12345" }) === "no-name" && bad({ email: "x" }) === "bad-email" && bad({ name: "", paper: "x" }) === "no-name", "join: a missing name or a name with no letters is refused as no-name");
  t.check(g.sent.length === 0 && g.cacheMap.size === 0, "join: a refused request counts nothing and mails nothing");
}
/* forged or broken kinds, signed with the real key */
{
  const g = fresh(), bad = ["join:", "join:x", "join", "join:constructor", "JOIN:" + P, "Qa", "self", "", "assess"];
  t.check(bad.every(k => g.exp.tokenInfo_({ token: tok(g, k, RID, WHO) }) === null), "an unknown kind in a token is refused");
  t.check(g.exp.tokenInfo_({ token: tok(g, "join:" + P, "", WHO) }) === null && g.exp.tokenInfo_({ token: tok(g, "join:" + P, RID, "") }) === null, "a joining approval without its request id or name is refused");
  t.check(same(g.exp.tokenInfo_({ token: tok(g, "one", RID, WHO) }), { email: A, kind: "one", rid: RID, trainee: WHO, until: g.clock.now + 2 * HOUR }) && same(g.exp.tokenInfo_({ token: tok(g, "sup") }), { email: A, kind: "sup", rid: "", trainee: "", until: g.clock.now + 2 * HOUR }), "the two old kinds read exactly as before");
  /* a stored record with a broken assessment gives no approval */
  const r = g.post({ action: "otp-send", email: A, purpose: "join", name: WHO, paper: P }), key = "otp:" + A + ":" + r.rid, e = g.cacheMap.get(key), rec = JSON.parse(e.v), code = g.codeOf();
  t.check(rec.p === "join" && rec.k === P, "the record holds the purpose and the assessment"); delete rec.k; e.v = JSON.stringify(rec);
  t.check(g.post({ action: "otp-verify", email: A, code }).error === "expired", "a joining record without its assessment is refused");
}
/* wrong codes and one use, for both purposes */
for (const x of [{ purpose: "qa", name: "" }, { purpose: "join", name: WHO, paper: P }]) {
  const g = fresh(); g.post(Object.assign({ action: "otp-send", email: A }, x)); const code = g.codeOf(), no = code === "111111" ? "222222" : "111111", v = c => g.post({ action: "otp-verify", email: A, code: c });
  const w = [1, 2, 3, 4, 5].map(() => v(no));
  t.check(w[0].left === 4 && w[4].error === "too-many" && v(code).error === "expired", x.purpose + ": 5 wrong tries cancel the OTP");
  g.clock.now += 61000; g.post(Object.assign({ action: "otp-send", email: A }, x)); const c2 = g.codeOf();
  t.check(v(c2).ok === true && v(c2).error === "expired", x.purpose + ": an OTP works once");
  g.clock.now += 61000; g.post(Object.assign({ action: "otp-send", email: A }, x)); const c3 = g.codeOf(); g.clock.now += 10 * MIN + 1;
  t.check(v(c3).error === "expired", x.purpose + ": an OTP ends after 10 minutes");
  g.post(Object.assign({ action: "otp-send", email: A }, x)); const c4 = g.codeOf(); g.setList(B);
  t.check(v(c4).error === "expired", x.purpose + ": no sign-in for an email ID taken off the list");
  const h = fresh({ mailFails: true }), f = h.post(Object.assign({ action: "otp-send", email: A }, x));
  t.check(f.error === "send failed" && h.cacheMap.size === 0, x.purpose + ": a mail that failed gives every count back", [...h.cacheMap.keys()]);
}

/* ── 3. nothing tells who is approved, and no new counts ── */
{
  /* all reads and writes of storage, waits, lock use and the answer, for one kind of request */
  const trace = (email, reqs) => {
    const g = fresh({ sleepMoves: true }), steps = [], put = g.cache.put, get = g.cache.get, hide = k => String(k).replace(email, "ID").replace(/:[a-f0-9]{16}$/, ":RID");
    g.run("Math.random = function () { return 0.5; }");
    g.cache.put = function (k, v, s) { steps.push("put " + hide(k) + " " + s + " " + String(v).length); return put.call(this, k, v, s); };
    g.cache.get = function (k) { steps.push("get " + hide(k)); return get.call(this, k); };
    const set = g.props.set.bind(g.props), read = g.props.get.bind(g.props);
    g.props.set = (k, v) => { steps.push("setprop " + k); return set(k, v); }; g.props.get = k => { steps.push("prop " + k); return read(k); };
    const out = reqs(email, g).map(b => { const r = g.post(b); steps.push("lock " + g.lock.taken, "slept " + g.slept.join()); if (r.rid) r.rid = "R" + r.rid.length; g.clock.now += b.pause || 0; return r; });
    return { out, steps, mails: g.sent.length };
  };
  const sets = {
    qa: e => Array.from({ length: 8 }, (x, i) => ({ action: "otp-send", email: e, purpose: "qa", name: "", pause: i ? 61000 : 0 })),
    join: e => Array.from({ length: 9 }, (x, i) => ({ action: "otp-send", email: e, purpose: "join", name: WHO, paper: P, pause: i ? 61000 : 0 })),
    "join, many names": e => Array.from({ length: 62 }, (x, i) => ({ action: "otp-send", email: e, purpose: "join", name: "Person " + "abcdefghijklmnopqrstuvwxyz"[i % 26] + "x".repeat(i % 5) + (i > 25 ? "y" : ""), paper: P })),
    "join-result with a made-up approval": e => [1, 2].map(() => ({ action: "join-result", trainer: e, name: WHO, paper: P, score: 9, n: 20, approval: "bWFkZXVw.bWFkZXVw" })),
    "wrong codes": e => [{ action: "otp-send", email: e, purpose: "join", name: WHO, paper: P }].concat([1, 2, 3, 4, 5, 6].map(() => ({ action: "otp-verify", email: e, code: "12345", rid: undefined }))),
    "refused": e => [{ action: "otp-send", email: e, purpose: "join", name: WHO, paper: "x" }, { action: "otp-send", email: e, purpose: "join", name: "1", paper: P }]
  };
  Object.keys(sets).forEach(k => {
    const a = trace(A, sets[k]), b = trace(OUT, sets[k]);
    t.check(same(a.out, b.out) && b.mails === 0, k + ": the same answers for an approved and an unknown email ID", [a.out.slice(-2), b.out.slice(-2)]);
    /* join-result keeps the result of an approved trainer after the answer is fixed: the wait covers that, as before */
    const cut = x => x.steps.filter(s => k.indexOf("join-result") < 0 || !/JOIN_RECENT|CERT_RECENT|mailpending/.test(s)).map(s => s.replace(/^(put (?:ID|otpgap|otpcount|otpday|otpperson|joinper|joinday)\S*.*) \d+$/, "$1").replace(/^(put otp:.*) \d+$/, "$1"));
    t.check(same(cut(a), cut(b)), k + ": the same reads, writes, entry life, lock use and waits", cut(a).filter((s, i) => s !== cut(b)[i]).slice(0, 4));
  });
}
{
  const kinds = g => [...g.cacheMap.keys()].map(k => k.split(":")[0]).sort();
  const run = o => { const g = fresh(); g.post(Object.assign({ action: "otp-send", email: A }, o)); return g; };
  t.check(same(kinds(run({ purpose: "qa", name: "" })), kinds(run({ purpose: "self" }))) && same(kinds(run({ purpose: "join", name: WHO, paper: P })), kinds(run({ name: WHO }))), "the new purposes make no new kind of count");
  t.check(same(Object.keys(prop(run({ purpose: "qa", name: "" }), "MAIL_COUNT")), Object.keys(prop(run({ purpose: "self" }), "MAIL_COUNT"))) && same(Object.keys(prop(run({ purpose: "join", name: WHO, paper: P }), "MAIL_COUNT")), Object.keys(prop(run({ name: WHO }), "MAIL_COUNT"))), "and they share the mail counts of self and assess");
  const g = fresh(); let ok = 0;
  t.check(g.post({ action: "otp-send", email: A, purpose: "qa", name: "" }).ok && g.post({ action: "otp-send", email: A, purpose: "self" }).error === "wait", "qa and self share the one minute wait");
  g.clock.now += 61000;
  for (let i = 0; i < 9; i++) { if (g.post({ action: "otp-send", email: A, purpose: i % 2 ? "qa" : "self", name: "" }).ok) ok++; g.clock.now += 61000; }
  t.check(ok === 5, "qa and self share 6 an hour", ok);
  t.check(g.post({ action: "otp-send", email: A, purpose: "join", name: WHO, paper: P }).ok, "and a joining OTP can still be sent then");
  const h = fresh(); let n = 0;
  for (let i = 0; i < 70; i++) if (h.post(Object.assign({ action: "otp-send", email: A, name: "Person " + i }, i % 2 ? { purpose: "join", paper: P } : {})).ok) n++;
  h.clock.now += HOUR + 1000; for (let i = 70; i < 100; i++) if (h.post(Object.assign({ action: "otp-send", email: A, name: "Person " + i }, i % 2 ? { purpose: "join", paper: P } : {})).ok) n++;
  t.check(n === 80 && h.sent.length === 80, "join and assess share 60 an hour and 80 in 6 hours", n);
  const c = fresh(); let all = 0;
  for (let i = 0; i < 320; i++) if (c.post({ action: "otp-send", email: "p" + i + "@example.com", name: WHO, purpose: i % 2 ? "join" : "assess", paper: P }).ok) all++;
  let own = 0; for (let i = 0; i < 120; i++) if (c.post({ action: "otp-send", email: "p" + i + "@example.com", name: "", purpose: i % 2 ? "qa" : "self" }).ok) own++;
  t.check(all === 300 && own === 100, "for everyone together: 300 for join and assess, 100 for qa and self", [all, own]);
  const q = fresh({ quotaLeft: 10 });
  t.check(q.post({ action: "otp-send", email: A, purpose: "join", name: WHO, paper: P }).error === "quota" && q.post({ action: "otp-send", email: A, purpose: "qa", name: "" }).ok, "the last 10 emails of the day: kept for the supervisors' own sign-ins, not for joining OTPs");
}

/* ── 4. deletion dates ── */
const iso = (g, days, ms) => new Date(g.clock.now - days * DAY - (ms || 0)).toISOString();
const seed = (g, certs, joins, n) => { g.props.set("CERT_RECENT", JSON.stringify(certs.map((x, i) => ({ t: x, k: "rcm", name: "C" + i, pct: 90, by: "asha" })))); g.props.set("JOIN_RECENT", JSON.stringify({ n: n || joins.length, list: joins.map((x, i) => ({ t: x, p: P, name: "J" + i, s: 18, n: 20, by: "asha" })) })); };
const names = l => l.map(x => x && x.name).join();
{
  const g = fresh(), odd = [null, 5, "", undefined, "2020-02-31T00:00:00.000Z", "2026-02-31T00:00:00.000Z", "1970-01-01T00:00:00.000Z", "2025-12-31T23:59:59.999Z", "2026-05-01", "10 May 2026", "2027-01-01T00:00:00Z", "+010000-01-01T00:00:00.000Z", new Date(g.clock.now + 400 * DAY).toISOString(), {}, true];
  g.props.set("CERTS_rcm", JSON.stringify({ n: 7, people: { abcdefabcdefabcd: "2026-01-02" } })); const certs = g.props.get("CERTS_rcm");
  seed(g, [iso(g, 364), iso(g, 366), iso(g, 365), iso(g, 365, 1)].concat(odd), [iso(g, 89), iso(g, 91), iso(g, 90), iso(g, 90, 1)].concat(odd), 33);
  const keep = [0, 2].concat(odd.map((x, i) => i + 4)), d = g.post({ action: "dash-get", token: tok(g, "sup") });
  t.check(names(d.recent) === keep.map(i => "C" + i).join(), "certificates: 364 days stays, 366 goes, exactly 365 stays, and no missing or odd date is ever a reason to remove", names(d.recent));
  t.check(names(d.joins.list) === keep.map(i => "J" + i).join() && d.joins.n === 33, "joining results: 89 days stays, 91 goes, the same for odd dates, and the total stays 33", names(d.joins.list));
  t.check(names(prop(g, "CERT_RECENT")) === names(d.recent) && names(prop(g, "JOIN_RECENT").list) === names(d.joins.list) && prop(g, "JOIN_RECENT").n === 33, "a Dashboard read really removes them from storage");
  t.check(g.props.get("CERTS_rcm") === certs && d.counts.rcm.n === 7 && d.counts.rcm.people === 1, "certificate counts and fingerprints stay");
  const taken = g.lock.taken; g.post({ action: "dash-get", token: tok(g, "sup") });
  t.check(g.lock.taken === taken, "a read with nothing too old takes no lock");
}
{
  const g = fresh({ propFails: null }), old = () => seed(g, [iso(g, 1), iso(g, 500)], [iso(g, 1), iso(g, 200)], 9), left = () => [prop(g, "CERT_RECENT").some(x => x.name === "C1"), prop(g, "JOIN_RECENT").list.some(x => x.name === "J1")];
  old(); log(g, g.oneToken(A, WHO), "rcm"); t.check(same(left(), [false, false]) && prop(g, "CERT_RECENT")[0].name === WHO && prop(g, "JOIN_RECENT").n === 9, "a recorded certificate removes the old entries of both lists");
  old(); log(g, tok(g, "qa"), "qa:ar"); t.check(same(left(), [false, false]), "so does a QA certificate");
  old(); result(g); t.check(same(left(), [false, false]) && prop(g, "JOIN_RECENT").n === 10 && prop(g, "JOIN_RECENT").list.length === 2, "so does a joining result, and the total goes up by one");
  old(); g.loginSelf(A); t.check(same(left(), [false, false]), "so does a Dashboard sign-in");
  old(); const s = g.props.get("CERT_RECENT"); result(g, undefined, { trainer: OUT }); g.post({ action: "dash-get", token: "x.y" }); g.post({ action: "dash-get", token: tok(g, "qa") }); g.post({ action: "otp-send", email: OUT, purpose: "self" });
  t.check(g.props.get("CERT_RECENT") === s && same(left(), [true, true]), "a request of a stranger, or with no Dashboard sign-in, removes nothing");
  old(); g.lock.held = true; const d = g.post({ action: "dash-get", token: tok(g, "sup") }); g.lock.held = false;
  t.check(d.ok && names(d.recent) === "C0" && names(d.joins.list) === "J0" && same(left(), [true, true]), "a busy lock: the read still answers and does not show the old entries", d.error);
}
{
  let fail = false; const g = fresh({ propFails: k => fail && /RECENT/.test(k) });
  seed(g, [iso(g, 1), iso(g, 500)], [iso(g, 1), iso(g, 200)]); fail = true;
  const d = g.post({ action: "dash-get", token: tok(g, "sup") }), v = g.loginSelf(A);
  t.check(d.ok && names(d.recent) === "C0" && names(d.joins.list) === "J0" && v.kind === "sup", "a failed write: the read and the sign-in still work, and old entries are not shown");
  /* storage that cannot be read during the clean-up must not cost the person the OTP that was just used */
  const h = fresh(); h.run("var was = recentAll_; recentAll_ = function () { throw new Error('Service error'); }");
  t.check(h.loginSelf(A).kind === "sup" && log(h, h.oneToken(A, WHO), "rcm").error !== undefined, "a storage error in the clean-up does not stop the sign-in");
  /* one storage read that fails, at every place in turn: no good entry, count or total is ever lost */
  const LISTS = /^(CERT_RECENT|JOIN_RECENT|CERTS_rcm|CERTS_qa:ar)$/;
  for (const [what, act] of [["a Dashboard read", b => b.post({ action: "dash-get", token: tok(b, "sup") })], ["a Dashboard sign-in", b => b.loginSelf(A)], ["a QA certificate", b => log(b, tok(b, "qa"), "qa:ar")], ["a certificate", b => log(b, b.oneToken(A, WHO), "rcm")], ["a joining result", b => result(b)]]) {
    const lost = []; let reads = 0;
    for (let nth = 1; nth <= 40; nth++) {
      const b = fresh(), good = [iso(b, 1), iso(b, 2), iso(b, 3)]; seed(b, good.concat(iso(b, 500)), good.concat(iso(b, 200)), 9);
      ["rcm", "qa:ar"].forEach(k => b.props.set("CERTS_" + k, JSON.stringify({ n: 7, people: { abcdefabcdefabcd: "2026-01-02" } })));
      const get = b.props.get; let n = 0;
      b.props.get = function (k) { if (LISTS.test(k) && ++n === nth) throw new Error("Service error"); return get.call(this, k); };
      act(b); b.props.get = get; if (n < nth) break;
      reads = nth;
      const c = names(prop(b, "CERT_RECENT")), j = prop(b, "JOIN_RECENT");
      if (!/C0,C1,C2/.test(c) || !/J0,J1,J2/.test(names(j.list)) || j.n < 9 || prop(b, "CERTS_rcm").n < 7 || prop(b, "CERTS_qa:ar").n < 7) lost.push([nth, c, names(j.list), j.n]);
    }
    t.check(!lost.length && (reads > 0 || what === "a Dashboard read"), "one failed storage read during " + what + " loses nothing (" + reads + " places tried)", lost);
  }
  for (const bad of ["{}", "null", "garbage", "7", '"x"', '{"list":7}', "[null]"]) {
    const b = fresh(); b.props.set("CERT_RECENT", bad); b.props.set("JOIN_RECENT", bad); const r = b.post({ action: "dash-get", token: tok(b, "sup") });
    t.check(r.ok && Array.isArray(r.recent) && Array.isArray(r.joins.list) && b.props.get("CERT_RECENT") === bad, "a broken list (" + bad + ") does not break the Dashboard and is not touched by a read");
  }
}

/* ── 5. old pages with this script, and new requests with the older scripts ── */
{
  /* the requests exactly as pages v90 to v92 send them */
  const g = fresh(), v = g.login(A);
  t.check(v.kind === "one" && v.hours === 4 && same(Object.keys(v), ["ok", "kind", "email", "hours", "token", "name", "manager", "trainee"]) && /asks to take one assessment/.test(last(g).body), "old page: the certificate OTP works as before");
  t.check(log(g, v.token, "rcm", { name: "Test Person" }).code.length === 11 && mail(g, v.token, "rcm", { name: "Test Person" }).ok && log(g, v.token, "qa:ar", { name: "Test Person" }).error === "no-access" && mail(g, v.token, "qa:ar", { name: "Test Person" }).error === "no-access", "old page: it records and mails its certificate, and no QA one");
  const s = g.loginSelf(A);
  t.check(s.kind === "sup" && s.hours === 12 && same(Object.keys(s), ["ok", "kind", "email", "hours", "token", "name"]) && log(g, s.token, "qa:ar").ok && mail(g, s.token, "qa:ar").ok && g.post({ action: "dash-get", token: s.token }).ok, "old page: the Dashboard sign-in opens the Dashboard and still adds QA");
  t.check(log(g, s.token, "rcm").error === "no-access" && result(g).ok, "old page: a joining result with no approval is taken");
  t.check(g.post({ action: "otp-send", email: B, name: WHO, purpose: "nonsense" }).ok && /one assessment/.test(last(g).body), "an unknown purpose is an assessment request, as before");
}
for (const [ver, sha] of [["92.1", "7566dfe"], ["90.1", "45125a3"], ["88.1", "4e42fcb"]]) {
  let src = ""; try { src = execFileSync("git", ["show", sha + ":tools/gurukul-email.gs"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch (e) {}
  if (!src) { console.log("  (script " + ver + " is not in this copy of the repository: its checks were left out)"); continue; }
  const g = fresh({ src });
  t.check(g.post({ action: "otp-send", email: A, purpose: "qa", name: "" }).error === "no-name" && g.sent.length === 0 && g.slept.length === 0 && g.cacheMap.size === 0, "script " + ver + ": a qa request answers no-name at once, so the page can fall back");
  const v = g.loginJoin(A, WHO, P);
  t.check(v.ok && v.kind === "one" && !!v.token && !("approval" in v), "script " + ver + ": a join request gives the ordinary assessment OTP, so the lock works");
  const r = result(g); t.check(ver === "88.1" ? r.error === "bad-action" : r.ok === true, "script " + ver + ": the joining result " + (ver === "88.1" ? "is refused as bad-action, as today" : "goes to the trainer"), r);
  /* tokens given out by the older script keep working after the update, and the older script refuses the new kinds */
  const now = fresh(); now.props.set("GK_SECRET", g.props.get("GK_SECRET"));
  t.check(log(now, v.token, "rcm").ok === true, "a certificate approval from script " + ver + " still works after the update");
  t.check([tok(g, "qa"), tok(g, "join:" + P, RID, WHO)].every(x => log(g, x, "qa:ar").error === "no-access" && g.post({ action: "dash-get", token: x }).error === "no-access"), "script " + ver + " refuses the two new kinds");
}

/* ── 6. notes ── */
t.check(/Version 93\.1, what changed/.test(HEAD) && /deploy this script first/.test(flat) && /kind "qa", 2 hours/.test(flat) && /older than 90 days/.test(flat) && /older than 1 year/.test(flat) && /qa-sign-in/.test(flat), "the notes list version 93.1, the QA sign-in, the deletion dates and how to put it live");
t.check(/The lock is in the page/.test(flat) && /a determined person can still read them or start without an OTP/.test(flat) && !/open to everyone/.test(flat), "the notes say honestly that the joining lock is in the page");
t.check(!/[\u2013\u2014]/.test(HEAD) && !/one.?drive/i.test(GS), "no long dash in the notes and not the banned word");
t.check(!/@(?!example\.com)[a-z0-9-]+\.[a-z]/i.test(fs.readFileSync(__filename, "utf8")), "this test file uses only example.com addresses");
t.done();
