/* Shared by the certification, dashboard, feedback and dates tests: a mock of the Apps Script that is
   the real script code (via gas-harness) so the page and the server are checked together, a way to
   sign in without typing, and helpers to answer assessments. Made-up data only. */
"use strict";
const { openApp } = require("./helpers");
const { load } = require("./gas-harness");
const EMAIL = "asha@example.com", OTHER = "bala@example.com";

/* a live copy of the script; `over(body)` may answer first (return undefined to fall through) */
function server(over) {
  const g = load({ start: Date.now() }); g.setList(EMAIL + "," + OTHER);
  const handler = async body => {
    if (over) { const r = await over(body, g); if (r !== undefined) return r; }
    return g.post(body);
  };
  return { g, handler };
}
/* the access record the page keeps after a good OTP (token from the script itself). Certification is opened by a
   team member's OTP (purpose assess): its token is kind "one", for one assessment, for the trainee it names
   (default "Asha Rao", the name the tests type). The record never holds signature pictures. */
function accessFor(g, email, hours, trainee) {
  const em = email || EMAIL;
  const s = g.post({ action: "otp-send", email: em, name: trainee || "Asha Rao" });
  const v = s.ok ? g.post({ action: "otp-verify", email: em, code: g.codeOf(), rid: s.rid }) : s;
  return { email: v.email, name: v.name || "", manager: v.manager || "", trainee: v.trainee || "", until: Date.now() + (hours || 4) * 3600000, token: v.token };
}
/* the Dashboard's own sign-in record (gk_dash_access): a supervisor's OTP for themselves (purpose self), kind "sup" */
function dashAccessFor(g, email, hours) {
  const v = g.loginSelf(email || EMAIL);
  return { email: v.email, name: v.name || "", token: v.token, until: Date.now() + (hours || 12) * 3600000 };
}
/* open the app, optionally already signed in */
async function openCert(o) {
  o = o || {};
  const s = server(o.over);
  const acc = o.signedIn === false ? null : (o.access || accessFor(s.g, o.email, 0, o.trainee));
  if (acc && o.fixedTime && !o.access) acc.until = o.fixedTime + 4 * 3600000;
  /* the Dashboard sign-in: given (o.dashAccess), none (o.dash === false or not signed in), or a fresh one */
  const dacc = o.dashAccess !== undefined ? o.dashAccess : (o.signedIn === false || o.dash === false ? null : dashAccessFor(s.g, o.email));
  if (dacc && o.fixedTime && o.dashAccess === undefined) dacc.until = o.fixedTime + 12 * 3600000;
  const init = [];
  if (acc) init.push(`try{localStorage.setItem("gk_cert_access",${JSON.stringify(JSON.stringify(acc))});}catch(e){}`);
  if (dacc) init.push(`try{localStorage.setItem("gk_dash_access",${JSON.stringify(JSON.stringify(dacc))});}catch(e){}`);
  if (o.fixedTime) init.push(`(${function (ms) { const R = Date, off = ms - R.now(); class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D; }})(${o.fixedTime})`);
  if (o.initExtra) init.push(o.initExtra);
  if (o.storage) init.push(`try{ ${Object.keys(o.storage).map(k => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(o.storage[k])});`).join("")} }catch(e){}`);
  const app = await openApp({ script: s.handler, context: o.context, url: o.url, init: new Function(init.join("\n")) });
  app.s = s; app.g = s.g; app.page.setDefaultTimeout(6000);
  /* keep the questions of every quiz so tests know the right answers */
  await app.page.evaluate(() => { const orig = mountQuiz; window.__qs = null; mountQuiz = function (area, makeQs, ...rest) { return orig(area, () => { const qs = makeQs(); window.__qs = qs; return qs; }, ...rest); }; });
  return app;
}
async function showCert(page, tile, proc, spec) {
  await page.evaluate(([t, p, s]) => { showPanel("certPanel"); if (p) { CERT_PROC = p; } if (s) { CERT_SPEC = s; } certShow(t); }, [tile, proc || "", spec || ""]);
}
/* start the open assessment and answer; `right` = how many of the first questions to get right (rest wrong), "all",
   or {spread: n}: n right in all, with the wrong answers shared out over the areas of the paper (the final test) */
async function takeTest(page, name, right) {
  if (!(await page.evaluate(() => document.getElementById("certName").readOnly))) await page.fill("#certName", name === undefined ? "Asha Rao" : name);
  await page.click(".certpane:not([hidden]) .cstart");
  return page.evaluate(nc => {
    const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs;
    if (!qs) return { n: 0 };
    const wrong = new Set();
    if (nc && typeof nc === "object" && nc.wrongLastArea) { const last = qs[qs.length - 1].area; qs.forEach((q, i) => { if (q.area === last) wrong.add(i); }); }
    else if (nc && typeof nc === "object") {
      const by = {}; qs.forEach((q, i) => { (by[q.area || ""] = by[q.area || ""] || []).push(i); });
      const lists = Object.values(by); let w = Math.max(0, qs.length - nc.spread), k = 0;
      while (w > 0 && lists.some(l => l.length)) { const l = lists[k++ % lists.length]; if (l.length) { wrong.add(l.pop()); w--; } }
    } else for (let i = nc; i < qs.length; i++) wrong.add(i);
    for (let i = 0; i < qs.length; i++) {
      const want = !wrong.has(i) ? qs[i].correct : (qs[i].correct + 1) % 4;
      area.querySelectorAll(".opt")[want].click();
      area.querySelector(".dqnext").click();
    }
    return { n: qs.length, big: (area.querySelector(".big") || {}).textContent, pct: (area.querySelector(".pct") || {}).textContent, text: area.textContent };
  }, right === "all" ? 999 : right);
}
const sheet = page => page.evaluate(() => document.getElementById("printSheet").innerHTML);
const sheetText = page => page.evaluate(() => document.getElementById("printSheet").textContent);
const printed = page => page.evaluate(() => window.__printed || 0);
/* the lock screen focuses its first box 40 ms after it is shown (clStep); on a busy machine that timer can fire inside
   page.fill("#clName") and send the typed name to the email box, so check the name is really there before sending */
const sendOtp = async (page, email, name) => {
  for (let i = 0; i < 3; i++) {
    if (name !== "" && !(await page.inputValue("#clName"))) await page.fill("#clName", name || "Asha Rao");
    await page.fill("#clEmail", email);
    if (name === "" || (await page.inputValue("#clName"))) break;
    await page.waitForTimeout(60);
  }
  await page.click("#clSend"); await page.waitForTimeout(250);
};
module.exports = { server, accessFor, dashAccessFor, openCert, showCert, takeTest, sheet, sheetText, printed, sendOtp, EMAIL, OTHER };
