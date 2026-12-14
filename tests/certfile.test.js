/* The certificate as a PDF file: the Download button, the copy emailed to the signed-in supervisor when a
   certificate is issued, the Email button, and the script's cert-mail action. Real script code with mocked
   Google services (nothing is sent anywhere); made-up names only. */
"use strict";
const { suite, serveApp } = require("./helpers");
const { load } = require("./gas-harness");
const C = require("./cert-common");
const t = suite("Certificate as a PDF: download and email");
const A = C.EMAIL, B = C.OTHER, OUT = "cara@example.com";
/* a small but real PDF shape: header, some body, trailer */
const pdfOf = n => Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(n || 400, 0x20), Buffer.from("\n%%EOF\n")]).toString("base64");
/* the offsets in the cross-reference table must point at the objects */
function pdfSound(buf) {
  const s = buf.toString("latin1"), m = /startxref\n(\d+)\n%%EOF\n$/.exec(s);
  if (!s.startsWith("%PDF-1.4\n") || !m || s.substr(+m[1], 5) !== "xref\n") return false;
  const rows = s.slice(+m[1]).split("\n").filter(l => /^\d{10} 00000 n $/.test(l));
  return rows.length === 6 && rows.every((r, i) => s.substr(parseInt(r, 10), 8) === (i + 1) + " 0 obj\n") && /\/Filter \/DCTDecode/.test(s) && s.includes("\xff\xd8\xff");
}
const certMails = g => g.sent.filter(m => /^Gurukul certificate: /.test(m.subject));
const note = p => p.evaluate(() => { const n = document.querySelector(".certpane:not([hidden]) .cnote"); return n.hidden ? "" : n.textContent; });
const waitNote = async (p, re) => { for (let i = 0; i < 60; i++) { if (re.test(await note(p))) return true; await p.waitForTimeout(100); } return false; };

(async () => {
  /* ── the script ── */
  {
    const g = load(); g.setList(A + "," + B); const tok = g.loginSelf(A).token;
    const ok = g.post({ action: "cert-mail", token: tok, k: "rcm", name: "Asha Rao", title: "Certificate of Training, RCM Basics", file: "Gurukul certificate - Asha Rao - GK-R-AB12CD.pdf", pdf: pdfOf(), email: OUT, to: OUT, cc: OUT });
    const m = certMails(g);
    t.check(ok.ok === true && ok.to === A && m.length === 1 && m[0].to === A && !m[0].cc && !m[0].bcc, "cert-mail sends one email, to the signed-in email ID only, whatever other address the request names", { ok, to: m[0] && m[0].to });
    t.check(m[0].attachments.length === 1 && m[0].attachments[0].type === "application/pdf" && m[0].attachments[0].name === "Gurukul certificate - Asha Rao - GK-R-AB12CD.pdf" && /Asha Rao/.test(m[0].body), "the email carries the PDF under its file name and names the trainee", m[0].attachments);
    t.check(m[0].subject === "Gurukul certificate: Asha Rao - Certificate of Training, RCM Basics", "the subject names the trainee and the certificate", m[0].subject);
    const n0 = g.sent.length;
    for (const [label, body, err] of [["no token", { k: "rcm", pdf: pdfOf() }, "no-access"], ["a made-up token", { token: "abc.def", k: "rcm", pdf: pdfOf() }, "no-access"],
      ["an unknown certificate key", { token: tok, k: "rcm; x", pdf: pdfOf() }, "bad-key"], ["no file", { token: tok, k: "rcm" }, "bad-file"], ["a file that is not base64", { token: tok, k: "rcm", pdf: "%%%not base64%%%" }, "bad-file"],
      ["a file that is not a PDF", { token: tok, k: "rcm", pdf: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(500, 1)]).toString("base64") }, "bad-file"],
      ["a web page named .pdf", { token: tok, k: "rcm", file: "x.pdf", pdf: Buffer.from("<html><script>alert(1)</script>" + " ".repeat(400)).toString("base64") }, "bad-file"],
      ["a tiny file", { token: tok, k: "rcm", pdf: Buffer.from("%PDF-1.4").toString("base64") }, "bad-file"], ["a file over 3 MB", { token: tok, k: "rcm", pdf: pdfOf(3 * 1024 * 1024 + 10) }, "bad-file"], ["a list instead of a file", { token: tok, k: "rcm", pdf: [1, 2] }, "bad-file"]]) {
      const r = g.post(Object.assign({ action: "cert-mail" }, body));
      t.check(r.ok === false && r.error === err, "cert-mail with " + label + " is refused (" + err + ")", r);
    }
    t.check(g.sent.length === n0, "no refused request sends an email", g.sent.length - n0);
    const inj = g.post({ action: "cert-mail", token: tok, k: "proc:abw", name: "Asha\r\nBcc: x@example.com", title: "T\nCc: y@example.com", file: "../../a<b>\r\n.exe.pdf", pdf: pdfOf() }), mi = certMails(g).pop();
    t.check(inj.ok && !/[\r\n]/.test(mi.subject) && mi.to === A && !/[\\/<>\r\n]/.test(mi.attachments[0].name) && /\.pdf$/.test(mi.attachments[0].name), "line breaks and path characters in the name, title or file name never reach the subject, the recipients or the attachment name", { subject: mi.subject, file: mi.attachments[0].name });
    /* limits */
    const h = load(); h.setList(A + "," + B); const ta = h.loginSelf(A).token, tb = h.loginSelf(B).token; let last;
    for (let i = 0; i < 30; i++) last = h.post({ action: "cert-mail", token: ta, k: "rcm", name: "N" + i, pdf: pdfOf() });
    const over = h.post({ action: "cert-mail", token: ta, k: "rcm", name: "N", pdf: pdfOf() }), other = h.post({ action: "cert-mail", token: tb, k: "rcm", name: "N", pdf: pdfOf() });
    t.check(last.ok === true && over.error === "limit" && other.ok === true && certMails(h).length === 31, "30 certificate emails an hour go to one email ID; the 31st is refused, and another person is not held back", { over, other, sent: certMails(h).length });
    h.clock.now += 3601 * 1000;
    t.check(h.post({ action: "cert-mail", token: ta, k: "rcm", name: "N", pdf: pdfOf() }).ok === true, "an hour later the same person can be sent certificates again");
    const f = load({ mailFails: true }); f.setList(A); const g2 = load(); g2.setList(A);
    const tf = f.run("token_")(A, f.clock.now + 3600000, "sup"), bad = f.post({ action: "cert-mail", token: tf, k: "rcm", name: "N", pdf: pdfOf() });
    t.check(bad.ok === false && ![...f.cacheMap.keys()].some(k => /^certmail/.test(k)), "if the mail cannot be sent the reply says so and the attempt is not counted", { bad, keys: [...f.cacheMap.keys()] });
    t.check(f.sent.length === 0, "and nothing was sent");
    /* the day's mail allowance: certificates stop while 30 or fewer emails are left, OTP mail does not */
    const q = load(); q.setList(A + "," + B); const tq = q.loginSelf(A).token; q.quota.left = 30;
    const low = q.post({ action: "cert-mail", token: tq, k: "rcm", name: "N", pdf: pdfOf() }), n1 = q.sent.length, otp = q.post({ action: "otp-send", email: B });
    q.quota.left = 31; const fine = q.post({ action: "cert-mail", token: tq, k: "rcm", name: "N", pdf: pdfOf() });
    t.check(low.ok === false && low.error === "quota" && n1 === 1 && otp.ok === true && fine.ok === true, "with 30 or fewer of the day's emails left a certificate is not emailed (quota), an OTP still is; with 31 left the certificate goes", { low, otp, fine });
    const uni = load(); uni.setList(A); const tu = uni.loginSelf(A).token;
    uni.post({ action: "cert-mail", token: tu, k: "rcm", name: "José", file: "Gurukul certificate - José Álvarez आशा राव - GK-R-AB12CD.pdf", pdf: pdfOf() });
    t.check(certMails(uni)[0].attachments[0].name === "Gurukul certificate - José Álvarez आशा राव - GK-R-AB12CD.pdf", "a file name with accented or non-Latin letters keeps them", certMails(uni)[0].attachments[0].name);
    const gone = load(); gone.setList(A); const tg = gone.loginSelf(A).token; gone.setList(B);
    t.check(gone.post({ action: "cert-mail", token: tg, k: "rcm", name: "N", pdf: pdfOf() }).error === "no-access", "a person removed from the approved list is no longer sent certificates");
  }

  /* ── the page ── */
  {
    const a = await C.openCert({ email: A, context: { acceptDownloads: true } }); const p = a.page;
    await C.showCert(p, "rcm");
    const btn = () => p.evaluate(() => ["cprint", "cdown", "cmail"].map(c => document.querySelector(".certpane:not([hidden]) ." + c).hidden));
    t.check((await btn()).every(Boolean), "before the assessment is cleared there is no Print, Download or Email button", await btn());
    await C.takeTest(p, "Asha Rao", 0);
    await p.waitForTimeout(600);
    t.check(!a.calls.some(c => c.action === "cert-mail") && (await btn()).every(Boolean), "a failed attempt emails nothing and shows no certificate buttons");
    await p.click(".certpane:not([hidden]) .dqclose"); await C.takeTest(p, "Asha Rao", "all");
    t.check(await waitNote(p, /^Certificate emailed to asha@example\.com at \d\d:\d\d\.$/), "when the certificate is issued, the page says it was emailed to the signed-in email ID", await note(p));
    const calls = a.calls.filter(c => c.action === "cert-mail"), m = certMails(a.g);
    t.check(calls.length === 1 && m.length === 1 && m[0].to === A && calls[0].k === "rcm" && calls[0].name === "Asha Rao" && !("email" in calls[0]) && !("to" in calls[0]), "one cert-mail call is made, with no address in it, and one email goes to the signed-in supervisor", calls.map(c => Object.assign({}, c, { pdf: "…", token: "…" })));
    const sentPdf = Buffer.from(calls[0].pdf, "base64");
    t.check(pdfSound(sentPdf) && sentPdf.length > 20000 && sentPdf.length < 1500000, "the emailed file is a sound one-page PDF of a sensible size", sentPdf.length);
    t.check(/^Gurukul certificate - Asha Rao - GK-R-[A-Z0-9]{6}\.pdf$/.test(m[0].attachments[0].name) && m[0].attachments[0].size === sentPdf.length, "the attachment is named after the trainee and the certificate number", m[0].attachments);
    t.check((await btn()).every(x => !x), "after clearing, the Print, Download and Email buttons are shown", await btn());
    /* Download */
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(".certpane:not([hidden]) .cdown")]);
    const file = await dl.path(), bytes = require("fs").readFileSync(file);
    t.check(/^Gurukul certificate - Asha Rao - GK-R-[A-Z0-9]{6}\.pdf$/.test(dl.suggestedFilename()) && pdfSound(bytes), "Download certificate saves a sound PDF named after the trainee and the certificate number", { name: dl.suggestedFilename(), size: bytes.length });
    t.check(a.calls.filter(c => c.action === "cert-mail").length === 1, "downloading sends nothing to the script");
    /* clearing again with the same score issues nothing new, so nothing is emailed */
    await p.click(".certpane:not([hidden]) .dqclose"); await C.takeTest(p, "Asha Rao", "all"); await p.waitForTimeout(800);
    t.check(a.calls.filter(c => c.action === "cert-mail").length === 1, "clearing again with the same score emails nothing more");
    /* the Email button sends it again; a double click sends once */
    await p.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .cmail"); b.click(); b.click(); });
    for (let i = 0; i < 80 && a.calls.filter(c => c.action === "cert-mail").length < 2; i++) await p.waitForTimeout(100);
    await p.waitForTimeout(700);
    t.check(a.calls.filter(c => c.action === "cert-mail").length === 2 && certMails(a.g).length === 2, "Email certificate sends it once more, and a double click sends one email", a.calls.filter(c => c.action === "cert-mail").length);
    /* what the PDF picture holds: the same words as the printout */
    const words = await p.evaluate(async () => { const pane = document.querySelector(".certpane:not([hidden])"), s = certSpec(CERT_BY[pane.dataset.k], pane), seen = []; const orig = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x) { seen.push(x); return orig.apply(this, arguments); }; const cv = await certCanvas(s); CanvasRenderingContext2D.prototype.fillText = orig; return { text: seen.join(""), w: cv.width, h: cv.height }; });
    t.check(words.w === 1754 && words.h === 1240 && /Certificate of Training/.test(words.text) && /Asha Rao/.test(words.text) && /100%/.test(words.text) && /Certificate no\. GK-R-/.test(words.text) && /Trainer/.test(words.text) && /Manager/.test(words.text) && /Date/.test(words.text) && /Valid with the trainer/.test(words.text), "the PDF picture is A4 landscape and holds the title, name, score, number, the three lines and the footer", words);
    const fn = await p.evaluate(() => [certFileName({ name: "José Álvarez आशा राव", id: "GK-R-AB12CD" }), certFileName({ name: "a/b\\c:<d>\"e\u202e 😀", id: "X" })]);
    t.check(fn[0] === "Gurukul certificate - José Álvarez आशा राव - GK-R-AB12CD.pdf" && !/[\/\\:<>"\u202e]|😀/.test(fn[1]), "the file name keeps letters of every script and drops path characters, quotes, emoji and hidden direction marks", fn);
    /* a line never starts with the comma that follows a bold word */
    const wrap = await p.evaluate(async () => { const of = CanvasRenderingContext2D.prototype.fillText; let bad = 0, lines = 0;
      for (let n = 0; n < 40; n++) { const rows = {}; CanvasRenderingContext2D.prototype.fillText = function (x, X, Y) { (rows[Math.round(Y)] = rows[Math.round(Y)] || []).push([X, x]); return of.apply(this, arguments); };
        await certCanvas({ kind: "K", area: "A", name: "N", body: "<p>" + "w".repeat(n) + " has completed the process with an overall QA score of this very long line that runs on <b>95.0%</b>, meeting the standard of at least 5 claims at 95% or more, after clearing <b>it</b>.</p>", idline: "I", signs: ["S"], foot: "F", id: "X" });
        Object.values(rows).forEach(r => { r.sort((a, b) => a[0] - b[0]); lines++; if (/^[,.]/.test(r[0][1])) bad++; }); }
      CanvasRenderingContext2D.prototype.fillText = of; return { bad, lines }; });
    t.check(wrap.bad === 0 && wrap.lines > 300, "in the PDF picture no line starts with the comma or full stop that follows a bold word, at any wrap position", wrap);
    await p.evaluate(() => certLockNow());
    t.check(await p.evaluate(() => [...document.querySelectorAll("#certPanes .cnote")].every(n => n.hidden && !n.textContent)), "Lock now clears the 'emailed to' note");
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── the email service fails, or the sign-in has no token ── */
  {
    let mode = "down";
    const a = await C.openCert({ email: A, over: b => b.action === "cert-mail" ? (mode === "down" ? "abort" : mode === "limit" ? { ok: false, error: "limit" } : mode === "gone" ? { ok: false, error: "no-access" } : mode === "quota" ? { ok: false, error: "quota" } : mode === "slow" ? new Promise(r => setTimeout(() => r(undefined), 1500)) : undefined) : undefined }); const p = a.page;
    await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", "all");
    t.check(await waitNote(p, /Could not reach the email service/) && !!(await p.evaluate(() => certLoad().train.rcm)), "when the email service cannot be reached the certificate is still issued, and the page says it was not emailed", await note(p));
    mode = "limit"; await p.click(".certpane:not([hidden]) .cmail");
    t.check(await waitNote(p, /Too many certificates were emailed/), "a refusal for too many emails is explained", await note(p));
    mode = "gone"; await p.click(".certpane:not([hidden]) .cmail");
    t.check(await waitNote(p, /sign-in has ended/), "a refusal because the sign-in ended is explained", await note(p));
    mode = "quota"; await p.click(".certpane:not([hidden]) .cmail");
    t.check(await waitNote(p, /email limit is nearly used up/), "a refusal because the day's emails are nearly used up is explained", await note(p));
    mode = "ok"; await p.click(".certpane:not([hidden]) .cmail");
    t.check(await waitNote(p, /^Certificate emailed to/) && certMails(a.g).length === 1, "Email certificate works once the service is back", await note(p));
    t.check(!(await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .cmail").disabled)), "the Email button is usable again after each try");
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem("gk_cert_access")); x.token = ""; localStorage.setItem("gk_cert_access", JSON.stringify(x)); });
    const before = a.calls.filter(c => c.action === "cert-mail").length;
    await C.showCert(p, "denials"); await C.takeTest(p, "Asha Rao", "all"); await p.waitForTimeout(700);
    t.check(a.calls.filter(c => c.action === "cert-mail").length === before && /sign-in has ended, so the certificate was not emailed/.test(await note(p)), "with a sign-in that has no token, issuing a certificate makes no email call and says it was not emailed", await note(p));
    await p.click(".certpane:not([hidden]) .cmail"); await p.waitForTimeout(200);
    t.check(/sign-in has ended/.test(await note(p)) && a.calls.filter(c => c.action === "cert-mail").length === before, "the Email button then asks the person to verify again, and makes no call", await note(p));
    /* Lock now while an email is on its way: its note does not come back for the next person */
    const acc = C.accessFor(a.g, B);
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    mode = "slow"; await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cmail"); await p.waitForTimeout(500);
    await p.evaluate(() => certLockNow()); await p.waitForTimeout(2200);
    t.check(await p.evaluate(() => [...document.querySelectorAll("#certPanes .cnote")].every(n => n.hidden && !n.textContent)), "an email still on its way when Lock now is pressed leaves no note behind for the next person");
    /* another supervisor signs in while the first one's email is still on its way: they are not held up by it */
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    mode = "slow"; await C.showCert(p, "rcm"); const m0 = a.calls.filter(c => c.action === "cert-mail").length;
    await p.click(".certpane:not([hidden]) .cmail"); await p.waitForTimeout(300);
    await p.evaluate(() => certLockNow());
    a.g.clock.now += 61000;   // past the one-minute wait between two OTPs for the same email ID
    const accA = C.accessFor(a.g, A);
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); certRefresh(); }, accA);
    await C.showCert(p, "rcm");
    const usable = await p.evaluate(() => !document.querySelector(".certpane:not([hidden]) .cmail").disabled);
    mode = "ok"; await p.click(".certpane:not([hidden]) .cmail");
    const noted = await waitNote(p, /^Certificate emailed to asha@example\.com/);
    await p.waitForTimeout(1600);
    const after = a.calls.filter(c => c.action === "cert-mail").slice(m0);
    t.check(usable && noted && after.length === 2 && after[0].token === acc.token && after[1].token === accA.token && /^Certificate emailed to asha@example\.com/.test(await note(p)) && !(await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .cmail").disabled)),
      "a supervisor who signs in while the previous supervisor's email is still on its way can email at once, and keeps their own note when the old send ends", { usable, noted, calls: after.length, note: await note(p) });
    /* the keyboard focus comes back to the Email button after a send */
    await p.focus(".certpane:not([hidden]) .cmail"); await p.keyboard.press("Enter");
    await waitNote(p, /^Certificate emailed to/); await p.waitForTimeout(300);
    t.check(await p.evaluate(() => document.activeElement === document.querySelector(".certpane:not([hidden]) .cmail")), "after Email certificate is pressed with the keyboard, the focus is back on the button when the send ends", await p.evaluate(() => document.activeElement.className || document.activeElement.tagName));
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    /* a certificate issued while an earlier send is still under way is sent right after it */
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); const c = certLoad(); c.train.final = { name: "Asha Rao", date: "20 November 2026", score: 32, n: 40, pct: 80, id: "GK-F-OLD001" }; certSave(c); certLockRefresh(); certRefresh(); }, acc);
    await C.showCert(p, "final"); const n0 = a.calls.filter(c => c.action === "cert-mail").length;
    await p.click(".certpane:not([hidden]) .cmail"); await p.waitForTimeout(300);
    await C.takeTest(p, "Asha Rao", "all");
    for (let i = 0; i < 80 && a.calls.filter(c => c.action === "cert-mail").length < n0 + 2; i++) await p.waitForTimeout(100);
    await waitNote(p, /^Certificate emailed to/);
    const two = a.calls.filter(c => c.action === "cert-mail").slice(n0), newId = await p.evaluate(() => certLoad().train.final.id);
    t.check(two.length === 2 && two[0].file.includes("GK-F-OLD001") && two[1].file.includes(newId) && newId !== "GK-F-OLD001", "a certificate issued while an earlier email is still on its way is emailed right after it, with the new certificate number", two.map(c => c.file));
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── the QA certificate has the same two buttons ── */
  {
    const a = await C.openCert({ email: A, context: { acceptDownloads: true } }); const p = a.page;
    const pid = await p.evaluate(() => { const id = sopClients()[0].id, c = certLoad(); c.train["proc:" + id] = { name: "Asha Rao", date: "20 November 2026", score: 18, n: 20, pct: 90, id: "GK-P-TEST01" }; c.qa[id] = { rows: [1, 2, 3, 4, 5].map(i => ({ ref: "CLM-" + i, date: "2026-11-2" + i, score: 98 })), reviewer: "Reviewer A" }; certSave(c); certRefresh(); return id; });
    await C.showCert(p, "qa", pid);
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(".certpane:not([hidden]) .cdown")]);
    t.check(/^Gurukul certificate - Asha Rao - GK-[A-Z0-9-]+\.pdf$/.test(dl.suggestedFilename()) && pdfSound(require("fs").readFileSync(await dl.path())), "the QA certificate can be downloaded as a sound PDF", dl.suggestedFilename());
    await p.click(".certpane:not([hidden]) .cmail");
    t.check(await waitNote(p, /^Certificate emailed to asha@example\.com/) && /Certificate of Quality/.test((certMails(a.g)[0] || {}).subject || ""), "the QA certificate can be emailed to the signed-in email ID", (certMails(a.g)[0] || {}).subject);
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── as a website the PDF carries the logo picture; from a file it carries the name in words ── */
  {
    const web = await serveApp();
    const probe = async url => { const a = await C.openCert({ email: A, url, context: { serviceWorkers: "block" } }); const r = await a.page.evaluate(async () => { const img = await certImg("purview-logo.png"), seen = []; const of = CanvasRenderingContext2D.prototype.fillText, od = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.fillText = function (x) { seen.push(x); return of.apply(this, arguments); }; let big = 0; CanvasRenderingContext2D.prototype.drawImage = function (i) { if (this.canvas.width > 100 && i.naturalWidth === 415) big++; return od.apply(this, arguments); };
      const cv = await certCanvas({ kind: "Certificate of Training", area: "RCM Basics", name: "Asha Rao", body: "<p>has cleared the <b>test</b>.</p>", idline: "Certificate no. X", signs: [{ l: "Trainer", v: "" }, { l: "Date", v: "1 December 2026" }], foot: "Foot", id: "X" });
      CanvasRenderingContext2D.prototype.fillText = of; CanvasRenderingContext2D.prototype.drawImage = od; let exported = false; try { exported = cv.toDataURL("image/jpeg").length > 1000; } catch (e) {} return { loaded: !!img, usable: !!certUsable(img), logoDrawn: big, words: /PURVIEW Healthcare/.test(seen.join("|")), exported }; }); const errors = a.errors; await a.browser.close(); return Object.assign(r, { errors }); };
    const site = await probe(web.url), fileMode = await probe(undefined);
    t.check(site.usable && site.logoDrawn === 1 && !site.words && site.exported && !site.errors.length, "opened as a website, the PDF picture carries the logo and can be exported", site);
    t.check(fileMode.exported && fileMode.logoDrawn === 0 && fileMode.words && !fileMode.errors.length, "opened from a file, where the browser will not export the logo, the PDF is still made, with the name in words", fileMode);
    await web.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  crashed: " + (e && e.stack || e)); process.exit(1); });
