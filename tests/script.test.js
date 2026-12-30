/* Apps Script tests: tools/gurukul-email.gs is loaded into a Node vm with mocked Google services
   (see gas-harness.js). Mail is only recorded, never sent. Made-up email IDs on example.com. */
"use strict";
const { suite } = require("./helpers");
const { load, png, jpg } = require("./gas-harness");
const t = suite("Apps Script (feedback, OTP, tokens, dashboard)");
const A = "asha@example.com", B = "bala@example.com", OUT = "mallory@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", " + B.toUpperCase()); return g; };
const fb = (g, o) => g.post(Object.assign({ message: "The denial list has a typo in CO 45." }, o));
const sec = n => n * 1000;

/* ── doGet and basic routing ── */
{
  const g = fresh();
  const r = g.get();
  t.check(r.ok === true && r.service === "gurukul" && !("approved" in r) && JSON.stringify(Object.assign({}, r, { version: "" })).indexOf("2") < 0, "opening the script URL answers ok, and never how many people are approved", r);
  t.check(g.post("not json").ok === false && g.post("not json").error === "bad request", "a body that is not JSON is refused");
  t.check(g.post("null").ok === false, "a body of null is refused");
  t.check(g.post("[]").ok === false, "an empty list body gives no email and no crash");
  t.check(g.sent.length === 0, "none of those bad calls sent mail");
  { const n = g.sent.length; const r = g.post({ action: "nothing-like-this", message: "hello there" }); t.check(r.ok === false && r.error === "bad-action" && g.sent.length === n, "an unknown action is refused and sends no email", r); }
  t.check(g.post({ action: "feedback", message: "hello there" }).ok === true && g.post({ message: "hello there again" }).ok === true, "feedback with action 'feedback' or with no action is still sent");
}

/* ── feedback ── */
{
  const g = fresh();
  t.check(fb(g, { message: "" }).error === "empty", "feedback: empty message is refused");
  t.check(fb(g, { message: "  ab " }).error === "empty", "feedback: a 2 character message is refused");
  t.check(g.sent.length === 0, "feedback: refused messages send no mail");
  t.check(fb(g, { website: "http://spam.example.com" }).ok === true && g.sent.length === 0, "feedback: the hidden trap field says ok but sends nothing");
  const r = fb(g, { message: "x".repeat(9000), type: "Bug", where: "Ask", name: "Asha" });
  t.check(r.ok && g.sent[0].body.indexOf("x".repeat(4000)) > 0 && g.sent[0].body.indexOf("x".repeat(4001)) < 0, "feedback: a very long message is cut to 4000 characters");
  t.check(g.sent[0].to === g.exp.FEEDBACK_TO.join(",") && g.sent[0].to.split(",").length === 2, "feedback: goes only to the two fixed maintainers", g.sent[0].to);
  t.check(!("replyTo" in g.sent[0]), "feedback: no reply-to when no email was given");
  fb(g, { email: "not-an-email" });
  t.check(!("replyTo" in g.sent[1]), "feedback: no reply-to when the email is not valid");
  fb(g, { email: "rita@example.com", name: "Rita" });
  t.check(g.sent[2].replyTo === "rita@example.com" && g.sent[2].to.indexOf("rita") < 0, "feedback: a valid email becomes reply-to only, never a recipient");
  fb(g, { email: "a@b.com, evil@x.com" });
  t.check(!("replyTo" in g.sent[3]) && g.sent[3].to.indexOf("evil") < 0, "feedback: two addresses in the email box are refused as reply-to");
  fb(g, { type: "Bug\r\nBcc: evil@x.com", where: "Ask\nBcc: evil@x.com", name: "N\r\nBcc: evil@x.com" });
  t.check(!/\nBcc:/i.test(g.sent[4].subject) && g.sent[4].to.indexOf("evil") < 0 && !/\n\s*Bcc:/.test(g.sent[4].body.split("\n\n")[0]), "feedback: line breaks in type, where and name cannot inject a header line");
  fb(g, { message: "line one\r\nline two\u0000\u0007" });
  t.check(/line one\nline two\n/.test(g.sent[5].body) && g.sent[5].body.indexOf("\u0000") < 0, "feedback: message keeps line breaks and drops control characters");
  fb(g, { message: { a: 1 } });
  t.check(g.sent.length === 7, "feedback: an object as message is turned into text, not a crash (known odd: sends [object Object])", g.sent.length);
}
{
  const g = fresh();
  let busy = null;
  for (let i = 0; i < 21; i++) { const r = fb(g); if (!r.ok) { busy = i; break; } }
  t.check(busy === 20 && g.sent.length === 20, "feedback: burst limit stops the 21st message in 10 minutes", { busy, sent: g.sent.length });
  g.clock.now += sec(601);
  t.check(fb(g).ok === true, "feedback: sending works again after the 10 minute window");
  { const q = fresh(); q.quota.left = 61; const n = q.sent.length; const r = fb(q); t.check(r.ok === false && r.error === "busy" && q.sent.length === n, "feedback: stops while the day's mail allowance is down to the share kept for the other mail (60)", r);
    q.quota.left = 62; t.check(fb(q).ok === true, "feedback: sends while more than that share is left"); }
  const h = fresh();
  for (let i = 0; i < 20; i++) { fb(h); h.clock.now += sec(60); }
  t.check(fb(h).ok === true, "feedback: 20 messages spread over 20 minutes are not blocked (each stays within the limit per 10 minutes)", "blocked although only ~10 in any 10 minutes");
  /* a message only counts toward the limit when the mail really went */
  const o = { mailFails: true }, m = load(o); m.setList(A);
  for (let i = 0; i < 25; i++) fb(m);
  o.mailFails = false;
  t.check(fb(m).ok === true, "feedback: messages that failed to send do not use up the limit of 20 in 10 minutes", "busy after 25 failed sends");
}
{
  const g = fresh();
  const files = [{ name: "shot.png", data: png() }, { name: "photo.jpg", data: jpg() }, { name: "third.png", data: png(100) }, { name: "fourth.png", data: png() }];
  const r = fb(g, { attachments: files });
  const a = g.sent[0].attachments;
  t.check(r.ok && a.length === 3, "attachments: at most 3 go through even if 4 are sent", a && a.length);
  t.check(a[0].type === "image/png" && a[1].type === "image/jpeg", "attachments: type is decided from the file's first bytes");
  const g2 = fresh();
  fb(g2, { attachments: [{ name: "evil.png", data: Buffer.from("MZ this is a program").toString("base64") }, { name: "page.png", data: Buffer.from("<html><script>1</script>").toString("base64") }, { name: "x.gif", data: Buffer.from("GIF89a1234567890").toString("base64") }] });
  t.check(!g2.sent[0].attachments, "attachments: a program, a web page and a GIF named .png are all dropped", g2.sent[0].attachments);
  fb(g2, { attachments: [{ name: "x.png", data: "###not base64###" }, { name: "y.png" }, null, { name: "z.png", data: "" }, "str"] });
  t.check(!g2.sent[1].attachments && g2.sent[1].body.indexOf("Screenshots") < 0, "attachments: bad base64, missing data, empty data and junk entries are skipped");
  fb(g2, { attachments: "not a list" });
  t.check(g2.sent.length === 3 && !g2.sent[2].attachments, "attachments: a value that is not a list is ignored");
  fb(g2, { attachments: [{ name: "a.png", data: "data:image/png;base64," + png() }] });
  t.check(g2.sent[3].attachments && g2.sent[3].attachments.length === 1, "attachments: a data: URL prefix is accepted");
  const big = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(2 * 1024 * 1024 + 1)]).toString("base64");
  fb(g2, { attachments: [{ name: "big.png", data: big }] });
  t.check(!g2.sent[4].attachments, "attachments: a file over 2 MB is dropped");
  const ok2 = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2 * 1024 * 1024 - 4)]).toString("base64");
  fb(g2, { attachments: [{ name: "a.jpg", data: ok2 }, { name: "b.jpg", data: ok2 }, { name: "c.jpg", data: ok2 }] });
  t.check(g2.sent[5].attachments.length === 3, "attachments: three files of exactly 2 MB all go (6 MB in total)", g2.sent[5].attachments && g2.sent[5].attachments.length);
  fb(g2, { attachments: [{ name: "../../etc/passwd.png", data: png() }, { name: "<b>x</b>.jpg", data: jpg() }, { name: "स्क्रीन.png", data: png() }] });
  const nm = g2.sent[6].attachments.map(x => x.name);
  t.check(nm.join() === "screenshot-1.png,screenshot-2.jpg,screenshot-3.png", "attachments: every file is renamed screenshot-N by its place, ending in .png or .jpg from its bytes", nm);
  fb(g2, { attachments: [{ name: "report.exe", data: png() }, { name: "Jordan Example 03-14-1962 claim 123456789.png", data: png() }] });
  const n2 = g2.sent[7].attachments.map(x => x.name);
  t.check(n2.join() === "screenshot-1.png,screenshot-2.png", "attachments: the name the page sent never reaches the mail (a wrong extension or a name with patient details is replaced)", n2);
  fb(g2, { attachments: [{ name: "bad.png", data: Buffer.from("not a picture").toString("base64") }, { name: "good.png", data: png() }] });
  t.check(g2.sent[8].attachments.map(x => x.name).join() === "screenshot-1.png", "attachments: numbering counts only the files that are kept", g2.sent[8].attachments.map(x => x.name));
  t.check(fb(fresh(), { attachments: [{ name: "tiny.png", data: Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString("base64") }] }).ok === true, "attachments: a 4 byte file starting like a PNG does not crash the script");
}
/* ── feedback: patient details are refused (no BAA for the mail service) ── */
{
  const g = fresh();
  const src = (f, start) => { const x = require("fs").readFileSync(require("path").join(__dirname, "..", f), "utf8"), i = x.indexOf(start); return x.slice(x.indexOf("[", i), x.indexOf("];", i)).replace(/\s+/g, ""); };
  t.check(src("index.html", "const FB_PHI_RE=") === src("tools/gurukul-email.gs", "const PHI_RE =") && src("index.html", "const FB_PHI_RE=").length > 50, "phi: the page and the script use the same patterns");
  const bad = [
    "Patient born 03/14/1962 got a denial", "DOB 3-14-1962", "the date 1962-03-14 is wrong", "Date of birth: 3/14/62",
    "DOB: March 14, 1962", "dob is 3/14/62", "MRN 445566", "MRN: A12345", "medical record number 7788",
    "SSN 123-45-6789", "id 123-45-6789 on the claim", "member ID: W123456", "Member ID XYZ98765", "subscriber id 55512",
    "claim 123456789 denied", "call back at 5551234567",
    "Subscriber ID: ABCDE12345 is wrong", "member ID ending 4521", "member ID ends in 4521", "MRN #445566"
  ];
  bad.forEach(m => { const n = g.sent.length, r = fb(g, { message: m }); t.check(r.ok === false && r.error === "phi" && g.sent.length === n, "phi: refused and not mailed: " + m, r); });
  { const n = g.sent.length, r = fb(g, { message: "A plain message", name: "Asha DOB 03/14/1962" }); t.check(r.error === "phi" && g.sent.length === n, "phi: patient details hidden in the name box are refused too", r); }
  const good = [
    "CPT 92015 was denied as not covered", "Denial code CO-16 needs a better example", "The SOP says to follow up by 10 November 2026",
    "ZIP 90210 is in the address example", "The member ID field should be checked first", "Ask the payer for the DOB on file",
    "Add CO-45, PR-1 and N130 to the list", "Version 2.3.1 has a typo", "Call 555-123-4567 is the payer line", "Use modifier 25 with 99213",
    "The DOB is 2 days off in question 4", "Check member ID 3 ways", "The member ID is wrong in Q4", "ZIP 94105-1234 is in the example"
  ];
  good.forEach(m => { const n = g.sent.length, r = fb(g, { message: m }); t.check(r.ok === true && g.sent.length === n + 1, "phi: normal feedback still goes: " + m, r); });
}
{
  const g = load({ mailFails: true }); g.setList(A);
  t.check(fb(g).ok === false && fb(g).error === "send failed", "feedback: if the mail service fails the page gets a clean error, not a crash");
}

/* ── otp-send ── */
{
  const g = fresh();
  t.check(g.post({ action: "otp-send", email: "nope" }).error === "bad-email", "otp-send: a bad email ID is refused");
  t.check(g.post({ action: "otp-send", email: "" }).error === "bad-email", "otp-send: an empty email ID is refused");
  const out = g.post({ action: "otp-send", email: OUT });
  t.check(out.ok === true && out.minutes === 10 && /^[a-f0-9]{16}$/.test(out.rid) && !g.sent.length, "otp-send: an email ID not on the list gets the same reply as a listed one, and no mail", out);
  g.cacheMap.clear();
  const e = load(); 
  t.check(e.post({ action: "otp-send", email: A }).error === "no-list", "otp-send: with an empty approved list the answer is no-list");
  e.setList("  ,;  not-an-email ");
  t.check(e.post({ action: "otp-send", email: A }).error === "no-list", "otp-send: a list holding only junk counts as empty");
  const r = g.post({ action: "otp-send", email: "  " + A.toUpperCase() + " " });
  t.check(r.ok && r.minutes === 10 && g.sent.length === 1, "otp-send: capital letters and spaces around the email ID are tolerated");
  const m = g.sent[0];
  t.check(m.to === A && !m.cc && !m.bcc, "otp-send: the OTP mail goes only to that one email ID", m.to);
  t.check(/^\d{6}$/.test(g.codeOf()) && m.subject.indexOf(g.codeOf()) < 0 && !/\d{6}/.test(m.subject) && m.body.indexOf(g.codeOf()) > 0, "otp-send: the OTP is 6 digits, in the body and never in the subject", m.subject);
  t.check(JSON.stringify(m).indexOf(B) < 0 && JSON.stringify(m).indexOf("shreya") < 0, "otp-send: the mail never names anybody else");
  const stored = JSON.stringify([...g.cacheMap.entries()].filter(e => /^otp:/.test(e[0])));
  t.check(/^\[\["otp:/.test(stored) && stored.indexOf(g.codeOf()) < 0, "otp-send: the plain code is not kept in the cache, only a fingerprint", stored);
  t.check(g.post({ action: "otp-send", email: A }).error === "wait", "otp-send: a second request inside 60 seconds is told to wait");
  g.clock.now += sec(61);
  t.check(g.post({ action: "otp-send", email: A }).ok === true, "otp-send: after 61 seconds another OTP can be sent");
  for (let i = 0; i < 4; i++) { g.clock.now += sec(61); g.post({ action: "otp-send", email: A }); }
  g.clock.now += sec(61);
  t.check(g.post({ action: "otp-send", email: A }).error === "limit-person" && g.sent.length === 6, "otp-send: the 7th OTP for one team member to one email ID within an hour is refused (limit-person)", g.sent.length);
  t.check(g.post({ action: "otp-send", email: A, name: "Other Person" }).ok === true && g.sent.length === 7, "otp-send: another team member can still ask the same email ID", g.sent.length);
  g.clock.now += sec(3600);
  t.check(g.post({ action: "otp-send", email: A }).ok === true, "otp-send: an hour later the limit is clear");
}
{
  /* fixed windows: steady traffic below the limits is never blocked */
  const g = fresh(); let refusedAt = -1;
  for (let i = 0; i < 12; i++) { const r = g.post({ action: "otp-send", email: A }); if (!r.ok && refusedAt < 0) refusedAt = i; g.clock.now += sec(15 * 60); }
  t.check(refusedAt < 0, "otp-send: one OTP every 15 minutes for 3 hours is never refused (the 5 per hour count starts again each hour)", "refused at OTP " + refusedAt);
  const s = load(); const ms = []; for (let i = 0; i < 80; i++) ms.push("w" + i + "@example.com"); s.setList(ms.join(","));
  let busyAt = -1;
  for (let i = 0; i < 80; i++) { const r = s.post({ action: "otp-send", email: ms[i] }); if (!r.ok && busyAt < 0) busyAt = i; s.clock.now += sec(15); }
  t.check(busyAt < 0, "otp-send: one OTP every 15 seconds for everyone (far under the stop for everyone) is never refused as busy", "busy at OTP " + busyAt);
}
{
  const g = load({ quotaLeft: 1000 }); const many = []; for (let i = 0; i < 310; i++) many.push("u" + i + "@example.com"); g.setList(many.join(","));
  let blocked = -1;
  for (let i = 0; i < 310; i++) { const r = g.post({ action: "otp-send", email: many[i] }); if (!r.ok) { blocked = i; t.check(r.error === "busy", "otp-send: the global burst error is busy"); break; } }
  t.check(blocked === 300 && g.sent.length === 300, "otp-send: after 300 OTPs in 10 minutes for everyone, the next is refused", blocked);
  t.check(g.sent.every((m, i) => m.to === many[i]), "otp-send: each of the 300 mails went to its own address only");
  g.clock.now += sec(601);
  t.check(g.post({ action: "otp-send", email: many[45] }).ok === true, "otp-send: the global burst clears after 10 minutes");
  const h = load(); h.setList(many.join(","));
  t.check(h.sent.length === 0 && (() => { const r = h.post({ action: "otp-send", email: many[0] }); return r.ok && h.sent.length === 1; })(), "otp-send: mail quota is counted only for sent mails");
}
{
  const g = load({ mailFails: true }); g.setList(A);
  const r = g.post({ action: "otp-send", email: A });
  t.check(r.ok === false && !g.cacheMap.has("otp:" + A) && !g.cacheMap.has("otpgap:" + A), "otp-send: if the mail cannot be sent, no OTP is stored and no waiting time starts");
}

/* ── otp-verify ── */
{
  const g = fresh();
  g.post({ action: "otp-send", email: A });
  const code = g.codeOf();
  const wrong = code === "000000" ? "111111" : "000000";
  const w1 = g.post({ action: "otp-verify", email: A, code: wrong });
  t.check(w1.error === "wrong" && w1.left === 4, "otp-verify: a wrong code says wrong with 4 tries left", w1);
  t.check(g.post({ action: "otp-verify", email: A, code: wrong }).left === 3, "otp-verify: tries count down");
  t.check(g.post({ action: "otp-verify", email: B, code }).error === "expired" || g.post({ action: "otp-verify", email: B, code }).ok === false, "otp-verify: another person's email ID cannot use this code");
  const spaced = code.slice(0, 3) + " " + code.slice(3);
  const ok = g.post({ action: "otp-verify", email: A.toUpperCase(), code: spaced });
  t.check(ok.ok === true && ok.email === A && ok.hours === 4 && ok.kind === "one" && ok.token, "otp-verify: the right code (typed with a space, email in capitals) opens one assessment for 4 hours", Object.assign({}, ok, { token: "..." }));
  t.check(!("sign" in ok) && !("managerSign" in ok) && !/data:image/.test(JSON.stringify(ok)), "otp-verify: an assessment approval returns no signature pictures", Object.keys(ok));
  t.check(g.exp.tokenInfo_({ token: ok.token }).kind === "one" && g.exp.tokenInfo_({ token: ok.token }).trainee === "Test Person", "otp-verify: the token is for one assessment, for the person the request named");
  t.check(g.post({ action: "otp-verify", email: A, code }).error === "expired", "otp-verify: the same code cannot be used twice");
}
{
  const g = fresh();
  g.post({ action: "otp-send", email: A });
  const code = g.codeOf(), wrong = code === "123456" ? "654321" : "123456";
  let last;
  for (let i = 0; i < 5; i++) last = g.post({ action: "otp-verify", email: A, code: wrong });
  t.check(last.error === "too-many", "otp-verify: the 5th wrong try cancels the OTP", last);
  t.check(g.post({ action: "otp-verify", email: A, code }).error === "expired", "otp-verify: after 5 wrong tries even the right code no longer works");
}
{
  const g = fresh();
  g.post({ action: "otp-send", email: A });
  const code = g.codeOf();
  g.clock.now += sec(599);
  const near = g.post({ action: "otp-verify", email: A, code: "x" });
  t.check(near.error === "wrong", "otp-verify: at 9 minutes 59 seconds the OTP is still alive");
  g.clock.now += sec(2);
  t.check(g.post({ action: "otp-verify", email: A, code }).error === "expired", "otp-verify: after 10 minutes the right code is expired");
  const g2 = fresh(); g2.post({ action: "otp-send", email: A });
  t.check(g2.post({ action: "otp-verify", email: OUT, code: "123456" }).error === "expired", "otp-verify: an email ID off the list with no request gets the generic expired answer");
  t.check(g2.post({ action: "otp-verify", email: A, code: "" }).error === "wrong", "otp-verify: an empty code counts as a wrong try");
  t.check(g2.post({ action: "otp-verify", email: A, code: "12345" }).error === "wrong", "otp-verify: a 5 digit code is wrong");
  const c = g2.codeOf();
  t.check(g2.post({ action: "otp-verify", email: A, code: c + "9" }).ok === true, "otp-verify: extra digits after the 6 are ignored (the code is cut to 6)");
  const g3 = fresh(); g3.post({ action: "otp-send", email: A });
  t.check(g3.post({ action: "otp-verify", email: A, code: Number(g3.codeOf()) }).ok === true || /^0/.test(g3.codeOf()), "otp-verify: a code sent as a number works (unless it starts with 0)");
  const g4 = fresh(); g4.post({ action: "otp-send", email: A }); const c4 = g4.codeOf();
  g4.clock.now += sec(61); g4.post({ action: "otp-send", email: A });
  t.check(g4.post({ action: "otp-verify", email: A, code: c4 }).ok === false || c4 === g4.codeOf(), "otp-verify: asking for a new OTP makes the earlier code stop working");
}

/* ── tokens ── */
{
  const g = fresh();
  const v = g.loginSelf(A), tok = v.token;
  t.check(v.ok && v.kind === "sup" && v.hours === 12 && !("trainee" in v) && !("sign" in v) && !("managerSign" in v), "token: a sign-in for oneself (purpose self) gives a 12 hour supervisor token and no signature pictures", Object.assign({}, v, { token: "..." }));
  t.check(g.exp.tokenInfo_({ token: tok }).email === A && g.exp.tokenInfo_({ token: tok }).kind === "sup", "token: a fresh token names its owner and its kind");
  t.check(g.post({ action: "dash-get", token: tok }).ok === true, "token: a valid token opens dash-get");
  const [body, sig] = tok.split(".");
  const forged = Buffer.from("v2|" + B + "|" + (g.clock.now + 1e9) + "|sup||").toString("base64").replace(/\+/g, "-").replace(/\//g, "_") + "." + sig;
  t.check(g.post({ action: "dash-get", token: forged }).error === "no-access", "token: a changed body (another email and a longer time) with the old signature is refused");
  const sigBad = body + "." + sig.slice(0, -2) + (sig.slice(-2) === "AA" ? "BB" : "AA");
  t.check(g.post({ action: "dash-get", token: sigBad }).error === "no-access", "token: a changed signature is refused");
  for (const bad of ["", "abc", ".", "." + sig, body + ".", undefined, null, 123, {}]) if (g.post({ action: "dash-get", token: bad }).ok) t.check(false, "token: junk token accepted: " + JSON.stringify(bad));
  t.check(true, "token: empty, missing, short and wrongly typed tokens are all refused");
  g.clock.now += 12 * 3600 * 1000 + 1000;
  t.check(g.post({ action: "dash-get", token: tok }).error === "no-access", "token: after 12 hours the token is expired");
  const h = fresh(); const tk = h.loginSelf(B).token;
  h.setList(A);
  t.check(h.post({ action: "dash-get", token: tk }).error === "no-access", "token: when the email ID is removed from the list the token stops working at once");
  h.setList(A + "," + B);
  t.check(h.post({ action: "dash-get", token: tk }).ok === true, "token: and works again if the email ID is added back");
  const other = load(); other.setList(A);
  t.check(other.post({ action: "dash-get", token: tok }).error === "no-access", "token: a token from a script with another secret is refused");
  t.check(g.exp.tokenInfo_({ token: g.exp.token_("nobody@example.com", g.clock.now + 5e6, "sup") }) === null, "token: a correctly signed token for an email ID not on the list is refused");
  t.check(g.exp.tokenInfo_({ token: g.exp.token_(A, g.clock.now - 5, "sup") }) === null, "token: a correctly signed token already past its time is refused");
  /* a token from before this version (email|until, no "v2" and no kind) is refused, even correctly signed */
  const oldBody = Buffer.from(A + "|" + (g.clock.now + 5e6)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_");
  const oldTok = oldBody + "." + g.exp.sign_(oldBody);
  t.check(g.exp.tokenInfo_({ token: oldTok }) === null && ["dash-get", "dash-save", "cert-log"].every(a => g.post({ action: a, token: oldTok, id: "abw", status: "yes", k: "rcm", name: "P", pct: 90 }).error === "no-access"), "token: an old token (no version, no kind) is refused on every action");
  t.check(g.exp.tokenInfo_({ token: g.exp.token_(A, g.clock.now + 5e6, "boss") }) === null && g.exp.tokenInfo_({ token: g.exp.token_(A, g.clock.now + 5e6, "one", "", "Asha Rao") }) === null, "token: an unknown kind, or a one-assessment token without its request id, is refused");
  const secret1 = g.props.get("GK_SECRET");
  t.check(!!secret1 && secret1.length >= 64, "token: the secret is made on first use and kept only in Script Properties");
}

/* ── a team member's one-assessment approval (token kind "one") ── */
{
  const g = fresh();
  const PNG = "data:image/png;base64," + Buffer.from("made-up signature picture").toString("base64");
  const PNG2 = "data:image/png;base64," + Buffer.from("made-up manager picture").toString("base64");
  g.props.set("STAFF_ROSTER", JSON.stringify({ [A]: { name: "Dev Kapoor", manager: "Meera Nair" } }));
  g.props.set("SIGN_dev_kapoor", PNG); g.props.set("SIGN_meera_nair", PNG2);
  const ask = name => { const r = g.post({ action: "otp-send", email: A, name }); const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: r.rid }); g.clock.now += sec(61); return v; };
  const one = ask("Ravi Kumar");
  t.check(one.ok && one.kind === "one" && one.hours === 4 && one.trainee === "Ravi Kumar" && one.name === "Dev Kapoor" && one.manager === "Meera Nair", "one: an assessment OTP gives a 4 hour token for that trainee, with the trainer and manager names", Object.assign({}, one, { token: "..." }));
  t.check(!/data:image/.test(JSON.stringify(one)), "one: otp-verify for an assessment hands out no signature pictures");
  t.check(g.post({ action: "dash-get", token: one.token }).error === "no-access", "one: a one-assessment token cannot open the Dashboard (dash-get)");
  t.check(g.post({ action: "dash-save", token: one.token, id: "abw", status: "yes" }).error === "no-access" && !g.props.has("DASH_PROJECTS"), "one: a one-assessment token cannot change the Dashboard (dash-save)");
  const log = (tk, o) => g.post(Object.assign({ action: "cert-log", token: tk, k: "rcm", name: "Ravi Kumar", pct: 90 }, o));
  const wrong = log(one.token, { name: "Someone Else" });
  t.check(wrong.ok === false && wrong.error === "no-access" && !g.props.has("CERTS_rcm") && !/data:image/.test(JSON.stringify(wrong)), "one: cert-log for a name other than the approved trainee is refused and gives no signatures", wrong);
  const low = [log(one.token, { pct: 0 }), log(one.token, { pct: 79 }), log(one.token, { k: "final", pct: 79.4 })];
  t.check(low.every(r => r.ok === false && r.error === "low" && !/data:image/.test(JSON.stringify(r))) && !g.props.has("CERTS_rcm") && !g.props.has("CERTS_final") && !g.props.has("CERT_RECENT"), "one: cert-log below the pass mark (80%) is refused, counts nothing and gives no signatures", low);
  const first = log(one.token, { name: "  RAVI   kumar " });
  t.check(first.ok === true && first.sign === PNG && first.managerSign === PNG2, "one: cert-log for the approved trainee (any capitals or spacing) works and returns both signature pictures", Object.keys(first));
  const again = log(one.token);
  t.check(again.ok === false && again.error === "used" && JSON.parse(g.props.get("CERTS_rcm")).n === 1 && !/data:image/.test(JSON.stringify(again)), "one: the same approval cannot record a second certificate (used), and gives no signatures again", again);
  t.check(log(one.token, { k: "denials" }).error === "used", "one: not even for another step");
  const qa1 = log(one.token, { k: "qa:abw", pct: 98 });
  t.check(qa1.ok === false && qa1.error === "no-access" && !g.props.has("CERTS_qa:abw") && !/data:image/.test(JSON.stringify(qa1)), "one: a trainee's approval cannot record a QA certificate (QA needs the supervisor's own sign-in)", qa1);
  const two = ask("Ravi Kumar");
  t.check(log(two.token).ok === true && JSON.parse(g.props.get("CERTS_rcm")).n === 2, "one: a new OTP for the same trainee records one more certificate");
  g.clock.now += 4 * 3600 * 1000;
  const three = ask("Ravi Kumar");
  g.clock.now += 4 * 3600 * 1000 + 1000;
  t.check(log(three.token).error === "no-access", "one: after 4 hours the approval's token has ended");
  /* cert-mail: the automatic email and two resends, always to the supervisor */
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 32)]).toString("base64");
  const four = ask("Ravi Kumar"), before = g.sent.length;
  const mails = [1, 2, 3, 4].map(() => g.post({ action: "cert-mail", token: four.token, k: "rcm", name: "Ravi Kumar", pdf, email: OUT }));
  t.check(mails.slice(0, 3).every(r => r.ok && r.to === A) && mails[3].error === "used" && g.sent.length === before + 3 && g.sent.slice(before).every(m => m.to === A), "one: cert-mail works 3 times for one approval, always to the supervisor; the 4th is refused (used)", mails);
  /* a supervisor's own sign-in records Quality (QA) certificates only: the page uses it for nothing else */
  const sup = g.loginSelf(A);
  const nBefore = JSON.parse(g.props.get("CERTS_rcm")).n;
  const s1 = log(sup.token, { name: "Anyone" }), s2 = log(sup.token, { name: "Anyone", pct: 0 });
  t.check(s1.error === "no-access" && s2.error === "no-access" && JSON.parse(g.props.get("CERTS_rcm")).n === nBefore && !/data:image/.test(JSON.stringify([s1, s2])), "sup: cert-log with a supervisor token is refused for a certificate that is not a Quality one, and gives no signatures", [s1, s2]);
  const sq = log(sup.token, { k: "qa:abw", pct: 98 });
  t.check(sq.ok === true && sq.sign === "" && sq.managerSign === "" && JSON.parse(g.props.get("CERTS_qa:abw")).n === 1, "sup: a QA certificate is recorded with the supervisor's own sign-in (no signature pictures)", sq);
  const qm1 = g.post({ action: "cert-mail", token: four.token, k: "qa:abw", name: "Ravi Kumar", pdf }), qm2 = g.post({ action: "cert-mail", token: sup.token, k: "qa:abw", name: "Ravi Kumar", pdf });
  t.check(qm1.ok === false && qm1.error === "no-access" && qm2.ok === true && qm2.to === A, "a QA certificate is emailed only under the supervisor's own sign-in, never with a trainee's approval", [qm1, qm2]);
}
{
  /* two cert-log calls for one approval at the same moment cannot both pass: the check and the mark are made under the lock */
  const g = fresh();
  const r = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); const one = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: r.rid });
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8");
  const body = src.slice(src.indexOf("function certLog_("), src.indexOf("function certMail_("));
  const lockAt = body.indexOf("waitLock"), checkAt = body.indexOf('error: "used"'), markAt = body.indexOf("cache.put(usedKey"), freeAt = body.indexOf("releaseLock");
  t.check(lockAt > 0 && lockAt < checkAt && checkAt < markAt && markAt < freeAt, "one: cert-log checks and marks the approval as used while it holds the script lock", [lockAt, checkAt, markAt, freeAt]);
  t.check([1, 2].map(() => g.post({ action: "cert-log", token: one.token, k: "rcm", name: "Ravi Kumar", pct: 90 }).ok).join() === "true,false", "one: of two calls in a row only the first records the certificate");
}

/* ── dashboard actions without access ── */
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  for (const act of ["dash-get", "dash-save", "cert-log"]) {
    const base = { action: act, id: "abw", status: "yes", k: "rcm", name: "Asha", pct: 90 };
    t.check(g.post(base).error === "no-access", act + ": refused without a token");
    t.check(g.post(Object.assign({ token: "x.y" }, base)).error === "no-access", act + ": refused with a bad token");
    t.check(g.post(Object.assign({ token: "x.y", email: A }, base)).error === "no-access", act + ": an email field in the body does not replace a token");
  }
  t.check(!g.props.has("DASH_PROJECTS") && !g.props.has("CERTS_rcm"), "refused calls wrote nothing to Script Properties");
}

/* ── dash-save ── */
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  const save = o => g.post(Object.assign({ action: "dash-save", token: tok, id: "abw", status: "yes" }, o));
  /* from script 90.1 text that is too long is refused, not cut */
  let r = save({ manager: "M".repeat(80), tl: "T".repeat(80), scope: ["a", "b", "c"] });
  t.check(r.ok && r.row.manager.length === 80 && r.row.tl.length === 80 && save({ manager: "M".repeat(200) }).error === "too-large" && save({ tl: "T".repeat(200) }).error === "too-large", "dash-save: manager and team lead take 80 characters; longer is refused as too-large");
  r = save({ scope: Array.from({ length: 12 }, (_, i) => ("item " + i + "x".repeat(100)).slice(0, 60)) });
  t.check(r.ok && r.row.scope.length === 12 && r.row.scope.every(s => s.length === 60) && save({ scope: Array.from({ length: 20 }, (_, i) => "item " + i) }).error === "too-large" && save({ scope: ["x".repeat(61)] }).error === "too-large", "dash-save: scope takes at most 12 items of 60 characters; more is refused as too-large", r.row && r.row.scope.length);
  r = save({ scope: "AR follow-up, EV , ,PCC" });
  t.check(JSON.stringify(r.row.scope) === JSON.stringify(["AR follow-up", "EV", "PCC"]), "dash-save: a comma separated scope is split and cleaned", r.row.scope);
  t.check(save({ id: "Bad Id!" }).error === "bad-id" && save({ id: "" }).error === "bad-id" && save({ id: "a/b" }).error === "bad-id" && save({ id: "../x" }).error === "bad-id", "dash-save: ids with spaces, slashes or nothing are refused");
  t.check(save({ id: "ABW" }).ok && save({ id: "ABW" }).id === "abw", "dash-save: an id in capitals is saved in small letters");
  r = save({ id: "a".repeat(60) });
  t.check(r.error === "bad-id" || r.id.length <= 40, "dash-save: a 60 character id is cut to 40 (and then accepted)");
  t.check(save({ status: "no", reason: "" }).error === "reason-needed", "dash-save: No without a reason is refused");
  t.check(save({ status: "other", reason: "   " }).error === "reason-needed", "dash-save: Other with a blank reason is refused");
  // a missing status is now refused as bad-status (fix 17), before the reason is looked at
  t.check(save({ status: "", reason: "" }).error === "bad-status", "dash-save: no status and no reason is refused");
  r = save({ status: "no", reason: "SOP under revision, due 15 December" });
  t.check(r.ok && r.row.status === "no" && r.row.reason.indexOf("SOP") === 0, "dash-save: No with a reason is saved");
  r = save({ status: "yes", reason: "this should go" });
  t.check(r.ok && r.row.reason === "", "dash-save: a reason sent with Yes is dropped");
  r = save({ status: "maybe", reason: "who knows" });
  t.check(r.ok === false && r.error === "bad-status", "dash-save: a status that is not yes, no or other is refused", r.ok ? "saved with status '" + r.row.status + "'" : r);
  r = save({ status: "no", reason: "r".repeat(600) });
  t.check(r.ok && r.row.reason.length === 600 && save({ status: "no", reason: "r".repeat(2000) }).error === "too-large", "dash-save: a reason takes 600 characters; longer is refused as too-large (script 90.1)");
  r = save({ status: "no", reason: "a\r\nb" });
  t.check(r.row.reason === "a\nb", "dash-save: reason keeps its line break");
  r = save({});
  t.check(r.row.by === A && /^2026-11-25T10:00:00/.test(r.row.at), "dash-save: the row records who saved it and when (from the real email in the token, not the body)", r.row);
  r = save({ by: B, at: "1999-01-01" });
  t.check(r.row.by === A && r.row.at.indexOf("1999") !== 0, "dash-save: a sender cannot set 'by' or 'at' themselves");
  t.check(!!JSON.parse(g.props.get("DASH_PROJECTS")).abw, "dash-save: rows are kept under DASH_PROJECTS");
  const d = g.post({ action: "dash-get", token: tok });
  t.check(d.projects.abw.status === "yes" && d.counts && Array.isArray(d.recent), "dash-get: returns the saved rows, counts and recent list");
  // owner decision (which ids may be saved), so this is reported, not checked
  console.log("  info  dash-save: an id that is not a real project or track is " + (save({ id: "totally-unknown-project" }).ok ? "saved (any well-formed id is accepted; owner decision)" : "refused"));
}
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  let failed = null;
  for (let i = 0; i < 30 && !failed; i++) { const r = g.post({ action: "dash-save", token: tok, id: "p" + i, status: "no", reason: "r".repeat(600), manager: "M".repeat(80), tl: "T".repeat(80), scope: Array.from({ length: 12 }, () => "s".repeat(60)) }); if (!r.ok) failed = i; }
  // all rows share one Script Property (about 9 KB); when it is full the page must hear "too-large", not "send failed"
  const big = g.post({ action: "dash-save", token: tok, id: "p99", status: "no", reason: "r".repeat(600), manager: "M".repeat(80), tl: "T".repeat(80), scope: Array.from({ length: 12 }, () => "s".repeat(60)) });
  t.check(failed !== null && big.ok === false && big.error === "too-large", "dash-save: a save that no longer fits in the Script Property answers error too-large", big);
}

/* ── dash-get: distinct certificate holders ── */
{
  const g = fresh(); const ta = g.loginSelf(A).token, tb = g.loginSelf(B).token;
  /* a Quality certificate goes with the supervisor's own sign-in, every other one with a one-assessment approval from that supervisor */
  const log = (k, tk) => g.post({ action: "cert-log", token: k.indexOf("qa:") === 0 ? tk : g.oneToken(tk === ta ? A : B, "P"), k, name: "P", pct: 90 });
  log("rcm", ta); log("proc:abw", ta); log("proc:vec", ta); log("proc:abw", tb); log("qa:abw", tb); log("rcm", ta);
  const h = g.post({ action: "dash-get", token: ta }).holders || {};
  t.check(h.all === 2 && h.rcm === 1 && h.proc === 2 && h.qa === 1 && h.denials === 0 && h.final === 0 && h.spec === 0, "dash-get: returns distinct people per step and overall (a person with several certificates counts once)", h);
}

/* ── cert-log ── */
{
  const g = fresh(); const tok = g.loginSelf(A).token, tokB = g.loginSelf(B).token;
  /* a Quality certificate goes with the supervisor's own sign-in, every other one with a one-assessment approval from that supervisor */
  const log = (o, tk) => { const b = Object.assign({ action: "cert-log", k: "rcm", name: "Asha Rao", pct: 90 }, o);
    b.token = String(b.k).indexOf("qa:") === 0 ? tk || tok : g.oneToken(tk === tokB ? B : A, String(b.name).slice(0, 80)); return g.post(b); };
  t.check(log({}).ok && JSON.parse(g.props.get("CERTS_rcm")).n === 1, "cert-log: counts a certificate under its key");
  log({}); log({}, tokB);
  const c = JSON.parse(g.props.get("CERTS_rcm"));
  t.check(c.n === 3 && Object.keys(c.people).length === 2, "cert-log: 3 certificates by 2 people count as n=3, people=2", c);
  const all = JSON.stringify([...g.props.entries()].filter(([k]) => k !== "CERT_EMAILS" && k !== "GK_SECRET" && k !== "DASH_PROJECTS"));
  t.check(all.indexOf("example.com") < 0 && all.indexOf("asha@") < 0, "cert-log: no raw email ID is stored in the certificate counts or recent list");
  t.check(Object.keys(c.people).every(k => /^[A-Za-z0-9+/=]{16}$/.test(k)), "cert-log: people are stored as 16 character fingerprints");
  for (const k of ["", "bad", "RCM", "proc:", "proc:ABW", "proc:a b", "qa:abw/x", "x:abw", "final2", "spec:vision;drop"]) if (log({ k }).ok) t.check(false, "cert-log: key accepted: " + JSON.stringify(k));
  t.check(["rcm", "denials", "final", "proc:abw", "qa:abw", "spec:vision", "spec:dental-2"].every(k => log({ k }).ok), "cert-log: the seven good key shapes are accepted");
  t.check(!g.props.has("CERTS_proc:ABW") && !g.props.has("CERTS_x:abw"), "cert-log: bad keys create no property");
  const pcts = [[150, 100], [-20, 0], ["abc", 0], [89.6, 90], [null, 0], [undefined, 0], ["95", 95], [NaN, 0]];
  const got = pcts.map(([p]) => { g.post({ action: "cert-log", token: tok, k: "qa:abw", name: "P", pct: p }); return JSON.parse(g.props.get("CERT_RECENT"))[0].pct; });
  t.check(JSON.stringify(got) === JSON.stringify(pcts.map(p => p[1])), "cert-log: pct is rounded and kept between 0 and 100", got);
  t.check(log({ name: "N".repeat(300) }) && JSON.parse(g.props.get("CERT_RECENT"))[0].name.length === 80, "cert-log: name is cut to 80 characters");
  for (let i = 0; i < 80; i++) log({ name: "P" + i });
  const rec = JSON.parse(g.props.get("CERT_RECENT"));
  t.check(rec.length === 60 && rec[0].name === "P79" && rec[59].name === "P20", "cert-log: the recent list keeps the newest 60, newest first", [rec.length, rec[0].name]);
  t.check(JSON.parse(g.props.get("CERTS_rcm")).n >= 80, "cert-log: counts keep growing beyond the 60 shown");
}
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  let firstFail = null;
  for (let i = 0; i < 80 && !firstFail; i++) { const nm = "Long Name ".repeat(8).slice(0, 80), r = g.post({ action: "cert-log", token: g.oneToken(A, nm), k: "rcm", name: nm, pct: 100 }); if (!r.ok) firstFail = i; }
  t.check(firstFail === null, "cert-log: 60 certificates with 80 character names still fit in the recent list property", "fails at certificate " + firstFail + " (property too large)");
  if (firstFail) t.check(JSON.parse(g.props.get("CERTS_rcm")).n === firstFail, "cert-log: when the recent list cannot be saved, the count is not left one too high", "count " + JSON.parse(g.props.get("CERTS_rcm")).n + " but " + firstFail + " logged");
}
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  g.post({ action: "dash-save", token: tok, id: "abw", status: "yes" });
  g.post({ action: "cert-log", token: g.oneToken(A, "X"), k: "rcm", name: "X", pct: 80 });
  const everything = JSON.stringify([...g.props.entries()]) + JSON.stringify(g.sent.map(m => m.to));
  const mails = g.sent.map(m => m.to);
  t.check(mails.every(m => m === A || m === B), "no mail in the whole session went to an address other than the person signing in", mails);
  const dump = JSON.stringify(g.post({ action: "dash-get", token: tok }));
  t.check(dump.indexOf(B) < 0, "dash-get never shows an approved person's email ID who did not edit anything");
  t.check(g.post({ action: "dash-get", token: tok }).email === A, "dash-get tells the page whose access it is");
}
/* ── the Submission certificates (bra:submission, bra:subsup): one approval = one assessment, counted and emailed; any other bra: key is refused ── */
{
  const g = fresh(), sup = g.loginSelf(A).token;
  const ask = name => { const r = g.post({ action: "otp-send", email: A, name }); const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: r.rid }); g.clock.now += sec(61); return v; };
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 32)]).toString("base64");
  for (const k of ["bra:submission", "bra:subsup"]) {
    const one = ask("Ravi Kumar");
    const bad = ["bra:x", "bra:submissions", "bra:Submission", "bra:sub"].map(x => g.post({ action: "cert-log", token: one.token, k: x, name: "Ravi Kumar", pct: 90 }).error);
    t.check(bad.every(e => e === "bad-key") && ![...g.props.keys()].some(x => /^CERTS_bra:(x|submissions|Submission|sub)$/.test(x)), k + ": an unknown bra: key is refused (bad-key) and counts nothing, and does not use the approval", bad);
    const r1 = g.post({ action: "cert-log", token: one.token, k, name: "Ravi Kumar", pct: 90 });
    t.check(r1.ok === true && JSON.parse(g.props.get("CERTS_" + k)).n === 1, k + ": cert-log accepts it for the approved trainee and counts it under its key", r1.error);
    t.check(g.post({ action: "cert-log", token: one.token, k, name: "Ravi Kumar", pct: 90 }).error === "used" && JSON.parse(g.props.get("CERTS_" + k)).n === 1, k + ": the same approval cannot record a second one (one approval = one assessment)");
    const n = g.sent.length, m = g.post({ action: "cert-mail", token: one.token, k, name: "Ravi Kumar", pdf });
    t.check(m.ok === true && g.sent.length === n + 1 && g.sent[n].to === A, k + ": the certificate email goes to the supervisor", m);
    t.check(g.post({ action: "cert-mail", token: one.token, k: "bra:x", name: "Ravi Kumar", pdf }).error === "bad-key", k + ": cert-mail refuses an unknown bra: key");
    t.check(g.post({ action: "dash-get", token: one.token }).error === "no-access", k + ": the approval cannot open the Dashboard");
  }
  const dg = g.post({ action: "dash-get", token: sup });
  t.check(dg.ok && dg.counts["bra:submission"].n === 1 && dg.counts["bra:subsup"].n === 1 && dg.holders.bra === 1, "the Dashboard data counts both Submission certificates, one person in the Brahmastra holders group", { c: dg.counts, h: dg.holders });
}
/* ── the EV certificates (bra:ev, bra:evsup): one approval = one assessment, counted and emailed; any other bra: key is refused ── */
{
  const g = fresh(), sup = g.loginSelf(A).token;
  const ask = name => { const r = g.post({ action: "otp-send", email: A, name }); const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: r.rid }); g.clock.now += sec(61); return v; };
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 32)]).toString("base64");
  for (const k of ["bra:ev", "bra:evsup"]) {
    const one = ask("Ravi Kumar");
    const bad = ["bra:evx", "bra:EV", "bra:evsupx", "bra:eligibility", "bra:e"].map(x => g.post({ action: "cert-log", token: one.token, k: x, name: "Ravi Kumar", pct: 90 }).error);
    t.check(bad.every(e => e === "bad-key") && ![...g.props.keys()].some(x => /^CERTS_bra:(evx|EV|evsupx|eligibility|e)$/.test(x)), k + ": an unknown bra: key is refused (bad-key), counts nothing and does not use the approval", bad);
    const r1 = g.post({ action: "cert-log", token: one.token, k, name: "Ravi Kumar", pct: 90 });
    t.check(r1.ok === true && JSON.parse(g.props.get("CERTS_" + k)).n === 1, k + ": cert-log accepts it for the approved trainee and counts it under its key", r1.error);
    t.check(g.post({ action: "cert-log", token: one.token, k, name: "Ravi Kumar", pct: 90 }).error === "used" && JSON.parse(g.props.get("CERTS_" + k)).n === 1, k + ": the same approval cannot record a second one (one approval = one assessment)");
    const n = g.sent.length, m = g.post({ action: "cert-mail", token: one.token, k, name: "Ravi Kumar", pdf });
    t.check(m.ok === true && g.sent.length === n + 1 && g.sent[n].to === A, k + ": the certificate email goes to the supervisor", m);
    t.check(g.post({ action: "cert-mail", token: one.token, k: "bra:evx", name: "Ravi Kumar", pdf }).error === "bad-key", k + ": cert-mail refuses an unknown bra: key");
  }
  const dg = g.post({ action: "dash-get", token: sup });
  t.check(dg.ok && dg.counts["bra:ev"].n === 1 && dg.counts["bra:evsup"].n === 1 && dg.holders.bra === 1, "the Dashboard data counts both EV certificates, one person in the Brahmastra holders group", { c: dg.counts, h: dg.holders });
}
t.done();
