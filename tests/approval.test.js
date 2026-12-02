/* Approval for one assessment: a team member types their name and their supervisor's email ID, the OTP goes to the
   supervisor and names the team member, and each OTP allows one assessment. Several team members can ask the same
   supervisor at the same time. Real script code with mocked Google services (nothing is sent); made-up names only. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const C = require("./cert-common");
const t = suite("Approval: one OTP from the supervisor for one assessment");
const SUP = C.EMAIL, SUP2 = C.OTHER, OUT = "cara@example.com";
const ROSTER = { [SUP]: { name: "Meera Nair", manager: "Dev Kapoor" }, [SUP2]: { name: "Bala Iyer", manager: "Meera Nair" } };
const codeFor = (g, name) => { const m = g.sent.filter(x => x.subject.indexOf("OTP for " + name + ":") >= 0).pop(); return m ? /: (\d{6})$/.exec(m.subject)[1] : ""; };

(async () => {
  /* ── the script ── */
  {
    const g = load(); g.setList(SUP + "," + SUP2);
    const a = g.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" }), b = g.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    const ma = g.sent[0], mb = g.sent[1];
    t.check(a.ok && b.ok && a.rid && b.rid && a.rid !== b.rid && g.sent.length === 2 && ma.to === SUP && mb.to === SUP, "two team members can ask the same supervisor at the same moment: two OTP emails, both to the supervisor, each with its own request", { a, b });
    t.check(/^Purview Gurukul OTP for Ravi Kumar: \d{6}$/.test(ma.subject) && /Ravi Kumar asks to take one assessment/.test(ma.body) && /for one assessment/.test(ma.body) && /<b>Ravi Kumar<\/b> asks/.test(ma.htmlBody), "the email to the supervisor names the team member and says the OTP is for one assessment", { subject: ma.subject });
    const ca = codeFor(g, "Ravi Kumar"), cb = codeFor(g, "Neha Shah");
    const cross = g.post({ action: "otp-verify", email: SUP, code: cb, rid: a.rid });
    t.check(cross.ok === false && cross.error === "wrong", "one person's OTP does not work for the other person's request", cross);
    const va = g.post({ action: "otp-verify", email: SUP, code: ca, rid: a.rid }), vb = g.post({ action: "otp-verify", email: SUP, code: cb, rid: b.rid });
    t.check(va.ok && vb.ok && va.trainee === "Ravi Kumar" && vb.trainee === "Neha Shah" && va.email === SUP && va.token && vb.token, "each OTP opens its own request, and the reply names the team member it was asked for", { va: va.trainee, vb: vb.trainee });
    t.check(g.post({ action: "otp-verify", email: SUP, code: ca, rid: a.rid }).error === "expired", "an OTP works once");
    /* the wait between requests is per person */
    const g2 = load(); g2.setList(SUP);
    const r1 = g2.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" }), r2 = g2.post({ action: "otp-send", email: SUP, name: "ravi  KUMAR" }), r3 = g2.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    t.check(r1.ok && r2.error === "wait" && r3.ok, "the same person asking again within a minute is told to wait (whatever the capitals or spaces); another person is not", { r1: r1.ok, r2, r3: r3.ok });
    /* 40 an hour to one supervisor */
    const g3 = load(); g3.setList(SUP); let last;
    for (let i = 0; i < 40; i++) { if (i && i % 25 === 0) g3.clock.now += 601000; last = g3.post({ action: "otp-send", email: SUP, name: "Trainee " + String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26)) }); }
    g3.clock.now += 601000;   // past the 10-minute limit for everyone together, still inside the hour
    const over = g3.post({ action: "otp-send", email: SUP, name: "Trainee Zz" });
    t.check(last.ok === true && over.error === "limit", "40 OTPs an hour can go to one supervisor; the 41st is refused", { last, over });
    /* a page that sends no request id uses the latest request */
    const g4 = load(); g4.setList(SUP);
    g4.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" }); g4.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    const legacyOld = g4.post({ action: "otp-verify", email: SUP, code: codeFor(g4, "Ravi Kumar") }), legacy = g4.post({ action: "otp-verify", email: SUP, code: codeFor(g4, "Neha Shah") });
    t.check(legacy.ok === true && legacy.trainee === "Neha Shah", "a page that sends no request id can still use the latest OTP", { legacyOld, legacy: legacy.trainee });
    /* a name with HTML, line breaks or odd characters */
    const g5 = load(); g5.setList(SUP);
    const bad = g5.post({ action: "otp-send", email: SUP, name: "<img src=x onerror=alert(1)>Asha\r\nBcc: x@example.com <b>Rao</b>" }), m5 = g5.sent[0];
    t.check(bad.ok && !/[\r\n<>]/.test(m5.subject) && !/<img|<b>Rao|onerror=alert\(1\)>/.test(m5.htmlBody) && !/Bcc: x@/.test(m5.body.split("\n")[0] + m5.subject) && m5.to === SUP && !m5.bcc && !m5.cc, "a name with HTML or line breaks reaches neither the subject, the recipients nor the email as code", { subject: m5.subject });
    const v5 = g5.post({ action: "otp-verify", email: SUP, code: /: (\d{6})$/.exec(m5.subject)[1], rid: bad.rid });
    t.check(v5.ok && !/[<>\r\n]/.test(v5.trainee), "the name the reply gives back is the cleaned one", v5.trainee);
    const g6 = load(); g6.setList(SUP);
    const uni = g6.post({ action: "otp-send", email: SUP, name: "  José   Álvarez  आशा  " });
    t.check(uni.ok && g6.sent[0].subject.indexOf("OTP for José Álvarez आशा:") > 0, "names in any script keep their letters", g6.sent[0].subject);
    /* the day's emails used up */
    const g7 = load({ quotaLeft: 0 }); g7.setList(SUP);
    const q = g7.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" });
    t.check(q.ok === false && q.error === "quota" && g7.sent.length === 0, "when the day's emails are used up, no OTP is sent and the reply says why", q);
    /* five wrong tries cancel that request only */
    const g8 = load(); g8.setList(SUP);
    const x = g8.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" }), y = g8.post({ action: "otp-send", email: SUP, name: "Neha Shah" }), cx = codeFor(g8, "Ravi Kumar"), wrong = cx === "000000" ? "000001" : "000000";
    let lw; for (let i = 0; i < 5; i++) lw = g8.post({ action: "otp-verify", email: SUP, code: wrong, rid: x.rid });
    const after = g8.post({ action: "otp-verify", email: SUP, code: cx, rid: x.rid }), other = g8.post({ action: "otp-verify", email: SUP, code: codeFor(g8, "Neha Shah"), rid: y.rid });
    t.check(lw.error === "too-many" && after.error === "expired" && other.ok === true, "five wrong tries cancel that request; another person's request still works", { lw, after, other: other.ok });
    t.check(g8.post({ action: "otp-verify", email: OUT, code: cx, rid: x.rid }).error === "not-allowed", "an email ID that is not an approved supervisor cannot be used");
  }

  /* ── the page: two team members at the same time, same supervisor ── */
  {
    const a = await C.openCert({ signedIn: false }); a.g.setList(SUP + "," + SUP2); a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER));
    const b = await C.openCert({ signedIn: false, over: body => a.g.post(body) });
    const pa = a.page, pb = b.page;
    for (const p of [pa, pb]) await p.evaluate(() => showPanel("certPanel"));
    t.check(await pa.isVisible("#clName") && await pa.isVisible("#clEmail") && /Send OTP to supervisor/.test(await pa.textContent("#clSend")), "the lock screen asks for the team member's name and the supervisor's email ID");
    await pa.fill("#clEmail", SUP); await pa.click("#clSend"); await pa.waitForTimeout(200);
    t.check(/Enter your full name/.test(await pa.textContent("#clErr")) && a.calls.filter(c => c.action === "otp-send").length === 0, "without a name no OTP is asked for, and the page says to enter the name", await pa.textContent("#clErr"));
    await pa.fill("#clName", "Ravi Kumar"); await pb.fill("#clName", "Neha Shah"); await pb.fill("#clEmail", SUP);
    await Promise.all([pa.click("#clSend"), pb.click("#clSend")]); await pa.waitForTimeout(400);
    t.check(/The OTP for Ravi Kumar has been sent to your supervisor at asha@example\.com/.test(await pa.textContent("#clSent")) && /Neha Shah/.test(await pb.textContent("#clSent")), "both see that the OTP went to the supervisor, under their own name", [await pa.textContent("#clSent"), await pb.textContent("#clSent")]);
    await pb.fill("#clCode", codeFor(a.g, "Ravi Kumar")); await pb.click("#clVerify"); await pb.waitForTimeout(300);
    t.check(/not right/.test(await pb.textContent("#clErr")) && !(await pb.isVisible("#certBody")), "the other person's OTP does not open this computer", await pb.textContent("#clErr"));
    await pa.fill("#clCode", codeFor(a.g, "Ravi Kumar")); await pa.click("#clVerify");
    await pb.fill("#clCode", codeFor(a.g, "Neha Shah")); await pb.click("#clVerify"); await pa.waitForTimeout(400);
    const st = p => p.evaluate(() => ({ open: !$("#certBody").hidden, name: $("#certName").value, ro: $("#certName").readOnly, bar: $("#certAccessText").textContent }));
    const sa = await st(pa), sb = await st(pb);
    t.check(sa.open && sb.open && sa.name === "Ravi Kumar" && sb.name === "Neha Shah" && sa.ro && sb.ro, "each computer opens for its own person, with their name filled in and fixed", { sa, sb });
    t.check(/Approved by Meera Nair for Ravi Kumar: one assessment/.test(sa.bar), "the bar says who approved, for whom, and that it is for one assessment", sa.bar);
    await pa.evaluate(() => { $("#certName").value = "Somebody Else"; });
    await C.showCert(pa, "rcm"); await pa.click(".certpane:not([hidden]) .cstart");
    await pa.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    await C.showCert(pb, "rcm"); await pb.click(".certpane:not([hidden]) .cstart");
    await pb.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[(qs[i].correct + (i < 10 ? 0 : 1)) % 4].click(); area.querySelector(".dqnext").click(); } });
    await pa.waitForTimeout(2500);
    const ra = await pa.evaluate(() => certLoad().train.rcm), rb = await pb.evaluate(() => certLoad().train.rcm);
    t.check(ra && ra.name === "Ravi Kumar" && ra.trainer === "Meera Nair" && ra.manager === "Dev Kapoor", "the certificate is in the approved person's name (a changed name box does not change it), with the supervisor as Trainer", ra);
    t.check(!rb, "the second person, who did not pass, gets no certificate", rb);
    const mails = a.g.sent.filter(m => /^Gurukul certificate: /.test(m.subject));
    t.check(mails.length === 1 && mails[0].to === SUP && /Ravi Kumar/.test(mails[0].subject), "the certificate is emailed to the supervisor", mails.map(m => ({ to: m.to, subject: m.subject })));
    /* the approval is used: another attempt needs a new OTP */
    const used = await st(pa);
    t.check(/has been used for one assessment/.test(used.bar) && await pa.isVisible("#certNewOtp"), "after the assessment the bar says the approval is used and offers 'Get a new OTP'", used.bar);
    const again = await pa.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .carea .qnav button"); return b ? b.textContent : ""; });
    t.check(/Get a new OTP for another attempt/.test(again) && !(await pa.$(".certpane:not([hidden]) .dqagain")), "the result screen offers a new OTP instead of a new set of questions", again);
    t.check(await pa.isVisible(".certpane:not([hidden]) .cdown") && await pa.isVisible(".certpane:not([hidden]) .cprint"), "the person can still print or download the certificate they just earned");
    await pa.click(".certpane:not([hidden]) .carea .qnav button"); await pa.waitForTimeout(200);
    const back = await pa.evaluate(() => ({ locked: !$("#certLock").hidden, name: $("#clName").value, email: $("#clEmail").value, stored: localStorage.getItem("gk_cert_access") }));
    t.check(back.locked && back.name === "Ravi Kumar" && back.email === SUP && back.stored === null, "'Get a new OTP' goes back to the lock screen with the name and supervisor filled in, and the used approval is gone", back);
    /* the second person: their failed attempt used the approval too; Start asks for a new OTP */
    await pb.click(".certpane:not([hidden]) .dqclose"); await pb.click(".certpane:not([hidden]) .cstart"); await pb.waitForTimeout(200);
    const nb = await pb.evaluate(() => ({ locked: !$("#certLock").hidden, name: $("#clName").value, email: $("#clEmail").value, quiz: !!document.querySelector(".certpane .carea .dq") }));
    t.check(nb.locked && nb.name === "Neha Shah" && nb.email === SUP && !nb.quiz, "a failed attempt also uses the approval: Start asks for a new OTP, it does not start a quiz", nb);
    /* a new OTP for the same person works again (a minute after the first) */
    a.g.clock.now += 61000;
    await pb.click("#clSend"); await pb.waitForTimeout(300); await pb.fill("#clCode", codeFor(a.g, "Neha Shah")); await pb.click("#clVerify"); await pb.waitForTimeout(300);
    await C.showCert(pb, "rcm"); await pb.click(".certpane:not([hidden]) .cstart");
    await pb.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    await pb.waitForTimeout(1500);
    const rb2 = await pb.evaluate(() => certLoad().train.rcm);
    t.check(rb2 && rb2.name === "Neha Shah" && rb2.pct === 100, "with a new OTP the person can take the assessment again", rb2);
    /* Lock now clears everything for the next person */
    await pb.evaluate(() => certLockNow());
    const lk = await pb.evaluate(() => ({ name: $("#clName").value, email: $("#clEmail").value, cn: $("#certName").value, ro: $("#certName").readOnly }));
    t.check(!lk.name && !lk.email && !lk.cn && !lk.ro, "Lock now clears the name and email boxes for the next person", lk);
    t.check(!a.errors.length && !b.errors.length, "no page errors", a.errors.concat(b.errors));
    await a.browser.close(); await b.browser.close();
  }

  /* ── an older sign-in (from before this change) still works as before until it ends ── */
  {
    const a = await C.openCert({ email: SUP }); const p = a.page;
    await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", "all"); await p.click(".certpane:not([hidden]) .dqclose");
    await C.showCert(p, "denials"); await C.takeTest(p, "Asha Rao", "all");
    const c = await p.evaluate(() => certLoad().train);
    t.check(c.rcm && c.denials && !(await p.isVisible("#certNewOtp")) && await p.evaluate(() => !$("#certName").readOnly), "a sign-in made before this change keeps working until it ends (it holds no one-assessment approval)", Object.keys(c));
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  crashed: " + (e && e.stack || e)); process.exit(1); });
