/* Feedback in Chromium against the real Apps Script code (mocked Google services): open the form,
   empty and long messages, screenshots (PNG ok, other files refused, more than 3), send, double
   click, script down and the mail-app fallback. Pictures are made here from plain colours. */
"use strict";
const zlib = require("zlib");
const { suite } = require("./helpers");
const C = require("./cert-common");
const t = suite("Feedback");

function crc32(buf) { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function makePng(w, h) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 200)]); const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const shot = (name, w, h) => ({ name, mimeType: "image/png", buffer: makePng(w || 60, h || 40) });

(async () => {
  let down = false, busy = false;
  const a = await C.openCert({ signedIn: false, over: async b => { if (b.action || !b.message) return undefined; if (down) return "abort"; if (busy) return { ok: false, error: "busy" }; return undefined; } });
  const p = a.page;
  const calls = () => a.calls.filter(c => !c.action);
  const toast = () => p.textContent("#toast");
  t.check(await p.isVisible("#fbOpen"), "open: the Feedback button is on the page");
  await p.evaluate(() => showPanel("certPanel")); await p.click("#fbOpen");
  t.check(await p.isVisible("#fbForm") && /Certification — locked/.test(await p.inputValue("#fbCtx")), "open: the form opens and says where the person was (Certification, locked)", await p.inputValue("#fbCtx"));
  t.check(await p.isVisible("#fbSend") && !(await p.isVisible("#fbMail")) && await p.isVisible("#fbShots"), "open: with the script set, Send feedback and screenshots are offered and Open in email is not");
  t.check(/shreya\.k@purview-healthcare\.com, sweety\.t@purviewservices\.com/.test(await p.textContent("#fbTo")), "open: shows who it goes to");
  /* the tick box: Send feedback, Open in email and Copy instead stay off until it is ticked */
  const TICK = "I have not included patient details (names, dates of birth, member IDs, claim numbers) in the text or the screenshot.";
  const offs = q => q.evaluate(() => ["fbSend", "fbMail", "fbCopy"].map(i => document.getElementById(i).disabled).join());
  t.check(await p.isVisible("#fbPhiRow") && (await p.textContent("#fbPhiRow")).trim() === TICK && !(await p.isChecked("#fbPhi")), "tick box: the form shows the sentence, not ticked", await p.textContent("#fbPhiRow"));
  await p.fill("#fbMsg", "A real message");
  t.check(await offs(p) === "true,true,true", "tick box: Send feedback, Open in email and Copy instead are off until the box is ticked", await offs(p));
  t.check(await p.evaluate(async () => { await fbSendDirect(); return document.getElementById("toast").textContent; }).then(x => /Tick the box to confirm there are no patient details/.test(x)) && calls().length === 0, "tick box: a send started without the tick is refused with a message, and nothing goes out");
  await p.check("#fbPhi");
  t.check(await offs(p) === "false,false,false", "tick box: ticking turns the buttons on");
  await p.uncheck("#fbPhi");
  t.check(await offs(p) === "true,true,true", "tick box: unticking turns them off again");
  await p.fill("#fbMsg", "");
  await p.check("#fbPhi"); await p.click("#fbSend");
  t.check(/Write a line/.test(await toast()) && calls().length === 0, "empty: an empty message is not sent");
  await p.fill("#fbMsg", "  ab  "); await p.check("#fbPhi"); await p.click("#fbSend");
  t.check(calls().length === 0, "empty: a 2 letter message is not sent");
  await p.fill("#fbMsg", "A real message"); await p.fill("#fbEmail", "not an email"); await p.check("#fbPhi"); await p.click("#fbSend");
  t.check(/Check the email address/.test(await toast()) && calls().length === 0, "email: a bad reply email is refused on the page");
  await p.fill("#fbEmail", "a@b.com, c@d.com"); await p.check("#fbPhi"); await p.click("#fbSend");
  t.check(calls().length === 0, "email: two addresses in the email box are refused");
  await p.fill("#fbEmail", "");

  /* screenshots */
  await p.setInputFiles("#fbFile", [shot("one.png")]); await p.waitForTimeout(300);
  t.check(await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 1 && await p.isVisible("#fbPhiRow") && !(await p.isChecked("#fbPhi")) && await offs(p) === "true,true,true", "screenshots: a PNG is added, and a new screenshot unticks the box and turns Send off again", await offs(p));
  t.check(calls().length === 0, "screenshots: nothing is sent until the box is ticked again");
  t.check(await p.evaluate(() => ["fbSend", "fbMail", "fbCopy"].every(i => document.getElementById(i).getAttribute("aria-describedby") === "fbPhiRow")), "tick box: Send, Open in email and Copy point to the tick box sentence, so a screen reader says why they are off");
  await p.check("#fbPhi"); await p.setInputFiles("#fbFile", [shot("two.png")]); await p.waitForTimeout(300);
  t.check(!(await p.isChecked("#fbPhi")) && await p.textContent("#toast") === "Screenshot added. Tick the box again" && await offs(p) === "true,true,true", "tick box: a screenshot added after the tick unticks the box and says so", await p.textContent("#toast"));
  await p.click("#fbThumbs .fbthumb:last-child button"); await p.waitForTimeout(100);
  await p.setInputFiles("#fbFile", [{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }]); await p.waitForTimeout(200);
  t.check(/Only images/.test(await toast()) && await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 1, "screenshots: a text file is refused");
  await p.setInputFiles("#fbFile", [{ name: "doc.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }]); await p.waitForTimeout(200);
  t.check(/Only images/.test(await toast()), "screenshots: a PDF is refused");
  await p.setInputFiles("#fbFile", [{ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("this is not a picture") }]); await p.waitForTimeout(300);
  t.check(/could not be read/.test(await toast()) && await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 1, "screenshots: a text file renamed .png is refused as unreadable");
  await p.setInputFiles("#fbFile", [{ name: "pic.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>1</script></svg>') }]); await p.waitForTimeout(300);
  t.check(await p.evaluate(() => FB_FILES.every(f => /^image\/(png|jpeg)$/.test(f.type) && f.data.indexOf("<svg") < 0)), "screenshots: an SVG is refused or redrawn as a plain PNG/JPG, never sent as SVG");
  await p.evaluate(() => { FB_FILES = FB_FILES.slice(0, 1); fbDrawThumbs(); });   // keep only the first, one.png
  await p.setInputFiles("#fbFile", [shot("two.png"), shot("three.png", 3000, 1500), shot("four.png")]); await p.waitForTimeout(900);
  t.check(await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 3 && /Up to 3/.test(await toast()), "screenshots: the 4th is refused with a message (3 kept)", await toast());
  const sizes = await p.$$eval("#fbThumbs .fbthumb span", e => e.map(x => x.textContent));
  t.check(/2000×1000/.test(sizes[2]), "screenshots: a 3000 by 1500 picture is shrunk to 2000 by 1000", sizes);
  await p.click('#fbThumbs button[data-i="0"]');
  t.check(await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 2, "screenshots: the x removes one");
  await p.setInputFiles("#fbFile", [shot("again.png")]); await p.waitForTimeout(300);
  await p.check("#fbPhi");

  /* script down, then back */
  down = true; await p.fill("#fbName", "Asha <i>Rao</i>"); await p.fill("#fbEmail", "asha@example.com");
  await p.check("#fbPhi"); await p.click("#fbSend"); await p.waitForTimeout(400);
  t.check(/Not sent/.test(await p.textContent("#fbErr")) && await p.isVisible("#fbMail") && await p.isVisible("#fbCopy"), "script down: says Not sent and offers Open in email and Copy instead");
  t.check(await p.inputValue("#fbMsg") === "A real message" && await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 3, "script down: the message and the screenshots are kept");
  const mailto = await p.evaluate(() => fbMailto());
  t.check(/^mailto:shreya\.k@purview-healthcare\.com,sweety\.t@purviewservices\.com\?subject=/.test(mailto) && /A%20real%20message/.test(mailto) && /asha%40example\.com|asha@example\.com/.test(decodeURIComponent(mailto)), "script down: the mail-app fallback has both recipients, the message and the sender");
  t.check(await p.isEnabled("#fbSend") && /Send feedback/.test(await p.textContent("#fbSend")), "script down: Send feedback is usable again");
  busy = true; down = false; await p.check("#fbPhi"); await p.click("#fbSend"); await p.waitForTimeout(400);
  t.check(/Too many messages/.test(await p.textContent("#fbErr")), "script busy: says too many messages, try shortly");
  busy = false;
  await p.check("#fbPhi"); await p.dblclick("#fbSend"); await p.waitForTimeout(900);
  t.check(calls().length === 3 && a.g.sent.length === 1, "send: a double click sends only one message (3 calls in all: down, busy, then one good send)", calls().length + " calls, " + a.g.sent.length + " mails");
  const last = calls()[calls().length - 1];
  t.check(last.message === "A real message" && last.website === "" && last.name === "Asha <i>Rao</i>" && last.email === "asha@example.com" && last.type === "Content correction", "send: the payload has message, name, email, type, and an empty trap field");
  t.check(last.attachments.length === 3 && last.attachments.every(f => Buffer.from(f.data, "base64").slice(0, 4).toString("hex") === "89504e47" && f.data.indexOf("data:") < 0), "send: three attachments, each a real PNG, with no data: prefix");
  t.check(last.attachments.map(f => f.name).join() === "screenshot-1.png,screenshot-2.png,screenshot-3.png", "send: screenshots go as screenshot-1.png, screenshot-2.png and so on, never under their own file names", last.attachments.map(f => f.name));
  const mail = a.g.sent[a.g.sent.length - 1];
  t.check(a.g.sent.length === 1 && mail.to === a.g.exp.FEEDBACK_TO.join(",") && mail.replyTo === "asha@example.com" && mail.attachments.length === 3, "send: one mail to the two maintainers only, reply-to the sender, 3 screenshots", mail && { to: mail.to, r: mail.replyTo });
  t.check(mail.attachments.every(x => /^[\w .-]+\.png$/.test(x.name)), "send: attachment names are clean", mail.attachments.map(x => x.name));
  t.check(await p.isVisible("#fbDone") && /went by email to .* and .*, with 3 screenshots/.test(await p.textContent("#fbDoneTo")), "send: the page confirms with the recipients and 3 screenshots", await p.textContent("#fbDoneTo"));
  t.check(await p.inputValue("#fbMsg") === "" && await p.$$eval("#fbThumbs .fbthumb", e => e.length) === 0, "send: the message and screenshots are cleared after sending");
  t.check(await p.evaluate(() => localStorage.getItem("gk_name")) === "Asha <i>Rao</i>", "send: the name is remembered for next time");
  await p.click("#fbAgain");
  t.check(await p.isVisible("#fbForm"), "send: Send another message opens the form again");
  /* long message */
  await p.fill("#fbMsg", "long ".repeat(1200)); await p.check("#fbPhi"); await p.click("#fbSend"); await p.waitForTimeout(500);
  const sent2 = a.g.sent[a.g.sent.length - 1];
  t.check(a.g.sent.length === 2 && sent2.body.indexOf("long ".repeat(1200).trim()) < 0, "long: a 6000 character message is cut to 4000 by the script");
  // the box itself now stops at 4000 characters (fix 19), so nothing is dropped silently
  t.check(await p.getAttribute("#fbMsg", "maxlength") === "4000", "long: the message box stops at 4000 characters, the most the script keeps", "no maxlength on the box; the end of the message is dropped silently");
  t.check(await p.getAttribute("#fbEmail", "maxlength") === "120", "long: the email box stops at 120 characters, the longest reply-to address the script uses", await p.getAttribute("#fbEmail", "maxlength"));
  /* html in message */
  await p.click("#fbAgain"); await p.fill("#fbMsg", "<script>alert(1)</script> & <b>bold</b>"); await p.check("#fbPhi"); await p.click("#fbSend"); await p.waitForTimeout(400);
  const s3 = a.g.sent[a.g.sent.length - 1];
  t.check(s3.body.indexOf("<script>alert(1)</script> & <b>bold</b>") > 0 && !s3.htmlBody, "html: a message with tags goes as plain text only (no HTML mail body)");
  t.check(!(await p.evaluate(() => window.__xss)), "html: nothing runs on the page");
  /* escape and outside click */
  await p.keyboard.press("Escape");
  t.check(!(await p.isVisible("#fbWrap")), "close: Escape closes the form");
  await p.click("#fbOpen"); await p.mouse.click(5, 5);
  t.check(!(await p.isVisible("#fbWrap")), "close: a click outside the form closes it");
  await p.click("#fbOpen");
  t.check(await p.isVisible("#fbForm") && await p.inputValue("#fbMsg") === "" , "close: reopening starts with an empty message");
  await p.check("#fbPhi"); await p.keyboard.press("Escape"); await p.click("#fbOpen");
  t.check(!(await p.isChecked("#fbPhi")) && await offs(p) === "true,true,true", "tick box: closing the form unticks the box, so the next message needs a new tick");
  t.check(!a.errors.length, "feedback: no page errors", a.errors);
  await a.browser.close();

  /* the script itself refuses a flood even if the page is skipped */
  const b = await C.openCert({ signedIn: false });
  for (let i = 0; i < 21; i++) b.g.post({ message: "flood message " + i });
  await b.page.click("#fbOpen"); await b.page.fill("#fbMsg", "one more please"); await b.page.check("#fbPhi"); await b.page.click("#fbSend"); await b.page.waitForTimeout(400);
  t.check(/Too many messages/.test(await b.page.textContent("#fbErr")), "flood: after 20 messages in 10 minutes the page says too many messages, and offers the mail app");
  await b.browser.close();

  /* patient details: the page refuses them before anything leaves, and says so inside the dialog */
  let phiAnswer = false;
  const c = await C.openCert({ signedIn: false, over: async x => (phiAnswer && !x.action && x.message ? { ok: false, error: "phi" } : undefined) });
  const q = c.page, qcalls = () => c.calls.filter(x => !x.action);
  await q.click("#fbOpen");
  const warn = await q.evaluate(() => { const w = document.getElementById("fbWarn"), m = document.getElementById("fbMsg"); return { text: w.textContent, before: !!(w.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING), shown: !!w.offsetParent }; });
  t.check(warn.shown && warn.before && /Never type or paste patient names, dates of birth, member IDs, claim numbers or screenshots with patient details/.test(warn.text), "phi: a plain warning above the message box says never to type or paste patient details", warn);
  const PHI_MSG = "This looks like it may hold patient details (a date of birth, an ID or a record number). Remove them and send again. Write dates in words, for example 15 November 2026, and put spaces between codes.";
  const errShownInDialog = () => q.evaluate(() => { const e = document.getElementById("fbErr"); if (e.hidden || !e.offsetParent || !document.querySelector("#fbWrap .fbcard").contains(e)) return ""; const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(top) ? e.textContent : "covered"; });
  for (const m of ["Patient DOB 03/14/1962 shows wrong", "Member ID: W123456789 was denied", "SSN 123-45-6789", "MRN 445566 needs a fix", "the date 1962-03-14 on the claim", "claim 123456789", "Since 5/10/26 the quiz is slow"]) {
    await q.fill("#fbMsg", m); await q.check("#fbPhi"); await q.click("#fbSend"); await q.waitForTimeout(150);
    const shown = await errShownInDialog();
    t.check(shown === PHI_MSG && qcalls().length === 0, "phi: refused on the page with the message shown inside the dialog: " + m, shown);
  }
  t.check(await q.evaluate(() => document.activeElement && document.activeElement.id) === "fbMsg", "phi: focus goes back to the message box");
  const pr = await q.evaluate(() => ({ bad: ["Subscriber ID: ABCDE12345 is wrong", "member ID ending 4521"].filter(m => !fbLooksLikePhi(m)), good: ["The DOB is 2 days off in question 4", "Check member ID 3 ways"].filter(fbLooksLikePhi) }));
  t.check(!pr.bad.length && !pr.good.length, "phi: a labelled ID with letters, or after 'ending', is refused; a small number after a label is not", pr);
  const twin = (/const PHI_SHORT_DATE = (\/.*\/);/.exec(require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8")) || [])[1];
  t.check(await q.evaluate(re => !!re && fbPhi.toString().includes(re) && ["Modifiers 25/59/76", "Open 24/7/365", "Score was 36/40", "Due 10 November 2026"].every(m => !fbPhi(m)) && !fbLooksLikePhi("5/10/26"), twin), "phi: the page tests short dates in feedback with the same rule as the script, and lets modifier lists and scores through");
  t.check(/dates written in words/.test(await q.getAttribute("#fbMsg", "placeholder")), "phi: the message box asks for dates in words when quoting a content line");
  await q.evaluate(() => { location.hash = ""; }); const href0 = await q.evaluate(() => location.href);
  await q.check("#fbPhi"); await q.click("#fbCopy"); await q.waitForTimeout(150);
  t.check(await errShownInDialog() === PHI_MSG && await q.evaluate(() => location.href) === href0, "phi: Copy instead is refused too");
  await q.fill("#fbMsg", "A plain message"); await q.fill("#fbName", "Asha 123456789"); await q.check("#fbPhi"); await q.click("#fbSend"); await q.waitForTimeout(150);
  t.check(await errShownInDialog() === PHI_MSG && qcalls().length === 0, "phi: an ID typed into the name box is refused too");
  await q.fill("#fbName", "Asha Example");
  await q.fill("#fbMsg", "CPT 92015 and denial CO-16 from 10 November 2026, ZIP 90210"); await q.check("#fbPhi"); await q.click("#fbSend"); await q.waitForTimeout(500);
  t.check(qcalls().length === 1 && await q.isVisible("#fbDone") && c.g.sent.length === 1, "phi: normal feedback with a CPT code, a denial code, a written date and a ZIP code still sends", qcalls().length);
  await q.click("#fbAgain");
  t.check(await q.isHidden("#fbErr"), "phi: the warning clears for the next message");
  t.check(!(await q.isChecked("#fbPhi")) && await q.isDisabled("#fbSend"), "tick box: after a send the box is unticked, and Send another needs a new tick");
  phiAnswer = true; await q.fill("#fbMsg", "The script found something the page missed"); await q.check("#fbPhi"); await q.click("#fbSend"); await q.waitForTimeout(400);
  t.check(await errShownInDialog() === PHI_MSG && await q.inputValue("#fbMsg") !== "", "phi: if the script answers phi, the page shows the same message and keeps the text", await errShownInDialog());
  /* the mail app path and Copy obey the tick too (Open in email shows after a failed send) */
  await q.fill("#fbMsg", "A plain message for the mail app"); await q.uncheck("#fbPhi");
  const hrefM = await q.evaluate(() => location.href);
  const mm = await q.evaluate(() => { const m = document.getElementById("fbMail"), c = document.getElementById("fbCopy"); m.hidden = false; m.click(); c.click(); return { mail: m.disabled, copy: c.disabled, ready: fbReady(), href: location.href, toast: document.getElementById("toast").textContent }; });
  t.check(mm.mail && mm.copy && mm.ready === false && mm.href === hrefM && /Tick the box to confirm there are no patient details/.test(mm.toast), "tick box: Open in email and Copy instead do nothing without the tick", mm);
  t.check(!c.errors.length, "phi: no page errors", c.errors);
  await c.browser.close();
  t.done();
})().catch(e => { console.log("  FAIL  feedback test crashed  ->  " + e.stack); process.exitCode = 1; });
