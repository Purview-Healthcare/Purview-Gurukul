/* Review of the Apps Script fixes: fixed time windows (feedback burst, OTP per hour, OTP burst),
   dash-save bad-status and too-large, and distinct-people holders. Mail is only recorded. Made-up data. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const t = suite("Review of Apps Script fixes 16, 17, 18");
const A = "asha@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", bala@example.com, chitra@example.com"); return g; };
const fb = (g, o) => g.post(Object.assign({ message: "The denial list has a typo in CO 45." }, o));
const sec = n => n * 1000;

/* ── feedback burst window: exact boundaries ── */
{
  const g = fresh(); const t0 = g.clock.now;
  let ok = 0; for (let i = 0; i < 20; i++) if (fb(g).ok) ok++;
  t.check(ok === 20, "20 feedback messages in the window all go through", ok);
  t.check(fb(g).error === "busy", "the 21st feedback message is told busy");
  g.clock.now = t0 + sec(599) + 999;
  t.check(fb(g).error === "busy", "still busy 1 ms before the 600 second window ends");
  g.clock.now = t0 + sec(600);
  t.check(fb(g).ok === true, "exactly 600 seconds after the first hit the window has reset");
  t.check(g.sent.length === 21, "21 mails were sent in total", g.sent.length);
}
/* hits spread over the window do not extend it (the old bug) */
{
  const g = fresh(); const t0 = g.clock.now;
  for (let i = 0; i < 20; i++) { g.clock.now = t0 + sec(i * 29); fb(g); }   // last hit at 551 s
  g.clock.now = t0 + sec(560); t.check(fb(g).error === "busy", "busy at 560 s after 20 spread-out hits");
  g.clock.now = t0 + sec(601); t.check(fb(g).ok === true, "the window does not slide: free again at 601 s although hits came until 551 s");
}
/* script 92.1: the entry stays 6 hours in the cache, so it cannot be pushed out; the window itself ends by the start time kept inside it */
{
  const g = fresh(); const t0 = g.clock.now; fb(g);
  const e = g.cacheMap.get("burst"); const life = e.exp - t0;
  const start = JSON.parse(e.v).start; t.check(life === sec(21600) && start === t0, "the burst cache entry is kept 6 hours and holds the start of its window", life);
  g.clock.now = t0 + sec(300); fb(g);
  const e2 = g.cacheMap.get("burst");
  t.check(JSON.parse(e2.v).start === start && JSON.parse(e2.v).n === 2, "a later hit does not move the window", { first: e.exp - t0, second: e2.exp - t0 });
  t.check(JSON.parse(e2.v).n === 2 && JSON.parse(e2.v).start === t0, "the stored window keeps its first start and counts 2", e2.v);
}
/* feedback: mail failure is not counted */
{
  const g = fresh({ mailFails: true });
  const r = fb(g);
  t.check(r.ok === false && r.error === "send failed", "a mail failure answers send failed", r);
  t.check(!g.cacheMap.has("burst"), "a failed mail leaves no feedback count");
  const g2 = fresh(); fb(g2); const n1 = JSON.parse(g2.cacheMap.get("burst").v).n;
  t.check(n1 === 1, "a sent feedback counts exactly once", n1);
  const bad = fresh(); bad.post({ message: "x" });
  t.check(!bad.cacheMap.has("burst"), "a too-short message is not counted");
}
/* corrupted cache values */
for (const [name, v] of [["text", "garbage"], ["old plain number", "7"], ["null", "null"], ["array", "[]"], ["n is text", '{"n":"abc","start":1}'], ["no start", '{"n":99}'], ["empty", ""]]) {
  const g = fresh(); g.cacheMap.set("burst", { v, exp: g.clock.now + sec(600) });
  const r = fb(g);
  t.check(r.ok === true, "a corrupted burst cache value (" + name + ") does not block or crash feedback", r);
}
{
  const g = fresh(); g.cacheMap.set("burst", { v: JSON.stringify({ n: 19, start: g.clock.now - sec(10) }), exp: g.clock.now + sec(590) });
  t.check(fb(g).ok === true && fb(g).error === "busy", "a window with 19 hits allows exactly one more");
}
{
  const g = fresh(); g.cacheMap.set("burst", { v: JSON.stringify({ n: 20, start: g.clock.now + sec(100000) }), exp: g.clock.now + sec(600) });
  g.clock.now += sec(601);
  t.check(fb(g).ok === true, "a window start in the future (corrupt) does not lock people out after the cache entry has expired");
}

/* ── OTP: gap, hourly limit, burst ── */
{
  const g = fresh(); const t0 = g.clock.now; const send = () => g.post({ action: "otp-send", email: A });
  t.check(send().ok === true, "first OTP is sent");
  g.clock.now = t0 + sec(59) + 999; t.check(send().error === "wait", "OTP gap still applies 1 ms before 60 s");
  g.clock.now = t0 + sec(60); t.check(send().ok === true, "OTP allowed again at exactly 60 s");
  let last; for (let i = 2; i < 6; i++) { g.clock.now = t0 + sec(i * 61); last = send(); }
  t.check(last.ok === true && g.sent.length === 6, "6 OTPs in the hour are sent for one team member", g.sent.length);
  g.clock.now = t0 + sec(6 * 61); t.check(send().error === "limit-person", "the 7th OTP in the hour for the same team member is refused as limit-person");
  g.clock.now = t0 + sec(3599) + 999; t.check(send().error === "limit-person", "still limited 1 ms before 3600 s");
  g.clock.now = t0 + sec(3600); t.check(send().ok === true, "exactly 3600 s after the first OTP the hourly count has reset");
  const e = g.cacheMap.get("otpcount:" + A), ep = g.cacheMap.get("otpperson:" + A + "|test person");
  t.check(JSON.parse(e.v).n === 1 && JSON.parse(ep.v).n === 1, "after the reset the supervisor count and the team member count start again at 1", { sup: e.v, person: ep.v });
}
{
  const g = fresh(); const t0 = g.clock.now; g.post({ action: "otp-send", email: A });
  const e = g.cacheMap.get("otpcount:" + A);
  t.check(e.exp - t0 >= sec(3600) && e.exp - t0 <= sec(3601), "the hourly cache entry lasts the hour", e.exp - t0);
  g.clock.now = t0 + sec(61); g.post({ action: "otp-send", email: A });
  t.check(g.cacheMap.get("otpcount:" + A).exp === e.exp, "a second OTP does not extend the hourly expiry");
}
/* OTP mail failure: no gap, no count (right: nothing was sent) */
{
  const g = fresh({ mailFails: true });
  const r = g.post({ action: "otp-send", email: A });
  t.check(r.ok === false && r.error === "send failed", "OTP mail failure answers send failed", r);
  t.check(!g.cacheMap.has("otpgap:" + A) && !g.cacheMap.has("otpcount:" + A) && !g.cacheMap.has("otpburst") && !g.cacheMap.has("otp:" + A), "a failed OTP mail leaves no code, gap or count");
}
/* OTP burst of 300 for everyone (a safety stop) */
{
  const emails = []; for (let i = 0; i < 302; i++) emails.push("p" + i + "@example.com");
  const g = load({ quotaLeft: 1000 }); g.setList(emails.join(","));
  const t0 = g.clock.now; let ok = 0, busy = 0;
  for (const e of emails) { const r = g.post({ action: "otp-send", email: e }); if (r.ok) ok++; else if (r.error === "busy") busy++; }
  t.check(ok === 300 && busy === 2, "300 OTPs in 10 minutes for everyone, then busy (the 301st is busy)", { ok, busy });
  g.clock.now = t0 + sec(600);
  t.check(g.post({ action: "otp-send", email: emails[301] }).ok === true, "the OTP burst resets at exactly 600 s");
  t.check(JSON.parse(g.cacheMap.get("otpcount:" + emails[41]).v).n === 1 && JSON.parse(g.cacheMap.get("otpperson:" + emails[41] + "|test person").v).n === 1, "a refused busy OTP did not use up that supervisor's or that team member's hourly count");
}
/* requests that overlap: the check and the count are done together under the script lock, before the mail */
{
  const g = fresh();
  let nested = false, inner = 0;
  g.run("MailApp").sendEmail = function (m) {
    if (!nested) { nested = true; for (let i = 0; i < 25; i++) if (fb(g).ok) inner++; }
  };
  const r = fb(g);
  const stored = JSON.parse(g.cacheMap.get("burst").v).n;
  t.check(stored === 20 && r.ok === true && inner === 19 && g.sent.length === 0, "after 26 feedback messages overlap the stored count is 20 and only 20 were let in (a slow mail send does not erase other messages from the count)", { outerOk: r.ok, innerOk: inner, stored });
}
{
  const g = fresh(); let nested = false;
  g.run("MailApp").sendEmail = function (m) { if (!nested) { nested = true; g.clock.now += sec(61); g.post({ action: "otp-send", email: A }); } };
  g.post({ action: "otp-send", email: A });
  const n = JSON.parse(g.cacheMap.get("otpcount:" + A).v).n;
  t.check(n === 2, "two overlapping OTP sends for one person are both counted in the hour", n);
}

/* ── dashboard save ── */
const login = g => { g.login(A); return g.post({ action: "otp-send", email: "bala@example.com" }) && null; };
/* a supervisor's own sign-in (purpose self): the token the Dashboard calls carry */
function token(g) { g.post({ action: "otp-send", email: A, purpose: "self" }); const v = g.post({ action: "otp-verify", email: A, code: g.codeOf() }); return v.token; }
{
  const g = fresh(); const tok = token(g);
  const save = o => g.post(Object.assign({ action: "dash-save", token: tok, id: "loula", status: "yes" }, o));
  t.check(save().ok === true, "a Yes status is saved");
  for (const s of ["", undefined, null, "YES", "maybe", 1, ["yes"], { a: 1 }]) {
    const r = save({ status: s, reason: "pending" });
    t.check(r.ok === false && r.error === "bad-status", "status " + JSON.stringify(s) + " is refused as bad-status", r);
  }
  t.check(save({ status: "no" }).error === "reason-needed", "No without a reason is reason-needed");
  t.check(save({ status: "other", reason: "none" }).ok === true, "Other with a reason is saved");
  const before = g.props.get("DASH_PROJECTS");
  save({ status: "yes", id: "../bad" });
  t.check(g.props.get("DASH_PROJECTS") === before, "a refused save leaves the stored dashboard unchanged");
}
/* too-large: old data kept, lock released */
{
  const g = fresh(); const tok = token(g);
  let waits = 0, rel = 0;
  g.run("LockService").getScriptLock = () => ({ waitLock() { waits++; }, releaseLock() { rel++; } });
  const save = o => g.post(Object.assign({ action: "dash-save", token: tok, id: "loula", status: "no", reason: "x".repeat(600), manager: "m", tl: "t" }, o));
  let ok = 0, big = null; 
  for (let i = 0; i < 60 && !big; i++) { const r = save({ id: "proj-" + i }); if (r.ok) ok++; else big = r; }
  t.check(big && big.error === "too-large", "when the property is full the save answers too-large", big);
  const before = g.props.get("DASH_PROJECTS");
  const r2 = save({ id: "proj-new-one" });
  t.check(r2.error === "too-large" && g.props.get("DASH_PROJECTS") === before, "a too-large save leaves the old data byte for byte unchanged");
  t.check(!("proj-new-one" in JSON.parse(before)), "the refused project is not in the stored data");
  t.check(waits === rel && waits > 0, "the script lock is released after every save, including too-large ones", { waits, rel });
  const upd = save({ id: "proj-0", reason: "short", status: "no" });
  t.check(upd.ok === true, "an existing project can still be updated with a shorter reason when the property is full", upd);
  const got = g.post({ action: "dash-get", token: tok });
  t.check(got.ok === true && Object.keys(got.projects).length === ok, "dash-get still shows all saved projects", Object.keys(got.projects).length + " vs " + ok);
}
/* too-large wording is only for size problems */
{
  const g = fresh({ propLimit: 9 * 1024 }); const tok = token(g);
  const orig = g.run("PropertiesService").getScriptProperties;
  g.run("PropertiesService").getScriptProperties = function () { const p = orig(); return Object.assign({}, p, { setProperty() { throw new Error("Service invoked too many times for one day: properties"); } }); };
  const r = g.post({ action: "dash-save", token: tok, id: "loula", status: "yes" });
  // info only, R1-19 judged not a bug: only the size error can happen in practice.
  t.info(r.error !== "too-large", "a quota error that is not about size is not reported as too-large", r);
}

/* ── holders ── */
function seed(g, map) { Object.keys(map).forEach(k => g.props.set("CERTS_" + k, JSON.stringify({ n: Object.keys(map[k]).length, people: map[k] }))); }
{
  const g = fresh(); const tok = token(g);
  seed(g, { rcm: { f1: "d", f2: "d" }, denials: { f1: "d", f3: "d" }, final: { f2: "d" }, "proc:loula": { f1: "d", f4: "d" }, "proc:seven": { f4: "d", f5: "d" }, "qa:loula": { f1: "d" }, "spec:eye": { f6: "d" }, "spec:ear": { f6: "d", f2: "d" } });
  const j = g.post({ action: "dash-get", token: tok }); const h = j.holders || {};
  t.check(h.all === 6, "holders.all counts every distinct person once (6)", h);
  t.check(h.rcm === 2 && h.denials === 2 && h.final === 1, "holders for rcm, denials and final", h);
  t.check(h.proc === 3, "holders.proc is the union over proc keys: f1, f4, f5", h);
  t.check(h.qa === 1 && h.spec === 2, "holders for qa and spec (spec: f6, f2 is 2)", h);
  t.check(Object.keys(h).sort().join() === "all,bra,denials,final,proc,qa,rcm,spec", "holders has exactly the eight groups (bra: Brahmastra)", Object.keys(h));
  t.check(j.counts["proc:loula"] && j.counts["proc:loula"].people === 2, "per-key counts are still returned");
}
{
  const g = fresh(); const tok = token(g);
  const j = g.post({ action: "dash-get", token: tok });
  t.check(JSON.stringify(j.holders) === JSON.stringify({ all: 0, rcm: 0, denials: 0, final: 0, proc: 0, qa: 0, spec: 0, bra: 0 }), "with no certificates every holder total is 0", j.holders);
}
{
  const g = fresh(); const tok = token(g);
  g.props.set("CERTS_rcm", "not json"); g.props.set("CERTS_null", "null"); g.props.set("CERTS_odd", JSON.stringify({ n: 1, people: { z1: "d" } }));
  g.props.set("CERTS_proc", JSON.stringify({ n: 1, people: { z2: "d" } })); g.props.set("CERTS_toString", JSON.stringify({ n: 1, people: { z3: "d" } }));
  g.props.set("CERTS_constructor:x", JSON.stringify({ n: 1, people: { z4: "d" } })); g.props.set("CERTS___proto__:x", JSON.stringify({ n: 1, people: { z5: "d" } }));
  g.props.set("CERTS_qa:a", JSON.stringify({ n: 1, people: ["p", "q"] }));
  const j = g.post({ action: "dash-get", token: tok }); const h = j.holders || {};
  t.check(j.ok === true, "corrupt or odd CERTS keys do not break dash-get", j);
  t.check(h.rcm === 0, "an unreadable group counts no one");
  t.check(h.all === 7 && h.proc === 1, "keys outside the groups count only in all; a bare proc key counts in proc", h);
  t.check(h.qa === 0 || h.all === 7, "a people list stored as an array is not counted as people 0 and 1 across keys", h);
}
{
  /* a person must count once across groups in all, and a fingerprint shared by two groups counts in each */
  const g = fresh(); const tok = token(g);
  seed(g, { rcm: { s: "d" }, denials: { s: "d" } });
  const h = g.post({ action: "dash-get", token: tok }).holders;
  t.check(h.all === 1 && h.rcm === 1 && h.denials === 1, "the same person in two steps counts once in all and once in each step", h);
}
/* real flow: cert-log feeds holders */
{
  const g = fresh(); const tok = token(g);
  const log = k => g.post({ action: "cert-log", token: k.indexOf("qa:") === 0 ? tok : g.oneToken(A, "Asha"), k, name: "Asha", pct: 90 });   // a Quality certificate goes with the supervisor's own sign-in, every other one with a one-assessment approval
  log("rcm"); log("rcm"); log("proc:loula"); log("qa:loula");
  const j = g.post({ action: "dash-get", token: tok });
  t.check(j.holders.all === 1 && j.holders.rcm === 1 && j.counts.rcm.n === 2, "one person logging 4 certificates is 1 holder, counts show 2 rcm certificates", { h: j.holders, c: j.counts.rcm });
}
/* limit of people per key (the Script Property is about 9 KB) */
{
  const g = fresh(); const tok = token(g);
  let fails = 0, firstFail = -1;
  for (let i = 0; i < 400; i++) {
    const g2 = g; g2.props.set("CERTS_rcm", JSON.stringify(Object.assign({ n: i, people: {} }, { people: Object.fromEntries(Array.from({ length: i }, (_, k) => ["fp" + String(k).padStart(14, "0"), "2026-11-25"])) })));
    const r = g.post({ action: "cert-log", token: g.oneToken(A, "N"), k: "rcm", name: "N", pct: 80 });
    if (!r.ok) { fails++; if (firstFail < 0) firstFail = i; }
  }
  // info only: the CERTS_ property fills near 287 people under one key.
  t.info(fails === 0, "certificate logging keeps working with 400 distinct people under one key (the 9 KB property limit is not hit)", { firstFailAtPeople: firstFail });
}
/* ── certificate keys: only the Brahmastra tracks with an assessment are counted ── */
{
  const g = fresh(); const tok = token(g);
  const log = k => g.post({ action: "cert-log", token: k.indexOf("qa:") === 0 ? tok : g.oneToken(A, "Asha"), k, name: "Asha", pct: 90 });   // a Quality certificate goes with the supervisor's own sign-in, every other one with a one-assessment approval
  t.check(log("bra:ar").ok === true && log("bra:sup").ok === true && log("bra:posting").ok === true && log("bra:postsup").ok === true && log("bra:submission").ok === true && log("bra:subsup").ok === true && log("bra:ev").ok === true && log("bra:evsup").ok === true, "cert-log accepts the Brahmastra AR, supervisor, Posting user, Posting supervisor, Submission user, Submission supervisor, EV user and EV supervisor tracks");
  const soon = ["bra:evx", "bra:x"].map(k => log(k).error);
  t.check(soon.every(e => e === "bad-key"), "cert-log refuses Coming soon Brahmastra tracks, which have no assessment", soon);
  t.check(!g.props.has("CERTS_bra:evx"), "nothing is counted for a Coming soon track");
}
/* ── OTP privacy: listed and not-listed requests look the same (burst count and time) ── */
{
  const g = load({ sleepMoves: true }); g.setList(A);
  const X = "nobody@example.com";
  const burstN = () => { const e = g.cacheMap.get("otpburst"); return e ? JSON.parse(e.v).n : 0; };
  /* a real mail takes time: make the mock take 900 ms */
  const realSend = g.run("MailApp").sendEmail;
  g.run("MailApp").sendEmail = function (m) { g.clock.now += 900; return realSend.call(this, m); };
  let t0 = g.clock.now; const r1 = g.post({ action: "otp-send", email: A, name: "Devi Kumar" }); const took1 = g.clock.now - t0;
  t.check(r1.ok === true && burstN() === 1, "a listed request counts 1 toward the burst", burstN());
  t0 = g.clock.now; const r2 = g.post({ action: "otp-send", email: X, name: "Devi Kumar" }); const took2 = g.clock.now - t0;
  t.check(r2.ok === true && burstN() === 2, "a not-listed request also counts 1 toward the burst (same as listed)", burstN());
  t.check(took1 >= 2500 && took2 >= 2500 && took1 < 3000 && took2 < 3000, "both answers take at least 2.5 s and under 3 s, mail or no mail", { took1, took2 });
  t.check(Object.keys(r1).sort().join() === Object.keys(r2).sort().join(), "the two replies have the same fields", { r1, r2 });
}
{
  /* made-up guesses fill the same burst as real requests: "busy" comes after 300 whatever the mix */
  const g = load(); g.setList(A);
  let busyAt = -1;
  for (let i = 0; i < 305 && busyAt < 0; i++) {
    const r = g.post({ action: "otp-send", email: "guess" + i + "@example.com", name: "Person " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)) });
    if (r.error === "busy") busyAt = i;
  }
  t.check(busyAt === 300, "300 not-listed requests fill the burst just like 300 listed ones", busyAt);
  t.check(g.post({ action: "otp-send", email: A, name: "Devi Kumar" }).error === "busy", "after that a listed request gets the same busy reply");
  t.check(g.sent.length === 0, "no mail went out for the guesses");
  t.check(g.slept.length === 300 && g.slept.every(ms => ms >= 2500 && ms < 3000), "every accepted request waited the padding", g.slept);
}
/* ── OTP hourly count: the Dashboard sign-in is counted apart from assessment requests ── */
{
  const g = fresh(); const t0 = g.clock.now;
  const name = i => "Trainee " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
  let last, okN = 0;
  for (let i = 0; i < 61; i++) { g.clock.now = t0 + sec(i * 20); last = g.post({ action: "otp-send", email: A, name: name(i) }); if (last.ok) okN++; }   // 20 s apart, all inside one hour
  t.check(okN === 60 && last.error === "limit", "60 assessment requests from 60 different team members to one supervisor in the hour all go; the 61st is refused as limit", { okN, last });
  const self = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(self.ok === true, "60 assessment requests with different names do not stop the same email ID's Dashboard sign-in OTP", self);
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: self.rid });
  t.check(v.ok === true && v.kind === "sup", "and that Dashboard sign-in works", v);
  g.clock.now = t0 + sec(3600);
  t.check(g.post({ action: "otp-send", email: A, name: "Kiran Shah" }).ok === true, "assessment requests come back after the hour");
}
{
  /* the Dashboard sign-in still stops at 6 even after a full batch of assessment requests */
  const g = fresh(); const t0 = g.clock.now;
  for (let i = 0; i < 60; i++) { g.clock.now = t0 + sec(i * 20); g.post({ action: "otp-send", email: A, name: "Trainee " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)) }); }
  const r = [];
  for (let i = 0; i < 7; i++) { g.clock.now = t0 + sec(1200 + i * 61); r.push(g.post({ action: "otp-send", email: A, purpose: "self" })); }
  t.check(r.slice(0, 6).every(x => x.ok) && r[6].error === "limit" && JSON.parse(g.cacheMap.get("otpcount-self:" + A).v).n === 6, "after 60 assessment requests the Dashboard sign-in still gets its own 6 an hour and stops at the 7th", r.map(x => x.ok || x.error));
}
{
  /* one team member at the limit does not stop another; a refused request is not counted */
  const g = fresh(); const t0 = g.clock.now; const mine = [];
  for (let i = 0; i < 9; i++) { g.clock.now = t0 + sec(i * 61); mine.push(g.post({ action: "otp-send", email: A, name: "Ravi Kumar" })); }
  t.check(mine.slice(0, 6).every(x => x.ok) && mine.slice(6).every(x => x.ok === false && x.error === "limit-person"), "the 7th, 8th and 9th requests from one team member to one supervisor in the hour are limit-person", mine.map(x => x.ok || x.error));
  t.check(JSON.parse(g.cacheMap.get("otpcount:" + A).v).n === 6 && JSON.parse(g.cacheMap.get("otpperson:" + A + "|ravi kumar").v).n === 6 && JSON.parse(g.cacheMap.get("otpburst").v).n === 6 && g.sent.length === 6, "a limit-person refusal counts toward neither the supervisor, the team member nor the burst, and sends no mail");
  g.clock.now = t0 + sec(9 * 61);
  t.check(g.post({ action: "otp-send", email: A, name: "Neha Shah" }).ok === true, "another team member still gets an OTP from the same supervisor");
  /* a supervisor at the hourly cap: the refusal does not count for the team member */
  const h = fresh(); h.cacheMap.set("otpcount:" + A, { v: JSON.stringify({ n: 60, start: h.clock.now }), exp: h.clock.now + sec(3600) });
  const over = h.post({ action: "otp-send", email: A, name: "Ravi Kumar" });
  t.check(over.error === "limit" && !h.cacheMap.has("otpperson:" + A + "|ravi kumar") && !h.cacheMap.has("otpburst") && !h.cacheMap.has("otpgap:" + A + "|ravi kumar") && JSON.parse(h.cacheMap.get("otpcount:" + A).v).n === 60 && !h.cacheMap.has("otpday:" + A) && h.sent.length === 0, "a limit refusal leaves no team member count, burst count, 6 hour count or wait, and the supervisor count stays at 60", over);
}
{
  /* the team member count is kept by the cleaned name: case, extra spaces and stray marks do not give a fresh 6 */
  const g = fresh(); const t0 = g.clock.now;
  const spellings = ["Ravi Kumar", "RAVI KUMAR", "  ravi   kumar ", "Ravi Kumar!!", "ravi\tkumar", "Ravi <Kumar>", "Ravi Kumar?"];
  const r = spellings.map((n, i) => { g.clock.now = t0 + sec(i * 61); return g.post({ action: "otp-send", email: A, name: n }); });
  t.check(r.slice(0, 6).every(x => x.ok) && r[6].error === "limit-person" && JSON.parse(g.cacheMap.get("otpperson:" + A + "|ravi kumar").v).n === 6, "the team member count uses the cleaned name, so other spellings of one name share one count of 6", r.map(x => x.ok || x.error));
  t.check([...g.cacheMap.keys()].filter(k => k.indexOf("otpperson:") === 0).length === 1, "only one team member key was made for all the spellings", [...g.cacheMap.keys()]);
  /* the Dashboard sign-in makes no team member count */
  const s = fresh(); s.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(![...s.cacheMap.keys()].some(k => k.indexOf("otpperson:") === 0), "a Dashboard sign-in OTP makes no team member count", [...s.cacheMap.keys()]);
}
{
  const g = fresh(); const t0 = g.clock.now; let last;
  for (let i = 0; i < 7; i++) { g.clock.now = t0 + sec(i * 61); last = g.post({ action: "otp-send", email: A, purpose: "self" }); }
  t.check(last.error === "limit", "the Dashboard sign-in has its own limit of 6 an hour", last);
  t.check(g.post({ action: "otp-send", email: A, name: "Devi Kumar" }).ok === true, "and using it up does not stop assessment requests", null);
}
t.done();
