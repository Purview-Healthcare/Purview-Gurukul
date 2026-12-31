/* Security checks for script 92.1 (tools/gurukul-email.gs): pushing entries out of the cache, the feedback mail share,
   certificate PDFs, the owner's lists, OTP mail wording, slow text, patient details and the certificate key.
   Everything runs in the local harness: nothing is sent anywhere, and every name and email ID is made up. */
"use strict";
const fs = require("fs"), path = require("path");
const { load } = require("./gas-harness.js");
const { suite } = require("./helpers.js");
const t = suite("Email script 92.1: cache wipe, mail share, PDFs, owner lists, wording, patient details, certificate key");
const A = "asha@example.com", B = "vikram@example.com", OUT = "stranger@example.com", HOUR = 3600000, sec = n => n * 1000;
const GS = fs.readFileSync(path.join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8"), HEAD = GS.split("*/")[0];
const fresh = o => { const g = load(Object.assign({ quotaLeft: 1500 }, o)); g.setList(A + ", " + B); return g; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sup = (g, e) => g.exp.token_(e || A, g.clock.now + 12 * HOUR, "sup", "", "");
const pdf = (extra, enc) => Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from(extra || "", enc || "latin1"), Buffer.alloc(300, 0x41)]).toString("base64");
const log = (g, token, o) => g.post(Object.assign({ action: "cert-log", token, k: "rcm", name: "Ravi Kumar", pct: 90, day: "2026-11-25" }, o));
const mail = (g, token, o) => g.post(Object.assign({ action: "cert-mail", token, k: "rcm", name: "Ravi Kumar", title: "Certificate of Training, RCM Basics", file: "x.pdf", pdf: pdf() }, o));
const save = (g, o, token) => g.post(Object.assign({ action: "dash-save", token: token || sup(g), id: "abw", status: "no", reason: "SOP under revision, expected 15 November", manager: "Neha Shah", tl: "Ravi Kumar", scope: ["AR follow up"] }, o));
const prop = (g, k) => JSON.parse(g.props.get(k) || "null");
let made = 0;
/* made-up requests with a new email ID and name each time, `rate` a second, for `seconds`: every action open to anyone */
function flood(g, seconds, rate) {
  let ok = 0;
  for (let s = 0; s < seconds; s++) {
    for (let i = 0; i < rate; i++) {
      const id = ++made, m = id % 4;
      const r = m === 0 ? g.post({ action: "join-result", trainer: "j" + id + "@example.com", name: "Test Candidate", paper: "exp1-first", score: 20, n: 20 })
        : g.post({ action: "otp-send", email: "u" + id + "@example.com", name: "Name " + id, purpose: m === 1 ? "self" : "assess" });
      if (r.ok && m > 1) ok++;
    }
    g.clock.now += 1000;
  }
  return ok;
}

/* ── 1. the harness follows Google's documented cache rule ── */
{
  const g = load(); const c = g.cache;
  for (let i = 0; i < 1000; i++) c.put("k" + i, "x", 100 + i);
  const before = g.cacheMap.size; c.put("late", "x", 5000);
  t.check(before === 1000 && g.cacheMap.size === 900 && c.get("late") === "x" && c.get("k0") === null && c.get("k100") === null && c.get("k101") === "x", "harness: 1,000 entries fit; one more leaves the 900 furthest from their end", g.cacheMap.size);
}

/* ── 2. a stranger floods the cache ── */
{
  const g = fresh();
  /* an approval that has recorded its certificate */
  const used = g.login(A); g.clock.now += sec(61);
  t.check(log(g, used.token, { name: "Test Person" }).ok === true && log(g, used.token, { name: "Test Person" }).error === "used", "honest: an approval records one certificate, and a second is refused");
  [1, 2, 3].forEach(() => mail(g, used.token, { name: "Test Person" }));
  const ok = flood(g, 1800, 8);
  t.check(g.evicted.times > 0 && g.cache.get("certlogrid:" + Object.keys(prop(g, "APPROVAL_USED"))[0]) === null, "the flood does push entries out of the cache (the old weak point)", g.evicted);
  t.check(ok <= 300 * 4, "attack: 14,400 requests in 30 minutes: the 300 in 10 minutes for everyone holds", ok);
  t.check(log(g, used.token, { name: "Test Person" }).error === "used" && prop(g, "CERTS_rcm").n === 1, "attack: the used approval stays used after the flood");
  t.check(mail(g, used.token, { name: "Test Person" }).error === "used", "attack: and it mails no fourth certificate");
}
{
  /* the worst moment: the flood starts, a supervisor's OTPs go out in the middle, and the flood goes on for the whole life of the OTPs */
  for (const offset of [0, 300, 590]) {
    const g = fresh(); flood(g, offset, 8);
    g.clock.now += sec(offset ? 600 - offset : 0);   // a new window has room for an honest request
    const s = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), code = g.codeOf();
    const s2 = g.post({ action: "otp-send", email: A, purpose: "self" }), code2 = g.codeOf();
    const bad = g.post({ action: "otp-verify", email: A, rid: s.rid, code: code === "000000" ? "111111" : "000000" });
    flood(g, 598, 12);
    const v = g.post({ action: "otp-verify", email: A, rid: s.rid, code }), v2 = g.post({ action: "otp-verify", email: A, rid: s2.rid, code: code2 });
    t.check(s.ok && s2.ok && bad.left === 4 && v.ok === true && v.kind === "one" && v2.ok === true && v2.kind === "sup", "attack: OTPs that wait almost 10 minutes in a flood still work (flood began " + offset + " s before)", { s, s2, v, v2, ev: g.evicted });
    t.check(g.post({ action: "otp-verify", email: A, rid: s.rid, code }).error === "expired", "and each works once");
  }
}
{
  const g = fresh(); const s = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), code = g.codeOf(), wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 3; i++) g.post({ action: "otp-verify", email: A, rid: s.rid, code: wrong });
  flood(g, 300, 12);
  t.check(g.post({ action: "otp-verify", email: A, rid: s.rid, code: wrong }).left === 1 && g.post({ action: "otp-verify", email: A, rid: s.rid, code: wrong }).error === "too-many" && g.post({ action: "otp-verify", email: A, rid: s.rid, code }).ok === false, "attack: a flood does not give the 5 tries back");
}
{
  const g = fresh(); const s = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), code = g.codeOf();
  g.clock.now += sec(600);
  t.check(g.post({ action: "otp-verify", email: A, rid: s.rid, code }).error === "expired" && !g.cacheMap.has("otp:" + A + ":" + s.rid), "an OTP still ends after 10 minutes, though the cache would keep it longer");
}
/* the mails about to go out are still counted when the cache is flooded */
{
  const g = fresh(); g.run("pendingAdd_(CacheService.getScriptCache(), 3)");
  for (let i = 0; i < 1200; i++) g.cache.put("x" + i, "1", 20400);
  t.check(g.run("pending_(CacheService.getScriptCache())") === 3, "attack: the marks of mails about to go out are not pushed out");
  g.clock.now += sec(121);
  t.check(g.run("pending_(CacheService.getScriptCache())") === 0, "and each still ends after 2 minutes");
}

/* ── 3. nothing tells who is approved ── */
{
  const trace = email => {
    const g = fresh(), out = [], ops = []; const P = g.run("PropertiesService"), real = P.getScriptProperties;
    P.getScriptProperties = () => { const p = real(); return Object.assign({}, p, { setProperty(k, v) { ops.push("write " + k); p.setProperty(k, v); }, getProperty(k) { ops.push("read " + k); return p.getProperty(k); } }); };
    const put = g.cache.put; g.cache.put = (k, v, s) => { ops.push("put " + String(k).split(":")[0] + " " + s); put(k, v, s); };
    const s = g.post({ action: "otp-send", email, name: "Ravi Kumar" }); out.push(Object.assign({}, s, { rid: s.rid.length }));
    for (let i = 0; i < 6; i++) out.push(g.post({ action: "otp-verify", email, rid: s.rid, code: "00000" + i }));   // the right code has one chance in 100,000 to be here
    out.push(g.post({ action: "otp-send", email, name: "Ravi Kumar" }));
    g.clock.now += sec(61); const s2 = g.post({ action: "otp-send", email, purpose: "self" }); out.push(Object.assign({}, s2, { rid: s2.rid.length }));
    out.push(g.post({ action: "otp-verify", email, rid: s2.rid, code: "12345" }));
    return { out, ops, waits: g.slept.length, wait: g.slept.every(x => x >= 2500 && x < 3000), keys: g.cacheMap.size, props: [...g.props.keys()].filter(k => k !== "CERT_EMAILS") };
  };
  const a = trace(A), b = trace(OUT);
  t.check(same(a.out, b.out) && a.waits === b.waits && a.wait && b.wait, "an approved and an unknown email ID get the same answers and the same waits", { a: a.out, b: b.out });
  t.check(same(a.ops, b.ops) && a.keys === b.keys && a.props.join() === "MAIL_COUNT" && b.props.join() === "MAIL_COUNT", "and the script does exactly the same storage work for both", { a: a.ops, b: b.ops });
}

/* ── 4. a full or failed property never stops an honest person ── */
{
  const g = fresh({ propFails: k => ["ACTIVITY_RECENT", "DASH_OLD_ROWS", "APPROVAL_USED", "GK_CERT_SECRET", "MAIL_COUNT"].includes(k) });
  const s = g.loginSelf(A); g.clock.now += sec(61); const o = g.login(A);
  const l = log(g, o.token, { name: "Test Person" });
  t.check(s.ok === true && o.ok === true && l.ok === true && mail(g, o.token, { name: "Test Person" }).ok === true, "honest: sign-in, certificate and its mail work when none of the new properties can be written", { s, o, l });
  t.check(log(g, o.token, { name: "Test Person" }).error === "used", "and the used mark in the cache still holds");
  t.check(save(g, {}, s.token).ok === true && save(g, { reason: "SOP ready soon" }, s.token).ok === true && g.post({ action: "dash-delete", token: s.token, id: "abw" }).ok === true, "honest: Dashboard saves and deletes work too");
  ["ACTIVITY_RECENT", "DASH_OLD_ROWS", "APPROVAL_USED", "MAIL_COUNT"].forEach(k => {
    const h = fresh(); ["not json", "7", '"x"', "null", '{"a":1}', '[{"a":null}]'].forEach(bad => {
      h.props.set(k, bad); h.clock.now += sec(61); const x = h.loginSelf(A), y = h.oneToken(A, "Ravi Kumar");
      if (!x.ok || !save(h, {}, x.token).ok || !log(h, y).ok || !mail(h, y).ok) t.check(false, "honest: broken text in " + k + " stops nothing", bad);
      h.clock.now += HOUR;
    });
  });
}
{
  const g = fresh(); let toks = [];
  for (let i = 0; i < 230; i++) { const x = g.oneToken(A, "Ravi Kumar"); toks.push(x); g.clock.now += 1000; if (!log(g, x).ok) t.check(false, "honest: approval " + i); }
  const m = prop(g, "APPROVAL_USED");
  t.check(Object.keys(m).length === 200 && Buffer.byteLength(g.props.get("APPROVAL_USED")) < 9000 && log(g, toks[0]).error === "used" && log(g, toks[229]).error === "used", "the used list is bounded: 200 marks, under 9 KB, and the cache still covers the rest", Buffer.byteLength(g.props.get("APPROVAL_USED")));
  g.clock.now += 5 * HOUR; log(g, g.oneToken(A, "Ravi Kumar"));
  t.check(Object.keys(prop(g, "APPROVAL_USED")).length === 1, "marks past their end are cleared");
}

/* ── 5. feedback stops first ── */
{
  const day = left => {
    const g = fresh({ quotaLeft: left, quotaCounts: true }); let n = 0;
    for (let i = 0; i < 60; i++) { if (g.post({ message: "The step list is unclear" }).ok) n++; g.clock.now += sec(601); }
    return { g, n };
  };
  const free = day(100), paid = day(1500);
  t.check(free.n === 20 && free.g.quota.left === 60, "attack: on a free account (100 a day) feedback stops after 20 messages, with 60 emails left", { n: free.n, left: free.g.quota.left });
  let otp = 0; for (let i = 0; i < 28; i++) { if (free.g.post({ action: "otp-send", email: A, name: "Person " + "ABCDEFGHIJKLMNOPQRSTUVWXYZAB"[i] + (i > 25 ? "x" : "") }).ok) otp++; free.g.clock.now += sec(130); }
  const one = free.g.oneToken(A, "Ravi Kumar"), c = mail(free.g, one);
  t.check(otp === 28 && c.ok === true, "honest: 28 OTPs and a certificate still go out after that", { otp, c });
  t.check(paid.n === 60, "honest: on a paid account (1,500 a day) feedback is not held back", paid.n);
}

/* ── 6. certificate PDFs ── */
{
  const g = fresh(); const say = (s, enc) => mail(g, g.oneToken(A, "Ravi Kumar"), { pdf: pdf(s, enc) });
  const bad = ["<< /S /JavaScript /JS (app.alert(1)) >>", "<< /Type /Catalog /OpenAction 5 0 R >>", "<</S/Launch/F(cmd.exe)>>", "<< /Type /EmbeddedFile >>", "<< /Names << /EmbeddedFiles 3 0 R >> >>", "<< /S /J#61vaScript >>", "<< /#4fpenAction 5 0 R >>"].map(x => say(x));
  t.check(bad.every(r => r.ok === false && r.error === "bad-file") && g.sent.length === 0, "attack: a PDF with a script, an action, a program start or a file inside is refused, also when spelled with # codes", bad);
  t.check(say("<< /Type /Catalog /Pages 2 0 R >> << /Type /XObject /Subtype /Image /Filter /DCTDecode >>").ok === true && g.sent.length === 1, "honest: a PDF built like the app's own certificate goes out");
  const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), at = page.indexOf("function certPdf("), fn = page.slice(at, page.indexOf("\n}", at) + 2);
  t.check(at > 0 && !/JavaScript|OpenAction|Launch|EmbeddedFile|ObjStm/.test(fn), "the page's own PDF builder never writes any of these words");
  /* inside "stream ... endstream", as the page writes its picture, with the short words put in on purpose */
  const big = Buffer.concat([Buffer.from("%PDF-1.4\n4 0 obj\n<< /Length 2621460 >>\nstream\n"), require("crypto").randomBytes(2.5 * 1024 * 1024), Buffer.from("/AA /URI /XFA\nendstream\nendobj\n")]).toString("base64"), t0 = Date.now();
  g.clock.now += HOUR; const r = mail(g, g.oneToken(A, "Ravi Kumar"), { pdf: big });
  t.check(r.ok === true && Date.now() - t0 < 3000, "honest: a large picture in the file is not mistaken for one of them, and the test is quick", { r, ms: Date.now() - t0 });
}

/* ── 7. the owner's lists ── */
{
  const g = fresh(); const a = g.loginSelf(A), b = g.loginSelf(B);
  save(g, {}, a.token); g.clock.now += 1000; save(g, { reason: "SOP ready soon" }, b.token); g.clock.now += 1000; g.post({ action: "dash-delete", token: b.token, id: "abw" }); g.post({ action: "dash-delete", token: b.token, id: "not-there" });
  const act = prop(g, "ACTIVITY_RECENT"), old = prop(g, "DASH_OLD_ROWS");
  t.check(act.length === 5 && /^2026-11-25 10:00:0\d UTC, vikram, delete, abw$/.test(act[0]) && /, vikram, save, abw$/.test(act[1]) && /, asha, save, abw$/.test(act[2]) && /, vikram, sign-in$/.test(act[3]) && /, asha, sign-in$/.test(act[4]), "sign-ins, saves and deletes are listed: time, who, action, project", act);
  t.check(old.length === 2 && old[0].did === "delete" && old[0].who === "vikram" && old[0].row.reason === "SOP ready soon" && old[1].did === "save" && old[1].row.reason.indexOf("SOP under revision") === 0 && old[1].row.by === A, "the old row is kept before a change and before a removal", old);
  t.check(!/example\.com|\d{6}\b(?!.*UTC)/.test(act.join("\n")) && !/SOP|Neha/.test(act.join("\n")), "the activity list has no email domain, no code and no typed text");
  const dash = g.post({ action: "dash-get", token: a.token });
  t.check(dash.ok === true && same(Object.keys(dash).sort(), ["counts", "email", "holders", "joins", "ok", "projects", "recent", "version"]) && !/sign-in|SOP ready soon|ACTIVITY|OLD_ROWS/.test(JSON.stringify(dash)), "the Dashboard reply has neither list in it", Object.keys(dash));
  g.post({ action: "otp-send", email: OUT, purpose: "self" }); g.post({ action: "otp-verify", email: OUT, code: "123456" });
  t.check(prop(g, "ACTIVITY_RECENT").length === 5, "a stranger cannot write a line in the list");
  const h = fresh(); let big = 0;
  for (let i = 0; i < 160; i++) { if (i % 50 === 0) h.clock.now += HOUR; const r = save(h, { id: "a-very-long-project-id-for-this-test-" + (i % 30), reason: "r".repeat(100) + i }); if (!r.ok) t.check(false, "honest: save " + i, r); big = Math.max(big, Buffer.byteLength(h.props.get("ACTIVITY_RECENT")), Buffer.byteLength(h.props.get("DASH_OLD_ROWS") || "")); }
  t.check(prop(h, "ACTIVITY_RECENT").length >= 80 && prop(h, "ACTIVITY_RECENT").length <= 100 && prop(h, "DASH_OLD_ROWS").length <= 20 && big <= 8192, "both lists are bounded: 100 lines, 20 rows, 8 KB each", { n: prop(h, "ACTIVITY_RECENT").length, big });
  t.check(/ACTIVITY_RECENT/.test(HEAD) && /DASH_OLD_ROWS/.test(HEAD) && /Project Settings/.test(HEAD) && /Back up and restore/.test(HEAD) && /GK_CERT_SECRET/.test(HEAD), "the notes at the top say where the lists are and how to back up and restore");
}

/* ── 8. the subject and the wording of the OTP mails ── */
{
  const g = fresh(); g.post({ action: "otp-send", email: A, name: "Call 1800 555 0199 now your account is locked and will be closed today" });
  const m = g.sent[0], shown = m.subject.replace("Purview Gurukul OTP for ", "");
  t.check((shown.match(/\d/g) || []).length <= 4 && shown.length <= 40 && !/closed/.test(m.subject), "attack: a phone number or a long message does not fit in the subject", m.subject);
  t.check(m.body.indexOf("1800 555 0199") > 0, "the body still shows the name as typed");
  g.clock.now += sec(61); const s = g.post({ action: "otp-send", email: A, name: "Ravi Kumar 48213" }), v = g.post({ action: "otp-verify", email: A, rid: s.rid, code: g.codeOf() });
  t.check(g.sent[1].subject === "Purview Gurukul OTP for Ravi Kumar 4821" && v.trainee === "Ravi Kumar 48213" && log(g, v.token, { name: "Ravi Kumar 48213" }).ok, "honest: the approval keeps the name as typed", g.sent[1].subject);
  g.clock.now += sec(61); g.post({ action: "otp-send", email: A, purpose: "self" }); const d = g.sent[g.sent.length - 1], code = g.codeOf();
  t.check(d.subject === "Do NOT share: your own Gurukul Dashboard sign-in code" && d.subject.indexOf(code) < 0, "the Dashboard mail says in the subject not to share the code", d.subject);
  t.check([d.body, d.htmlBody].every(x => { const w = x.search(/do not send this one: it opens all staff records/i); return w > 0 && w < x.indexOf(code) && /not a team member(?:'|&#39;)s OTP/.test(x) && /one-time password \(OTP\)/.test(x); }), "the warning is above the code in the plain and in the HTML mail", d.body);
  t.check(!/Do NOT share/.test(m.subject + m.body) && /If you know this person and approve, give them this one-time password/.test(m.body), "the mail for a team member's OTP is not changed: it is meant to be passed on");
}

/* ── 9. very long text ── */
{
  const g = fresh(), long = 160000, slow = [];
  ["1", "a", "dob ", "dobis", "mrn a", "1/", "-", " "].forEach(x => ["name", "where", "page", "email", "type", "message"].forEach(f => {
    const q = { message: "The step list is unclear" }; q[f] = "dob " + x.repeat(Math.ceil(long / x.length)); g.clock.now += sec(601); const t0 = Date.now(); g.post(q); if (Date.now() - t0 > 1000) slow.push([f, x]);
  }));
  t.check(slow.length === 0, "attack: 160,000 made-up characters in any feedback field are handled at once", slow);
  g.clock.now += sec(601); const n = g.sent.length;
  t.check(g.post({ message: "The step list is unclear", name: "Asha Rao" + " ".repeat(5000) }).ok === true && /From: Asha Rao\n/.test(g.sent[n].body), "honest: a normal name goes out as before");
  t.check(g.post({ message: "The step list is unclear", name: "Asha MRN 44821" }).error === "phi", "a name with a record number is still refused");
}

/* ── 10. patient details ── */
{
  const g = fresh(); const fb = o => { g.clock.now += sec(601); const r = g.post(Object.assign({ message: "The step list is unclear", where: "SOPs", page: "https://app.example.com/#sops" }, o)); return { r, m: g.sent[g.sent.length - 1] }; };
  const a = fb({ where: "MRN 44821 claim", page: "https://app.example.com/?ssn=123-45-6789" });
  t.check(a.r.ok === true && /\nWhere: -\n/.test(a.m.body) && /\nPage: -\n/.test(a.m.body) && !/44821|6789/.test(a.m.subject + a.m.body), "attack: patient details in 'where' or 'page' are left out and the message still goes", a.m.body);
  const b = fb({}); t.check(/Where: SOPs\n/.test(b.m.body) && /Page: https:\/\/app\.example\.com\/#sops\n/.test(b.m.body) && / SOPs$/.test(b.m.subject), "honest: a normal 'where' and 'page' go as before", b.m.subject);
  t.check(fb({ message: "Seen on 3/14/62 for this patient" }).r.error === "phi" && fb({ where: "claim 12/01/25" }).m.body.indexOf("12/01/25") < 0, "a short date with slashes is caught in feedback");
  const fine = ["Modifiers 25/59/76 are mixed up", "Use CPT 92015 with 25/59", "Denial CO-16 and N382", "Open 24/7/365", "Score was 36/40", "Expected 10 November 2026", "Step 1/2 is unclear"].filter(x => !fb({ message: x }).r.ok);
  t.check(fine.length === 0, "honest: modifier lists, codes, scores and written dates still go", fine);
  t.check(g.run("looksLikePhi_('3/14/62')") === false, "the list the page shares (audit reference numbers) is not changed");
  const h = fresh();
  t.check([{ reason: "Pt DOB 03/14/1962 waiting" }, { reason: "SSN 123-45-6789" }, { manager: "MRN 44821" }, { tl: "member id AB12345" }, { scope: ["AR", "acct 123456789"] }].every(o => save(h, o).error === "phi") && !h.props.has("DASH_PROJECTS") && !h.props.has("ACTIVITY_RECENT"), "attack: a Dashboard save with patient details in any field answers phi and stores nothing");
  t.check(save(h, {}).ok === true && save(h, { reason: "Waiting for the client, CPT 92015 and CO-16 parts, due 15 November 2026" }).ok === true && save(h, { status: "yes", reason: "" }).ok === true, "honest: normal rows are saved");
  h.props.set("DASH_PROJECTS", JSON.stringify({ old: { status: "no", reason: "Expected 15/11/2026", manager: "", tl: "", scope: [], by: A, at: "x" } }));
  t.check(h.post({ action: "dash-get", token: sup(h) }).projects.old.reason === "Expected 15/11/2026", "a row saved earlier with a date in numbers still shows");
}

/* ── 11. the certificate key ── */
{
  const g = fresh(); g.props.set("GK_SECRET", "made-up-secret-one");
  const check = (code) => g.post({ action: "cert-check", token: sup(g), k: "rcm", name: "Ravi Kumar", pct: 90, day: "2026-11-25", code });
  /* a code made by 90.1: the same text signed with GK_SECRET */
  const b = g.run("Utilities.computeHmacSha256Signature('cert1|ravi kumar|rcm|90|2026-11-25', 'made-up-secret-one', 'UTF_8')"), abc = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let old = ""; for (let i = 0; i < 10; i++) old += abc[((b[i] + 256) % 256) % 32]; old = old.slice(0, 5) + "-" + old.slice(5);
  t.check(check(old).genuine === true && !g.props.has("GK_CERT_SECRET"), "a code made before the update is good before the key is copied");
  const tok = sup(g), s = g.loginSelf(A);
  t.check(s.ok && g.props.get("GK_CERT_SECRET") === "made-up-secret-one" && g.exp.tokenInfo_({ token: tok }) !== null, "the first sign-in copies the key, and nobody is signed out");
  const now = log(g, g.oneToken(A, "Ravi Kumar"));
  t.check(now.code === old && check(old).genuine === true, "codes are the same before and after the copy", now.code);
  g.props.set("GK_SECRET", "made-up-secret-two");
  t.check(g.exp.tokenInfo_({ token: tok }) === null && g.exp.tokenInfo_({ token: s.token }) === null && check(old).genuine === true, "after GK_SECRET is changed every old sign-in is refused and the old code is still good");
  g.loginSelf(B);
  t.check(g.props.get("GK_CERT_SECRET") === "made-up-secret-one" && check("ABCDE-12345").genuine === false, "the certificate key is never written over, and a made-up code is not genuine");
}

/* ── 12. one known email ID cannot be used to spend the day's mail ── */
{
  /* a flood of made-up requests, and in between requests to one approved email ID with a new name each time */
  const drain = (email, hours, rate, left) => {
    const g = fresh({ quotaLeft: left, quotaCounts: true }), at = [], answers = {}; let k = 0;
    for (let s = 0; s < hours * 3600; s += 2) {
      flood(g, 1, rate * 2); g.clock.now += 1000;
      const n = g.sent.length;
      for (const q of [{ action: "otp-send", email, name: "Person " + (++k) }, { action: "otp-send", email, purpose: "self" }, { action: "join-result", trainer: email, name: "Test Candidate", paper: "exp1-first", score: 20, n: 20 }]) { const r = g.post(q); answers[r.ok ? "ok" : r.error] = 1; }
      for (let i = n; i < g.sent.length; i++) at.push([g.clock.now, /Dashboard/.test(g.sent[i].subject) ? "self" : /joining/.test(g.sent[i].subject) ? "join" : "assess"]);
    }
    const most = (kind, ms) => { const x = at.filter(e => e[1] === kind).map(e => e[0]); return Math.max(0, ...x.map((t0, i) => x.filter((t1, j) => j >= i && t1 < t0 + ms).length)); };
    return { g, answers, most, n: at.length };
  };
  const d = drain(A, 2.2, 4, 1500);
  t.check(d.g.evicted.times > 0 && d.most("assess", HOUR - 1) <= 60 && d.most("self", HOUR - 1) <= 12 && d.most("join", HOUR - 1) <= 40 && d.n <= 80 + 80 + 18, "attack: in a flood one approved email ID gets no more mail than its limits (" + d.n + " mails in 2 hours, before: about 1,500)", { n: d.n, a: d.most("assess", HOUR - 1), s: d.most("self", HOUR - 1), j: d.most("join", HOUR - 1), answers: d.answers });
  t.check(d.g.logs.some(x => x.text === "gurukul event: otp-send no-mail") && !d.g.logs.some(x => /asha/.test(x.text)), "the owner's log says that no mail went out, without the email ID");
  t.check(!/asha|example/.test(d.g.props.get("MAIL_COUNT")), "the count holds no email ID, only a fingerprint", d.g.props.get("MAIL_COUNT"));
}
{
  /* past the count: the same answer, wait and counting as for an unknown email ID */
  const over = email => {
    const g = fresh(); for (let i = 0; i < 60; i++) { g.post({ action: "otp-send", email, name: "P " + i }); }
    g.cacheMap.delete("otpcount:" + email); g.cacheMap.delete("otpday:" + email); g.clock.now += sec(601);
    const n = g.sent.length, r = g.post({ action: "otp-send", email, name: "Late Person" });
    return { ok: r.ok, minutes: r.minutes, rid: r.rid && r.rid.length, mails: g.sent.length - n, waits: g.slept.length, count: JSON.parse(g.cache.get("otpcount:" + email)).n, verify: g.post({ action: "otp-verify", email, rid: r.rid, code: "12345" }) };
  };
  const a = over(A), b = over(OUT);
  t.check(a.ok === true && a.mails === 0 && same(a, b), "past the count no mail goes out, and the answer, the wait and the counts are those of an unknown email ID", { a, b });
}
{
  /* honest: with no flood the count never stops a mail the script says it sent, over two long days of heavy use */
  const g = fresh({ quotaLeft: 100000 }); let ok = 0, lost = 0, limit = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) {
    g.clock.now += Math.floor(rnd() * (rnd() < .1 ? 300000 : 30000)); const n = g.sent.length, m = Math.floor(rnd() * 3);
    const r = g.post(m === 0 ? { action: "otp-send", email: A, purpose: "self" } : m === 1 ? { action: "otp-send", email: A, name: "Person " + i } : { action: "join-result", trainer: A, name: "Test Candidate", paper: "exp1-first", score: 20, n: 20 });
    if (r.ok) { ok++; if (g.sent.length !== n + 1) lost++; } else limit++;
  }
  t.check(ok > 500 && limit > 100 && lost === 0, "honest: with no flood every accepted request gets its mail, at every limit", { ok, lost, limit });
}
{
  const o = { mailFails: true, quotaLeft: 1500 }, g = load(o); g.setList(A); for (let i = 0; i < 70; i++) g.post({ action: "otp-send", email: A, name: "P " + i });
  o.mailFails = false; g.clock.now += sec(61);
  t.check(g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }).ok && g.sent.length === 1, "honest: a mail that failed is not counted");
  const h = fresh(); h.setList(Array.from({ length: 300 }, (x, i) => "p" + i + "@example.com").join(","));
  for (let i = 0; i < 300; i++) { h.post({ action: "otp-send", email: "p" + i + "@example.com", name: "Ravi Kumar" }); h.clock.now += sec(3); }
  t.check(h.sent.length === 300 && Object.keys(prop(h, "MAIL_COUNT")).length === 140 && h.props.get("MAIL_COUNT").length < 9000, "the count is bounded: 140 entries, under 9 KB, and all 300 supervisors got their mail", h.props.get("MAIL_COUNT").length);
}

/* ── 13. one person cannot push the trace of a delete out of the owner's lists ── */
{
  const g = fresh(), a = sup(g, A), b = sup(g, B), names = "abcdefgh".split("").map(x => "proj-" + x);
  names.forEach(id => save(g, { id, reason: "Made by Asha " + id }, a)); names.forEach(id => g.post({ action: "dash-delete", token: b, id }));
  for (let i = 0; i < 260; i++) { if (i % 45 === 0) g.clock.now += HOUR; const r = save(g, { id: "fake", reason: "x".repeat(550) + i }, sup(g, B)); if (!r.ok) t.check(false, "save " + i, r); if (i % 9 === 0) g.post({ action: "dash-delete", token: sup(g, B), id: "fake" }); }
  const old = prop(g, "DASH_OLD_ROWS"), act = prop(g, "ACTIVITY_RECENT");
  t.check(names.every(id => old.some(x => x.id === id && x.row.by === A)), "attack: after 260 made-up saves the 8 deleted rows of the other person are still kept", old.map(x => x.id));
  t.check(names.every(id => act.some(x => x.endsWith(", vikram, delete, " + id))) && act.length <= 100 && /, fake$/.test(act[0]), "attack: and so are the 8 delete lines, with the newest line first", act.length);
}

/* ── 14. a PDF that opens an address or sends a form ── */
{
  const g = fresh(), say = s => mail(g, g.oneToken(A, "Ravi Kumar"), { pdf: pdf(s) }).error;
  const bad = ["<</Type/Catalog/AA<</O<</S/URI/URI(http://evil.example)>>>>>>", "<</S/SubmitForm>>", "<</S/GoToR>>", "<</S/ImportData>>", "<</S/U#52I>>", "stream x endstream <</AA 5 0 R>>"].map(say);
  t.check(bad.every(x => x === "bad-file") && !g.sent.length, "attack: such a PDF is refused", bad);
  t.check(say("<</Length 20>>\nstream\n\xff/AA(/URI /XFA\x00\nendstream\nendobj startxref 9") === undefined && say("<</AAB 1/URIs 2>>") === undefined, "honest: the same letters inside a picture are not mistaken for it");
  const many = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from("stream".repeat(400000))]).toString("base64"), t0 = Date.now(); mail(g, g.oneToken(A, "Ravi Kumar"), { pdf: many });
  t.check(Date.now() - t0 < 2000, "attack: a file made to slow this test down is handled at once", Date.now() - t0);
}

/* ── 15. notes ── */
t.check(/Version 92\.1/.test(HEAD) && !/[\u2013\u2014]/.test(HEAD) && !/one.?drive/i.test(GS), "the notes list version 92.1 and hold no long dash");
t.done();
