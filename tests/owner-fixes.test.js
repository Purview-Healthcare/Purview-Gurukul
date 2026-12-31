/* Regression checks for the owner-approved items from the December 2026 QA report (N1 to N12).
   Made-up data only (example.com, made-up names); the email script runs in the local harness and
   no outside service is called. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite, serveApp } = require("./helpers");
const C = require("./cert-common");
const { load } = require("./gas-harness");
const A = "asha@example.com", OUT = "zed@example.com";
const t = suite("Owner fixes: privacy, OTP limits, QA supervisor, readiness, lock, page policy");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

(async () => {
  /* N1: the old QA reports are gone, and nothing links to them */
  t.check(!fs.existsSync(path.join(ROOT, "docs", "qa")), "N1: the docs/qa folder of old QA reports is removed");
  const linkers = ["README.md", "index.html", "sw.js"].concat(fs.readdirSync(path.join(ROOT, "tests")).map(f => "tests/" + f)).filter(f => f !== "tests/owner-fixes.test.js" && /docs\/qa/.test(read(f)));
  t.check(!linkers.length, "N1: no file links to docs/qa", linkers);

  /* N2: update entries and source lines name a role, never a staff first name */
  const content = fs.readdirSync(ROOT).filter(f => /^(sops|spec)-.*\.js$/.test(f));
  const bys = [], named = [];
  content.forEach(f => { const s = read(f);
    (s.match(/[{,]\s*by:"[^"]*"/g) || []).forEach(m => bys.push(f + " " + m));
    (s.match(/(?:confirmed|shared) by (?!the\b)[A-Z][a-z]+\b/g) || []).forEach(m => named.push(f + " " + m));
    (s.match(/ex:"[A-Z][a-z]+(?: [a-z]+)*, \d{1,2} [A-Z][a-z]+ \d{4}:/g) || []).filter(m => !/^ex:"(?:Meeting|Client|Purview|Confirmed|Update)\b/.test(m)).forEach(m => named.push(f + " " + m)); });
  t.check(bys.length > 0 && bys.every(b => /by:"(?:client team lead|client team|Purview team)"/.test(b)), "N2: every update's 'by' is a role (client team lead, client team or Purview team)", bys);
  t.check(!named.length, "N2: no 'confirmed by' or 'shared by' line names a person", named);

  /* N4: an email ID that is not on the list is answered like one that is, and the status page shows no count */
  {
    const g = load(); g.setList(A + ",bala@example.com");
    const shape = r => Object.keys(r).sort().join() + "|" + r.ok + "|" + r.minutes + "|" + (/^[a-f0-9]{16}$/.test(r.rid));
    const inList = g.post({ action: "otp-send", email: A }), outList = g.post({ action: "otp-send", email: OUT });
    t.check(shape(inList) === shape(outList) && g.sent.length === 1 && g.sent[0].to === A, "N4: otp-send for an email not on the list replies exactly like a listed one, and sends no mail", { inList, outList });
    const inSelf = g.post({ action: "otp-send", email: "bala@example.com", purpose: "self" }), outSelf = g.post({ action: "otp-send", email: "yan@example.com", purpose: "self" });
    t.check(shape(inSelf) === shape(outSelf) && g.sent.length === 2, "N4: the same for a Dashboard sign-in OTP", { inSelf, outSelf });
    const wrong = g.codeOf() === "000000" ? "111111" : "000000";
    const vIn = g.post({ action: "otp-verify", email: A, code: wrong, rid: inList.rid }), vOut = g.post({ action: "otp-verify", email: OUT, code: g.codeOf(), rid: outList.rid });
    t.check(JSON.stringify(vIn) === JSON.stringify(vOut) && vIn.error === "wrong", "N4: otp-verify gives the same 'wrong' answer for a mistyped code and for an email not on the list", { vIn, vOut });
    let lastOut; for (let i = 0; i < 4; i++) lastOut = g.post({ action: "otp-verify", email: OUT, code: String(100000 + i), rid: outList.rid });
    t.check(lastOut.error === "too-many" && g.post({ action: "otp-verify", email: OUT, code: "123456", rid: outList.rid }).error === "expired", "N4: tries run out the same way for an email not on the list", lastOut);
    t.check(g.post({ action: "otp-send", email: OUT }).error === "wait" && g.post({ action: "otp-send", email: A }).error === "wait", "N4: the wait between requests is the same for both");
    t.check(!("approved" in g.get()) && !/\b2\b/.test(JSON.stringify(g.get())), "N4: the public GET no longer shows how many are approved", g.get());
    /* the same limits for both: 60 an hour per supervisor, 6 per team member, 6 Dashboard sign-ins; no mail for the unlisted one */
    const runLimits = (email) => {
      const x = load({ sleepMoves: true }); x.setList(A); const out = {}; let r;
      for (let i = 0; i < 7; i++) { r = x.post({ action: "otp-send", email, name: "Ravi Kumar" }); x.clock.now += 61000; }
      out.person = Object.assign({}, r);
      for (let i = 0; i < 54; i++) { r = x.post({ action: "otp-send", email, name: "Trainee " + "ABCDEFGHIJ"[Math.floor(i / 10)] + "ABCDEFGHIJ"[i % 10] }); x.clock.now += 20000; }
      out.last = r.ok; out.batch = Object.assign({}, x.post({ action: "otp-send", email, name: "Trainee Zz" }));
      for (let i = 0; i < 7; i++) { r = x.post({ action: "otp-send", email, purpose: "self" }); x.clock.now += 61000; }
      out.self = Object.assign({}, r);
      out.padded = x.slept.length === 66 && x.slept.every(ms => ms >= 2500 && ms < 3000);
      return { out, mails: x.sent.length };
    };
    const inL = runLimits(A), outL = runLimits(OUT);
    t.check(JSON.stringify(inL.out) === JSON.stringify(outL.out) && inL.out.person.error === "limit-person" && inL.out.last === true && inL.out.batch.error === "limit" && inL.out.self.error === "limit" && inL.out.padded && outL.out.padded && inL.mails === 66 && outL.mails === 0, "N4: an email not on the list meets the same limits (limit-person, 60 per supervisor, 6 Dashboard sign-ins) with the same replies and padding, and no mail", { inL, outL });
    const gs = read("tools/gurukul-email.gs");
    t.check(!/error: "not-allowed"/.test(gs), "N4: the script never answers not-allowed");
  }
  /* N5: the OTP is in the body only */
  {
    const g = load(); g.setList(A);
    g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); const m1 = g.sent[0], c1 = g.codeOf();
    g.post({ action: "otp-send", email: A, purpose: "self" }); const m2 = g.sent[1], c2 = g.codeOf();
    t.check(m1.subject === "Purview Gurukul OTP for Ravi Kumar" && !/\d/.test(m1.subject) && m1.body.indexOf(c1) > 0 && m1.htmlBody.indexOf(c1) > 0, "N5: the assessment OTP is in the body, never in the subject", m1.subject);
    t.check(m2.subject === "Do NOT share: your own Gurukul Dashboard sign-in code" && !/\d/.test(m2.subject) && m2.body.indexOf(c2) > 0, "N5: the Dashboard OTP is in the body, never in the subject", m2.subject);
  }
  /* N6: at most 60 assessment OTP emails per supervisor per hour and 80 in 6 hours, 6 per team member per supervisor per hour,
     6 Dashboard sign-in OTPs per email ID per hour, a high safety stop per 10 minutes overall, and the wait stays */
  {
    const gs = read("tools/gurukul-email.gs");
    t.check(/const OTP_PER_HOUR = 6;/.test(gs) && /const OTP_PER_SUPERVISOR = 60;/.test(gs) && /const OTP_PER_SUPERVISOR_LONG = 80;/.test(gs) && /const OTP_BURST = 300;/.test(gs) && /const OTP_BURST_SELF = 100;/.test(gs) && /const OTP_SELF_RESERVE = 10;/.test(gs) && /const OTP_GAP = 60;/.test(gs), "N6: the limits are named constants: 60 an hour and 80 in 6 hours per supervisor, 6 an hour per team member and per Dashboard sign-in, 300 assessment and 100 Dashboard requests in 10 minutes overall, 10 emails kept for Dashboard sign-in, 60 seconds between requests");
    const g = load(); g.setList(A); const r = [];
    for (let i = 0; i < 61; i++) { r.push(g.post({ action: "otp-send", email: A, name: "Trainee " + "ABCDEFGHIJ"[Math.floor(i / 10)] + "ABCDEFGHIJ"[i % 10] })); g.clock.now += 20000; }
    t.check(r.slice(0, 60).every(x => x.ok) && r[60].error === "limit" && g.sent.length === 60, "N6: the 61st assessment OTP email to one supervisor in an hour is refused", r.map(x => x.ok || x.error).slice(58));
    const p = load(); p.setList(A); const pr = [];
    for (let i = 0; i < 7; i++) { pr.push(p.post({ action: "otp-send", email: A, name: "Ravi Kumar" })); p.clock.now += 61000; }
    t.check(pr.slice(0, 6).every(x => x.ok) && pr[6].error === "limit-person" && p.sent.length === 6, "N6: the 7th OTP email for one team member to one supervisor in an hour is refused (limit-person)", pr.map(x => x.ok || x.error));
    const s = load(); s.setList(A); const sr = [];
    for (let i = 0; i < 7; i++) { sr.push(s.post({ action: "otp-send", email: A, purpose: "self" })); s.clock.now += 61000; }
    t.check(sr.slice(0, 6).every(x => x.ok) && sr[6].error === "limit" && s.sent.length === 6, "N6: the 7th Dashboard sign-in OTP email to one email ID in an hour is refused", sr.map(x => x.ok || x.error));
    const h = load(); const many = []; for (let i = 0; i < 301; i++) many.push("p" + i + "@example.com"); h.setList(many.join(","));
    const h2 = load({ quotaLeft: 1000 }); h2.setList(many.join(","));
    const out = many.map(e => h2.post({ action: "otp-send", email: e }));
    t.check(out.slice(0, 300).every(x => x.ok) && out[300].error === "busy" && h2.sent.length === 300, "N6: the 301st OTP request in 10 minutes for everyone is refused (a safety stop)", out.map(x => x.ok || x.error).slice(298));
    const k = load(); k.setList(A); k.post({ action: "otp-send", email: A, name: "Ravi Kumar" });
    t.check(k.post({ action: "otp-send", email: A, name: "Ravi Kumar" }).error === "wait", "N6: the wait between two requests from the same person is kept");
  }
  /* N7 (script): QA certificates need the supervisor's own sign-in */
  {
    const g = load(); g.setList(A);
    const one = g.login(A); g.clock.now += 61000; const sup = g.loginSelf(A);
    const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 32)]).toString("base64");
    const l1 = g.post({ action: "cert-log", token: one.token, k: "qa:abw", name: "Test Person", pct: 98 }), m1 = g.post({ action: "cert-mail", token: one.token, k: "qa:abw", name: "Test Person", pdf });
    const l2 = g.post({ action: "cert-log", token: sup.token, k: "qa:abw", name: "Test Person", pct: 98 }), m2 = g.post({ action: "cert-mail", token: sup.token, k: "qa:abw", name: "Test Person", pdf });
    t.check(l1.error === "no-access" && m1.error === "no-access" && l2.ok && m2.ok, "N7: cert-log and cert-mail for a QA certificate need the supervisor's own sign-in (sup token)", { l1, m1, l2: l2.ok, m2: m2.ok });
  }

  /* N7, N8, N10 (page): QA rows and the Quality certificate need the supervisor's own sign-in */
  {
    const pane = ".certpane:not([hidden])";
    const a = await C.openCert({ dash: false }), p = a.page;   // a trainee's one-assessment approval only
    await p.evaluate(() => { const c = certLoad(); c.name = "Asha Rao"; c.train["proc:abw"] = { name: "Asha Rao", date: certDate(), score: 20, n: 20, pct: 100, id: "GK-P-ABW-T1" }; certSave(c); CERT_PROC = "abw"; showPanel("certPanel"); certShow("qa"); });
    t.check(await p.isVisible(pane + " .qasup") && /Ask your supervisor to sign in to the Dashboard/.test(await p.textContent(pane + " .qasup")), "N7: with a trainee approval only, the QA pane says the supervisor must sign in", await p.textContent(pane + " .qasup"));
    await p.fill(pane + " .qaref", "CLM-1001"); await p.fill(pane + " .qascore", "98"); await p.click(pane + " .qaadd"); await p.waitForTimeout(100);
    const noAdd = await p.evaluate(() => ({ rows: (certLoad().qa.abw || { rows: [] }).rows.length, note: document.querySelector(".certpane:not([hidden]) .cnote").textContent }));
    t.check(noAdd.rows === 0 && /Only your supervisor can add QA scores/.test(noAdd.note), "N7: a trainee approval alone cannot add a QA row, and a plain message asks for the supervisor", noAdd);
    /* rows recorded earlier by a supervisor: still no Quality certificate without the supervisor */
    await p.evaluate(() => { const c = certLoad(); c.qa.abw = { rows: [0, 1, 2, 3, 4].map(i => ({ ref: "CLM-20" + i, date: "2026-11-01", score: 98 })) }; certSave(c); certRefresh(); });
    await p.click(pane + " .qatable .xrow"); await p.waitForTimeout(100);
    t.check(await p.evaluate(() => certLoad().qa.abw.rows.length) === 5, "N7: a trainee approval alone cannot remove a QA row");
    await p.click(pane + " .cprint"); await p.waitForTimeout(250);
    const noIssue = await p.evaluate(() => ({ id: certLoad().qa.abw.id || "", printed: window.__printed || 0 }));
    t.check(!noIssue.id && !noIssue.printed && !a.calls.some(c => c.action === "cert-log" || c.action === "cert-mail"), "N7: a trainee approval alone cannot issue the Quality certificate, and nothing is logged or mailed", noIssue);
    /* the supervisor signs in to the Dashboard on this device */
    const dacc = C.dashAccessFor(a.g);
    await p.evaluate(x => { localStorage.setItem("gk_dash_access", JSON.stringify(x)); certRefresh(); }, dacc);
    t.check(await p.isHidden(pane + " .qasup"), "N7: with the supervisor signed in, the message goes away");
    /* N8: claim references */
    const tryRef = async ref => { await p.fill(pane + " .qaref", ref); await p.fill(pane + " .qascore", "99"); await p.click(pane + " .qaadd"); await p.waitForTimeout(80);
      return p.evaluate(r => ({ saved: certLoad().qa.abw.rows.some(x => x.ref === r), note: document.querySelector(".certpane:not([hidden]) .cnote").textContent }), ref); };
    for (const bad of ["DOB 01/02/1980", "MRN 4455667", "123-45-6789", "Member ID XYZ123456789", "CLM 1234567890"]) {
      const r = await tryRef(bad);
      t.check(!r.saved && /patient details/.test(r.note), "N8: a claim reference that looks like patient details is refused: " + bad, r);
    }
    const long = await tryRef("CLM-" + "A".repeat(27));
    t.check(!long.saved && /too long/.test(long.note) && /30 characters/.test(long.note), "N8: a claim reference longer than 30 characters is refused with a plain message", long);
    const ok30 = await tryRef("CLM-" + "B".repeat(26));
    t.check(ok30.saved, "N8: a plain claim reference of 30 characters is accepted", ok30);
    await p.evaluate(() => { const c = certLoad(); c.qa.abw.rows = c.qa.abw.rows.filter(r => r.ref.indexOf("CLM-B") < 0); certSave(c); certRefresh(); });
    /* N7 and N10: issue with the supervisor signed in: logged and emailed with the supervisor's token */
    await p.click(pane + " .cprint"); await p.waitForTimeout(900);
    const logs = a.calls.filter(c => c.action === "cert-log" && c.k === "qa:abw"), mails = a.calls.filter(c => c.action === "cert-mail" && c.k === "qa:abw");
    t.check(await p.evaluate(() => !!certLoad().qa.abw.id) && logs.length === 1 && logs[0].token === dacc.token, "N7: with the supervisor signed in the Quality certificate is issued, and cert-log uses the supervisor's token", logs.map(l => l.token === dacc.token));
    t.check(mails.length === 1 && mails[0].token === dacc.token && a.g.sent.some(m => /^Gurukul certificate: Asha Rao - Certificate of Quality/.test(m.subject) && m.to === C.EMAIL), "N10: the Quality certificate is emailed automatically when it is issued", mails.length);
    t.check(/Certificate emailed to asha@example\.com/.test(await p.textContent(pane + " .cnote")), "N10: the page says the certificate was emailed", await p.textContent(pane + " .cnote"));
    await p.click(pane + " .cprint"); await p.waitForTimeout(400);
    t.check(a.calls.filter(c => c.action === "cert-mail" && c.k === "qa:abw").length === 1 && a.calls.filter(c => c.action === "cert-log" && c.k === "qa:abw").length === 1, "N10: printing again does not log or email it again");
    t.check(!a.errors.length, "N7: no page errors", a.errors);
    await a.browser.close();
  }

  /* N9: a total that passes with one area under 70% is Not ready, and names that area */
  {
    const a = await C.openCert(), p = a.page;
    const v = await p.evaluate(() => { const mk = (area, n, ok) => Array.from({ length: n }, (_, i) => ({ q: { area, correct: 0 }, pick: i < ok ? 0 : 1 }));
      const picks = mk("RCM Basics", 20, 20).concat(mk("AR and denial management", 20, 13));
      const ready = mk("RCM Basics", 20, 18).concat(mk("AR and denial management", 20, 15));
      return { weak: finalAreasHTML(picks, 33, 40), ok: finalAreasHTML(ready, 33, 40), list: finalWeakAreas(picks).map(x => x.area) }; });
    t.check(/Not ready/.test(v.weak) && /AR and denial management \(65%\) is below 70%/.test(v.weak) && !/<b>Ready\./.test(v.weak), "N9: 83% overall with AR and denial management at 65% is Not ready, and says which area", v.weak.replace(/<[^>]+>/g, " ").slice(-200));
    t.check(/<b>Ready\.<\/b>/.test(v.ok) && v.list.join() === "AR and denial management", "N9: 83% overall with every area at 70% or more is Ready");
    await a.browser.close();
  }

  /* N11: Lock now and the idle lock delete other people's old certificate records, and keep the signed-in person's */
  {
    const a = await C.openCert(), p = a.page;
    const seed = () => p.evaluate(() => { const c = certLoad(); c.name = "Asha Rao"; c.train.rcm = { name: "Asha Rao", date: certDate(), score: 20, n: 20, pct: 100, id: "GK-R-1" };
      c.others = { "bo lee": { name: "Bo Lee", train: { rcm: { name: "Bo Lee", pct: 90, id: "GK-R-2" } }, last: {}, qa: {} } }; certSave(c); });
    await seed();
    await p.click("#certLockNow").catch(async () => { await p.evaluate(() => { showPanel("certPanel"); }); await p.click("#certLockNow"); });
    const r1 = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem("gk_cert")); return { others: "others" in c, mine: c.train.rcm && c.train.rcm.name }; });
    t.check(!r1.others && r1.mine === "Asha Rao", "N11: Lock now deletes other people's old certificate records and keeps the signed-in person's", r1);
    await a.browser.close();
    const b = await C.openCert(), q = b.page;
    await q.evaluate(() => { const c = certLoad(); c.name = "Asha Rao"; c.others = { "bo lee": { name: "Bo Lee", train: {}, last: {}, qa: {} } }; certSave(c); });
    await q.evaluate(() => { localStorage.setItem("gk_last_active", String(Date.now() - 11 * 60000)); IDLE_MEM = 0; idleCheck(); });
    const r2 = await q.evaluate(() => ({ others: "others" in JSON.parse(localStorage.getItem("gk_cert")), locked: !certAccess() }));
    t.check(r2.locked && !r2.others, "N11: the 10 minute idle lock also deletes other people's old certificate records", r2);
    await b.browser.close();
  }

  /* N12: a Content-Security-Policy and a frame guard */
  {
    const html = read("index.html");
    const csp = (html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || ["", ""])[1];
    const dir = n => (csp.split(";").map(x => x.trim()).find(x => x.split(" ")[0] === n) || "").split(" ").slice(1);
    t.check(dir("default-src").join() === "'self'" && dir("object-src").join() === "'none'" && dir("base-uri").join() === "'self'", "N12: the policy starts from 'self', with no plugins and no other base URL", csp);
    t.check(dir("connect-src").sort().join() === ["'self'", "https://script.google.com", "https://script.googleusercontent.com"].sort().join(), "N12: the page can only talk to itself and the Apps Script hosts", dir("connect-src"));
    t.check(dir("font-src").join() === "'self' https://fonts.gstatic.com".replace(" ", ",") && dir("style-src").includes("https://fonts.googleapis.com"), "N12: Google Fonts are allowed for styles and fonts", { font: dir("font-src"), style: dir("style-src") });
    t.check(!/\*/.test(csp) && !/unsafe-eval/.test(csp), "N12: no wildcard hosts and no eval", csp);
    t.check(html.indexOf("Content-Security-Policy") < html.indexOf("<link") && html.indexOf('id="noFrame"') < html.indexOf("<link"), "N12: the policy and the frame guard come before anything is loaded");
    t.check(!dir("script-src").includes("'unsafe-inline'"), "N12: scripts run only by their hash (tests/csp.test.js checks the hashes)", dir("script-src"));
    /* the app shown inside another website's frame stays blank */
    const srv = await serveApp();
    const { chromium } = require("playwright"); const br = await chromium.launch(); const ctx = await br.newContext();
    await ctx.route(/^https:\/\/evil\.example\//, r => r.fulfill({ status: 200, contentType: "text/html", body: '<!doctype html><title>x</title><iframe id="f" src="' + srv.url + '" width="800" height="600"></iframe>' }));
    await ctx.route(/^https:\/\/(fonts\.|script\.google)/, r => r.abort("failed"));
    const pg = await ctx.newPage();
    await pg.goto("https://evil.example/").catch(() => {}); await pg.waitForTimeout(1500);
    const out = await (async () => { if (pg.url().indexOf("127.0.0.1") >= 0) return { top: true };
      const fr = pg.frames().find(f => f.url().indexOf("127.0.0.1") >= 0); if (!fr) return { none: true };
      return fr.evaluate(() => ({ hidden: getComputedStyle(document.documentElement).display === "none" })).catch(() => ({ none: true })); })();
    t.check(out.top || out.hidden || out.none, "N12: inside another site's frame the app shows nothing (or takes over the whole window)", out);
    const own = await ctx.newPage(); const errs = []; own.on("console", m => { if (/Content Security Policy|Refused to/.test(m.text())) errs.push(m.text()); });
    await own.goto(srv.url); await own.waitForTimeout(800);
    const vis = await own.evaluate(() => ({ shown: getComputedStyle(document.documentElement).display !== "none", guard: !document.getElementById("noFrame"), app: typeof certLoad === "function" }));
    t.check(vis.shown && vis.guard && vis.app && !errs.length, "N12: opened normally, the app shows and the policy blocks nothing it uses", { vis, errs });
    await br.close(); await srv.close();
  }

  t.done();
})().catch(e => { console.error(e); process.exitCode = 1; });
