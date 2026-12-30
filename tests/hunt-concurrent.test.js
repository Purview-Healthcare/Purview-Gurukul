/* Two at once: rapid repeat clicks and Enter presses, two tabs sharing one browser storage, and
   overlapping Dashboard saves. The Apps Script is the real script code behind a mock (gas-harness).
   Made-up data only. A FAIL here is a suspected bug, named in plain English. */
"use strict";
const { suite } = require("./helpers");
const C = require("./cert-common");
const { load } = require("./gas-harness");
const http = require("http"), fs = require("fs"), path = require("path");
/* Two tabs are tested over a local web address, as on the real site. (With file:// pages Chromium hands
   storage between tabs late and unevenly, which would make these checks flaky for no app reason.) */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/json", ".css": "text/css" };
const server = http.createServer((q, r) => { let f = path.join(path.resolve(__dirname, ".."), decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep)) f += "index.html";
  try { const b = fs.readFileSync(f); r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
let URL_ = "";
const wrapQuiz = () => { const orig = mountQuiz; window.__qs = null; mountQuiz = function (area, makeQs, a, b, c, d) { const qs = makeQs(); window.__qs = qs; return orig(area, () => qs, a, b, c, d); }; };
async function openHttp(o) { const a = await C.openCert(o); await a.page.goto(URL_, { waitUntil: "load" }); await a.page.waitForTimeout(300); await a.page.evaluate(wrapQuiz); return a; }
const t = suite("Two at once (concurrency)");
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* a second tab in the same browser (same storage); keeps its quiz questions like openCert does */
async function secondTab(app) {
  const p = await app.context.newPage(); p.setDefaultTimeout(6000);
  p.on("pageerror", e => app.errors.push("tab2: " + e.message));
  await p.goto(URL_, { waitUntil: "load" }); await p.waitForTimeout(300); await p.evaluate(wrapQuiz);
  return p;
}
/* read the saved record; with `want`, wait up to 4 s for another tab's write to show (tabs in one browser hand storage over a moment later) */
const gk = async (p, want) => { await sleep(300); let c; for (let i = 0; i < 16; i++) { c = await p.evaluate(() => JSON.parse(localStorage.getItem("gk_cert") || "{}")); if (!want || want(c)) break; await sleep(250); } return c; };
/* wait until this tab's storage shows what another tab wrote (tabs in one browser see each other's writes a moment later) */
async function seen(p, fnSrc, arg) { for (let i = 0; i < 20; i++) { if (await p.evaluate(fnSrc, arg)) return true; await sleep(250); } return false; }
const firstProc = p => p.evaluate(() => sopClients()[0].id);
async function addClaim(p, ref, score) {
  await p.fill(".certpane:not([hidden]) .qaref", ref); await p.fill(".certpane:not([hidden]) .qascore", String(score));
  await p.click(".certpane:not([hidden]) .qaadd"); await sleep(300);
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); URL_ = "http://127.0.0.1:" + server.address().port + "/index.html";
  /* ── 1. OTP box: repeat clicks and Enter presses ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await p.fill("#clName", "Asha Rao"); await p.fill("#clEmail", C.EMAIL);
    await p.dblclick("#clSend"); await p.waitForTimeout(500);
    t.check(a.g.sent.length === 1 && a.calls.filter(c => c.action === "otp-send").length === 1, "double click on Send OTP sends one OTP mail and one call", { mails: a.g.sent.length });
    t.check(await p.isVisible("#clStep2") && !(await p.isVisible("#clErr")), "after a double click on Send OTP the page shows the code step with no error");
    await a.browser.close();
  }
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await p.fill("#clName", "Asha Rao"); await p.fill("#clEmail", C.EMAIL);
    await p.evaluate(() => { const e = document.querySelector("#clEmail"); for (let i = 0; i < 2; i++) e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }); await p.waitForTimeout(600);
    t.check(a.g.sent.length === 1, "pressing Enter twice in the email box still sends only one OTP mail", { mails: a.g.sent.length });
    const err = (await p.isVisible("#clErr")) ? await p.textContent("#clErr") : "";
    t.check(await p.isVisible("#clStep2") && !err, "pressing Enter twice in the email box does not show a 'sent less than a minute ago' error after the OTP was sent", err);
    const calls = a.calls.filter(c => c.action === "otp-send").length;
    t.check(calls === 1, "pressing Enter twice in the email box makes one otp-send call, not two", { calls });
    await a.browser.close();
  }
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await C.sendOtp(p, C.EMAIL);
    await p.fill("#clCode", a.g.codeOf());
    await p.dblclick("#clVerify"); await p.waitForTimeout(500);
    t.check(a.calls.filter(c => c.action === "otp-verify").length === 1 && await p.isVisible("#certBody"), "double click on Verify makes one verify call and opens Certification");
    await a.browser.close();
  }
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await C.sendOtp(p, C.EMAIL);
    await p.fill("#clCode", a.g.codeOf());
    await p.evaluate(() => { const e = document.querySelector("#clCode"); for (let i = 0; i < 2; i++) e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }); await p.waitForTimeout(600);
    t.check(await p.isVisible("#certBody"), "pressing Enter twice in the code box still opens Certification");
    t.check(a.calls.filter(c => c.action === "otp-verify").length === 1, "pressing Enter twice in the code box sends the code to be checked once", { verifies: a.calls.filter(c => c.action === "otp-verify").length });
    const acc = await p.evaluate(() => JSON.parse(localStorage.getItem("gk_cert_access")));
    t.check(acc && acc.email === C.EMAIL && acc.token, "the access record is intact after two Enter presses on Verify");
    t.check(!a.errors.length, "no page errors from repeated OTP presses", a.errors);
    await a.browser.close();
  }

  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel")); await C.sendOtp(p, C.EMAIL);
    const bad = a.g.codeOf() === "111111" ? "222222" : "111111";
    await p.fill("#clCode", bad);
    await p.evaluate(() => { const e = document.querySelector("#clCode"); for (let i = 0; i < 2; i++) e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
    await p.waitForTimeout(600);
    const msg = await p.textContent("#clErr");
    t.check(/4 tries left/.test(msg), "one wrong OTP typed and sent with a double Enter uses up one try, not two (4 tries left)", msg);
    await a.browser.close();
  }
  /* ── 2. Start assessment, finish, print: repeat clicks ── */
  {
    const a = await C.openCert({}); const p = a.page;
    await C.showCert(p, "rcm");
    await p.fill("#certName", "Asha Rao");
    await p.dblclick(".certpane:not([hidden]) .cstart");
    t.check(await p.evaluate(() => document.querySelectorAll(".certpane:not([hidden]) .dq").length) === 1, "double click on Start assessment opens one quiz, not two");
    // answer everything right, then try to click "See results" many times at once
    const r = await p.evaluate(() => {
      const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs;
      for (let i = 0; i < qs.length; i++) {
        const o = area.querySelectorAll(".opt"); o[qs[i].correct].click(); o[(qs[i].correct + 1) % 4].click();   // a second click on another option must be ignored
        if (i < qs.length - 1) area.querySelector(".dqnext").click();
      }
      return { score: area.querySelector(".score").textContent };
    });
    t.check(/Score: 20 \/ 20/.test(r.score), "clicking a second option after answering does not change the score", r);
    await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .dqnext").click());
    await p.waitForTimeout(500);
    const logs = a.calls.filter(c => c.action === "cert-log");
    t.check(logs.length === 1, "finishing one passed assessment logs one certificate on the Dashboard", { logs: logs.length });
    t.check(a.g.props.get("CERTS_rcm") && JSON.parse(a.g.props.get("CERTS_rcm")).n === 1, "the Dashboard counts that pass once");
    await p.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .cprint"); b.click(); b.click(); });
    await p.waitForTimeout(200);
    t.check(a.calls.filter(c => c.action === "cert-log").length === 1, "printing a normal certificate twice does not count it again on the Dashboard");
    // run it again with the same score: no new certificate, no new count
    await p.evaluate(() => document.querySelector(".certpane:not([hidden]) .dqagain").click());
    await p.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs;
      for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    await p.waitForTimeout(400);
    t.check(a.calls.filter(c => c.action === "cert-log").length === 1, "passing again with the same score does not add to the Dashboard count");
    t.check(!a.errors.length, "no page errors in the start and finish clicks", a.errors);
    await a.browser.close();
  }

  /* ── 3. QA claims: repeat clicks, and the QA certificate printed twice ── */
  {
    const a = await C.openCert({}); const p = a.page; const pid = await firstProc(p);
    await p.evaluate(pid => { const c = certLoad(); c.train["proc:" + pid] = { name: "Asha Rao", date: "1 November 2026", score: 18, n: 20, pct: 90, id: "GK-T-1" }; certSave(c); }, pid);
    await C.showCert(p, "qa", pid); await p.waitForTimeout(100);
    await p.fill(".certpane:not([hidden]) .qaref", "CLM-1"); await p.fill(".certpane:not([hidden]) .qascore", "98");
    await p.dblclick(".certpane:not([hidden]) .qaadd");
    t.check((await gk(p)).qa[pid].rows.length === 1, "double click on Add claim adds the claim once");
    await p.fill(".certpane:not([hidden]) .qaref", "CLM-2"); await p.fill(".certpane:not([hidden]) .qascore", "97");
    await p.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .qaadd"); b.click(); b.click(); });
    t.check((await gk(p)).qa[pid].rows.length === 2, "two quick clicks on Add claim add one claim, not two");
    await p.fill(".certpane:not([hidden]) .qaref", "clm-2"); await p.fill(".certpane:not([hidden]) .qascore", "50");
    await p.click(".certpane:not([hidden]) .qaadd");
    t.check((await gk(p)).qa[pid].rows.length === 2, "the same claim reference in other letter case is refused");
    for (const [r, s] of [["CLM-3", 96], ["CLM-4", 99], ["CLM-5", 100]]) await addClaim(p, r, s);
    const st = await p.evaluate(pid => qaStats(certLoad(), pid), pid);
    t.check(st.n === 5 && Math.abs(st.avg - 98) < 1e-9, "five claims average to the right QA score", { n: st.n, avg: st.avg });
    await p.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .cprint"); b.click(); b.click(); });
    await p.waitForTimeout(400);
    const q = (await gk(p)).qa[pid];
    t.check(q.id && a.calls.filter(c => c.action === "cert-log").length === 1, "printing the QA certificate twice in a row counts it once on the Dashboard", { logs: a.calls.filter(c => c.action === "cert-log").length });
    await p.evaluate(() => { const b = document.querySelector(".certpane:not([hidden]) .cprint"); b.click(); });
    await p.waitForTimeout(200);
    t.check((await gk(p)).qa[pid].id === q.id, "printing the QA certificate again keeps the same certificate number");
    await a.browser.close();
  }

  /* ── 3b. the first Dashboard count of a QA certificate fails: the next print tries again, once it goes through no more ── */
  {
    let failLog = true;
    const a = await C.openCert({ over: async body => body.action === "cert-log" && failLog ? { ok: false, error: "network" } : undefined }); const p = a.page; const pid = await firstProc(p);
    await p.evaluate(pid => { const c = certLoad(); c.train["proc:" + pid] = { name: "Asha Rao", date: "1 November 2026", score: 18, n: 20, pct: 90, id: "GK-T-1" }; certSave(c); }, pid);
    await C.showCert(p, "qa", pid); await p.waitForTimeout(100);
    for (const [r, sc] of [["CLM-1", 98], ["CLM-2", 97], ["CLM-3", 96], ["CLM-4", 99], ["CLM-5", 100]]) await addClaim(p, r, sc);
    const logs = () => a.calls.filter(c => c.action === "cert-log").length;
    await p.click(".certpane:not([hidden]) .cprint"); await sleep(500);
    const q1 = (await gk(p)).qa[pid];
    const n1 = logs();   // the issue and its automatic email each try once
    t.check(q1.id && q1.nolog === true && n1 >= 1 && n1 <= 2, "a QA certificate whose first count failed is marked as not yet counted", { q1, logs: n1 });
    failLog = false;
    await p.click(".certpane:not([hidden]) .cprint"); await sleep(500);
    const q2 = (await gk(p)).qa[pid];
    const n2 = logs();
    t.check(q2.id === q1.id && !q2.nolog && n2 === n1 + 1, "the next print counts it on the Dashboard and keeps the same number", { q2, logs: n2 });
    await p.click(".certpane:not([hidden]) .cprint"); await sleep(400);
    t.check(logs() === n2, "after it is counted, printing again does not count it again", logs());
    t.check(!a.errors.length, "no page errors (QA count retry)", a.errors);
    await a.browser.close();
  }
  {
    /* a QA certificate issued before this change (no nolog mark) is never counted a second time */
    const a = await C.openCert({}); const p = a.page; const pid = await firstProc(p);
    await p.evaluate(pid => { const c = certLoad(); c.train["proc:" + pid] = { name: "Asha Rao", date: "1 November 2026", score: 18, n: 20, pct: 90, id: "GK-T-1" };
      c.qa[pid] = { rows: [1, 2, 3, 4, 5].map(i => ({ ref: "CLM-" + i, date: "2026-11-02", score: 98 })), id: "GK-Q-OLD1", issued: "2 November 2026", reviewer: "" }; certSave(c); }, pid);
    await C.showCert(p, "qa", pid); await p.waitForTimeout(100);
    await p.click(".certpane:not([hidden]) .cprint"); await sleep(400);
    t.check(a.calls.filter(c => c.action === "cert-log").length === 0, "printing an older QA certificate does not count it again");
    await a.browser.close();
  }

  /* ── 4. Two tabs, one storage: nothing is lost ── */
  {
    const a = await openHttp({}); const A = a.page; const pid = await firstProc(A);
    await A.evaluate(() => showPanel("certPanel"));
    const B = await secondTab(a); await B.evaluate(() => showPanel("certPanel"));
    // both tabs are open before either does anything (each holds an old picture of the data)
    await C.showCert(A, "rcm"); await C.showCert(B, "denials");
    const ra = await C.takeTest(A, "Asha Rao", "all"); await sleep(400);
    const rb = await C.takeTest(B, "Asha Rao", 17); await sleep(400);
    t.check(ra.n === 20 && rb.n === 20, "tab A and tab B each take a 20 question assessment");
    const c1 = await gk(A, c => c.train && c.train.denials);
    t.check(c1.train.rcm && c1.train.rcm.pct === 100 && c1.train.denials && c1.train.denials.pct === 85, "passes from two open tabs both survive in storage (RCM Basics 100, Denials 85)", { train: Object.keys(c1.train), last: Object.keys(c1.last) });
    t.check(c1.last.rcm && c1.last.denials, "the last attempts from both tabs are kept");
    /* both tabs carry the same one-assessment approval, and one approval records one certificate */
    const logs = a.calls.filter(c => c.action === "cert-log").length, counted = ["rcm", "denials"].reduce((n, k) => n + (JSON.parse(a.g.props.get("CERTS_" + k) || "{}").n || 0), 0);
    t.check(logs === 2 && counted === 1, "one approval used in two tabs: both passes are sent, the Dashboard counts only one certificate", { logs, counted });
    // QA in both tabs on the same process, plus process training in tab A
    await A.evaluate(pid => { const c = certLoad(); c.train["proc:" + pid] = { name: "Asha Rao", date: "1 November 2026", score: 18, n: 20, pct: 90, id: "GK-T-2" }; certSave(c); }, pid);
    await C.showCert(A, "qa", pid); await C.showCert(B, "qa", pid);
    await addClaim(A, "A-1", 96); await addClaim(B, "B-1", 97); await addClaim(A, "A-2", 98); await addClaim(B, "B-2", 99);
    const c2 = await gk(A, c => c.qa && c.qa[pid] && c.qa[pid].rows.length >= 4);
    t.check(c2.qa[pid].rows.map(r => r.ref).sort().join() === "A-1,A-2,B-1,B-2", "QA claims added in two tabs all survive", c2.qa[pid].rows.map(r => r.ref));
    t.check(c2.train.rcm && c2.train.denials && c2.last.rcm, "adding QA claims in a second tab does not erase the passes saved earlier");
    // the same claim reference typed in both tabs
    await addClaim(A, "DUP-1", 96); await addClaim(B, "DUP-1", 90);
    t.check((await gk(A)).qa[pid].rows.filter(r => r.ref === "DUP-1").length === 1, "the same claim reference added in both tabs is kept once");
    // reload both: counts agree
    await sleep(1200); await A.reload(); await B.reload(); await A.waitForTimeout(800);
    const sa = await A.evaluate(() => JSON.stringify(certLoad())), sb = await B.evaluate(() => JSON.stringify(certLoad()));
    t.check(sa === sb, "after reload both tabs read the same saved certification record", [sa.slice(0,500), sb.slice(0,500)]);
    t.check(!a.errors.length, "no page errors with two tabs", a.errors);
    await a.browser.close();
  }
  {
    // a lower later pass in another tab must not replace a higher earlier pass
    const a = await openHttp({}); const A = a.page;
    const B = await secondTab(a);
    await C.showCert(A, "rcm"); await C.showCert(B, "rcm");
    await C.takeTest(A, "Asha Rao", "all"); await seen(B, () => !!(JSON.parse(localStorage.getItem("gk_cert") || "{}").train || {}).rcm); await C.takeTest(B, "Asha Rao", 16); await sleep(600);
    const c = await gk(A);
    t.check(c.train.rcm.pct === 100 && c.last.rcm.pct === 80, "a later 80% in another tab keeps the 100% certificate, and records 80% as the last attempt", { train: c.train.rcm && c.train.rcm.pct, last: c.last.rcm && c.last.rcm.pct });
    t.check(JSON.parse(a.g.props.get("CERTS_rcm")).n === 1, "that later lower pass is not counted on the Dashboard", JSON.parse(a.g.props.get("CERTS_rcm")));
    await a.browser.close();
  }
  {
    // QA row removed from a table that another tab has already changed
    const a = await openHttp({}); const A = a.page; const pid = await firstProc(A);
    await A.evaluate(pid => { const c = certLoad(); c.train["proc:" + pid] = { name: "Asha Rao", date: "1 November 2026", score: 18, n: 20, pct: 90, id: "GK-T-3" }; certSave(c); }, pid);
    await C.showCert(A, "qa", pid);
    for (const [r, s] of [["R-A", 96], ["R-B", 97], ["R-C", 98]]) await addClaim(A, r, s);
    const B = await secondTab(a); await B.evaluate(() => showPanel("certPanel")); await C.showCert(B, "qa", pid);
    // tab A deletes the first claim (R-A); tab B still shows R-A, R-B, R-C
    await A.click(".certpane:not([hidden]) .qatable .xrow[data-i='0']");
    await seen(B, pid => (JSON.parse(localStorage.getItem("gk_cert") || "{}").qa[pid].rows || []).length === 2, pid);
    const bRows = await B.evaluate(() => [...document.querySelectorAll(".certpane:not([hidden]) .qatable tbody tr")].map(r => r.cells[0].textContent));
    t.check(bRows.join() === "R-A,R-B,R-C", "tab B still shows its older list of three claims (setup)", bRows);
    // tab B deletes R-B (its row 2 of 3)
    await B.click(".certpane:not([hidden]) .qatable .xrow[data-i='1']");
    const left = (await gk(A)).qa[pid].rows.map(r => r.ref);
    t.check(left.join() === "R-C", "deleting the claim R-B from an old list removes R-B and not another claim", { left });
    await a.browser.close();
  }
  {
    // read ticks from two tabs
    const a = await openHttp({ signedIn: false }); const A = a.page; const B = await secondTab(a);
    const ids = await A.evaluate(() => B_LESSONS.slice(0, 3).map(l => l.id));
    await A.evaluate(id => { showPanel("basicsPanel"); openLesson(id); }, ids[0]);
    await B.evaluate(id => { showPanel("basicsPanel"); openLesson(id); }, ids[1]);
    await A.click("#basicsTree details.les[data-id='" + ids[0] + "'] [data-mark]");
    await B.click("#basicsTree details.les[data-id='" + ids[1] + "'] [data-mark]");
    const read = await A.evaluate(() => JSON.parse(localStorage.getItem("gk_basics_read")));
    t.check(read.includes(ids[0]) && read.includes(ids[1]), "topics ticked read in two tabs are both kept", read);
    // both tabs show topic 3 as unread; tab A ticks it, then tab B clicks "Mark as read" on its old view
    await A.evaluate(id => openLesson(id), ids[2]); await B.evaluate(id => openLesson(id), ids[2]);
    await A.click("#basicsTree details.les[data-id='" + ids[2] + "'] [data-mark]");
    await seen(B, id => JSON.parse(localStorage.getItem("gk_basics_read") || "[]").includes(id), ids[2]);
    const label = await B.textContent("#basicsTree details.les[data-id='" + ids[2] + "'] [data-mark]");
    await B.click("#basicsTree details.les[data-id='" + ids[2] + "'] [data-mark]");
    const after = await A.evaluate(() => JSON.parse(localStorage.getItem("gk_basics_read")));
    t.check(/Mark as read/.test(label) && after.includes(ids[2]), "clicking 'Mark as read' in a tab with an old view leaves the topic marked read", { label: label.trim(), stillRead: after.includes(ids[2]) });
    t.check(!a.errors.length, "no page errors from ticking topics in two tabs", a.errors);
    await a.browser.close();
  }

  /* ── 5. Dashboard: overlapping saves on one row ── */
  const slowFirstSave = { n: 0 };
  {
    const a = await C.openCert({ over: async (body, g) => {
      if (body.action === "dash-save") { const first = ++slowFirstSave.n === 1; const r = g.post(body); if (first) await sleep(900); return r; }
    } });
    const p = a.page; await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    const id = await p.evaluate(() => dashItems()[0].id);
    const fill = async (reason, mgr) => { await p.evaluate(id => dashEdit(id), id); await p.waitForTimeout(80);
      await p.click("#dashEdit .dseg label.no"); await p.fill("#dashEdit textarea[name=dreason]", reason); await p.fill("#dashEdit input[name=dmanager]", mgr); };
    await fill("first reason", "Mgr One"); await p.click("#dashEdit button[type=submit]");
    t.check(await p.isDisabled("#dashEdit button[type=submit]"), "while a Dashboard save is pending its Save button is disabled");
    await p.press("#dashEdit input[name=dmanager]", "Enter"); await p.waitForTimeout(50);
    t.check(slowFirstSave.n === 1, "pressing Enter in a field during a pending save does not send a second save", { saves: slowFirstSave.n });
    await p.keyboard.press("Escape"); await p.focus("#dashEdit textarea[name=dreason]").catch(() => {});
    await p.evaluate(() => document.querySelector("#dashEdit form") && document.querySelector("#dashEdit form").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    t.check(await p.evaluate(() => !document.querySelector("#dashEdit form")), "Escape closes the edit box while a save is pending");
    await fill("second reason", "Mgr Two"); await p.click("#dashEdit button[type=submit]"); await p.waitForTimeout(250);
    t.check(await p.evaluate(id => DASH.projects[id].reason, id) === "second reason", "the second quick save shows on screen once it answers", await p.evaluate(id => DASH.projects[id].reason, id));
    await p.waitForTimeout(1000);   // the slow answer to the first save arrives now
    const stored = JSON.parse(a.g.props.get("DASH_PROJECTS"))[id];
    const shown = await p.evaluate(id => DASH.projects[id], id);
    t.check(stored.reason === "second reason", "the stored row is the second save (the last one to reach the script)", stored.reason);
    t.check(shown.reason === stored.reason && shown.manager === stored.manager, "after both saves answer, the row on screen matches the stored row", { stored: [stored.reason, stored.manager], shown: [shown.reason, shown.manager] });
    const card = await p.evaluate(id => document.querySelector("#dashProjects").textContent, id);
    t.check(card.includes(stored.reason) || !card.includes("first reason"), "the project card on the Dashboard does not show the older reason", card.slice(0, 200));
    t.check(!a.errors.length, "no page errors with two overlapping Dashboard saves", a.errors);
    await a.browser.close();
  }
  {
    // a Refresh that was answered from data older than a save that finished meanwhile
    let loads = 0;
    const a = await C.openCert({ over: async (body, g) => {
      if (body.action === "dash-get") { const n = ++loads; const r = g.post(body); if (n === 2) await sleep(900); return r; }
    } });
    const p = a.page; await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    const id = await p.evaluate(() => dashItems()[0].id);
    await p.evaluate(() => dashLoad(true));          // the second load: taken from the script now, answered late
    await p.waitForTimeout(100);
    await p.evaluate(id => dashEdit(id), id); await p.waitForTimeout(80);
    await p.click("#dashEdit .dseg label.no"); await p.fill("#dashEdit textarea[name=dreason]", "saved while refreshing");
    await p.click("#dashEdit button[type=submit]"); await p.waitForTimeout(300);
    t.check(await p.evaluate(id => DASH.projects[id] && DASH.projects[id].reason, id) === "saved while refreshing", "a saved row shows on screen as soon as the save answers");
    await p.waitForTimeout(1000);
    const shown = await p.evaluate(id => DASH.projects[id] && DASH.projects[id].reason, id);
    t.check(shown === "saved while refreshing", "a slow Refresh that left before the save does not put the old row back on screen", { shown });
    await a.browser.close();
  }
  {
    // Dashboard Sign out while a save is pending
    let n = 0;
    const a = await C.openCert({ over: async (body, g) => { if (body.action === "dash-save") { const r = g.post(body); await sleep(700); return r; } } });
    const p = a.page; await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(400);
    const id = await p.evaluate(() => dashItems()[0].id);
    await p.evaluate(id => dashEdit(id), id); await p.waitForTimeout(80);
    await p.click("#dashEdit .dseg label.other"); await p.fill("#dashEdit textarea[name=dreason]", "tracked live"); await p.click("#dashEdit button[type=submit]");
    await p.evaluate(() => { document.querySelector("#dashSignOut").click(); });
    await p.waitForTimeout(1000);
    t.check(JSON.parse(a.g.props.get("DASH_PROJECTS"))[id].status === "other", "a save sent just before Sign out still reaches the script");
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(200);
    t.check(await p.isVisible("#dashLock") && !(await p.isVisible("#dashBody")), "after Sign out the Dashboard stays locked even though a save answered later");
    t.check(await p.evaluate(() => !dashAccess() && localStorage.getItem("gk_dash_access") === null), "after Sign out there is still no Dashboard sign-in when the pending save answers");
    t.check(!a.errors.length, "no page errors from Sign out during a pending save", a.errors);
    await a.browser.close();
  }
  {
    // two people, two tabs, one row: the second form was filled in from an old copy
    const a = await openHttp({}); const A = a.page;
    await A.evaluate(() => showPanel("dashPanel")); await A.waitForTimeout(400);
    const B = await secondTab(a); await B.evaluate(() => showPanel("dashPanel")); await B.waitForTimeout(400);
    const id = await A.evaluate(() => dashItems()[0].id);
    await A.evaluate(id => dashEdit(id), id); await A.waitForTimeout(80);
    await A.click("#dashEdit .dseg label.no"); await A.fill("#dashEdit textarea[name=dreason]", "SOP under revision"); await A.fill("#dashEdit input[name=dmanager]", "Mgr A");
    await A.click("#dashEdit button[type=submit]"); await A.waitForTimeout(300);
    await B.evaluate(id => dashEdit(id), id); await B.waitForTimeout(80);
    await B.fill("#dashEdit input[name=dtl]", "TL from B");
    const preB = await B.inputValue("#dashEdit input[name=dmanager]");
    await B.click("#dashEdit .dseg label.yes");
    await B.click("#dashEdit button[type=submit]"); await B.waitForTimeout(300);
    const stored = JSON.parse(a.g.props.get("DASH_PROJECTS"))[id];
    // info only, R2-3 owner decision: a stale edit form replaces the whole row.
    t.info(stored.manager === "Mgr A", "a second person's save of another field keeps the manager the first person just saved", { preB, stored: stored.manager });
    await a.browser.close();
  }
  {
    // two quick saves on different rows both stay (script side, no page)
    const g = load({ start: Date.now() }); g.setList(C.EMAIL);
    const v = g.loginSelf(C.EMAIL);
    const s1 = g.post({ action: "dash-save", token: v.token, id: "abw", status: "no", reason: "one" });
    const s2 = g.post({ action: "dash-save", token: v.token, id: "hagion", status: "yes" });
    const s3 = g.post({ action: "dash-save", token: v.token, id: "abw", status: "other", reason: "three" });
    const all = JSON.parse(g.props.get("DASH_PROJECTS"));
    t.check(s1.ok && s2.ok && s3.ok && all.hagion.status === "yes" && all.abw.reason === "three", "script: saves on two rows keep both, and the later save on the same row wins");
    const get = g.post({ action: "dash-get", token: v.token });
    t.check(get.ok && get.projects.abw.status === "other" && get.projects.hagion.status === "yes", "script: dash-get right after the saves returns the final rows");
    g.post({ action: "cert-log", token: g.oneToken(C.EMAIL, "Asha"), k: "rcm", name: "Asha", pct: 90 });
    g.post({ action: "cert-log", token: g.oneToken(C.EMAIL, "Asha"), k: "denials", name: "Asha", pct: 90 });
    const d = g.post({ action: "dash-get", token: v.token });
    t.check(d.counts.rcm.n === 1 && d.counts.denials.n === 1 && d.holders.all === 1, "script: two logs by one person count two certificates and one holder");
  }

  /* ── 6. Feedback: repeat clicks and typing while it sends ── */
  {
    let sends = 0;
    const a = await C.openCert({ signedIn: false, over: async body => { if (body.message) { sends++; await sleep(700); return { ok: true }; } } });
    const p = a.page;
    await p.evaluate(() => fbOpen()); await p.fill("#fbMsg", "The Ask tab is great");
    await p.check("#fbPhi"); await p.dblclick("#fbSend"); await p.waitForTimeout(100);
    await p.fill("#fbMsg", "A second thought typed while it is sending");
    await p.waitForTimeout(1000);
    t.check(sends === 1, "double click on Send feedback sends one email", { sends });
    t.check(await p.isVisible("#fbDone"), "the thank you box shows after the send");
    await p.click("#fbAgain");
    t.check((await p.inputValue("#fbMsg")).includes("second thought"), "text typed while feedback was sending is not wiped when the send finishes", await p.inputValue("#fbMsg"));
    t.check(!a.errors.length, "no page errors from feedback clicks", a.errors);
    await a.browser.close();
  }
  server.close();
  t.done();
})().catch(e => { console.log("  FAIL  hunt-concurrent crashed  ->  " + e.stack); process.exitCode = 1; });
