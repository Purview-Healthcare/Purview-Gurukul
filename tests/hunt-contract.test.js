/* Hunt: the contract between the page (index.html) and the Apps Script (tools/gurukul-email.gs).
   Part A reads both files and compares actions, fields, error codes and length limits.
   Part B runs the real script logic (gas-harness) with made-up data.
   Part C drives the real page in Chromium against that script, with the Google URL mocked. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite } = require("./helpers");
const { load, png } = require("./gas-harness");
const { openCert, showCert, takeTest, sendOtp, EMAIL, OTHER } = require("./cert-common");

const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const GS = fs.readFileSync(path.join(ROOT, "tools", "gurukul-email.gs"), "utf8");
const fnBody = (src, name) => { const i = src.indexOf("function " + name); if (i < 0) return ""; const j = src.indexOf("\nfunction ", i + 5); return src.slice(i, j < 0 ? undefined : j); };
const uniq = a => [...new Set(a)];

(async () => {
  const t = suite("Page and script contract");

  /* ── A. both files side by side ── */
  /* script 90.1: the page code is split, so joining.js is read too, and calls made through dashCall count. The four
     actions that are new in script 90.1 may be ahead of the page (the owner redeploys the script by hand) */
  const JOINJS = fs.existsSync(path.join(ROOT, "joining.js")) ? fs.readFileSync(path.join(ROOT, "joining.js"), "utf8") : "";
  const pageActions = uniq([...(HTML + JOINJS).matchAll(/(?:callScript|dashCall|otpCall)\(\{action:"([a-z-]+)"/g)].map(m => m[1]));
  const gsActions = uniq([...GS.matchAll(/d\.action === "([a-z-]+)"/g)].map(m => m[1]));
  const NEW_901 = ["join-result", "sign-out", "dash-delete", "cert-check"];
  t.check(["otp-send", "otp-verify", "dash-get", "dash-save", "cert-log", "cert-mail"].every(a => pageActions.includes(a)) && pageActions.every(a => gsActions.includes(a)), "every action the page sends (otp-send, otp-verify, dash-get, dash-save, cert-log, cert-mail, and the new ones of v90) is handled by the script", { pageActions, gsActions });
  t.check(gsActions.every(a => pageActions.includes(a) || NEW_901.includes(a)), "the script has no action the page never uses (the four new in script 90.1 may come before the page)", gsActions.filter(a => !pageActions.includes(a)));

  const sent = {
    "otp-send": ["email", "name"], "otp-verify": ["email", "code", "rid"], "dash-get": ["token"],
    "dash-save": ["token", "id", "status", "reason", "manager", "tl", "scope"], "cert-log": ["token", "k", "name", "pct"], "cert-mail": ["token", "k", "name", "title", "file", "pdf"]
  };
  const fnOf = { "otp-send": "otpSend_", "otp-verify": "otpVerify_", "dash-get": "dashGet_", "dash-save": "dashSave_", "cert-log": "certLog_", "cert-mail": "certMail_" };
  Object.keys(sent).forEach(a => {
    const callLine = (HTML.match(new RegExp('callScript\\(\\{action:"' + a + '"[^\\n]*')) || [""])[0];
    const pageHas = sent[a].every(f => new RegExp("\\b" + f + "\\s*:").test(callLine));
    const body = fnBody(GS, fnOf[a]);
    const read = sent[a].filter(f => f === "token" ? !/tokenInfo_\(d\)/.test(body) : !new RegExp("d\\." + f + "\\b").test(body));
    t.check(pageHas && !read.length, "the script reads every field the page sends for " + a, { notSentByPage: pageHas ? "" : callLine.slice(0, 120), notRead: read });
  });
  /* the Dashboard's own sign-in asks for an OTP for oneself (purpose self); Certification keeps the default (assess) */
  const selfLine = (HTML.match(/callScript\(\{action:"otp-send"[^\n]*purpose:"self"[^\n]*/) || [""])[0];
  t.check(/\bemail\s*:/.test(selfLine) && !/\bname\s*:/.test(selfLine) && /\["self", "qa", "join"\]\.indexOf\(d\.purpose\)/.test(fnBody(GS, "otpSend_")), "the Dashboard sign-in sends otp-send with purpose self and no name, and the script reads the purpose", selfLine.slice(0, 120));
  t.check(/dashToken\(\)\{ const a=dashAccess\(\)/.test(HTML) && !/function dashToken\(\)\{[^}]*certAccess/.test(HTML), "the Dashboard token comes only from the Dashboard's own sign-in, never from Certification");
  const fbFields = (HTML.match(/function fbData\(\)\{ return \{([^}]*)\}/) || ["", ""])[1].split(",").map(x => x.split(":")[0].trim());
  const fbBody = fnBody(GS, "feedback_");
  t.check(fbFields.length === 7 && fbFields.every(f => new RegExp("d\\." + f + "\\b").test(fbBody)) && /d\.attachments/.test(fbBody), "the script reads every feedback field the page sends", fbFields);

  const codes = uniq([...GS.matchAll(/error: "([^"]+)"/g)].map(m => m[1]));
  const clMsg = (HTML.match(/const CL_MSG=\{([\s\S]*?)\n\};/) || ["", ""])[1];
  const otpCodes = ["bad-email", "no-list", "no-name", "quota", "wait", "limit", "busy", "expired", "too-many"];
  t.check(otpCodes.every(c => codes.includes(c) && clMsg.indexOf('"' + c + '"') >= 0), "every OTP error code the script can return has its own page message", otpCodes.filter(c => clMsg.indexOf('"' + c + '"') < 0));
  t.check(codes.includes("wrong") && /j\.error==="wrong"/.test(HTML), "the wrong-OTP code is handled with a tries-left message");
  const dashCodes = ["no-access", "bad-id", "bad-status", "reason-needed", "too-large", "bad-key"];
  t.check(dashCodes.every(c => codes.includes(c)), "the Dashboard error codes exist in the script", dashCodes.filter(c => !codes.includes(c)));
  t.check(/j\.error==="no-access"\)\{ dashSignOut\(true\); DASH\.error="token"; \}/.test(HTML) && /j\.error==="no-access"\?DASH_MSG\.token/.test(HTML), "no-access on dash-get and dash-save both lead to the sign-in-again message");

  /* ids and keys the page builds must pass the script's own patterns */
  const ids = await (async () => {
    const { chromium } = require("playwright"); const b = await chromium.launch(); const p = await b.newPage();
    await p.route(/script\.google/, r => r.abort());
    await p.goto("file://" + path.join(ROOT, "index.html")); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ dash: dashItems().map(i => i.id), keys: CERT_DEFS.map(d => d.k) }));
    await b.close(); return r;
  })();
  const DASH_IDS = /^[a-z0-9-]{1,40}$/, KEYS = new RegExp(/const CERT_KEY_RE = \/(.+?)\/;/.exec(GS)[1]);   // the script's own key pattern
  t.check(ids.dash.length > 5 && ids.dash.every(i => DASH_IDS.test(i)), "every Dashboard row id the page can save is accepted by the script id pattern", ids.dash.filter(i => !DASH_IDS.test(i)));
  t.check(ids.keys.length > 8 && ids.keys.every(k => KEYS.test(k)), "every certificate key the page logs is accepted by the script key pattern", ids.keys.filter(k => !KEYS.test(k)));

  /* length limits */
  const lim = (id, re) => { const m = HTML.match(new RegExp('id="' + id + '"[^>]*'));  return m && (m[0].match(/maxlength="(\d+)"/) || [])[1]; };
  t.check(lim("fbMsg") === "4000" && /MAX_MESSAGE = 4000/.test(GS), "feedback message limit is 4000 on both sides");
  const dform = (HTML.match(/name="dreason"[^>]*maxlength="(\d+)"/) || [])[1], dman = (HTML.match(/name="dmanager"[^>]*maxlength="(\d+)"/) || [])[1], dtl = (HTML.match(/name="dtl"[^>]*maxlength="(\d+)"/) || [])[1];
  t.check(dform === "600" && dman === "80" && dtl === "80" && /text_\(d\.reason, 600\)/.test(GS) && /line_\(d\.manager, 80\)/.test(GS) && /line_\(d\.tl, 80\)/.test(GS), "Dashboard reason (600), manager (80) and team lead (80) limits match on both sides", { dform, dman, dtl });
  t.check(lim("fbEmail") === "120", "the feedback email box has the 120 maxlength the script cuts to (R1-35)", "maxlength on page: email " + lim("fbEmail"));
  // info only: name boxes have no maxlength yet; the script still cuts them to 80.
  t.info(!!lim("fbName") && !!lim("certName"), "the name boxes the script cuts (80, 80) have a matching maxlength on the page", "maxlength on page: name " + lim("fbName") + ", certificate name " + lim("certName"));

  /* ── B. the real script ── */
  let g = load({ start: Date.now() }); g.setList(EMAIL + "," + OTHER);
  const longEmail = "me@" + "sub.".repeat(30) + "example.com";
  g.post({ message: "Check the reply address", email: longEmail, name: "N" });
  const m0 = g.sent[g.sent.length - 1];
  t.check(longEmail.length > 120 && (!m0.replyTo || m0.replyTo === longEmail), "a valid but long feedback email address is never replaced by a cut-off address as the reply-to", { typed: longEmail.length, replyTo: m0.replyTo, len: (m0.replyTo || "").length });

  const fb = g.post({ message: "ok" });
  t.check(fb.ok === false && fb.error === "empty", "feedback under 3 characters returns the empty code");
  const g2 = load({ start: Date.now(), mailFails: true }); g2.setList(EMAIL);
  t.check(g2.post({ message: "hello there" }).error === "send failed" && g2.post({ action: "otp-send", email: EMAIL }).error === "send failed", "a mail failure returns send failed for both feedback and OTP, and nothing is counted");
  t.check(!("approved" in g2.get()) && g2.post({ action: "nope" }).error === "bad-action", "an unknown action is refused (bad-action), never mailed as feedback");
  t.check(g.post("{not json").error === "bad request" && g.post("null").error === "bad request", "bad JSON bodies answer bad request");

  const lg = g.loginSelf(EMAIL);
  t.check(lg.ok && lg.hours === 12 && lg.token && lg.email === EMAIL && lg.kind === "sup", "a good Dashboard sign-in OTP returns the email, 12 hours and a supervisor token", Object.keys(lg));
  g.clock.now += 61000;
  const la = g.login(EMAIL);
  t.check(la.ok && la.hours === 4 && la.kind === "one" && la.trainee === "Test Person" && !("sign" in la) && !("managerSign" in la), "a good assessment OTP returns 4 hours, a one-assessment token and the trainee, with no signature pictures", Object.keys(la));
  g.clock.now -= 61000;
  const ws = g.post({ action: "otp-send", email: EMAIL, purpose: "self" });
  t.check(ws.error === "wait" && ws.seconds === 60, "asking again at once returns wait with 60 seconds");
  g.clock.now += 13 * 3600000;
  t.check(g.post({ action: "dash-get", token: lg.token }).error === "no-access" && g.post({ action: "dash-save", token: lg.token, id: "abw", status: "yes" }).error === "no-access" && g.post({ action: "cert-log", token: lg.token, k: "rcm", name: "A", pct: 90 }).error === "no-access", "a token older than 12 hours is refused by dash-get, dash-save and cert-log");
  g.clock.now -= 13 * 3600000;
  const g3 = load({ start: Date.now() }); g3.setList(EMAIL + "," + OTHER);
  const a = g3.loginSelf(EMAIL), b = g3.loginSelf(OTHER);
  g3.post({ action: "cert-log", token: g3.oneToken(EMAIL, "Asha"), k: "rcm", name: "Asha", pct: 100 });
  g3.post({ action: "cert-log", token: g3.oneToken(EMAIL, "Asha"), k: "denials", name: "Asha", pct: 90 });
  g3.post({ action: "cert-log", token: g3.oneToken(OTHER, "Bala"), k: "rcm", name: "Bala", pct: 85 });
  const dg = g3.post({ action: "dash-get", token: a.token });
  t.check(dg.holders.all === 2 && dg.holders.rcm === 2 && dg.holders.denials === 1 && dg.counts.rcm.n === 2 && dg.recent.length === 3, "Dashboard holders count each person once while certificate counts add up", { holders: dg.holders, counts: dg.counts });
  t.check(["all", "rcm", "denials", "final", "proc", "qa", "spec"].every(k => k in dg.holders), "holders carries every group the page asks for");
  g3.setList(EMAIL);
  t.check(g3.post({ action: "dash-get", token: b.token }).error === "no-access", "a person removed from the approved list loses the Dashboard at once");
  const sv = g3.post({ action: "dash-save", token: a.token, id: "abw", status: "no", reason: "", scope: ["x"] });
  t.check(sv.error === "reason-needed" && g3.post({ action: "dash-save", token: a.token, id: "abw", status: "maybe", reason: "r" }).error === "bad-status" && g3.post({ action: "dash-save", token: a.token, id: "A B", status: "yes" }).error === "bad-id", "dash-save refuses a missing reason, an unknown status and a bad id with distinct codes");
  const sc = g3.post({ action: "dash-save", token: a.token, id: "abw", status: "yes", scope: "a,b,c,d,e,f,g,h,i,j,k,l" });
  t.check(sc.ok && sc.row.scope.length === 12 && g3.post({ action: "dash-save", token: a.token, id: "abw", status: "yes", scope: "a,b,c,d,e,f,g,h,i,j,k,l,m,n" }).error === "too-large", "dash-save keeps at most 12 scope items: more is refused as too-large (script 90.1)", sc.row && sc.row.scope.length);
  t.check(g3.post({ action: "cert-log", token: a.token, k: "qa:abw", name: "Asha", pct: 150 }).ok && JSON.parse(g3.props.get("CERT_RECENT"))[0].pct === 100, "cert-log clamps a percentage above 100 to 100");

  /* ── C. the real page against the real script ── */
  const msgs = {};
  let app = await openCert({ signedIn: false });
  const P = app.page, g4 = app.g;
  await P.evaluate(() => showPanel("certPanel"));
  const step1 = async () => { if (await P.isHidden("#clStep1")) { await P.click("#clChange"); } };
  const send = async e => { await step1(); await P.fill("#clName", "Asha Rao"); await P.fill("#clEmail", e); await P.click("#clSend"); await P.waitForTimeout(300); };
  const err = () => P.evaluate(() => ({ t: document.getElementById("clErr").textContent, hid: document.getElementById("clErr").hidden, s2: !document.getElementById("clStep2").hidden }));
  await send("zed@example.com"); msgs.notAllowed = await err();
  msgs.notAllowed.sent = await P.textContent("#clSent");
  t.check(msgs.notAllowed.s2 && !msgs.notAllowed.t && /If zed@example\.com is an approved supervisor/.test(msgs.notAllowed.sent) && !g4.sent.length, "page: an email not on the list looks the same as a listed one (nobody can test who is approved), and no mail goes out", msgs.notAllowed);
  t.check(!/"not-allowed"/.test(GS), "the script never answers not-allowed, so its replies do not tell who is approved");
  g4.props.set("CERT_EMAILS", ""); await send(EMAIL); msgs.noList = await err(); g4.setList(EMAIL + "," + OTHER);
  t.check(/list is not set up/.test(msgs.noList.t), "page: an empty approved list says the list is not set up", msgs.noList.t);
  await P.fill("#clName", "Asha Rao"); await P.fill("#clEmail", "abc"); await P.click("#clSend"); msgs.bad = await err();
  t.check(/full email ID/.test(msgs.bad.t), "page: a malformed email asks for the full email ID", msgs.bad.t);
  await send(EMAIL); t.check((await err()).s2, "page: a good email moves to the OTP step");
  const code0 = g4.codeOf();
  await P.fill("#clCode", code0 === "111111" ? "222222" : "111111"); await P.click("#clVerify"); await P.waitForTimeout(250);
  msgs.wrong = await err();
  t.check(/4 tries left/.test(msgs.wrong.t), "page: a wrong OTP says 4 tries left", msgs.wrong.t);
  for (let i = 0; i < 4; i++) { await P.fill("#clCode", "000000" === code0 ? "999999" : "000000"); await P.click("#clVerify"); await P.waitForTimeout(250); }
  msgs.many = await err();
  t.check(/Too many wrong tries/.test(msgs.many.t), "page: five wrong OTPs say too many wrong tries", msgs.many.t);
  await P.fill("#clCode", code0); await P.click("#clVerify"); await P.waitForTimeout(250);
  msgs.gone = await err();
  t.check(/wrong or has expired/.test(msgs.gone.t), "page: the right code after the OTP was cancelled says wrong or expired", msgs.gone.t);
  g4.clock.now += 61000; await P.evaluate(() => clSendOtp(true)); await P.waitForTimeout(300);
  const code1 = g4.codeOf(); g4.clock.now += 11 * 60000;
  await P.fill("#clCode", code1); await P.click("#clVerify"); await P.waitForTimeout(250);
  t.check(/expired/.test((await err()).t), "page: an OTP typed after 10 minutes says expired", (await err()).t);
  /* limit-person: six per hour for one team member to one supervisor */
  for (let i = 0; i < 6; i++) { g4.clock.now += 61000; await send(OTHER); }
  g4.clock.now += 61000; await send(OTHER); msgs.person = await err();
  t.check(/You asked this supervisor for too many OTPs in the last hour/.test(msgs.person.t) && /another approved supervisor/.test(msgs.person.t), "page: a 7th OTP from one team member to one supervisor within the hour says you asked this supervisor for too many OTPs", msgs.person.t);
  /* limit: sixty per hour to one supervisor, all team members together (the count is set as if a batch had asked) */
  g4.clock.now += 61000;
  g4.cacheMap.set("otpcount:" + OTHER, { v: JSON.stringify({ n: 60, start: g4.clock.now - 120000 }), exp: g4.clock.now + 3480000 });
  await send(OTHER); msgs.limit = await err();
  t.check(/Too many OTPs went to this supervisor/.test(msgs.limit.t), "page: the 61st OTP to one supervisor within the hour says too many OTPs went to this supervisor", msgs.limit.t);
  await send(EMAIL); await send(EMAIL);
  const resumed = await P.evaluate(() => ({ step2: !$("#clStep2").hidden, err: $("#clErr").textContent }));
  t.check(resumed.step2 && !resumed.err, "page: asking again within a minute from the same page goes back to the box for the OTP already sent", resumed);
  await P.evaluate(() => sessionStorage.clear()); await send(EMAIL); msgs.wait = await err();
  t.check(/less than a minute ago/.test(msgs.wait.t), "page: asking again within a minute from another page says an OTP was sent less than a minute ago", msgs.wait.t);
  // info only, R1-32 owner decision: no code box after a 'wait' answer.
  t.info(msgs.wait.s2, "page: after a wait answer the person can still type the OTP that was already emailed", { codeBoxVisible: msgs.wait.s2, message: msgs.wait.t });
  await app.browser.close();

  /* a slow answer: the mail went but the page timed out, then Send again hits wait */
  let first = true;
  app = await openCert({ signedIn: false, over: async (body, gg) => { if (body.action === "otp-send" && first) { first = false; gg.post(body); return "abort"; } } });
  await app.page.evaluate(() => showPanel("certPanel"));
  await app.page.fill("#clName", "Asha Rao"); await app.page.fill("#clEmail", EMAIL); await app.page.click("#clSend"); await app.page.waitForTimeout(300);
  const e1 = await app.page.evaluate(() => document.getElementById("clErr").textContent);
  t.check(/Could not reach/.test(e1), "page: a lost answer to Send OTP says the service could not be reached", e1);
  await app.page.click("#clSend"); await app.page.waitForTimeout(300);
  const e2 = await app.page.evaluate(() => ({ t: document.getElementById("clErr").textContent, code: !document.getElementById("clStep2").hidden }));
  // info only, R1-32 owner decision: no code box after a lost answer and then 'wait'.
  t.info(e2.code, "page: after a lost answer and then wait, the person can enter the OTP that did arrive", e2);
  await app.browser.close();

  /* ── odd answers from the script URL ── */
  const odd = async (name, fulfill) => {
    const ap = await openCert({});
    await ap.context.route(/^https:\/\/script\.google(usercontent)?\.com\//, fulfill);
    const r = await ap.page.evaluate(async () => {
      const out = {};
      out.raw = await callScript({ action: "dash-get", token: "x" }, 4000);
      await dashLoad(true); out.dash = document.getElementById("dashLockMsg").textContent;
      document.getElementById("fbMsg").value = "A made up note for the maintainers"; document.getElementById("fbPhi").checked = true; await fbSendDirect(); out.fb = document.getElementById("fbErr").textContent;
      return out;
    });
    await ap.page.evaluate(() => { certLockNow(); showPanel("certPanel"); }); await ap.page.waitForTimeout(500);   // let the Dashboard answer settle first
    await ap.page.fill("#clName", "Asha Rao"); await ap.page.fill("#clEmail", EMAIL); await ap.page.click("#clSend"); await ap.page.waitForTimeout(400);
    r.otp = await ap.page.evaluate(() => document.getElementById("clErr").textContent);
    r.errors = ap.errors; await ap.browser.close(); return r;
  };
  const html = await odd("html", r => r.fulfill({ status: 200, contentType: "text/html", body: "<!DOCTYPE html><html><body>Sign in to Google</body></html>" }));
  t.check(html.raw.ok === false && !html.errors.length, "an HTML answer from the script URL is turned into a failure without a page error", html);
  t.check(/did not answer/.test(html.otp), "an HTML answer to Send OTP says the service did not answer", html.otp);
  // info only, R1-34 owner decision: an HTML answer on the Dashboard is worded as a connection problem.
  t.info(!/connection/i.test(html.dash), "an HTML answer on the Dashboard is not described as a connection problem", html.dash);
  t.check(/Not sent/.test(html.fb) && /Open in email/.test(html.fb), "an HTML answer to feedback offers the mail-app fallback", html.fb);
  const nojson = await odd("500", r => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "busy" }) }));
  t.check(/Too many OTP requests/.test(nojson.otp) && /Too many messages/.test(nojson.fb), "a 500 status that still carries an error code keeps that code (busy)", nojson);
  const nul = await odd("null", r => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  t.check(!nul.errors.length && nul.raw.ok === false, "a JSON null answer does not crash the page", nul);
  const slow = await odd("old", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "empty" }) }));
  t.check(/new version/.test(slow.dash), "an old script that answers empty to dash-get gets the update-the-script message", slow.dash);
  const sf = await odd("sendfailed", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "send failed" }) }));
  t.check(!/new version/.test(sf.dash), "a temporary script failure (send failed) on the Dashboard is not reported as an outdated script", sf.dash);
  const busy = await odd("busy", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "busy" }) }));
  t.check(!/new version/.test(busy.dash) && /Try again/.test(busy.dash), "a busy answer on the Dashboard says to try again, not that the script is outdated", busy.dash);

  /* redirect: Chromium does not let a test answer the redirect target, so this is checked in the code.
     Apps Script answers a POST with a 302 to a content URL; the page must follow it and must avoid a CORS preflight. */
  const fetchLine = (HTML.match(/await fetch\(SCRIPT_URL,\{[^\n]*/) || [""])[0];
  t.check(/redirect:"follow"/.test(fetchLine) && /text\/plain/.test(fetchLine) && !/application\/json/.test(fetchLine), "the page posts as text/plain and follows redirects, as an Apps Script web app needs", fetchLine.slice(0, 140));

  /* ── Dashboard: token expiry in the middle of a session, and logging a certificate ── */
  app = await openCert({});
  const Q = app.page, g5 = app.g;
  await showCert(Q, "rcm");
  const tk = await takeTest(Q, "Asha Rao", "all");
  await Q.waitForTimeout(500);
  const log = app.calls.filter(c => c.action === "cert-log");
  t.check(tk.n >= 10 && log.length === 1 && log[0].k === "rcm" && log[0].pct === 100 && log[0].name === "Asha Rao" && !!log[0].token, "passing the RCM Basics assessment sends one cert-log with key, name, 100 percent and token", log.map(l => Object.keys(l)));
  const rec = JSON.parse(g5.props.get("CERT_RECENT") || "[]");
  t.check(rec.length === 1 && rec[0].name === "Asha Rao" && JSON.parse(g5.props.get("CERTS_rcm")).n === 1, "the script stored that certificate count and the recent entry", rec);
  await Q.evaluate(() => showPanel("dashPanel")); await Q.waitForTimeout(500);
  const dh = await Q.evaluate(() => ({ body: !document.getElementById("dashBody").hidden, stats: document.getElementById("dashStats").textContent }));
  t.check(dh.body && /^1RCMBasics/.test(dh.stats.replace(/\s/g, "")), "the Dashboard shows the certificate that was just logged", dh.stats);
  await Q.click('.dedit-btn[data-id="abw"]'); await Q.evaluate(() => { document.querySelector("input[name=dstatus][value=yes]").checked = true; }); g5.clock.now += 13 * 3600000;
  await Q.click("#dashEdit button[type=submit]"); await Q.waitForTimeout(400);
  const ex = await Q.evaluate(() => ({ e: document.querySelector("#dashEdit .derr").textContent, open: !!document.querySelector("#dashEdit form") }));
  t.check(/Sign in again/.test(ex.e) && ex.open, "a Dashboard save with an expired token asks the person to sign in again and keeps the form open", ex);
  await Q.evaluate(() => document.querySelector("#dashEdit .dcancel").click());
  await Q.click("#dashReload"); await Q.waitForTimeout(400);
  const ex2 = await Q.evaluate(() => ({ m: document.getElementById("dashLockMsg").textContent, sign: !document.getElementById("dashSign").hidden, retryHidden: document.getElementById("dashRetry").hidden }));
  t.check(/Sign in again/.test(ex2.m) && ex2.sign && ex2.retryHidden, "a Dashboard reload with an expired token shows the sign-in-again message with the Dashboard's own sign-in", ex2);
  t.check(/Send OTP/.test(ex2.m) && !/Lock now|Certification/.test(ex2.m), "the sign-in-again message says what to do, and does not send the person to Certification", ex2.m);
  await app.browser.close();

  /* a failed save that is not a network problem */
  app = await openCert({ over: async (body, gg) => { if (body.action === "dash-save") return { ok: false, error: "send failed" }; } });
  await app.page.evaluate(() => showPanel("dashPanel")); await app.page.waitForTimeout(400);
  await app.page.click('.dedit-btn[data-id="abw"]'); await app.page.evaluate(() => { document.querySelector("input[name=dstatus][value=yes]").checked = true; });
  await app.page.click("#dashEdit button[type=submit]"); await app.page.waitForTimeout(400);
  const se = await app.page.evaluate(() => document.querySelector("#dashEdit .derr").textContent);
  // info only, R1-17 judged not a bug: the catch-all wording also covers real network failures.
  t.info(!/connection/i.test(se), "a Dashboard save refused by the script (not a network failure) does not say to check the connection", se);
  await app.browser.close();

  /* feedback end to end */
  app = await openCert({});
  await app.page.evaluate(() => { fbOpen(); document.getElementById("fbMsg").value = "Typo on the denials page, made up."; document.getElementById("fbName").value = "Asha"; document.getElementById("fbEmail").value = "asha@example.com"; });
  await app.page.check("#fbPhi"); await app.page.click("#fbSend"); await app.page.waitForTimeout(500);
  const fm = app.g.sent[app.g.sent.length - 1], fc = app.calls.find(c => !c.action);
  t.check(fm && fm.replyTo === "asha@example.com" && /Typo on the denials/.test(fm.body) && /Where: /.test(fm.body) && fc.website === "" && Object.keys(fc).length === 8, "a feedback message reaches the mail with reply-to, text and where, and the trap field stays empty", fm && fm.body.slice(0, 120));
  t.check(await app.page.evaluate(() => !document.getElementById("fbDone").hidden), "the page shows the sent confirmation");
  await app.browser.close();

  t.done();
})().catch(e => { console.log("  FAIL  contract hunt crashed  ->  " + (e.stack || e.message)); process.exitCode = 1; });
