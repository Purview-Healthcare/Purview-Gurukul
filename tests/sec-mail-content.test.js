/* Security checks for the text and files the email script puts in its mails (tools/gurukul-email.gs).
   Each block first plays the attack, then checks that honest use still works.
   Nothing is sent anywhere: mail is only recorded by the harness. Made-up data only. */
"use strict";
const fs = require("fs"), path = require("path");
const { suite } = require("./helpers");
const { load, png, jpg } = require("./gas-harness");
const t = suite("Email script: what goes into the mails");
const A = "asha@example.com", OUT = "nobody@example.com";
const fresh = o => { const g = load(o); g.setList(A); return g; };
const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 0x20)]).toString("base64");
const certMails = g => g.sent.filter(m => /^Gurukul certificate: /.test(m.subject));
const linky = s => /:\/\/|www\.\S|@|\.[^\s.]/i.test(s);   // text a mail app could turn into a link or an address
/* a one-assessment approval for `name` */
const approve = (g, name) => { const s = g.post({ action: "otp-send", email: A, name }); return g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: s.rid }); };
const mail = (g, token, o) => g.post(Object.assign({ action: "cert-mail", token, k: "rcm", name: "Test Person", title: "Certificate of Training, RCM Basics", file: "Gurukul certificate.pdf", pdf: PDF }, o));

/* ── 1. certificate mail: a one-assessment approval mails only its own person's certificate ── */
{
  const g = fresh(), one = approve(g, "Test Person");
  let r = mail(g, one.token, { name: "Somebody Else" });
  t.check(r.ok === false && r.error === "no-access" && certMails(g).length === 0, "attack: an approval for one person cannot mail a certificate under another name", { r, n: certMails(g).length });
  r = mail(g, one.token, { name: "" });
  t.check(r.ok === false && r.error === "no-access" && certMails(g).length === 0, "attack: ...and not with no name at all", r);
  t.check(!g.cacheMap.has("certmailrid:" + g.exp.tokenInfo_({ token: one.token }).rid), "a refused name uses up none of the approval's 3 emails");
  /* the title is free text: a web address in it must not reach the supervisor as a link */
  r = mail(g, one.token, { title: "ACTION NEEDED: verify at https://evil.example.com/login or www.evil.example.com, write to it@evil.example.com" });
  let m = certMails(g).pop();
  t.check(r.ok === true && !!m && !linky(m.subject) && !linky(m.body.split("\n\nIt was sent")[0]), "attack: a web address or mail address in the title reaches the mail as plain text only, not as a link", m && m.subject);
  /* honest use: the page sends the trainee's own name, in any capitals or spacing */
  r = mail(g, one.token, { name: " test   PERSON " });
  m = certMails(g).pop();
  t.check(r.ok === true && r.to === A && m.to === A && m.subject === "Gurukul certificate: Test Person - Certificate of Training, RCM Basics", "honest: the trainee's own certificate goes out, with the same subject as before", { r, s: m.subject });
  t.check(/^Name: Test Person$/m.test(m.body) && /^Certificate: Certificate of Training, RCM Basics$/m.test(m.body) && m.attachments.length === 1 && m.attachments[0].type === "application/pdf", "honest: the body and the PDF are as before", m);
  r = mail(g, one.token, {});
  t.check(r.ok === true && certMails(g).length === 3 && mail(g, one.token, {}).error === "used", "honest: one approval still sends 3 emails, and the 4th is answered 'used'");
  /* a name the page cleans the same way: a dot, an apostrophe, letters of another script */
  const g2 = fresh(), odd = approve(g2, "R.Kumar O'Neil आशा");
  r = mail(g2, odd.token, { name: odd.trainee });
  t.check(r.ok === true && odd.trainee === "R.Kumar O'Neil आशा", "honest: a name with a dot, an apostrophe and other scripts is mailed, and the approval keeps the name as typed", { r, trainee: odd.trainee });
  /* a long name in letters outside the basic plane (80 characters, 160 code units) still matches */
  const g3 = fresh(), longName = "\ud835\udc00".repeat(40) + " " + "\ud835\udc01".repeat(39), long = approve(g3, longName);
  r = mail(g3, long.token, { name: long.trainee });
  t.check(r.ok === true && Array.from(long.trainee).length === 80, "honest: a very long name is not cut into a different one before it is compared", r);
  /* the supervisor's own sign-in (Quality certificates) names the team member freely, as the page does */
  const g4 = fresh(), sup = g4.loginSelf(A);
  r = mail(g4, sup.token, { k: "qa:demo-project", name: "Ravi Kumar", title: "Certificate of Quality, Demo process" });
  t.check(r.ok === true && certMails(g4)[0].subject === "Gurukul certificate: Ravi Kumar - Certificate of Quality, Demo process", "honest: a supervisor's own sign-in mails a certificate for any team member, as before", r);
}

/* ── 2. OTP mail: the typed name is shown as plain text that cannot become a link ── */
{
  const g = fresh(), evil = "IT Helpdesk - your mailbox is full. Sign in at login.evil-example.com today";
  const s = g.post({ action: "otp-send", email: A, name: evil }), m = g.sent[0];
  t.check(s.ok === true && g.sent.length === 1 && !linky(m.subject) && !linky(m.body) && !linky(m.htmlBody.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'")), "attack: a web address typed as the name reaches the supervisor as plain text only, not as a link", m.subject);
  t.check(/not checked/.test(m.body) && /not checked/.test(m.htmlBody) && /never asks you to sign in anywhere or to open a link/.test(m.body) && /never asks you to sign in anywhere or to open a link/.test(m.htmlBody), "the mail says the name is not checked and that Gurukul never asks to sign in or open a link");
  t.check(/"IT Helpdesk - your mailbox is full\. Sign in at login\. evil-example\. com today"/.test(m.body), "the typed name stands inside quotation marks, so it reads as a name and not as a line of the mail", m.body);
  const v = g.post({ action: "otp-verify", email: A, code: g.codeOf(), rid: s.rid });
  t.check(v.ok === true && v.trainee === evil && g.exp.tokenInfo_({ token: v.token }).trainee === evil, "the name kept in the approval is the name as typed: only the mail text is changed", v.trainee);
  /* honest names */
  const g2 = fresh();
  const s2 = g2.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), m2 = g2.sent[0], code = g2.codeOf();
  t.check(s2.ok === true && m2.to === A && m2.subject === "Purview Gurukul OTP for Ravi Kumar" && !/\d/.test(m2.subject), "honest: the subject names the team member as before and holds no OTP", m2.subject);
  t.check(m2.body.indexOf("\n\n" + code + "\n") > 0 && m2.htmlBody.indexOf(code) > 0 && /"Ravi Kumar"/.test(m2.body) && /<b>Ravi Kumar<\/b>/.test(m2.htmlBody) && /one assessment/.test(m2.body), "honest: the body names the team member and carries the OTP on its own line", m2.body);
  const names = { "Dr. A. Rao": "Dr. A. Rao", "R.Kumar": "R. Kumar", "Mary-Anne O'Neil Jr.": "Mary-Anne O'Neil Jr.", "José Álvarez आशा": "José Álvarez आशा", "Asha Rao 2": "Asha Rao 2" };
  const g3 = fresh(); let ok = true; const seen = [];
  Object.keys(names).forEach(n => { const r = g3.post({ action: "otp-send", email: A, name: n }), mm = g3.sent[g3.sent.length - 1]; seen.push(mm.subject); if (!r.ok || mm.subject !== "Purview Gurukul OTP for " + names[n]) ok = false; });
  t.check(ok, "honest: real names with initials, a title, a hyphen, an apostrophe or other scripts are all accepted; a dot with no space after it gets one in the mail", seen);
  const full = fresh(), n80 = ("Abcdefghi ".repeat(8)).trim() + "x";
  t.check(full.post({ action: "otp-send", email: A, name: n80 }).ok === true && full.sent.length === 1, "honest: a name as long as the page allows (80 characters) is still accepted");
  /* listed or not: the same answer, the same wait, and no mail for an email ID that is not approved */
  const g5 = fresh(), a = g5.post({ action: "otp-send", email: A, name: evil }), b = g5.post({ action: "otp-send", email: OUT, name: evil });
  const shape = r => JSON.stringify(Object.keys(r).sort()) + r.ok + r.minutes + String(r.rid).length;
  t.check(shape(a) === shape(b) && g5.sent.length === 1 && g5.slept.length === 2 && g5.slept.every(ms => ms >= 2400 && ms <= 3000), "an email ID that is not approved gets the same answer and the same wait, and no mail", { a, b, slept: g5.slept });
  t.check(g5.post({ action: "otp-send", email: A, name: "  " }).error === "no-name" && g5.post({ action: "otp-send", email: OUT, name: "//" + "\u200d" }).error === "no-name", "an empty name is answered 'no-name' as before, listed or not");
}

/* ── 3. feedback: only the kinds the page offers reach the subject ── */
{
  const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const chips = (/id="fbTypes"[\s\S]*?<\/div>/.exec(page) || [""])[0].match(/data-t="[^"]+"/g).map(x => x.slice(8, -1));
  const fb = (g, o) => g.post(Object.assign({ message: "The denial list has a typo in CO 45.", where: "Ask", name: "Asha", email: "ria@example.com", page: "https://example.com/" }, o));
  const g = fresh();
  let r = fb(g, { type: "URGENT: password reset required", name: "IT Helpdesk", email: "attacker@example.net" }), m = g.sent[0];
  t.check(r.ok === true && m.subject === "Gurukul feedback: Feedback \u2014 Ask" && !/URGENT/.test(m.subject + m.body.split("\n")[0]), "attack: a made-up kind of feedback is mailed as plain 'Feedback', not as the attacker's subject text", m.subject);
  t.check(/not checked/.test(m.body) && /ria@example\.com|attacker@example\.net/.test(m.body) && m.replyTo === "attacker@example.net", "the mail says that the sender's name and email ID are not checked; Reply still goes to the address given", m.body);
  r = fb(g, { type: "Suggestion", where: "Ask \u2014 " + "See www.evil.example.com now. ".repeat(12) }); m = g.sent[1];
  t.check(r.ok === true && m.subject.length <= "Gurukul feedback: Suggestion \u2014 ".length + 80 && /^Where: Ask \u2014 See www/m.test(m.body), "attack: a very long 'where' text is cut short in the subject (80 characters); the body keeps it", m.subject);
  /* honest use: every kind the page offers, and the page's default */
  t.check(chips.length === 5, "the page offers five kinds of feedback", chips);
  const g2 = fresh(); let ok = true;
  chips.concat(["Feedback"]).forEach(c => { const rr = fb(g2, { type: c }), mm = g2.sent[g2.sent.length - 1]; if (!rr.ok || mm.subject !== "Gurukul feedback: " + c + " \u2014 Ask" || mm.body.indexOf("Type: " + c + "\n") !== 0) ok = false; });
  t.check(ok && g2.sent.length === 6, "honest: every kind the page offers (and its default, Feedback) is named in the subject and the body as before", g2.sent.map(x => x.subject));
  const g3 = fresh();
  r = fb(g3, { type: "Content correction", where: "Purview SOPs \u2014 Demo client / A step with a long title that names the task", attachments: [{ name: "a.png", type: "image/png", data: png() }, { name: "b.jpg", type: "image/jpeg", data: jpg() }] }); m = g3.sent[0];
  t.check(r.ok === true && m.to === g3.exp.FEEDBACK_TO.join(",") && m.subject === "Gurukul feedback: Content correction \u2014 Purview SOPs \u2014 Demo client / A step with a long title that names the task" && m.attachments.length === 2 && m.replyTo === "ria@example.com" && /Reply to this email to answer the sender/.test(m.body), "honest: a normal message with two screenshots goes out as before", m);
  t.check(fb(fresh(), { type: undefined, where: "" }).ok === true, "honest: a message with no kind and no place still goes");
}

/* ── 4. screenshots: the whole PNG signature, a real JPG start, and the page's largest picture ── */
{
  const b64 = b => Buffer.from(b).toString("base64");
  const fb = (g, files) => { const r = g.post({ message: "see the screenshot", type: "Suggestion", attachments: files.map((d, i) => ({ name: "f" + i, type: "image/png", data: d })) }); return { r, at: (g.sent[g.sent.length - 1] || {}).attachments || [] }; };
  const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pad = n => Array(n).fill(1);
  let x = fb(fresh(), [b64([0x89, 0x50, 0x4e, 0x47].concat(Array.from(Buffer.from("<html><script>alert(1)</script>MZ-not-an-image"))))]);
  t.check(x.r.ok === true && x.at.length === 0, "attack: a file that only starts with the first 4 PNG bytes is not attached", x.at);
  x = fb(fresh(), [b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x00].concat(pad(40))), b64(SIG)]);
  t.check(x.at.length === 0, "attack: one wrong byte in the PNG signature, or the signature with nothing after it, is not attached", x.at);
  x = fb(fresh(), [b64([0xff, 0xd8, 0xff, 0x00].concat(pad(40))), b64([0xff, 0xd8, 0xff, 0xff].concat(pad(40))), b64([0xff, 0xd8, 0xff])]);
  t.check(x.at.length === 0, "attack: a file that starts like a JPG but has no real first block is not attached", x.at);
  x = fb(fresh(), [b64(SIG.concat(pad(40))), b64([0xff, 0xd8, 0xff, 0xe0].concat(pad(40))), b64([0xff, 0xd8, 0xff, 0xdb].concat(pad(40)))]);
  t.check(x.at.length === 3 && x.at[0].name === "screenshot-1.png" && x.at[0].type === "image/png" && x.at[1].name === "screenshot-2.jpg" && x.at[2].type === "image/jpeg", "honest: a PNG and JPGs (JFIF or a plain first table) are attached with fixed names", x.at);
  x = fb(fresh(), [b64([0xff, 0xd8, 0xff, 0xe1].concat(pad(40)))]);
  t.check(x.at.length === 1, "honest: a camera JPG (Exif) is attached");
  /* the largest picture the page sends: 2,200,000 characters of data URI, which is about 1.65 MB */
  const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), maxChars = Number((/FB_MAX_CHARS=(\d+)/.exec(page) || [])[1]);
  const maxBytes = Math.floor((maxChars - "data:image/png;base64,".length) * 3 / 4);
  const g = fresh(), big = "data:image/png;base64," + Buffer.concat([Buffer.from(SIG), Buffer.alloc(maxBytes - 8, 1)]).toString("base64");
  x = fb(g, [big, big, big]);
  t.check(maxChars > 0 && g.exp.MAX_FILE_BYTES >= maxBytes && x.at.length === 3 && x.at[0].size === maxBytes, "honest: three pictures of the largest size the page sends are all attached", { maxChars, maxBytes, limit: g.exp.MAX_FILE_BYTES, n: x.at.length });
  x = fb(fresh(), [Buffer.concat([Buffer.from(SIG), Buffer.alloc(g.exp.MAX_FILE_BYTES, 1)]).toString("base64")]);
  t.check(x.r.ok === true && x.at.length === 0, "a picture over the size limit is left out and the message still goes");
}

t.done();
