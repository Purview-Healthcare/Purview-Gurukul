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
/* the OTP is only in the body of the email (never in the subject) */
const codeFor = (g, name) => { name = name.trim().replace(/\s+/g, " "); const m = g.sent.filter(x => x.subject === "Purview Gurukul OTP for " + name).pop(); return m ? /\n\n(\d{6})\n/.exec(m.body)[1] : ""; };

(async () => {
  /* ── the script ── */
  {
    const g = load(); g.setList(SUP + "," + SUP2);
    const a = g.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" }), b = g.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    const ma = g.sent[0], mb = g.sent[1];
    t.check(a.ok && b.ok && a.rid && b.rid && a.rid !== b.rid && g.sent.length === 2 && ma.to === SUP && mb.to === SUP, "two team members can ask the same supervisor at the same moment: two OTP emails, both to the supervisor, each with its own request", { a, b });
    t.check(ma.subject === "Purview Gurukul OTP for Ravi Kumar" && /typed the name "Ravi Kumar" asks to take one assessment/.test(ma.body) && /for one assessment/.test(ma.body) && /typed the name <b>Ravi Kumar<\/b> asks/.test(ma.htmlBody), "the email to the supervisor names the team member and says the OTP is for one assessment", { subject: ma.subject });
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
    /* 60 an hour to one supervisor (a training batch asks at once), 6 an hour for one team member */
    const tname = i => "Trainee " + String.fromCharCode(65 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
    const g3 = load(); g3.setList(SUP); let last, okN = 0;
    for (let i = 0; i < 60; i++) { last = g3.post({ action: "otp-send", email: SUP, name: tname(i) }); if (last.ok) okN++; g3.clock.now += 20000; }   // 20 s apart, all inside one hour
    const over = g3.post({ action: "otp-send", email: SUP, name: "Trainee Zz" });
    t.check(okN === 60 && last.ok === true && over.error === "limit" && g3.sent.length === 60 && new Set(g3.sent.map(m => m.subject)).size === 60, "60 OTPs an hour from 60 different team members can go to one supervisor; the 61st is refused as limit", { okN, last, over, sent: g3.sent.length });
    const gp = load(); gp.setList(SUP); const mine = [];
    for (let i = 0; i < 7; i++) { mine.push(gp.post({ action: "otp-send", email: SUP, name: "Ravi Kumar" })); gp.clock.now += 61000; }   // past the 60-second wait each time
    const otherP = gp.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    t.check(mine.slice(0, 6).every(x => x.ok) && mine[6].ok === false && mine[6].error === "limit-person" && otherP.ok === true && gp.sent.length === 7, "the 7th OTP in an hour for one team member to one supervisor is limit-person, while another team member still gets one", { seventh: mine[6], other: otherP.ok });
    /* an older page sends no name and no request id: it gets no OTP and cannot use anyone else's */
    const g4 = load(); g4.setList(SUP);
    const noName = g4.post({ action: "otp-send", email: SUP, name: "" }), onlyMarks = g4.post({ action: "otp-send", email: SUP, name: "<>!!" });
    t.check(noName.error === "no-name" && onlyMarks.error === "no-name" && g4.sent.length === 0, "a request without a name gets no OTP (no-name), so an older page cannot ask for an open-ended one", { noName, onlyMarks });
    const sx = g4.post({ action: "otp-send", email: SUP, name: "Neha Shah" });
    const noRid = g4.post({ action: "otp-verify", email: SUP, code: codeFor(g4, "Neha Shah"), rid: "" }), withRid = g4.post({ action: "otp-verify", email: SUP, code: codeFor(g4, "Neha Shah"), rid: sx.rid });
    t.check(noRid.ok === false && noRid.error === "expired" && withRid.ok === true, "an OTP is checked only with its own request id: without it, nothing opens and the request is not harmed", { noRid, withRid: withRid.ok });
    /* a name with HTML, line breaks or odd characters */
    const g5 = load(); g5.setList(SUP);
    const bad = g5.post({ action: "otp-send", email: SUP, name: "<img src=x onerror=alert(1)>Asha\r\nBcc: x@example.com <b>Rao</b>" }), m5 = g5.sent[0];
    t.check(bad.ok && !/[\r\n<>]/.test(m5.subject) && !/<img|<b>Rao|onerror=alert\(1\)>/.test(m5.htmlBody) && !/Bcc: x@/.test(m5.body.split("\n")[0] + m5.subject) && m5.to === SUP && !m5.bcc && !m5.cc, "a name with HTML or line breaks reaches neither the subject, the recipients nor the email as code", { subject: m5.subject });
    const v5 = g5.post({ action: "otp-verify", email: SUP, code: /\n\n(\d{6})\n/.exec(m5.body)[1], rid: bad.rid });
    t.check(v5.ok && !/[<>\r\n]/.test(v5.trainee), "the name the reply gives back is the cleaned one", v5.trainee);
    const g6 = load(); g6.setList(SUP);
    const uni = g6.post({ action: "otp-send", email: SUP, name: "  José   Álvarez  आशा  " });
    t.check(uni.ok && g6.sent[0].subject === "Purview Gurukul OTP for José Álvarez आशा", "names in any script keep their letters", g6.sent[0].subject);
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
    const vo = g8.post({ action: "otp-verify", email: OUT, code: cx, rid: x.rid });
    t.check(vo.ok === false && vo.error === "expired", "an email ID that is not an approved supervisor cannot be used (the same answer as an expired code)", vo);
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
    t.check(/If asha@example\.com is an approved supervisor, the OTP for Ravi Kumar has been sent there/.test(await pa.textContent("#clSent")) && /Neha Shah/.test(await pb.textContent("#clSent")), "both see that the OTP went to the supervisor, under their own name", [await pa.textContent("#clSent"), await pb.textContent("#clSent")]);
    await pb.fill("#clCode", codeFor(a.g, "Ravi Kumar")); await pb.click("#clVerify"); await pb.waitForTimeout(300);
    t.check(/wrong or has expired/.test(await pb.textContent("#clErr")) && !(await pb.isVisible("#certBody")), "the other person's OTP does not open this computer", await pb.textContent("#clErr"));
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

  /* ── a quiz in progress, two approvals on one computer, and records kept per person ── */
  {
    const a = await C.openCert({ signedIn: false }); a.g.setList(SUP + "," + SUP2); a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); const p = a.page;
    const approve = async name => { await p.evaluate(() => showPanel("certPanel")); await p.waitForTimeout(100); a.g.clock.now += 61000; await p.fill("#clName", name); await p.fill("#clEmail", SUP); await p.click("#clSend"); await p.waitForTimeout(250); await p.fill("#clCode", codeFor(a.g, name)); await p.click("#clVerify"); await p.waitForTimeout(300); };
    const answer = (n, right) => p.evaluate(([n, right]) => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < n; i++) { area.querySelectorAll(".opt")[right ? qs[i].correct : (qs[i].correct + 1) % 4].click(); area.querySelector(".dqnext").click(); } }, [n, right]);
    await approve("Ravi Kumar");
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(5, true);
    const mid = await p.evaluate(() => ({ bar: $("#certAccessText").textContent, btn: !$("#certNewOtp").hidden }));
    t.check(/assessment in progress/.test(mid.bar) && !mid.btn, "while the assessment is on screen the bar says it is in progress and offers no new OTP", mid);
    await C.showCert(p, "denials"); await p.click(".certpane:not([hidden]) .cstart"); await p.waitForTimeout(150);
    await C.showCert(p, "rcm");
    const kept = await p.evaluate(() => ({ quiz: !!document.querySelector(".certpane:not([hidden]) .carea .dq .opt"), locked: !$("#certLock").hidden, toast: $("#toast").textContent }));
    t.check(kept.quiz && !kept.locked && /Finish or close the assessment in progress first/.test(kept.toast), "Start on another assessment does not wipe the one in progress; it says to finish it first", kept);
    /* another approval arrives in a second tab while this quiz runs: the quiz still finishes in Ravi's name */
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, Object.assign(C.accessFor(a.g, SUP, 0, "Neha Shah"), { trainee: "Neha Shah", once: true, used: false }));
    await p.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 5; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    await p.waitForTimeout(400);
    const r1 = await p.evaluate(() => ({ rec: certLoad().train.rcm, used: certAccess().used }));
    t.check(r1.rec && r1.rec.name === "Ravi Kumar" && r1.used === false, "a quiz begun under Ravi's approval finishes in Ravi's name, and Neha's newer approval stays unused", r1);
    await p.evaluate(() => certLockNow());
    /* records are kept per person on one computer */
    await approve("Neha Shah");
    const n1 = await p.evaluate(() => ({ rcm: certLoad().train.rcm || null, open: !$("#certBody").hidden }));
    t.check(n1.open && !n1.rcm, "on the same computer, Neha does not see or reuse Ravi's certificate", n1);
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(20, true); await p.waitForTimeout(400);
    const n2 = await p.evaluate(() => certLoad().train.rcm);
    t.check(n2 && n2.name === "Neha Shah", "Neha's pass issues her own certificate", n2);
    await p.evaluate(() => certLockNow());
    const left = await p.evaluate(() => ({ rcm: (certLoad().train.rcm || {}).name, others: Object.keys(certLoad().others || {}) }));
    t.check(left.rcm === "Neha Shah" && !left.others.length, "Lock now keeps only the records of the person who was signed in (Neha); Ravi's older records are deleted from this computer", left);
    await approve("Neha Shah");
    const nb = await p.evaluate(() => (certLoad().train.rcm || {}).name);
    t.check(nb === "Neha Shah", "when Neha is approved again her own certificate comes back", nb);
    await p.evaluate(() => certLockNow());
    await approve("ravi  kumar");
    const back = await p.evaluate(() => ({ rcm: certLoad().train.rcm || null, others: Object.keys(certLoad().others || {}) }));
    t.check(!back.rcm && back.others.includes("neha shah"), "when Ravi is approved again he starts fresh on this computer, and Neha's records are kept aside until Lock now", back);
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── fixes from the bug hunt ── */
  {
    /* the script: holders are the people certified; names are cut by whole characters and keep joiners */
    const g = load(); g.setList(SUP); const tok = g.loginSelf(SUP).token;   // a supervisor's own sign-in opens the Dashboard; each certificate is recorded with a one-assessment approval
    g.post({ action: "cert-log", token: g.oneToken(SUP, "Ravi Kumar"), k: "rcm", name: "Ravi Kumar", pct: 90 }); g.post({ action: "cert-log", token: g.oneToken(SUP, "Neha Shah"), k: "rcm", name: "Neha Shah", pct: 95 }); g.post({ action: "cert-log", token: g.oneToken(SUP, "ravi  kumar"), k: "rcm", name: "ravi  kumar", pct: 100 });
    const dg = g.post({ action: "dash-get", token: tok });
    t.check(dg.counts.rcm.n === 3 && dg.counts.rcm.people === 2 && dg.holders.rcm === 2, "the Dashboard counts the people certified (2), not the supervisor who signed in (1)", { counts: dg.counts.rcm, holders: dg.holders.rcm });
    const g2 = load(); g2.setList(SUP);
    const long = "a" + "\ud835\udc00".repeat(100), trail = "a".repeat(79) + " b", zw = "\u0645\u06cc\u200c\u062e\u0648\u0627\u0647\u0645";
    const out = [long, trail, zw].map((n, i) => { g2.clock.now += 61000; const r = g2.post({ action: "otp-send", email: SUP, name: n }); const m = g2.sent[g2.sent.length - 1]; const v = g2.post({ action: "otp-verify", email: SUP, code: /\n\n(\d{6})\n/.exec(m.body)[1], rid: r.rid }); return v.trainee; });
    t.check(!/[\ud800-\udbff](?![\udc00-\udfff])/.test(out[0]) && Array.from(out[0]).length === 80 && !/ $/.test(out[1]) && out[2] === zw, "names are cut by whole characters, never end in a space, and keep the joiners some scripts need", out.map(x => x.length));

    const a = await C.openCert({ signedIn: false }); a.g.setList(SUP + "," + SUP2); a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); const p = a.page;
    const approve = async name => { await p.evaluate(() => showPanel("certPanel")); await p.waitForTimeout(100); a.g.clock.now += 61000; await p.fill("#clName", name); await p.fill("#clEmail", SUP); await p.click("#clSend"); await p.waitForTimeout(250); await p.fill("#clCode", codeFor(a.g, name)); await p.click("#clVerify"); await p.waitForTimeout(300); };
    const answerAll = () => p.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    /* a reload after Send OTP keeps the OTP box, and the OTP still works */
    await p.evaluate(() => showPanel("certPanel")); await p.fill("#clName", "Ravi Kumar"); await p.fill("#clEmail", SUP); await p.click("#clSend"); await p.waitForTimeout(250);
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => showPanel("certPanel"));
    await p.evaluate(() => { const orig = mountQuiz; window.__qs = null; mountQuiz = function (area, makeQs, a, b, c, d) { return orig(area, () => { const qs = makeQs(); window.__qs = qs; return qs; }, a, b, c, d); }; });   // the test's quiz helper, again after the reload
    const rl = await p.evaluate(() => ({ step2: !$("#clStep2").hidden, sent: $("#clSent").textContent }));
    t.check(rl.step2 && /the OTP for Ravi Kumar was already sent there/.test(rl.sent), "after a reload the page still has the OTP box for the request it sent", rl);
    await p.click("#clChange"); await p.click("#clSend"); await p.waitForTimeout(250);
    t.check(await p.evaluate(() => !$("#clStep2").hidden && !$("#clErr").textContent), "'Change name or email ID' and Send again within a minute goes back to the OTP box, not to a confusing wait message");
    await p.fill("#clCode", codeFor(a.g, "Ravi Kumar")); await p.click("#clVerify"); await p.waitForTimeout(300);
    t.check(await p.evaluate(() => !$("#certBody").hidden && $("#certName").value === "Ravi Kumar"), "the OTP the supervisor already had opens the page after the reload");
    /* typed QA boxes of the previous person are cleared by a new approval */
    await p.evaluate(() => { document.querySelectorAll("#certPanes .qarev, #certPanes .qaref").forEach(x => { x.value = "Left over"; }); });
    /* a quiz finished after another person was approved in a second tab stays with the person who took it */
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart");
    const mails0 = a.calls.filter(c => c.action === "cert-mail").length;
    await p.evaluate(x => { certSwitchPerson("Neha Shah"); localStorage.setItem("gk_cert_access", JSON.stringify(x)); }, Object.assign(C.accessFor(a.g, SUP, 0, "Neha Shah"), { trainee: "Neha Shah", once: true, used: false }));
    await answerAll(); await p.waitForTimeout(800);
    const asideMsg = await p.evaluate(() => $("#toast").textContent);
    t.check(/Ravi Kumar’s certificate is counted/.test(asideMsg) && /removed from this device at the next lock/.test(asideMsg) && !/approved again/.test(asideMsg), "the message for a quiz kept aside says plainly it is removed at the next lock, and does not promise it comes back", asideMsg);
    const tab = await p.evaluate(() => { const c = certLoad(); return { name: c.name, rcm: c.train.rcm || null, ravi: ((c.others || {})["ravi kumar"] || {}).train }; });
    t.check(tab.name === "Neha Shah" && !tab.rcm && tab.ravi && tab.ravi.rcm && tab.ravi.rcm.name === "Ravi Kumar" && a.calls.filter(c => c.action === "cert-mail").length === mails0, "a quiz finished after another person was approved in another tab is kept with the records of the person who took it; the other person does not get it", tab);
    await p.evaluate(() => certLockNow());
    t.check(await p.evaluate(() => { const c = certLoad(); return !c.others && !(c.train.rcm && c.train.rcm.name === "Ravi Kumar"); }), "after that lock, Ravi's record kept aside is gone, as the message said");
    await approve("Neha Shah");
    t.check(await p.evaluate(() => ![...document.querySelectorAll("#certPanes .qarev, #certPanes .qaref")].some(x => x.value)), "a new approval clears the QA boxes typed for the previous person");
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answerAll(); await p.waitForTimeout(500);
    const neha = await p.evaluate(() => certLoad().train.rcm);
    t.check(neha && neha.name === "Neha Shah", "Neha can then earn her own certificate", neha);
    await p.evaluate(() => certLockNow());
    t.check(await p.evaluate(() => !certLoad().others), "Lock now deleted Ravi's record kept aside on this computer; Neha's stays");
    /* the same person typed with other capitals keeps the spelling of their certificates */
    await approve("NEHA   shah");
    const sp = await p.evaluate(() => ({ field: $("#certName").value, trainee: certAccess().trainee, rcm: (certLoad().train.rcm || {}).name }));
    t.check(sp.field === "Neha Shah" && sp.trainee === "Neha Shah" && sp.rcm === "Neha Shah", "approved again as 'NEHA   shah', the person keeps the spelling their certificates already carry, and gets their certificate back", sp);
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── QA A5-36 and A5-38: an assessment in progress is kept on the device. A reload resumes the same attempt (never a
     second one), and a second tab does not end the sign-in the first tab is using. Lock now, Sign out and the idle
     lock still remove it. ── */
  {
    const a = await C.openCert({ signedIn: false }); a.g.setList(SUP + "," + SUP2); a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); const p = a.page;
    const hook = pg => pg.evaluate(() => { const orig = mountQuiz; window.__qs = null; mountQuiz = function (area, makeQs, ...rest) { return orig(area, () => { const qs = makeQs(); window.__qs = qs; return qs; }, ...rest); }; });
    const approve = async name => { await p.evaluate(() => showPanel("certPanel")); await p.waitForTimeout(100); a.g.clock.now += 61000; await p.fill("#clName", name); await p.fill("#clEmail", SUP); await p.click("#clSend"); await p.waitForTimeout(250); await p.fill("#clCode", codeFor(a.g, name)); await p.click("#clVerify"); await p.waitForTimeout(300); };
    /* answer `n` questions of the open assessment, all right */
    const answer = (pg, n) => pg.evaluate(n => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs;
      for (let k = 0; k < n; k++) { const m = area.querySelector(".qmeta span"); if (!m) break; const i = +/\d+/.exec(m.textContent)[0] - 1; area.querySelectorAll(".opt")[qs[i].correct].click(); const nx = area.querySelector(".dqnext"); if (!nx) break; nx.click(); } }, n);
    const run = pg => pg.evaluate(() => { const r = JSON.parse(localStorage.getItem("gk_cert_run") || "null"); return r ? { k: r.k, picks: r.picks.length, n: r.qs.length, q0: r.qs[0].q, token: r.token } : null; });
    await approve("Ravi Kumar"); await hook(p);
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(p, 7);
    const tok = await p.evaluate(() => certAccess().token), q0 = await p.evaluate(() => window.__qs[0].q);
    const r1 = await run(p);
    t.check(r1 && r1.k === "rcm" && r1.picks === 7 && r1.n === 20 && r1.token === tok, "the assessment in progress is kept on the device with its questions, answers and approval", r1);

    /* a second tab: Start and Get a new OTP do not end the first tab's sign-in */
    const p2 = await a.context.newPage(); p2.setDefaultTimeout(6000); await p2.goto(p.url()); await p2.waitForTimeout(300);
    await p2.evaluate(() => { showPanel("certPanel"); certShow("denials"); }); await p2.click(".certpane:not([hidden]) .cstart"); await p2.waitForTimeout(100);
    const s2 = await p2.evaluate(() => ({ kept: !!localStorage.getItem("gk_cert_access"), lock: !$("#certLock").hidden, quiz: !!document.querySelector(".certpane .carea .dq"), toast: $("#toast").textContent, bar: $("#certAccessText").textContent, resume: !$("#certResume").hidden, newotp: !$("#certNewOtp").hidden }));
    t.check(s2.kept && !s2.lock && !s2.quiz && /open in another tab/.test(s2.toast + s2.bar) && !s2.resume && !s2.newotp, "Start in a second tab does not end the sign-in the first tab is using, and says the assessment is open in another tab", s2);
    await p2.evaluate(() => certNewOtp()); await p2.evaluate(() => { showPanel("certPanel"); certShow("rcm"); }); await p2.click(".certpane:not([hidden]) .cstart"); await p2.waitForTimeout(100);
    const s3 = await p2.evaluate(() => ({ kept: !!localStorage.getItem("gk_cert_access"), quiz: !!document.querySelector(".certpane .carea .dq") }));
    t.check(s3.kept && !s3.quiz && (await run(p)).picks === 7, "Get a new OTP, or Start on the same assessment, in a second tab leaves the first tab's attempt alone", s3);
    await p2.close();

    /* a reload offers to resume; the same attempt goes on and the approval is not used again */
    await p.reload(); await p.waitForTimeout(400); await hook(p); await p.evaluate(() => showPanel("certPanel"));
    const rl = await p.evaluate(() => ({ resume: !$("#certResume").hidden, newotp: !$("#certNewOtp").hidden, bar: $("#certAccessText").textContent, used: certAccess().used }));
    t.check(rl.resume && !rl.newotp && /not finished \(7 of 20 answered\)/.test(rl.bar) && rl.used === true, "after a reload the page offers Resume assessment for the same sign-in", rl);
    await p.evaluate(() => certShow("denials")); await p.click(".certpane:not([hidden]) .cstart"); await p.waitForTimeout(100);
    t.check(await p.evaluate(() => !document.querySelector(".certpane .carea .dq") && /Finish the RCM Basics assessment first/.test($("#toast").textContent)), "while it is not finished, Start on another assessment does not begin a second one");
    await p.click("#certResume"); await p.waitForTimeout(150);
    const rs = await p.evaluate(() => ({ at: document.querySelector('.certpane[data-k="rcm"] .qmeta span').textContent, score: document.querySelector('.certpane[data-k="rcm"] .score').textContent, q0: window.__qs[0].q }));
    t.check(rs.at === "Question 8 of 20" && rs.score === "Score: 7 / 7" && rs.q0 === q0, "Resume goes on with the same questions from question 8, with the 7 answers kept", rs);
    const before = a.calls.length;
    await answer(p, 13); await p.waitForTimeout(800);
    const fin = await p.evaluate(() => ({ pct: (document.querySelector('.certpane[data-k="rcm"] .pct') || {}).textContent, cert: (certLoad().train.rcm || {}).pct, run: localStorage.getItem("gk_cert_run"), resume: !$("#certResume").hidden }));
    const sent = a.calls.slice(before);
    t.check(fin.pct === "100% correct" && fin.cert === 100 && !fin.run && !fin.resume, "the resumed attempt finishes and is recorded, and nothing is left to resume", fin);
    t.check(sent.some(c => c.action === "cert-log" && c.token === tok) && sent.some(c => c.action === "cert-mail" && c.token === tok), "the certificate is logged and emailed with the approval that started it", sent.map(c => c.action));
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => { showPanel("certPanel"); certShow("rcm"); });
    await p.click(".certpane:not([hidden]) .cstart"); await p.waitForTimeout(150);
    t.check(await p.evaluate(() => $("#certResume").hidden && !$("#certLock").hidden && !document.querySelector(".certpane .carea .dq")), "after it is finished, a reload gives no second attempt: Start asks for a new OTP");

    /* another tab took the attempt over: this tab stops and records nothing */
    await approve("Ravi Kumar"); await hook(p);
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart");
    await answer(p, 2);
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem("gk_cert_run")); localStorage.setItem("gk_cert_run_tab", JSON.stringify({ id: r.id, tab: "othertab", beat: Date.now() })); });
    await answer(p, 1);
    const tk = await p.evaluate(() => ({ text: document.querySelector('.certpane[data-k="rcm"] .carea').textContent, last: (certLoad().last.rcm || {}).date || "" }));
    t.check(/now open in another tab/.test(tk.text), "when another tab has taken the attempt over, this tab stops instead of making a second result", tk);
    /* Lock now, the idle lock and the Dashboard's Sign out remove the saved attempt */
    await p.evaluate(() => certLockNow());
    t.check(!(await run(p)) && await p.evaluate(() => !localStorage.getItem("gk_cert_run_tab")), "Lock now removes the saved assessment");
    await approve("Ravi Kumar"); await hook(p);
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(p, 2);
    t.check(!!(await run(p)), "a new approval starts a new saved attempt");
    await p.evaluate(() => { localStorage.setItem("gk_last_active", String(Date.now() - 11 * 60 * 1000)); IDLE_MEM = 0; idleCheck(); });
    t.check(!(await run(p)) && await p.evaluate(() => !$("#certLock").hidden), "the idle lock removes the saved assessment");
    await approve("Ravi Kumar"); await hook(p);
    await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(p, 2);
    /* the Dashboard's Sign out is a separate sign-in: it leaves the trainee's assessment and Certification sign-in alone */
    await p.evaluate(() => dashSignOut(true)); await p.waitForTimeout(100);
    const so = await p.evaluate(() => ({ access: !!localStorage.getItem("gk_cert_access"), quiz: !!document.querySelector('.certpane[data-k="rcm"] .carea .dq') }));
    t.check(!!(await run(p)) && so.access && so.quiz, "the Dashboard's Sign out leaves the assessment in progress and its sign-in alone", so);
    await answer(p, 1);
    t.check((await run(p)).picks === 3, "after the Dashboard's Sign out the assessment goes on and keeps its answers");
    /* a beat never makes a tab key for an attempt that is no longer saved */
    await p.evaluate(() => { localStorage.removeItem("gk_cert_run"); localStorage.removeItem("gk_cert_run_tab"); certRunMark(); });
    t.check(await p.evaluate(() => !localStorage.getItem("gk_cert_run_tab")), "a beat does not mark an attempt that is no longer saved");
    await p.evaluate(() => certLockNow());

    /* freeze a tab. Headless pages stay visible, and there Chromium keeps running the timers of a "frozen" page, so
       its heartbeat would still mark the attempt as open in that tab. Pausing its scripts too stops every timer, as a
       real frozen page does, until it is made active again. */
    const freeze = async cdp => { await cdp.send("Debugger.enable"); await cdp.send("Debugger.pause"); await cdp.send("Page.setWebLifecycleState", { state: "frozen" }); };
    const thaw = async cdp => { await cdp.send("Page.setWebLifecycleState", { state: "active" }); await cdp.send("Debugger.resume"); await cdp.send("Debugger.disable"); };
    /* a tab back from the back/forward cache, after another tab resumed and finished the attempt, records nothing */
    {
      await approve("Ravi Kumar"); await hook(p);
      await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(p, 2);
      const cdp = await a.context.newCDPSession(p);
      /* a page put in the back/forward cache is frozen right after pagehide, before any timer can run. Do both in one
         task (pagehide, then a debugger statement), or the 4-second heartbeat can mark the attempt again between the
         two steps, and the second tab rightly sees it still open here (no Resume assessment). */
      await cdp.send("Debugger.enable");
      const paused = new Promise(res => cdp.once("Debugger.paused", res));
      cdp.send("Runtime.evaluate", { expression: 'dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); debugger;' }).catch(() => {});
      await paused; await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
      const before = a.calls.length;
      const q2 = await a.context.newPage(); q2.setDefaultTimeout(6000); await q2.goto(p.url()); await q2.waitForTimeout(400); await hook(q2);
      await q2.evaluate(() => showPanel("certPanel")); await q2.click("#certResume"); await q2.waitForTimeout(150);
      await q2.evaluate(() => { const area = document.querySelector('.certpane[data-k="rcm"] .carea'), qs = window.__qs;
        for (let k = 0; k < 18; k++) { const m = area.querySelector(".qmeta span"); if (!m) break; const i = +/\d+/.exec(m.textContent)[0] - 1; area.querySelectorAll(".opt")[(qs[i].correct + 1) % qs[i].options.length].click(); const nx = area.querySelector(".dqnext"); if (!nx) break; nx.click(); } });
      await q2.waitForTimeout(500);
      const b1 = await q2.evaluate(() => ({ pct: (document.querySelector('.certpane[data-k="rcm"] .pct') || {}).textContent, run: localStorage.getItem("gk_cert_run"), last: certLoad().last.rcm.score }));
      await thaw(cdp); await p.bringToFront();
      await p.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))); await p.waitForTimeout(100);
      await answer(p, 18); await p.waitForTimeout(800);
      const b2 = await p.evaluate(() => ({ text: document.querySelector('.certpane[data-k="rcm"] .carea').textContent.slice(0, 80), last: certLoad().last.rcm.score, tabkey: localStorage.getItem("gk_cert_run_tab") }));
      const logs = a.calls.slice(before).filter(c => c.action === "cert-log").length;
      t.check(b1.pct === "10% correct" && !b1.run && b1.last === 2, "a second tab resumes the attempt after the first tab went into the back/forward cache, and finishes it", b1);
      t.check(/now open in another tab/.test(b2.text) && !b2.tabkey && b2.last === 2 && logs === 0, "the first tab, back from the back/forward cache, cannot answer the rest and records no second result", { b2, logs });
      await q2.close(); await p.evaluate(() => certLockNow());
    }

    /* the tab that had the attempt stopped without letting go (a crash or a frozen tab): Resume in a new tab works */
    {
      await approve("Ravi Kumar"); await hook(p);
      await C.showCert(p, "rcm"); await p.click(".certpane:not([hidden]) .cstart"); await answer(p, 2);
      const cdp = await a.context.newCDPSession(p); await freeze(cdp);
      const q2 = await a.context.newPage(); q2.setDefaultTimeout(6000); await q2.goto(p.url()); await q2.waitForTimeout(400); await hook(q2);
      await q2.evaluate(() => { const t = JSON.parse(localStorage.getItem("gk_cert_run_tab")); t.beat = Date.now() - 80000; localStorage.setItem("gk_cert_run_tab", JSON.stringify(t)); showPanel("certPanel"); });
      await q2.click("#certResume"); await q2.waitForTimeout(150);
      const at = await q2.evaluate(() => document.querySelector('.certpane[data-k="rcm"] .qmeta span').textContent);
      await answer(q2, 18); await q2.waitForTimeout(800);
      const c1 = await q2.evaluate(() => ({ pct: (document.querySelector('.certpane[data-k="rcm"] .pct') || {}).textContent, text: document.querySelector('.certpane[data-k="rcm"] .carea').textContent.slice(0, 80), run: localStorage.getItem("gk_cert_run"), last: certLoad().last.rcm.score }));
      t.check(at === "Question 3 of 20" && c1.pct === "100% correct" && !/another tab/.test(c1.text) && !c1.run && c1.last === 20, "after the first tab stopped without letting go, Resume in a new tab goes on to the end and is recorded", { at, c1 });
      await thaw(cdp); await p.bringToFront(); await answer(p, 1); await p.waitForTimeout(300);
      await p.evaluate(() => { const nx = document.querySelector('.certpane[data-k="rcm"] .dqnext'); if (nx) nx.click(); }); await answer(p, 17); await p.waitForTimeout(300);
      const w = await p.evaluate(() => ({ gone: /now open in another tab/.test(document.querySelector('.certpane[data-k="rcm"] .carea').textContent), last: certLoad().last.rcm.score, tabkey: localStorage.getItem("gk_cert_run_tab") }));
      t.check(w.gone && w.last === 20 && !w.tabkey, "the first tab, when it wakes up, cannot answer on and records nothing", w);
      await q2.close();
    }
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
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
