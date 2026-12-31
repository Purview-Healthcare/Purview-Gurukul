/* Page changes of version 93: the QA sign-in, the joining OTP, what another person may see, the QA wording, the
   privacy note, and the page together with older scripts and older files. The script side is in sec-v93-script.test.js.
   The script is the real code in the harness. Made-up data only. */
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { ROOT, suite, openApp, tab } = require("./helpers");
const { load } = require("./gas-harness");
const { server, openCert, dashAccessFor, EMAIL, OTHER } = require("./cert-common");
const t = suite("Page, version 93");
const git = (sha, f) => { try { return execFileSync("git", ["show", sha + ":" + f], { cwd: ROOT, encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return ""; } };
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), JOIN = fs.readFileSync(path.join(ROOT, "joining.js"), "utf8"), GS = fs.readFileSync(path.join(ROOT, "tools/gurukul-email.gs"), "utf8");
const V92 = "7566dfe", REF = "our own audit sheet number, not the claim number", pane = ".certpane:not([hidden])";
const store = (p, k) => p.evaluate(k => localStorage.getItem(k), k), txt = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.textContent : ""; }, s);
const everywhere = (p, x) => p.evaluate(x => [localStorage, sessionStorage].reduce((a, st) => a.concat(Object.keys(st).filter(k => (k + st.getItem(k)).includes(x))), []), x);
const ready = async (p, name, to) => { await p.click('#joinKinds [data-jk="exp1"]'); await p.click('#joinAtt [data-ja="first"]'); if (name) { await p.fill("#joinName", name); await p.fill("#joinTrainer", to || EMAIL); } };
const send = async p => { await p.click("#joinSend"); await p.waitForTimeout(120); };
const start = async (p, code) => { await p.fill("#joinCode", code); await p.click("#joinStart"); await p.waitForTimeout(150); };
const finish = (p, right) => p.evaluate(right => { const a = $("#joinQuiz"), run = joinRunGet(), qs = joinQs(joinPaper(run.paper)); for (let i = run.picks.length; i < qs.length; i++) { a.querySelectorAll(".opt")[i < right ? qs[i].correct : (qs[i].correct + 1) % 4].click(); a.querySelector(".dqnext").click(); } }, right).then(() => p.waitForTimeout(250));
const opts = p => p.evaluate(() => document.querySelectorAll("#joinBox .opt").length);
const reload = async p => { await p.reload({ waitUntil: "load" }); await p.waitForTimeout(250); await tab(p, "certPanel"); };
const qaPane = p => p.evaluate(() => { const c = certLoad(); c.name = "Asha Rao"; c.train["proc:abw"] = { name: "Asha Rao", date: certDate(), score: 20, n: 20, pct: 100, id: "GK-P-ABW-T1" }; certSave(c); CERT_PROC = "abw"; showPanel("certPanel"); certShow("qa"); });
const qaAdd = async (p, ref) => { await p.fill(pane + " .qaref", ref); await p.fill(pane + " .qascore", "98"); await p.click(pane + " .qaadd"); await p.waitForTimeout(80); return p.evaluate(() => ((certLoad().qa.abw || {}).rows || []).length); };
const qaOpen = async (a, to) => { const p = a.page; await p.fill("#qsEmail", to || EMAIL); await p.click("#qsSend"); await p.waitForTimeout(120); if (await p.isVisible("#qsCode")) { await p.fill("#qsCode", a.g.codeOf()); await p.click("#qsVerify"); await p.waitForTimeout(150); } };

(async () => {
  /* ── F. the joining OTP, with the new script ── */
  {
    const S = server(), a = await openApp({ script: S.handler }), p = a.page, g = S.g, n = x => a.calls.filter(c => c.action === x).length;
    await tab(p, "certPanel"); await ready(p, "Test Candidate"); await send(p);
    const c = a.calls[0], m = g.sent[0];
    t.check(c.action === "otp-send" && c.purpose === "join" && c.name === "Test Candidate" && c.paper === "exp1-first" && c.email === EMAIL && Object.keys(c).length === 5, "join: Send OTP asks for a joining OTP with the name, the trainer and the assessment", c);
    t.check(m.to === EMAIL && /Test Candidate/.test(m.body) && /Experienced, up to 1 year: first/i.test(m.body), "join: the trainer's mail names the person and the assessment", m.body.slice(0, 200));
    t.check(await p.isVisible("#joinCode") && /for one attempt at this assessment/.test(await txt(p, "#joinWait")) && !(await opts(p)) && (await store(p, "gk_join_run")) === null, "join: no question is shown before the OTP");
    t.check((await everywhere(p, g.codeOf())).length === 0, "join: the page never holds the OTP");
    await reload(p);
    t.check(await p.isVisible("#joinCode") && /Test Candidate/.test(await txt(p, "#joinWait")), "join: a reload keeps the OTP step");
    await start(p, "12"); t.check(/Type the 6-digit OTP/.test(await txt(p, "#joinErr")) && n("otp-verify") === 0, "join: a short OTP is not sent");
    const code = g.codeOf(), wrong = code === "111111" ? "222222" : "111111";
    await start(p, wrong); t.check(/That OTP is wrong or has expired\. 4 tries left\./.test(await txt(p, "#joinErr")) && !(await opts(p)), "join: a wrong OTP opens nothing and says how many tries are left", await txt(p, "#joinErr"));
    await p.click("#joinChange");
    t.check(await p.inputValue("#joinName") === "Test Candidate" && await p.inputValue("#joinTrainer") === EMAIL && !(await p.isVisible("#joinCode")), "join: Change goes back with the name and the email ID filled in");
    await send(p); t.check(await p.isVisible("#joinCode") && g.sent.length === 1, "join: Send again within a minute goes back to the OTP that was sent; no second mail");
    await start(p, code);
    const run = JSON.parse(await store(p, "gk_join_run"));
    t.check(await opts(p) === 4 && run.trainer === EMAIL && run.ap && run.name === "Test Candidate" && (await p.evaluate(() => sessionStorage.getItem("gk_join_otp"))) === null, "join: the right OTP opens the questions, and the request is forgotten");
    t.check(g.post({ action: "dash-get", token: run.ap }).error === "no-access" && g.post({ action: "cert-log", token: run.ap, k: "rcm", name: "Test Candidate", pct: 90 }).error === "no-access" && await p.evaluate(() => certAccess()) === null, "join: the approval opens no certificate and no Dashboard");
    await reload(p);
    const err = () => txt(p, "#joinResumeErr");
    await p.click("#joinResumeGo"); t.check(/^Type your full name first/.test(await err()) && !(await opts(p)), "resume: with no name it does not open", await err());
    await p.fill("#joinResumeName", "Bala Iyer"); t.check(!(await err()), "resume: typing takes the message away"); await p.click("#joinResumeGo");
    t.check(/^This attempt was started under another name\./.test(await err()) && !(await opts(p)) && !/Test Candidate/.test(await p.evaluate(() => $("#joinBox").textContent)), "resume: another person cannot go on, and sees no name", await err());
    await p.fill("#joinResumeName", " test  candidate "); await p.click("#joinResumeGo"); await p.waitForTimeout(100);
    t.check(await opts(p) === 4, "join: a reload in the middle can go on with no new OTP");
    await finish(p, 18);
    const jr = a.calls.filter(x => x.action === "join-result");
    t.check(jr.length === 1 && jr[0].approval === run.ap && jr[0].trainer === EMAIL && /OTP approval: yes/.test(g.sent[g.sent.length - 1].body) && /Result sent to your trainer/.test(await txt(p, "#joinSent")), "join: the result goes to that trainer by itself, with the approval");
    t.check(!(await everywhere(p, run.ap)).length && !(await everywhere(p, EMAIL)).length && (await store(p, "gk_cert_access")) === null, "join: after the finish the approval and the email ID are in no storage");
    await p.click("#joinAgain"); await p.waitForTimeout(80);
    t.check(/A new attempt needs a new OTP/.test(await txt(p, "#joinErr")) && !(await opts(p)) && n("join-result") === 1, "join: Take this assessment again needs a new OTP");
    g.clock.now += 61000; await send(p); await p.evaluate(() => { JOIN_OTP.until = Date.now() - 1; });
    await start(p, g.codeOf()); t.check(/That OTP has expired\. Send a new OTP\./.test(await txt(p, "#joinErr")) && !(await opts(p)) && n("otp-verify") === 2, "join: an OTP past its 10 minutes is refused with a plain message");
    g.clock.now += 61000; await p.fill("#joinTrainer", EMAIL); await send(p); g.clock.now += 11 * 60000;
    await start(p, g.codeOf()); t.check(/wrong or has expired\. Send a new OTP/.test(await txt(p, "#joinErr")) && await p.isVisible("#joinSend"), "join: when the script says it has ended the page goes back to Send OTP", await txt(p, "#joinErr"));
    await p.fill("#joinName", "Test Two"); await p.fill("#joinTrainer", "nobody@example.com"); const k = g.sent.length; await send(p);
    t.check(await p.isVisible("#joinCode") && g.sent.length === k && /^If nobody@example\.com is an approved trainer/.test(await txt(p, "#joinWait")), "join: an email ID that is not approved gets the same step, and no mail");
    t.check(!/supervisor/.test(await p.evaluate(() => $("#joinBody").textContent)) && !a.errors.length, "join: the box speaks of the trainer; no page error", a.errors);
    await a.browser.close();
  }
  /* ── F. an attempt begun with version 92 is finished with no OTP ── */
  {
    const S = server(), a = await openApp({ script: S.handler }), p = a.page;
    await p.evaluate(e => localStorage.setItem("gk_join_run", JSON.stringify({ id: "abc123def456", ver: 1, paper: "exp1-first", name: "Test Candidate", startedAt: Date.now() - 60000, picks: [1, 1], tab: "old", trainer: e })), EMAIL);
    await reload(p); await p.fill("#joinResumeName", "Test Candidate"); await p.click("#joinResumeGo"); await p.waitForTimeout(100); await finish(p, 20);
    const c = a.calls[0];
    t.check(a.calls.length === 1 && c.action === "join-result" && !("approval" in c) && /Result sent/.test(await txt(p, "#joinSent")) && /OTP approval: none came/.test(S.g.sent[0].body) && !a.errors.length, "an attempt begun before the update is finished and sent, with no approval", c);
    await a.browser.close();
  }
  /* ── E. another person sees no name, score or result ── */
  {
    const S = server(), a = await openApp({ script: S.handler }), p = a.page, g = S.g, attempt = async (name, right) => { await ready(p, name); g.cacheMap.clear(); await send(p); await start(p, g.codeOf()); await finish(p, right); };
    await tab(p, "certPanel"); await attempt("Asha Rao", 13); await p.click("#joinClose"); await attempt("Bala Iyer", 20);
    const TIME = "\\d{1,2} \\w+ \\d{4} at \\d\\d:\\d\\d", first = new RegExp("Attempt 2 of this assessment on this device\\. Earlier: an attempt under another name, " + TIME + "\\.");
    const leak = x => /Asha|13 \/ 20|65%|Not passed/.test(x);
    const scr = await p.evaluate(() => $("#joinResult").textContent); await p.click("#joinPrint"); await p.waitForTimeout(80);
    const pr = await p.evaluate(() => $("#printSheet").textContent), cp = await p.evaluate(() => joinText(JOIN_REC));
    t.check([scr, pr, cp].every(x => first.test(x) && !leak(x)), "another person: screen, print and copy say only that there was an attempt under another name, and when", [scr.slice(0, 300), cp.slice(0, 300)]);
    t.check(a.calls.filter(c => c.action === "join-result")[1].tries === 2 && /Attempt on that device: 2/.test(g.sent[g.sent.length - 1].body), "another person: the trainer's mail still says it is attempt 2 on that device");
    await p.evaluate(() => document.body.classList.remove("printing")); await p.click("#joinClose");
    const box = await p.evaluate(() => { $("#joinLog").open = true; return $("#joinBox").textContent; });
    t.check(!/Asha|Bala|\d+ \/ 20|Passed|Not passed/.test(box.replace(/Pass mark/g, "")) && /An attempt under another name/.test(box), "another person: the box shows no name, score or result of anyone", box.slice(0, 200));
    await ready(p); await p.fill("#joinName", "Bala Iyer");
    const own = await p.evaluate(() => $("#joinKept").textContent);
    t.check(/Bala Iyer.*20 \/ 20 \(100%\), Passed/.test(own) && !leak(own) && /An attempt under another name/.test(own), "the person's own result shows in full when their name is typed", own);
    await p.fill("#joinName", "Asha Ra"); t.check(!(await p.$("#joinLastShow")) && !/Bala/.test(await p.evaluate(() => $("#joinKept").textContent)), "another name typed: hidden again");
    await p.evaluate(() => { const b = document.createElement("button"); b.id = "joinLastShow"; $("#joinKept").appendChild(b); }); await p.click("#joinLastShow");
    t.check(!(await p.$("#joinResult")) && !a.errors.length, "Show it checks the name again", a.errors);
    await a.browser.close();
  }
  /* ── a name the page filled in shows no result; a lock clears the joining box; back to the OTP that was sent ── */
  {
    const S = server(), a = await openApp({ script: S.handler }), p = a.page, g = S.g, kept = () => p.evaluate(() => $("#joinKept").textContent), hid = x => /under another name/.test(x) && !/Asha|\d+ \/ 20/.test(x);
    await tab(p, "certPanel"); await ready(p, "Asha Rao"); await send(p); await start(p, g.codeOf()); await finish(p, 13); await p.click("#joinClose");
    await ready(p); t.check(!(await p.isVisible("#joinHave")), "no I have the OTP link when no OTP waits");
    await p.fill("#joinName", "Asha Rao"); await p.click("#joinLastShow"); await p.click("#joinClose");
    t.check(hid(await kept()) && await p.inputValue("#joinName") === "" && await p.inputValue("#joinTrainer") === "", "after Show it and Close the name is forgotten and the result is hidden", await kept());
    g.clock.now += 61000; await ready(p, "Asha Rao"); await send(p); const w = await kept(); await reload(p);
    t.check(hid(w) && hid(await kept()) && await p.isVisible("#joinCode"), "with an OTP waiting, also after a reload, the results stay hidden until the name is typed", w);
    const code = g.codeOf(), mails = g.sent.length; g.clock.now += 61000; await p.click("#joinChange"); t.check(hid(await kept()), "Change fills the name in and shows no result");
    await p.click("#joinHave"); t.check(await p.isVisible("#joinCode") && g.sent.length === mails && await p.evaluate(() => document.activeElement.id) === "joinCode", "Change, then I have the OTP: back to the OTP box, with no second mail");
    await p.evaluate(() => { certLockNow(true); lockClearScreen(); });
    t.check(!(await everywhere(p, EMAIL)).length && !/Asha/.test(await p.evaluate(() => $("#joinBox").textContent)) && await p.evaluate(() => JOIN_NAME + JOIN_TRAINER + sessionStorage.getItem("gk_join_otp")) === "null", "a lock takes the waiting name, the trainer and the OTP request away", await everywhere(p, EMAIL));
    await ready(p); await p.fill("#joinName", "Asha Rao"); await p.click("#joinLastShow"); await p.evaluate(() => lockClearScreen());
    t.check(!(await p.$("#joinResult")) && hid(await kept()), "a lock closes an open result");
    await ready(p, "Asha Rao"); await send(p); await start(p, g.codeOf()); await p.evaluate(() => { certLockNow(true); lockClearScreen(); });
    t.check(await opts(p) === 4, "a lock leaves an attempt in progress on the screen"); await finish(p, 20);
    t.check(a.calls.filter(c => c.action === "join-result").length === 2 && /Result sent/.test(await txt(p, "#joinSent")) && !a.errors.length && code, "and it can be finished and sent; no page error", a.errors);
    await a.browser.close();
  }
  /* ── A and B. the QA sign-in and the QA words ── */
  {
    const a = await openCert({ dash: false }), p = a.page, g = a.g;
    await qaPane(p);
    t.check(await p.isVisible("#qaSign") && /It does not open the Dashboard/.test(await txt(p, "#qsOn")) && /QA sign-in above/.test(await txt(p, pane + " .qasup")) && await qaAdd(p, "S-1") === 0, "qa: with no supervisor the QA sign-in is shown and no row can be added");
    const w = await p.evaluate(() => { const x = document.querySelector(".certpane:not([hidden])"), r = x.querySelector(".qaref"); return [x.querySelector("th").textContent, x.querySelector(".qalog > .fbl").textContent, r.getAttribute("aria-label"), [...x.querySelectorAll("p")].map(e => e.textContent).join()]; });
    t.check(w.every(x => x.includes(REF)) && !/claim reference/i.test(HTML + JOIN), "qa: the column, the box and the help ask for your own audit sheet number, not the claim number", w);
    await p.evaluate(() => certShow("rcm")); t.check(!(await p.isVisible("#qaSign")), "qa: the sign-in card is only on the QA tile"); await p.evaluate(() => certShow("qa"));
    await p.fill("#qsEmail", "bad"); await p.click("#qsSend"); t.check(!!(await txt(p, "#qsErr")) && !a.calls.length, "qa: a text that is no email ID is not sent");
    await qaOpen(a);
    t.check(await p.evaluate(() => document.activeElement.classList.contains("qaref") && document.activeElement.placeholder === "Audit sheet number"), "qa: after the code the focus is in the audit sheet box, with a short hint that fits a phone");
    const s = a.calls[0], tok = await p.evaluate(() => (QA_ACCESS || {}).token);
    t.check(s.purpose === "qa" && s.name === "" && tok && /^Open for asha@example\.com until \d\d:\d\d, for QA scores and Quality certificates only/.test(await txt(p, "#qsOn")) && !(await p.isVisible("#qsForm")) && !(await txt(p, pane + " .qasup")), "qa: the code opens QA and the card says until when", await txt(p, "#qsOn"));
    t.check(!(await everywhere(p, tok)).length && await p.evaluate(() => dashAccess()) === null, "qa: the sign-in is in no storage, and it is not a Dashboard sign-in");
    await p.evaluate(() => { showPanel("dashPanel"); }); await p.waitForTimeout(100);
    t.check(await p.isVisible("#dsEmail") && !a.calls.some(c => c.action === "dash-get") && g.post({ action: "dash-get", token: tok }).error === "no-access", "qa: the Dashboard stays locked");
    await p.evaluate(() => showPanel("certPanel"));
    for (let i = 1; i < 6; i++) await qaAdd(p, "S-" + i);
    const bad = async r => { await qaAdd(p, r); return txt(p, pane + " .cnote"); };
    const m1 = await bad("DOB 01/02/1980"), m2 = await bad("S".repeat(31));
    t.check(/^This looks like patient details\. Use your own audit sheet number, not the claim number/.test(m1) && /^This is too long\. Use your own audit sheet number, not the claim number, 30 characters or fewer\.$/.test(m2) && await p.evaluate(() => certLoad().qa.abw.rows.length) === 5, "qa: both refusals use the same words, and nothing is saved", [m1, m2]);
    await p.click(pane + " .qalogprint"); await p.waitForTimeout(80);
    t.check(await p.evaluate(() => $("#printSheet").textContent.includes("Audit sheet number (your own, not the claim number)") && $("#printSheet").textContent.includes("S-3")), "qa: the printed QA sheet says the same");
    await p.evaluate(() => document.body.classList.remove("printing"));
    await p.click(pane + " .cmail"); await p.waitForTimeout(500);
    const lg = a.calls.filter(c => c.action === "cert-log"), ml = a.calls.filter(c => c.action === "cert-mail");
    t.check(lg.length === 1 && lg[0].k === "qa:abw" && lg[0].token === tok && ml.length === 1 && ml[0].token === tok && g.sent[g.sent.length - 1].to === EMAIL, "qa: the Quality certificate is recorded and emailed with the QA sign-in", [lg.length, ml.length, await txt(p, pane + " .cnote")]);
    await p.click("#certLockNow"); await p.waitForTimeout(300);
    t.check(await p.evaluate(() => QA_ACCESS === null && QS === null && $("#qsEmail").value === "") && a.calls.some(c => c.action === "sign-out" && c.token === tok) && g.post({ action: "cert-log", token: tok, k: "qa:abw", name: "Asha Rao", pct: 98 }).error === "no-access" && /supervisor is signed out/.test(await p.textContent("#toast")), "qa: Lock now ends it on the page and at the script");
    t.check(!a.errors.length, "qa: no page error", a.errors);
    await a.browser.close();
  }
  {
    const a = await openCert({ dash: false }), p = a.page; await qaPane(p);
    const end = await p.evaluate(() => { const x = certAccess(); x.until = Date.now() + 3000; localStorage.setItem("gk_cert_access", JSON.stringify(x)); return x.until; });
    await qaOpen(a);
    t.check(await p.evaluate(() => (QA_ACCESS || {}).until) === end, "qa: it never lasts longer than the approval it was opened under");
    await p.waitForTimeout(3300); t.check(!/^Open for/.test(await p.textContent("#qsOn")) && await p.evaluate(() => qaSup()) === null && !a.errors.length, "qa: when it ends the card stops saying Open", await p.textContent("#qsOn"));
    await a.browser.close();
  }
  for (const how of ["idle", "tab", "new", "late", "reload"]) {
    let hold = false;
    const a = await openCert({ dash: false, over: async (b, g) => { if (hold && b.action === "otp-verify") { const r = g.post(b); await new Promise(x => setTimeout(x, 600)); return r; } } }), p = a.page;
    await qaPane(p); hold = how === "late"; await qaOpen(a);
    if (how === "late") { await p.evaluate(() => certLockNow(true)); await p.waitForTimeout(900); const o = a.calls.filter(c => c.action === "sign-out"); t.check(await p.evaluate(() => QA_ACCESS === null) && o.length === 1 && !!o[0].token, "qa: a code checked after a lock is not kept, and it is signed out", o); }
    else {
      const tok = await p.evaluate(() => QA_ACCESS.token);
      if (how === "idle") await p.evaluate(() => { const o = Date.now() - 11 * 60000; IDLE_MEM = o; localStorage.setItem("gk_last_active", String(o)); idleCheck(); });
      if (how === "tab") await p.evaluate(() => { idleMark(); idleCheck(); localStorage.removeItem("gk_cert_access"); CERT_ACCESS_MEM = null; idleCheck(); });
      if (how === "new") await p.evaluate(() => certNewOtp());
      if (how === "reload") await p.reload({ waitUntil: "load" });
      await p.waitForTimeout(250);
      t.check(await p.evaluate(() => QA_ACCESS === null) && (how === "reload" || a.calls.some(c => c.action === "sign-out" && c.token === tok)), "qa: it ends with " + { idle: "the idle lock", tab: "a lock in another tab", new: "Get a new OTP", reload: "a reload" }[how]);
    }
    t.check(!a.errors.length, "qa: no page error (" + how + ")", a.errors); await a.browser.close();
  }
  {
    const a = await openCert({ dash: false }), p = a.page; await qaPane(p);
    await p.evaluate(x => { localStorage.setItem("gk_dash_access", JSON.stringify(x)); certRefresh(); }, dashAccessFor(a.g));
    t.check(!(await p.isVisible("#qaSign")) && await qaAdd(p, "S-1") === 1, "qa: a supervisor signed in to the Dashboard on this device adds QA as before, with no second sign-in");
    await p.evaluate(() => { const c = certLoad(); c.qa.abw.rows.push({ ref: "CLM-OLD-1", date: "2026-11-01", score: 97 }); certSave(c); certRefresh(); });
    t.check(/CLM-OLD-1/.test(await txt(p, pane + " .qatable")), "qa: rows stored before still show"); await a.browser.close();
  }
  /* ── older scripts ── */
  for (const [ver, sha] of [["92.1", V92], ["90.1", "45125a3"], ["88.1", "4e42fcb"]]) {
    const src = git(sha, "tools/gurukul-email.gs"); if (!src) { console.log("  (script " + ver + " is not in this copy of the repository: left out)"); continue; }
    const g = load({ src, start: Date.now() }); g.setList(EMAIL + "," + OTHER);
    const a = await openApp({ script: b => g.post(b) }), p = a.page;
    await tab(p, "certPanel"); await ready(p, "Test Candidate"); await send(p);
    t.check(await p.isVisible("#joinCode") && !(await opts(p)) && g.sent.length === 1, "script " + ver + ": the joining lock works with the ordinary OTP");
    await start(p, "000000" === g.codeOf() ? "000001" : "000000"); t.check(!(await opts(p)), "script " + ver + ": a wrong OTP opens nothing");
    await start(p, g.codeOf());
    const run = JSON.parse(await store(p, "gk_join_run"));
    t.check(await opts(p) === 4 && !run.ap && (await store(p, "gk_cert_access")) === null && await p.evaluate(() => certAccess()) === null && !(await everywhere(p, "v2|")).length, "script " + ver + ": the approval only starts the attempt; it is kept nowhere and opens no certificate");
    const out = a.calls.filter(c => c.action === "sign-out");
    t.check(out.length === 1 && !!out[0].token && (ver === "88.1" || g.post({ action: "cert-log", token: out[0].token, k: "rcm", name: "Test Candidate", pct: 100 }).error === "no-access"), "script " + ver + ": the page ends that approval at the script" + (ver === "88.1" ? " (this script has no sign-out)" : ", so a copied one records no certificate"), out);
    await finish(p, 20);
    const jr = a.calls.filter(c => c.action === "join-result")[0], line = await txt(p, "#joinSent");
    t.check(jr && !("approval" in jr) && (ver === "88.1" ? /could not be sent\. Show this screen/.test(line) : /Result sent/.test(line)), "script " + ver + ": the result " + (ver === "88.1" ? "cannot be sent, and the page says to show the screen" : "goes to the trainer"), line);
    /* QA: the plain message, then the Dashboard sign-in, as before */
    g.clock.now += 61000; g.post({ action: "otp-send", email: EMAIL, name: "Asha Rao" });
    const v = g.post({ action: "otp-verify", email: EMAIL, code: g.codeOf() }), k = g.sent.length;
    await p.evaluate(v => { localStorage.setItem("gk_cert_access", JSON.stringify({ email: v.email, name: "", manager: "", trainee: "Asha Rao", until: Date.now() + 3600000, token: v.token })); certLockRefresh(); }, v);
    await qaPane(p); await p.fill("#qsEmail", EMAIL); await p.click("#qsSend"); await p.waitForTimeout(150);
    t.check(/^The QA sign-in is not ready yet: .*ask your supervisor to sign in to the Dashboard on this device/.test(await txt(p, "#qsErr")) && g.sent.length === k && !(await p.isVisible("#qsCode")), "script " + ver + ": the QA sign-in says to use the Dashboard sign-in, at once and with no mail", await txt(p, "#qsErr"));
    g.clock.now += 61000; const s = g.loginSelf(EMAIL);
    await p.evaluate(s => { localStorage.setItem("gk_dash_access", JSON.stringify({ email: s.email, name: "", token: s.token, until: Date.now() + 3600000 })); certRefresh(); }, s);
    t.check(await qaAdd(p, "S-1") === 1 && !a.errors.length, "script " + ver + ": the Dashboard sign-in still adds QA", a.errors);
    await a.browser.close();
  }
  /* ── new and old files together, for the minutes after a release ── */
  {
    const oldJ = git(V92, "joining.js"), oldH = git(V92, "index.html");
    if (!oldJ || !oldH) console.log("  (version 92 is not in this copy of the repository: the mixed files were left out)");
    else {
      const names = s => new Set([...s.matchAll(/^(?:const|let) (.+)/gm)].reduce((a, m) => a.concat([...m[1].replace(/"(?:[^"\\]|\\.)*"/g, '""').matchAll(/(?:^|, ?)([A-Za-z_$][\w$]*) ?=/g)].map(x => x[1])), []));
      const fns = s => [...s.matchAll(/^(?:async )?function ([\w$]+)/gm)].map(m => m[1]);
      const main = HTML.slice(HTML.lastIndexOf("<script>")), oN = names(oldJ), nN = names(main), clash = [...nN].filter(x => oN.has(x) || fns(oldJ).includes(x)).concat(fns(main).filter(x => oN.has(x)));
      t.check(oN.has("JOINING") && oN.has("CC_NO") && nN.has("QA_OLD_MSG") && !clash.length, "no name in the new page stops the version 92 joining.js, or the other way round", clash);
      const mixed = async (h, j) => { const S = server(), dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "gk93-"));
        fs.readdirSync(ROOT).filter(f => /\.(js|png|webmanifest)$/.test(f)).forEach(f => fs.copyFileSync(path.join(ROOT, f), path.join(dir, f))); fs.writeFileSync(path.join(dir, "index.html"), h); fs.writeFileSync(path.join(dir, "joining.js"), j);
        const a = await openApp({ script: S.handler, url: "file://" + path.join(dir, "index.html") }); a.g = S.g; a.dir = dir; return a; };
      let a = await mixed(HTML, oldJ), p = a.page; await tab(p, "certPanel"); await p.click('#joinKinds [data-jk="exp1"]'); await p.click('#joinAtt [data-ja="first"]'); await p.fill("#joinName", "Test Candidate"); await p.click("#joinStart"); await p.waitForTimeout(100);
      t.check(await opts(p) === 4 && !a.errors.length, "new page, old joining.js: the old box works, no page error", a.errors); await a.browser.close(); fs.rmSync(a.dir, { recursive: true });
      a = await mixed(oldH, JOIN); p = a.page; await tab(p, "certPanel"); await ready(p, "Test Candidate"); await send(p);
      t.check(/Gurukul was just updated\. Reload this page in a few minutes\./.test(await txt(p, "#joinErr")) && !a.calls.length && !a.errors.length && !!(await p.$("#gkWipe")), "old page, new joining.js: a plain message, no page error", a.errors); await a.browser.close(); fs.rmSync(a.dir, { recursive: true });
    }
  }
  /* ── C. the privacy note ── */
  {
    const a = await openCert({ dash: false, context: { viewport: { width: 360, height: 740 } } }), p = a.page, open = () => p.evaluate(() => $("#privBox").open);
    await tab(p, "certPanel");
    const three = async sel => { await p.click(sel); const o = await open(); await p.keyboard.press("Escape"); await p.waitForTimeout(60); return o && !(await open()); };
    const o1 = await three("#joinBody [data-priv]"), o2 = await three("#certBody [data-priv]");
    await p.evaluate(() => certLockNow(true)); const o3 = await three("#certLock [data-priv]");
    await p.evaluate(() => fbOpen()); const o4 = await three("#fbForm [data-priv]"), fb = await p.evaluate(() => !$("#fbWrap").hidden);
    t.check(o1 && o2 && o3 && o4 && fb, "privacy: it opens from the joining box, the Certification page, its lock card and Feedback; Escape closes it and leaves Feedback open", [o1, o2, o3, o4, fb]);
    await p.click("#fbForm [data-priv]");
    const v = await p.evaluate(() => { const d = $("#privBox"), r = d.getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, wide: d.scrollWidth - d.clientWidth, text: d.textContent.replace(/\s+/g, " ") }; });
    t.check(v.over <= 0 && v.inside && v.wide <= 0, "privacy: it fits a 360 px phone", v);
    await p.click("#privClose"); t.check(!(await open()), "privacy: the close button works");
    const num = k => Number(new RegExp("const " + k + " = (\\d+);").exec(GS)[1]);
    t.check(v.text.includes("Only the newest " + num("RECENT_MAX") + ", for up to 1 year") && num("CERT_KEEP_DAYS") === 365 && v.text.includes("Only the newest " + num("JOIN_RECENT_MAX") + ", for up to " + num("JOIN_KEEP_DAYS") + " days") && num("CACHE_LONG") === 21600 && /up to about 6 hours/.test(v.text), "privacy: the list sizes and the times are those of the script");
    t.check(/Why\./.test(v.text) && /On this device\./.test(v.text) && /Who can see it\./.test(v.text) && /correction or a deletion, or to make a complaint, use the Feedback button/.test(v.text) && !/[\u2013\u2014@]|onedrive|https?:|\blaw\b|legal|guarantee/i.test(v.text), "privacy: what, why, where, how long, who, and use the Feedback button; no address and no legal promise");
    t.check(/supervisor or trainer email IDs you type/.test(v.text) && /certificates and QA records stay only for the last person\./.test(v.text) && !/They stay in this browser until/.test(v.text), "privacy: it names the email IDs kept on the device and what a lock removes");
    t.check(!a.errors.length, "privacy: no page error", a.errors); await a.browser.close();
  }
  /* ── words ── */
  const all = HTML + JOIN + fs.readFileSync(path.join(ROOT, "README.md"), "utf8") + fs.readFileSync(path.join(ROOT, "tools/code-notes.md"), "utf8");
  t.check(!/No OTP (is )?needed|open to (everyone|anyone)|no OTP and no sign-in/i.test(all), "nothing says any more that a joining assessment needs no OTP");
  t.done();
})().catch(e => { console.log("  FAIL  page v93 test crashed  ->  " + e.stack); process.exit(1); });
