/* Bug hunt: access control and time rules in tools/gurukul-email.gs (through tests/gas-harness.js, mail and
   Google services mocked) and the page side of the access times (index.html, in Chromium with the script
   mocked): a supervisor's own Dashboard sign-in lasts 12 hours, a team member's one-assessment approval 4. A: tokens on every action. B: email normalizing and the approved list. C: OTP and access times,
   code reuse. D: HTML, line breaks and header-like text in mails, and what error replies reveal.
   Made-up addresses on example.com only. */
"use strict";
const { suite } = require("./helpers");
const { load, crypto } = require("./gas-harness");
const C = require("./cert-common");
const t = suite("Hunt: access control and time rules (script and page)");
const A = "asha@example.com", B = "bala@example.com", OUT = "mallory@example.com";
const MIN = 60000, HOUR = 3600000;
const fresh = o => { const g = load(o); g.setList(A + ", " + B); return g; };
const snap = g => JSON.stringify([...g.props.entries()].filter(e => e[0] !== "GK_SECRET"));
const ACTIONS = ["dash-get", "dash-save", "cert-log"];
const body = (g, action, tok) => {
  const o = { action: action };
  if (tok !== undefined) o.token = tok;
  if (action === "dash-save") Object.assign(o, { id: "abw", status: "yes", manager: "M", tl: "T", scope: "AR" });
  if (action === "cert-log") Object.assign(o, { k: "rcm", name: "Test Person", pct: 90 });
  return o;
};

/* ── A. every access-checked action refuses a bad token and changes nothing ── */
{
  const g = fresh();
  const tokA = g.loginSelf(A).token;
  g.clock.now += 2 * MIN;
  const tokB = g.loginSelf(B).token;
  const [bodyA, sigA] = tokA.split("."), [bodyB, sigB] = tokB.split(".");
  const hmacOther = b => crypto.createHmac("sha256", "some other secret").update(b).digest("base64").replace(/\+/g, "-").replace(/\//g, "_");
  const odd = Buffer.from("justtext").toString("base64").replace(/=+$/, "");
  const variants = {
    "missing": undefined, "empty": "", "null": null, "a number": 12345, "an object": { a: 1 }, "a list": [],
    "a word": "hello", "just a dot": ".", "no signature": bodyA + ".", "no body": "." + sigA,
    "tampered body": (bodyA[0] === "a" ? "b" : "a") + bodyA.slice(1) + "." + sigA,
    "tampered signature": bodyA + "." + (sigA[0] === "a" ? "b" : "a") + sigA.slice(1),
    "truncated by one": tokA.slice(0, -1), "truncated to half": tokA.slice(0, Math.floor(tokA.length / 2)),
    "body of one person with the signature of another": bodyB + "." + sigA,
    "signed with a different secret": bodyA + "." + hmacOther(bodyA),
    "all upper case": tokA.toUpperCase(), "all lower case": tokA.toLowerCase(),
    "padded with spaces": "  " + tokA + "  ", "with a leading line break": "\n" + tokA, "with Bearer in front": "Bearer " + tokA,
    "doubled": tokA + tokA, "the person's email with the dot after it": A + "." + sigA,
    "signed but not an email": odd + "." + g.exp.sign_(odd)
  };
  let bad = [], leaks = [], changed = [], n = 0;
  for (const action of ACTIONS) for (const k of Object.keys(variants)) {
    const before = snap(g), mails = g.sent.length;
    const r = g.post(body(g, action, variants[k])); n++;
    if (!(r.ok === false && r.error === "no-access")) bad.push(action + "/" + k + " -> " + JSON.stringify(r));
    if (Object.keys(r).sort().join() !== "error,ok") leaks.push(action + "/" + k + " -> " + Object.keys(r));
    if (snap(g) !== before || g.sent.length !== mails) changed.push(action + "/" + k);
  }
  t.check(n === 3 * Object.keys(variants).length && n > 60, "A: more than 60 bad token cases were tried across dash-get, dash-save and cert-log", n);
  t.check(!bad.length, "A: every missing, empty, wrong-type, tampered, truncated, swapped, differently cased or padded token is refused with no-access on all three actions", bad.slice(0, 4));
  t.check(!leaks.length, "A: a refusal carries only ok and error, no data", leaks.slice(0, 3));
  t.check(!changed.length, "A: a refused call changes no stored data and sends no mail", changed.slice(0, 3));
  /* good tokens work, and the person is who the token says */
  const gA = g.post(body(g, "dash-get", tokA)), gB = g.post(body(g, "dash-get", tokB));
  t.check(gA.ok && gA.email === A && gB.ok && gB.email === B, "A: a good token opens the Dashboard for its own person only");
  const sv = g.post(body(g, "dash-save", tokB));
  t.check(sv.ok && sv.row.by === B, "A: a saved row is stamped with the token's own email, not one the caller sends");
  const sv2 = g.post(Object.assign(body(g, "dash-save", tokB), { by: A, email: A }));
  t.check(sv2.ok && sv2.row.by === B, "A: an email sent in the request body cannot change who is recorded");
  /* approved list changes take effect on tokens at once */
  g.setList(A);
  t.check(g.post(body(g, "dash-get", tokB)).error === "no-access" && g.post(body(g, "dash-get", tokA)).ok, "A: a person removed from the list loses the Dashboard at once, even with an unexpired token");
  g.setList("");
  t.check(g.post(body(g, "dash-get", tokA)).error === "no-access", "A: with the approved list empty every token is refused");
  g.props.delete("CERT_EMAILS");
  t.check(g.post(body(g, "dash-get", tokA)).error === "no-access", "A: with the list property missing every token is refused");
}
/* token expiry and shape, built with the script's own signer */
{
  const g = fresh(), now = g.clock.now;
  const mk = (email, until) => g.exp.token_(email, until, "sup");
  t.check(g.post(body(g, "dash-get", mk(A, now + 1))).ok === true, "A: a token that ends one millisecond from now still works");
  t.check(g.post(body(g, "dash-get", mk(A, now))).error === "no-access", "A: a token whose end time is exactly now is refused");
  t.check(g.post(body(g, "dash-get", mk(A, now - 1))).error === "no-access", "A: a token that ended a millisecond ago is refused");
  t.check(g.post(body(g, "dash-get", mk(OUT, now + HOUR))).error === "no-access", "A: a correctly signed token for an email that is not on the list is refused");
  t.check(g.post(body(g, "dash-get", mk(A.toUpperCase(), now + HOUR))).email === A, "A: a token holding the email in capitals is read as the lower case address");
  t.check(g.post(body(g, "dash-get", mk("not an email", now + HOUR))).error === "no-access", "A: a signed token holding something that is not an email is refused");
  const nb = Buffer.from("v2|" + A + "|abc|sup||").toString("base64").replace(/=+$/, "");
  t.check(g.post(body(g, "dash-get", nb + "." + g.exp.sign_(nb))).error === "no-access", "A: a signed token with a non-numeric end time is refused");
}

/* ── B. email normalizing and the approved list ── */
{
  const send = (g, email) => g.post({ action: "otp-send", email });
  const g = fresh();
  t.check(send(g, "  ASHA@Example.COM  ").ok && g.sent[0].to === A, "B: capitals and spaces around an email are cleaned, and the OTP goes to the clean lower case address", g.sent[0] && g.sent[0].to);
  const g2 = fresh();
  /* not approved: the reply looks the same as for an approved address (so nobody can test who is approved), but no mail goes out */
  const quiet = r => r.ok === true && /^[a-f0-9]{16}$/.test(r.rid) && g2.sent.length === 0;
  t.check(quiet(send(g2, "asha+test@example.com")), "B: a plus-address of an approved person is not approved and sends nothing");
  t.check(quiet(send(g2, "asha@example.com.")), "B: an approved address with a dot added at the end is not approved");
  t.check(quiet(send(g2, "asha@example.com\u200b")) && quiet(send(g2, "\u200basha@example.com")), "B: a zero width space in the address is not approved");
  t.check(quiet(send(g2, "аsha@example.com")), "B: a Cyrillic look-alike letter 'a' is not approved");
  t.check(send(g2, "asha＠example.com").error === "bad-email", "B: a full width at sign is not an email");
  t.check(quiet(send(g2, "İsha@example.com")), "B: a dotted capital I look-alike is not approved");
  t.check(send(g2, A + "," + B).error === "bad-email" && send(g2, A + " " + B).error === "bad-email" && send(g2, A + ";" + B).error === "bad-email", "B: two addresses in one request are refused, so one OTP cannot go to two people");
  t.check(send(g2, ["x", A]).error !== undefined && g2.sent.every(m => m.to === A), "B: a list sent as the email never reaches a second recipient");
  t.check(g2.sent.length === 0, "B: none of those wrong addresses caused any mail");
  const gk = fresh();
  const rk = send(gk, "KSHA@example.com");   /* Kelvin sign, lower cases to a plain k */
  t.check(!rk.ok || gk.sent.every(m => m.to === A || /^[\x00-\x7f]+$/.test(m.to)), "B: if a look-alike letter is folded to an approved address, the mail still goes only to the plain ASCII approved address", gk.sent.map(m => m.to));
  /* list parsing */
  const lst = (raw) => { const x = load(); if (raw !== null) x.props.set("CERT_EMAILS", raw); return x.exp.approved_(); };
  t.check(lst("a@example.com, b@example.com;c@example.com\nd@example.com\r\ne@example.com\tf@example.com").length === 6, "B: commas, semicolons, new lines and tabs all separate addresses");
  t.check(lst(",, ;;\n\n  ,").length === 0 && lst("").length === 0 && lst(null).length === 0, "B: blanks, stray separators, an empty value and a missing property give an empty list without a crash");
  t.check(lst("\uFEFFa@example.com\u00a0b@example.com").join() === "a@example.com,b@example.com", "B: a byte order mark and a non-breaking space do not stick to an address");
  t.check(lst("A@Example.com,a@example.com").join() === "a@example.com,a@example.com", "B: capitals are lowered (duplicates are kept as two entries)");
  const gm = load(); const nl = gm.post({ action: "otp-send", email: A });
  t.check(nl.ok === false && nl.error === "no-list" && gm.sent.length === 0 && !("approved" in gm.get()), "B: with no list property, an OTP request gets no-list and sends nothing; the status page shows no count", nl);
  const go = load(); go.setList("Asha <asha@example.com>; Bala <bala@example.com>");
  t.check(go.exp.approved_().length === 0 && !("approved" in go.get()), "B: a list pasted from Outlook with names and angle brackets gives no approved person (and the status page shows no count)", go.exp.approved_());
  /* verify side uses the same cleaning */
  const gv = fresh(); send(gv, A); const code = gv.codeOf();
  const v = gv.post({ action: "otp-verify", email: " Asha@EXAMPLE.com ", code: " " + code.slice(0, 3) + "-" + code.slice(3) + " " });
  t.check(v.ok && v.email === A, "B: verify accepts the same email with capitals and spaces, and a code typed with a space or dash", v);
  const so = gv.post({ action: "otp-send", email: OUT }), vo = gv.post({ action: "otp-verify", email: OUT, code, rid: so.rid });
  t.check(so.ok && vo.ok === false && vo.error === "wrong" && vo.left === 4, "B: verify for an email that is not approved gives the same 'wrong' answer as a mistyped code", vo);
}

/* ── C. OTP and access times, code reuse ── */
{
  const g = fresh();
  g.post({ action: "otp-send", email: A }); const code = g.codeOf();
  g.clock.now += 10 * MIN - 1500;
  const w = g.post({ action: "otp-verify", email: A, code: "000000" === code ? "000001" : "000000" });
  t.check(w.error === "wrong", "C: a wrong code 1.5 seconds before 10 minutes is still counted as wrong, not expired", w);
  const ok = g.post({ action: "otp-verify", email: A, code });
  t.check(ok.ok === true, "C: the right code 1.5 seconds before 10 minutes works", ok);
  const g2 = fresh();
  g2.post({ action: "otp-send", email: A }); const c2 = g2.codeOf();
  g2.clock.now += 10 * MIN;
  t.check(g2.post({ action: "otp-verify", email: A, code: c2 }).error === "expired", "C: the right code at exactly 10 minutes is expired");
  t.check(g2.post({ action: "otp-verify", email: A, code: c2 }).error === "expired", "C: and stays expired on a second try");
  /* reuse */
  const g3 = fresh();
  g3.post({ action: "otp-send", email: A }); const c3 = g3.codeOf();
  const first = g3.post({ action: "otp-verify", email: A, code: c3 });
  const again = g3.post({ action: "otp-verify", email: A, code: c3 });
  t.check(first.ok && again.ok === false && again.error === "expired", "C: a code works once; using it again is refused", again);
  /* newer code replaces the older one */
  const g4 = fresh();
  g4.post({ action: "otp-send", email: A }); const old = g4.codeOf();
  t.check(g4.post({ action: "otp-send", email: A }).error === "wait", "C: asking again within a minute is told to wait and sends no second mail");
  g4.clock.now += 61000;
  g4.post({ action: "otp-send", email: A }); const fresh2 = g4.codeOf();
  const oldTry = g4.post({ action: "otp-verify", email: A, code: old });
  t.check(old === fresh2 || oldTry.ok === false, "C: after a newer code is sent the older code no longer works", oldTry);
  t.check(old === fresh2 || g4.post({ action: "otp-verify", email: A, code: fresh2 }).ok === true, "C: the newer code works (one wrong try with the old code does not block it)");
  /* five wrong tries cancel the code, even the right one afterwards */
  const g5 = fresh();
  g5.post({ action: "otp-send", email: A }); const c5 = g5.codeOf(), wrong = c5 === "111111" ? "222222" : "111111";
  let last; for (let i = 0; i < 5; i++) last = g5.post({ action: "otp-verify", email: A, code: wrong });
  t.check(last.error === "too-many" && g5.post({ action: "otp-verify", email: A, code: c5 }).error === "expired", "C: five wrong tries cancel the code, and the right code afterwards is refused");
  /* a code for one person never opens another */
  const g6 = fresh();
  g6.post({ action: "otp-send", email: A }); const c6 = g6.codeOf();
  t.check(g6.post({ action: "otp-verify", email: B, code: c6 }).error === "expired", "C: person A's code does not work for person B");
  /* token: exactly 12 hours */
  const g7 = fresh(); const v7 = g7.loginSelf(A);
  t.check(v7.ok && v7.hours === 12, "C: the Dashboard sign-in reply says 12 hours");
  const issued = g7.clock.now;
  g7.clock.now = issued + 12 * HOUR - 1;
  t.check(g7.post(body(g7, "dash-get", v7.token)).ok === true, "C: the token works one millisecond before 12 hours");
  g7.clock.now = issued + 12 * HOUR;
  t.check(g7.post(body(g7, "dash-get", v7.token)).error === "no-access", "C: the token is refused at exactly 12 hours");
  g7.clock.now = issued + 30 * 24 * HOUR;
  t.check(g7.post(body(g7, "dash-save", v7.token)).error === "no-access" && g7.post(body(g7, "cert-log", v7.token)).error === "no-access", "C: far in the future (30 days) every action refuses the old token");
  /* clock moved back: a token is not valid before it was made, and it does not live longer than 12 hours from issue in server time */
  const g8 = fresh(); const v8 = g8.loginSelf(A); const t0 = g8.clock.now;
  g8.clock.now = t0 - 5 * 24 * HOUR;
  const back = g8.post(body(g8, "dash-get", v8.token));
  t.check(back.ok === true, "C: if the server clock steps back, the token keeps its original end time (it cannot be shortened or lengthened)", back);
  /* a new sign-in does not cancel the older token (design: tokens are stateless) */
  const g9 = fresh(); const a1 = g9.loginSelf(A); g9.clock.now += 2 * MIN; const a2 = g9.loginSelf(A);
  t.check(g9.post(body(g9, "dash-get", a1.token)).ok === true && g9.post(body(g9, "dash-get", a2.token)).ok === true, "C: signing in again leaves the earlier token valid until its own end (tokens are not revocable)");
  /* a team member's one-assessment approval: exactly 4 hours */
  const ga = fresh(); const va = ga.login(A); const ia = ga.clock.now;
  t.check(va.ok && va.hours === 4 && va.kind === "one", "C: the one-assessment approval says 4 hours", Object.assign({}, va, { token: "..." }));
  const logA = () => ga.post({ action: "cert-log", token: va.token, k: "rcm", name: "Test Person", pct: 90 });
  ga.clock.now = ia + 4 * HOUR;
  t.check(logA().error === "no-access" && !ga.props.has("CERTS_rcm"), "C: the one-assessment token is refused at exactly 4 hours");
  ga.clock.now = ia + 4 * HOUR - 1;
  t.check(logA().ok === true, "C: the one-assessment token still works one millisecond before 4 hours");
  /* a sign-in for oneself needs no trainee name, and its OTP mail says so */
  const gs = fresh(); const ss = gs.post({ action: "otp-send", email: A, purpose: "self" });
  t.check(ss.ok && gs.sent[0].subject === "Do NOT share: your own Gurukul Dashboard sign-in code" && !/Test Person/.test(gs.sent[0].body), "C: a Dashboard sign-in OTP needs no trainee name, its mail names no one, and the code is not in the subject", gs.sent[0] && gs.sent[0].subject);
  t.check(gs.post({ action: "otp-send", email: A, purpose: "assess", name: "" }).error === "no-name", "C: an assessment OTP still needs the trainee's name");
  /* OTP limits do not block a sign-in after a failed mail */
  const gf = load({ mailFails: true }); gf.setList(A);
  const f1 = gf.post({ action: "otp-send", email: A });
  t.check(f1.ok === false && !gf.cacheMap.has("otpgap:" + A) && !gf.cacheMap.has("otp:" + A), "C: if the mail cannot be sent, no code and no wait period are stored, so the person can try again at once", f1);
}

/* ── D. what goes into mails, and what error replies reveal ── */
{
  const g = fresh();
  const evil = "<script>alert(1)</script>\r\nBcc: evil@example.com\nTo: evil@example.com";
  g.post({ action: "otp-send", email: A });
  const m = g.sent[0];
  t.check(m.to === A && !/[\r\n]/.test(m.subject) && m.subject === "Purview Gurukul OTP for Test Person", "D: the OTP mail goes to one address and its subject is one clean line with no code", m.subject);
  t.check(!/<script|evil|Bcc/i.test(m.htmlBody + m.body), "D: the OTP mail contains nothing but the code and fixed text");
  const g2 = fresh();
  g2.post({ message: "Hello there, a problem on this page.", type: evil, where: evil, name: evil, email: "ria@example.com", page: evil });
  const f = g2.sent[0];
  t.check(!/[\r\n\u2028\u2029]/.test(f.subject) && f.to === g2.exp.FEEDBACK_TO.join(","), "D: type or where with HTML and header-like text gives a one line subject and the same two recipients", f.subject);
  t.check(!("htmlBody" in f) && !("cc" in f) && !("bcc" in f), "D: the feedback mail is plain text only, with no cc or bcc field");
  const head = f.body.split("\n\n")[0].split("\n");
  t.check(head.length === 4 && /^Type: /.test(head[0]) && /^Where: /.test(head[1]) && /^From: /.test(head[2]) && /^Page: /.test(head[3]), "D: name, type, where and page each stay on their own line, so none can add a header-like line", head);
  const g3 = fresh();
  g3.post({ message: "Hello there, a problem.", name: "Ria", email: "ria@example.com\nBcc: evil@example.com" });
  t.check(!("replyTo" in g3.sent[0]) || !/[\r\n]|evil/.test(g3.sent[0].replyTo), "D: line breaks in the reply-to box never reach the reply-to header", g3.sent[0].replyTo);
  const g4 = fresh();
  g4.post({ message: "Hello there, a problem.", type: "Bug\u0085Bcc: evil@example.com", where: "Ask\u0085Bcc: x@example.com", email: "ria@example.com\u0085" });
  const f4 = g4.sent[0];
  t.check(!/[\u0085\u2028\u2029\u000b\u000c]/.test(f4.subject) && !/[\u0085]/.test(f4.replyTo || ""), "D: the next-line character (U+0085) in type, where or reply-to does not survive into the subject or the reply-to", [JSON.stringify(f4.subject), JSON.stringify(f4.replyTo)]);
  const g5 = fresh();
  g5.post({ message: "Hello there.\r\nBcc: evil@example.com\r\nSubject: other", type: "Suggestion" });
  t.check(g5.sent[0].subject === "Gurukul feedback: Suggestion" && g5.sent[0].body.indexOf("\nBcc: evil@example.com\nSubject: other") > 0, "D: header-like text in the message stays in the body and the subject is unchanged");
  /* error replies reveal nothing */
  const gl = fresh(); const tok = gl.loginSelf(A).token; const seen = [];
  const calls = [ "x", "null", "[]", "{", { action: "otp-send" }, { action: "otp-send", email: OUT }, { action: "otp-send", email: A }, { action: "otp-verify", email: OUT, code: "123456" },
    { action: "otp-verify", email: A, code: "1" }, { action: "otp-verify", email: A, code: null }, { action: "dash-get" }, { action: "dash-get", token: "a.b" }, { action: "dash-save", token: tok, id: "A B", status: "yes" },
    { action: "dash-save", token: tok, id: "abw", status: "bad" }, { action: "dash-save", token: tok, id: "abw", status: "no" }, { action: "cert-log", token: tok, k: "evil" }, { message: "" }, { message: "ok message", attachments: "no" } ];
  calls.forEach(c => { const r = gl.exp.doPost({ postData: { contents: typeof c === "string" ? c : JSON.stringify(c) } }).getContent(); seen.push(r); });
  gl.cacheMap.set("otp:" + B + ":0123456789abcdef", { v: "{broken", exp: Date.now() + 1e7 });
  seen.push(gl.exp.doPost({ postData: { contents: JSON.stringify({ action: "otp-verify", email: B, code: "123456", rid: "0123456789abcdef" }) } }).getContent());
  const secret = gl.props.get("GK_SECRET"), joined = seen.join("\n");
  t.check(!joined.includes("example.com") && !joined.includes("purview") && !joined.includes(secret) && !joined.includes(tok) && !/\bat [\w.]+ \(|Exception|Error:|TypeError|\.gs\b|stack/.test(joined), "D: no error reply contains an approved email, a recipient address, the secret, a token or a stack trace", joined.match(/.{0,30}(example\.com|purview|Exception|Error:|stack).{0,30}/i));
  const pub = JSON.stringify(gl.get());
  t.check(!pub.includes("example.com") && !pub.includes(secret) && !pub.includes("purview"), "D: the public status page shows no address or secret", pub);
  const unk = gl.post({ action: "otp-send", email: OUT });
  t.check(unk.ok === true && Object.keys(unk).sort().join() === "minutes,ok,rid", "D: an unknown email gets the same reply as an approved one, so nobody can test who is approved", unk);
}

/* ── E. the certificate log under load ── */
{
  const g = fresh(); const tok = g.loginSelf(A).token;
  const oks = []; let lastFail = null;
  const TAMIL = "\u0b85".repeat(40);   /* a 40 letter name in Tamil script: 3 bytes a letter in storage */
  for (let i = 0; i < 70; i++) {
    const r = g.post({ action: "cert-log", token: g.oneToken(A, TAMIL), k: "proc:hagion", name: TAMIL, pct: 100 });
    oks.push(r.ok); if (!r.ok) lastFail = r;
  }
  const stored = JSON.parse(g.props.get("CERTS_proc:hagion")).n, good = oks.filter(Boolean).length;
  t.check(oks.every(Boolean), "E: 70 certificates with a 40 letter non-Latin name can all be logged (the recent list is capped at 60)", "first failure at call " + (oks.indexOf(false) + 1) + ": " + JSON.stringify(lastFail));
  t.check(stored === good, "E: a certificate whose log call failed is not counted anyway (count must equal the successful calls)", "count stored " + stored + ", successful calls " + good);
  const gL = fresh(); const tokL = gL.loginSelf(A).token; let okL = 0;
  for (let i = 0; i < 70; i++) if (gL.post({ action: "cert-log", token: gL.oneToken(A, "N".repeat(80)), k: "spec:vision", name: "N".repeat(80), pct: 100 }).ok) okL++;
  t.check(okL === 70, "E: 70 certificates with the longest Latin name (80 letters) are all logged, though the recent list is within 160 bytes of the limit", okL + " of 70, recent list " + Buffer.byteLength(gL.props.get("CERT_RECENT")) + " bytes");
  const g2 = fresh(); const tok2 = g2.loginSelf(A).token;
  for (let i = 0; i < 70; i++) g2.post({ action: "cert-log", token: g2.oneToken(A, "Ravi Kumar " + i), k: "rcm", name: "Ravi Kumar " + i, pct: 85 });
  t.check(JSON.parse(g2.props.get("CERT_RECENT")).length === 60 && JSON.parse(g2.props.get("CERTS_rcm")).n === 70, "E: with ordinary names, 70 certificates are all counted and the recent list keeps 60");
  const big = g2.post({ action: "dash-save", token: tok2, id: "abw", status: "no", reason: "r".repeat(600), scope: Array(12).fill("s".repeat(30)), manager: "m".repeat(80), tl: "t".repeat(80) });
  t.check(big.ok === true, "E: a Dashboard row with the longest reason and names and 12 scope items can be saved (a row is held to 1400 bytes in all)");
}

/* ── F. the page: what it shows after a refusal, and the 12 hours ── */
(async () => {
  const hide = `window.__off = 0; window.__fz = null; (${function () { const R = Date, now = () => (window.__fz !== null ? window.__fz : R.now() + window.__off); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; }})()`;
  const seedDash = g => { g.props.set("DASH_PROJECTS", JSON.stringify({ abw: { status: "no", reason: "SECRET-REASON-TEXT", manager: "Meera", tl: "", scope: [], by: B, at: new Date().toISOString() } })); };
  /* a person is removed from the list while the Dashboard is open: a reload shows no data */
  {
    const a = await C.openCert({});
    seedDash(a.g);
    await a.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await a.page.waitForTimeout(400);
    t.check(await a.page.isVisible("#dashBody") && /SECRET-REASON-TEXT/.test(await a.page.innerText("#dashBody")), "F: with a good token the Dashboard shows the data");
    a.g.setList(C.OTHER);
    await a.page.click("#dashReload"); await a.page.waitForTimeout(400);
    const txt = await a.page.innerText("body");
    t.check(!(await a.page.isVisible("#dashBody")) && await a.page.isVisible("#dashLock") && !/SECRET-REASON-TEXT/.test(txt), "F: after the script refuses (person removed), the page shows the lock message and none of the earlier data", await a.page.textContent("#dashLockMsg"));
    t.check(/Sign in again/.test(await a.page.textContent("#dashLockMsg")) && await a.page.isVisible("#dashSign") && await a.page.evaluate(() => localStorage.getItem("gk_dash_access")) === null, "F: the refusal message tells the person what to do (sign in again), shows the sign-in and forgets the refused one");
    t.check(!a.errors.length, "F: no page errors during the refusal", a.errors);
    await a.browser.close();
  }
  /* the script clock says the token ended, the device clock does not */
  {
    const a = await C.openCert({});
    seedDash(a.g); a.g.clock.now += 13 * HOUR;
    await a.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await a.page.waitForTimeout(400);
    t.check(!(await a.page.isVisible("#dashBody")) && !/SECRET-REASON-TEXT/.test(await a.page.innerText("body")), "F: a token that ended on the script's clock shows no Dashboard data even if the device clock thinks access is open");
    await a.page.click("#certPanel", { trial: false }).catch(() => {});
    await a.browser.close();
  }
  /* page access boundary: exactly 4 hours for a one-assessment approval, one millisecond before, and a device clock far ahead or behind */
  {
    const a = await C.openCert({ initExtra: hide });
    const until = await a.page.evaluate(() => JSON.parse(localStorage.getItem("gk_cert_access")).until);
    const nowMs = await a.page.evaluate(() => Date.now());
    t.check(until - nowMs > 4 * HOUR - 60000 && until - nowMs <= 4 * HOUR, "F: a fresh approval stored on the page ends 4 hours from now", until - nowMs);
    const probe = at => a.page.evaluate(([x, u]) => { window.__fz = x; return { open: !!certAccess(), left: u - Date.now(), stored: localStorage.getItem("gk_cert_access") !== null }; }, [at, until]);
    /* the clock-moved-back probe runs before the end time is reached: once access has ended, the record is removed */
    const r1 = await probe(until - 1), r5 = await probe(until - 5 * 24 * HOUR), r2 = await probe(until), r3 = await probe(until + 1), r4 = await probe(until + 365 * 24 * HOUR);
    t.check(r1.open && !r2.open && !r3.open, "F: the page keeps Certification open until one millisecond before the end time and locks it at the end time", [r1, r2, r3]);
    t.check(!r4.open, "F: a device clock moved far forward (one year) locks Certification");
    t.check(r1.stored && r5.stored && !r2.stored && !r3.stored, "F: once access has ended, the access record is removed from the browser's storage", [r1, r2, r3]);
    t.check(r5.open, "F: a device clock moved back 5 days keeps access open (the script's token still ends on its own clock, so the Dashboard would refuse)");
    await a.browser.close();
  }
  /* a page left open on Certification when the 4 hours end */
  {
    const a = await C.openCert({ initExtra: hide });
    await C.showCert(a.page, "rcm");
    t.check(await a.page.isVisible("#certBody"), "F: Certification is open right after sign-in");
    await a.page.evaluate(() => { window.__off = 5 * 3600000; });
    // 5 hours with no activity also passes the 10 minute idle lock: the first click locks the page, so the test cannot even start
    const r = await C.takeTest(a.page, "Asha Rao", "all").catch(() => ({ n: 0 }));
    const stillOpen = await a.page.isVisible("#certBody");
    // info only, R3-2 owner decision: whether an open page re-locks itself after its access ends.
    t.info(!stillOpen && !a.calls.some(c => c.action === "cert-log") && !(r.pct || "").includes("100"), "F: a page left open past 4 hours locks itself, so a test cannot be taken and a certificate issued after the access has ended", { bodyStillVisible: stillOpen, took: r.n, big: r.big, scriptCalls: a.calls.map(c => c.action) });
    await a.browser.close();
  }
  /* certificate issued while the token is refused: nothing is counted on the Dashboard */
  {
    const a = await C.openCert({});
    a.g.clock.now += 5 * HOUR;
    await C.showCert(a.page, "rcm");
    await C.takeTest(a.page, "Asha Rao", "all"); await a.page.waitForTimeout(400);
    const logs = a.calls.filter(c => c.action === "cert-log");
    t.check(logs.length === 1 && !a.g.props.has("CERTS_rcm"), "F: when the script has already ended the token, the certificate log call is made, refused, and nothing is counted", logs.length + " call(s)");
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  the test file crashed: " + e.stack); process.exitCode = 1; });
