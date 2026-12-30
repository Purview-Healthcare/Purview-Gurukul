/* Security checks for the limits and locks of the email script (tools/gurukul-email.gs).
   Each block first plays the attack, then checks that honest use still works.
   Requests "side by side" are played by starting the next request in the middle of the one before
   (inside a cache read or a mail send), which is what runs at the same moment do at Google.
   The mock script lock refuses a second run while it is held (see gas-harness.js).
   Nothing is sent anywhere: mail is only recorded. Made-up data only. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const t = suite("Email script: limits and locks");
const A = "asha@example.com", B = "bala@example.com", OUT = "nobody@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", " + B); return g; };
const fb = (g, o) => g.post(Object.assign({ message: "The denial list has a typo in CO 45." }, o));
const sec = n => n * 1000;
const tname = i => "Trainee " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
const cacheN = (g, k) => { const e = g.cacheMap.get(k); return e ? JSON.parse(e.v).n : 0; };
const lockClean = g => g.lock.held === false && g.lock.heldInMail === 0 && g.lock.heldInSleep === 0;
const PER_SUP = 60, SELF_RESERVE = 10, BURST = 300, SELF_BURST = 100;   // the numbers this file expects from the script

/* ── 1. wrong OTP tries side by side: every guess must cost a try ── */
{
  const g = fresh();
  const s = g.post({ action: "otp-send", email: A, purpose: "self" }); const right = g.codeOf();
  const wrong = i => { let c = String(100000 + i); if (c === right) c = "999999"; return c; };
  const realGet = g.cache.get; let depth = 0, n = 0, judged = 0, refused = 0, armed = true;
  const guess = () => {
    const r = g.post({ action: "otp-verify", email: A, code: wrong(n++), rid: s.rid });
    if (r.error === "wrong" || r.error === "too-many") judged++; else refused++;
    return r;
  };
  /* 30 runs at once: each one reads the OTP record before any of them has written its try */
  g.cache.get = function (k) {
    const v = realGet.call(this, k);
    if (armed && k.indexOf("otp:") === 0 && depth < 29) { depth++; guess(); }
    return v;
  };
  let rounds = 0, last;
  do { depth = 0; last = guess(); rounds++; } while (last.error !== "too-many" && last.error !== "expired" && rounds < 12);
  armed = false;
  t.check(judged <= 5, "attack: wrong guesses sent side by side get no more than 5 tries at one OTP in total", { judged, refused, rounds });
  t.check(g.post({ action: "otp-verify", email: A, code: right, rid: s.rid }).error === "expired", "attack: after the tries are used up the right code no longer works");
  t.check(lockClean(g), "the lock is free again after every answer and was never held during a mail or a wait", g.lock);
}
{
  /* honest use: four wrong tries, then the right code still works; five wrong tries cancel the OTP */
  const g = fresh();
  const s = g.post({ action: "otp-send", email: A, purpose: "self" }); const right = g.codeOf();
  const bad = right === "111111" ? "222222" : "111111", r = [];
  for (let i = 0; i < 4; i++) r.push(g.post({ action: "otp-verify", email: A, code: bad, rid: s.rid }));
  const ok = g.post({ action: "otp-verify", email: A, code: right, rid: s.rid });
  t.check(r.map(x => x.error + ":" + x.left).join() === "wrong:4,wrong:3,wrong:2,wrong:1" && ok.ok === true && ok.kind === "sup" && !!ok.token, "honest: after 4 wrong tries the right code still signs in, and each wrong answer says how many tries are left", { r, ok: ok.ok });
  t.check(g.post({ action: "otp-verify", email: A, code: right, rid: s.rid }).error === "expired", "honest: an OTP works once");
  const h = fresh(); const s2 = h.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); const c2 = h.codeOf(), bad2 = c2 === "111111" ? "222222" : "111111", r2 = [];
  for (let i = 0; i < 5; i++) r2.push(h.post({ action: "otp-verify", email: A, code: bad2, rid: s2.rid }));
  t.check(r2[3].error === "wrong" && r2[3].left === 1 && r2[4].error === "too-many" && h.post({ action: "otp-verify", email: A, code: c2, rid: s2.rid }).error === "expired", "honest: the 5th wrong try answers too-many and cancels that OTP", r2);
  /* the same answers for an email ID that is not on the list */
  const u = fresh(); const s3 = u.post({ action: "otp-send", email: OUT, name: "Ravi Kumar" }), r3 = [];
  for (let i = 0; i < 6; i++) r3.push(u.post({ action: "otp-verify", email: OUT, code: "111111", rid: s3.rid }));
  t.check(JSON.stringify(r3) === JSON.stringify(r2.concat([{ ok: false, error: "expired" }])), "an email ID not on the list gets the same answers to wrong tries", r3);
  t.check(lockClean(g) && lockClean(h) && lockClean(u) && g.lock.taken > 0, "otp-verify counts its tries under the script lock and lets it go", g.lock);
}

/* ── 2. OTP requests side by side: the wait, the hourly counts and the burst must hold ── */
{
  /* 30 Dashboard sign-in requests for one email ID at the same moment (limit: one a minute, 6 an hour) */
  const g = fresh(); const mail = g.run("MailApp"), realSend = mail.sendEmail; let depth = 0; const inner = [];
  mail.sendEmail = function (m) { while (depth < 29) { depth++; inner.push(g.post({ action: "otp-send", email: A, purpose: "self" })); } return realSend.call(this, m); };
  const first = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(first.ok === true && g.sent.length === 1 && inner.every(x => x.ok === false && x.error === "wait"), "attack: 30 Dashboard OTP requests at the same moment send one mail; the others are told to wait", { mails: g.sent.length, inner: inner.map(x => x.ok || x.error).slice(0, 4) });
  t.check(lockClean(g), "the lock was never held while a mail went out or during the padding wait", g.lock);
}
{
  /* a made-up name each time, all at the same moment, to one supervisor: the hourly cap and the burst still count each one */
  const g = fresh(); const mail = g.run("MailApp"), realSend = mail.sendEmail; let depth = 0; const inner = [];
  mail.sendEmail = function (m) { while (depth < 79) { depth++; inner.push(g.post({ action: "otp-send", email: A, name: tname(depth) })); } return realSend.call(this, m); };
  const first = g.post({ action: "otp-send", email: A, name: tname(0) });
  t.check(first.ok === true && g.sent.length <= PER_SUP && cacheN(g, "otpcount:" + A) === g.sent.length && cacheN(g, "otpburst") === g.sent.length, "attack: 80 requests under made-up names at the same moment cannot pass the hourly cap for one supervisor, and every mail is counted", { mails: g.sent.length, count: cacheN(g, "otpcount:" + A), burst: cacheN(g, "otpburst") });
}
{
  /* a mail that fails gives everything back, and the lock is free */
  const g = fresh({ mailFails: true });
  const r = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), r2 = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(r.error === "send failed" && r2.error === "send failed" && g.cacheMap.size === 0 && lockClean(g), "a failed OTP mail leaves no code, wait or count behind", [...g.cacheMap.keys()]);
}

/* ── 3. feedback side by side: the burst limit and the mail kept back for OTPs must hold ── */
{
  const g = fresh(); const mail = g.run("MailApp"), realSend = mail.sendEmail; let depth = 0; const inner = [];
  mail.sendEmail = function (m) { while (depth < 29) { depth++; inner.push(fb(g)); } return realSend.call(this, m); };
  const first = fb(g);
  t.check(first.ok === true && g.sent.length === 20 && inner.filter(x => x.error === "busy").length === 10 && cacheN(g, "burst") === 20, "attack: 30 feedback messages at the same moment send 20; the other 10 are told busy", { mails: g.sent.length, stored: cacheN(g, "burst") });
  t.check(lockClean(g) && g.lock.taken > 0, "feedback counts under the script lock and never holds it while the mail goes out", g.lock);
}
{
  /* 40 of the day's emails left: feedback (2 each) may use 8 or 10 of them, never the 30 kept back */
  const g = fresh({ quotaLeft: 40, quotaCounts: true }); const mail = g.run("MailApp"), realSend = mail.sendEmail; let depth = 0; const inner = [];
  mail.sendEmail = function (m) { while (depth < 14) { depth++; inner.push(fb(g)); } return realSend.call(this, m); };
  fb(g);
  t.check(g.quota.left >= 30, "attack: feedback sent at the same moment cannot spend the mail kept back for OTPs", { left: g.quota.left, mails: g.sent.length });
  t.check(g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }).ok === true && fb(g).error === "busy", "after that an OTP still goes out and more feedback is told busy");
  t.check(!g.cacheMap.has("mailpending"), "nothing stays marked as about to be sent once the mails have gone", [...g.cacheMap.keys()]);
}
{
  /* honest use and a failed feedback mail */
  const g = fresh(); t.check(fb(g).ok === true && g.sent.length === 1 && cacheN(g, "burst") === 1 && lockClean(g), "honest: one feedback message goes out and is counted once");
  const f = fresh({ mailFails: true }); const r = fb(f);
  t.check(r.ok === false && r.error === "send failed" && f.cacheMap.size === 0 && lockClean(f), "a failed feedback mail is not counted and nothing is left behind", [...f.cacheMap.keys()]);
}

/* ── 4. an email ID that ends in "#self" must not reach the supervisor's Dashboard counters ── */
{
  const g = fresh(); const r = [];
  for (let i = 0; i < 6; i++) r.push(g.post({ action: "otp-send", email: A + "#self", name: tname(i) }));
  const mine = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(r.every(x => x.ok) && mine.ok === true && g.sent.length === 1, "attack: six requests to '<supervisor>#self' do not use up the supervisor's own Dashboard sign-in", mine);
  const h = fresh(); h.post({ action: "otp-send", email: A + "|#self", name: "x" }); h.post({ action: "otp-send", email: A + "|", name: "#self" });
  t.check(h.post({ action: "otp-send", email: A, purpose: "self" }).ok === true, "attack: no made-up email ID or name starts the supervisor's own one-minute wait");
  const keys = [...g.cacheMap.keys()].concat([...h.cacheMap.keys()]);
  t.check(keys.some(k => k === "otpcount-self:" + A) && keys.some(k => k === "otpgap-self:" + A) && !keys.some(k => /#self$/.test(k) && k.indexOf(A + "#self") < 0 && k.indexOf(A + "|#self") < 0), "the Dashboard sign-in keeps its counts under key names of its own", keys);
}

/* ── 5. the Dashboard sign-in has its own burst count ── */
{
  const g = fresh(); let ok = 0;
  for (let i = 0; i < BURST; i++) if (g.post({ action: "otp-send", email: "guess" + i + "@example.org", name: tname(i) }).ok) ok++;
  const selfIn = g.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(ok === BURST && g.sent.length === 1 && selfIn.ok === true, "attack: " + BURST + " made-up assessment requests do not stop a supervisor's Dashboard sign-in", selfIn);
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: selfIn.rid });
  t.check(v.ok === true && v.kind === "sup", "and that sign-in opens the Dashboard", v);
  const a = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), b = g.post({ action: "otp-send", email: OUT, name: "Ravi Kumar" });
  t.check(a.error === "busy" && b.error === "busy" && JSON.stringify(a) === JSON.stringify(b), "the busy answer for assessment requests is the same for a listed and a not-listed email ID", { a, b });
}
{
  /* the Dashboard burst: the same count and the same answer for listed and not listed; assessment requests are not touched */
  const g = fresh(); let ok = 0;
  for (let i = 0; i < SELF_BURST; i++) if (g.post({ action: "otp-send", email: "boss" + i + "@example.org", purpose: "self" }).ok) ok++;
  const a = g.post({ action: "otp-send", email: A, purpose: "self" }), b = g.post({ action: "otp-send", email: OUT, purpose: "self" });
  t.check(ok === SELF_BURST && a.error === "busy" && JSON.stringify(a) === JSON.stringify(b) && g.sent.length === 0, SELF_BURST + " Dashboard OTP requests in 10 minutes for everyone, then busy, the same for listed and not listed", { ok, a, b });
  t.check(g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }).ok === true, "a full Dashboard burst does not stop assessment requests");
  g.clock.now += sec(600);
  t.check(g.post({ action: "otp-send", email: A, purpose: "self" }).ok === true, "the Dashboard burst clears after 10 minutes");
}

/* ── 6. the day's mail: a share is kept for the Dashboard sign-in, and one supervisor gets at most 60 an hour ── */
{
  const g = fresh({ quotaCounts: true }); let okN = 0, last;   // 100 emails for the day
  for (let i = 0; i < PER_SUP + 1; i++) { last = g.post({ action: "otp-send", email: A, name: tname(i) }); if (last.ok) okN++; g.clock.now += sec(20); }
  t.check(okN === PER_SUP && last.error === "limit" && g.sent.length === PER_SUP, "attack: made-up names get at most " + PER_SUP + " OTP mails an hour to one supervisor", { okN, last });
}
{
  const g = fresh({ quotaLeft: SELF_RESERVE + 2, quotaCounts: true });
  const r = [0, 1, 2].map(i => g.post({ action: "otp-send", email: A, name: tname(i) }));
  t.check(r[0].ok && r[1].ok && r[2].error === "quota" && g.quota.left === SELF_RESERVE, "attack: assessment requests stop (quota) when " + SELF_RESERVE + " of the day's emails are left", { r: r.map(x => x.ok || x.error), left: g.quota.left });
  const u = g.post({ action: "otp-send", email: OUT, name: "Ravi Kumar" });
  t.check(u.ok === false && u.error === "quota" && JSON.stringify(u) === JSON.stringify(r[2]), "an email ID not on the list gets the same quota answer at that point", u);
  const selfIn = g.post({ action: "otp-send", email: A, purpose: "self" });
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: selfIn.rid });
  t.check(selfIn.ok === true && v.ok === true && v.kind === "sup" && g.quota.left === SELF_RESERVE - 1, "the supervisor's Dashboard sign-in still gets its OTP from the share kept for it", { selfIn, left: g.quota.left });
  g.quota.left = 0;
  const a = g.post({ action: "otp-send", email: B, purpose: "self" }), b = g.post({ action: "otp-send", email: "x@example.org", purpose: "self" });
  t.check(a.error === "quota" && JSON.stringify(a) === JSON.stringify(b), "with no email left for the day a Dashboard OTP request answers quota, listed or not", { a, b });
}
{
  /* side by side: requests that have been let in but have not sent yet count against the day's mail */
  const g = fresh({ quotaLeft: SELF_RESERVE + 2, quotaCounts: true }); const mail = g.run("MailApp"), realSend = mail.sendEmail; let depth = 0; const inner = [];
  mail.sendEmail = function (m) { while (depth < 5) { depth++; inner.push(g.post({ action: "otp-send", email: A, name: tname(depth) })); } return realSend.call(this, m); };
  g.post({ action: "otp-send", email: A, name: tname(0) });
  t.check(g.quota.left >= SELF_RESERVE && inner.some(x => x.error === "quota"), "attack: assessment requests sent at the same moment cannot spend the share kept for the Dashboard sign-in", { left: g.quota.left, inner: inner.map(x => x.ok || x.error) });
  t.check(!g.cacheMap.has("mailpending") && lockClean(g), "nothing stays marked as about to be sent", [...g.cacheMap.keys()].filter(k => k.indexOf("otp") !== 0));
}
{
  /* feedback and certificates stop well before the Dashboard share */
  const g = fresh({ quotaLeft: 31 }); const tok = g.loginSelf(A).token;
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(300, 32)]).toString("base64");
  g.quota.left = SELF_RESERVE + 5;
  t.check(fb(g).error === "busy" && g.post({ action: "cert-mail", token: tok, k: "rcm", name: "N", pdf: pdf }).error === "quota", "feedback and certificate emails stop long before the share kept for the Dashboard sign-in");
}

/* ── 7. listed and not listed: the same answers, the same padding, in every state ── */
{
  const play = email => {
    const x = load({ sleepMoves: true }); x.setList(A); const out = []; let r;
    const push = (label, v) => { const c = Object.assign({}, v); if (c.rid) c.rid = "rid"; out.push(label + " " + JSON.stringify(c)); };
    const t0 = x.clock.now, s0 = x.slept.length;
    r = x.post({ action: "otp-send", email, name: "Ravi Kumar" }); push("first", r); out.push("took " + (x.clock.now - t0 >= 2500 && x.clock.now - t0 < 3000) + " slept " + (x.slept.length - s0));
    push("wait", x.post({ action: "otp-send", email, name: "ravi  KUMAR" }));
    for (let i = 0; i < 6; i++) { x.clock.now += sec(61); r = x.post({ action: "otp-send", email, name: "Ravi Kumar" }); }
    push("person", r);
    for (let i = 0; i < PER_SUP - 6; i++) { x.clock.now += sec(20); r = x.post({ action: "otp-send", email, name: tname(i) }); }
    push("last of batch", r); push("supervisor cap", x.post({ action: "otp-send", email, name: "Trainee Zz" }));
    for (let i = 0; i < 7; i++) { x.clock.now += sec(61); r = x.post({ action: "otp-send", email, purpose: "self" }); }
    push("self cap", r);
    x.clock.now += sec(3600);
    let tb = x.clock.now;   // the requests of the flood come at the same moment: the padding wait does not move the clock on
    for (let i = 0; i < BURST; i++) { x.post({ action: "otp-send", email: "f" + i + "@example.org", name: tname(i) }); x.clock.now = tb; }
    push("assess busy", x.post({ action: "otp-send", email, name: "Neha Shah" }));
    tb = x.clock.now;
    for (let i = 0; i < SELF_BURST; i++) { x.post({ action: "otp-send", email: "f" + i + "@example.org", purpose: "self" }); x.clock.now = tb; }
    push("self busy", x.post({ action: "otp-send", email, purpose: "self" }));
    x.clock.now += sec(601); x.quota.left = SELF_RESERVE;
    push("assess at reserve", x.post({ action: "otp-send", email, name: "Neha Shah" }));
    r = x.post({ action: "otp-send", email, purpose: "self" }); push("self at reserve", r);
    for (let i = 0; i < 5; i++) push("try " + i, x.post({ action: "otp-verify", email, code: "000000", rid: r.rid }));
    push("after", x.post({ action: "otp-verify", email, code: "000000", rid: r.rid }));
    x.quota.left = 0; x.clock.now += sec(61); push("self no mail left", x.post({ action: "otp-send", email, purpose: "self" }));
    out.push("slept " + x.slept.length + " all padded " + x.slept.every(ms => ms >= 2500 && ms < 3000) + " lock " + (x.lock.held === false && x.lock.heldInMail === 0 && x.lock.heldInSleep === 0) + " taken " + x.lock.taken);
    return { out, mails: x.sent.length };
  };
  const inL = play(A), outL = play(OUT);
  const firstDiff = inL.out.findIndex((v, i) => v !== outL.out[i]);
  t.check(firstDiff < 0 && inL.out.length === outL.out.length, "an email ID not on the list gets the same answer as a listed one in every state: wait, the three hourly limits, both busy answers, both quota answers and wrong tries", firstDiff < 0 ? "" : { listed: inL.out[firstDiff], other: outL.out[firstDiff] });
  t.check(/^person .*limit-person/.test(inL.out[3]) && /^supervisor cap .*"limit"/.test(inL.out[5]) && /^self cap .*"limit"/.test(inL.out[6]) && /^assess busy .*busy/.test(inL.out[7]) && /^self busy .*busy/.test(inL.out[8]) && /^assess at reserve .*quota/.test(inL.out[9]) && /^self at reserve .*"ok":true/.test(inL.out[10]) && /too-many/.test(inL.out[15]) && /expired/.test(inL.out[16]) && /quota/.test(inL.out[17]), "and those answers are the ones the page knows: limit-person, limit, busy, quota, wrong, too-many, expired", inL.out);
  t.check(inL.mails > 0 && outL.mails === 0, "mail went out only for the listed email ID", { inL: inL.mails, outL: outL.mails });
}

/* ── the lock is busy for too long (another run holds it): the page gets the answer it already shows as "try again" ── */
{
  const g = fresh(); const s0 = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); const code = g.codeOf(), before = g.cacheMap.size;
  g.lock.held = true;
  const r = [g.post({ action: "otp-send", email: A, name: "Neha Shah" }), g.post({ action: "otp-send", email: OUT, name: "Neha Shah" }), g.post({ action: "otp-send", email: A, purpose: "self" }),
    g.post({ action: "otp-verify", email: A, code: "000000", rid: s0.rid }), fb(g)];
  g.lock.held = false;
  t.check(r.every(x => x.ok === false && x.error === "send failed") && g.cacheMap.size === before && g.sent.length === 1 && g.slept.length === 1, "when the lock cannot be had, every request answers send failed, listed or not, and nothing is counted, sent or waited for", r);
  const v = g.post({ action: "otp-verify", email: A, code: code, rid: s0.rid });
  t.check(v.ok === true && v.kind === "one" && v.trainee === "Ravi Kumar", "and the OTP is still good afterwards: the refused try did not cost one", v);
}

/* ── 8. the script uses no new Google service and keeps no new long-term data ── */
{
  const gs = require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8");
  const code = gs.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const used = Array.from(new Set(code.match(/\b[A-Z][A-Za-z]+(?:App|Service)\b/g) || [])).sort();
  t.check(used.join() === "CacheService,ContentService,LockService,MailApp,PropertiesService", "the script uses only the Google services it used before (no new permission)", used);
  const propsSet = Array.from(new Set(code.match(/setProperty\(\s*"[A-Z_]+"?/g) || [])).sort();
  /* script 92.1 adds five more: MAIL_COUNT, ACTIVITY_RECENT, DASH_OLD_ROWS, APPROVAL_USED and GK_CERT_SECRET (see sec-v92-script.test.js) */
  /* script 90.1 adds two bounded properties of its own: JOIN_RECENT (joining results for the Dashboard) and TOKEN_DENY (signed-out tokens) */
  t.check(propsSet.join() === 'setProperty("ACTIVITY_RECENT",setProperty("APPROVAL_USED",setProperty("CERTS_",setProperty("CERT_RECENT",setProperty("DASH_OLD_ROWS",setProperty("DASH_PROJECTS",setProperty("GK_CERT_SECRET",setProperty("GK_SECRET",setProperty("JOIN_RECENT",setProperty("MAIL_COUNT",setProperty("TOKEN_DENY"', "the only Script Properties written are the known ones", propsSet);
  const g = fresh(); g.loginSelf(A); g.login(A); fb(g);
  t.check([...g.props.keys()].sort().join() === "ACTIVITY_RECENT,CERT_EMAILS,GK_CERT_SECRET,GK_SECRET,MAIL_COUNT", "after sign-ins and feedback the Script Properties hold only the list, the two keys, the mail count and the owner's activity list", [...g.props.keys()]);
}
t.done();
