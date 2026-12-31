/* Dashboard in Chromium, against the real Apps Script code (mocked Google services) seeded with
   made-up counts: locked states, cards and sums agree with the data and with the summary text and the
   print view, editing and saving, script down, and the 30 day review rule. */
"use strict";
const { suite } = require("./helpers");
const C = require("./cert-common");
const t = suite("Dashboard");
const DAY = 86400000;
const iso = ms => new Date(ms).toISOString();
const people = (...ids) => { const o = {}; ids.forEach(i => { o["fp" + String(i).padStart(14, "0")] = "2026-11-01"; }); return o; };

function seed(g) {
  const now = Date.now();
  g.props.set("DASH_PROJECTS", JSON.stringify({
    abw: { status: "yes", reason: "", manager: "Meera Nair", tl: "Karan Das", scope: ["AR follow-up", "EV"], by: "bala@example.com", at: iso(now - 2 * DAY) },
    hagion: { status: "no", reason: "SOP under <b>revision</b>, due 15 December", manager: "Meera Nair", tl: "", scope: [], by: "bala@example.com", at: iso(now - 5 * DAY) },
    titan: { status: "other", reason: "Tracked live on calls", manager: "", tl: "Isha Rao", scope: ["ARR"], by: "asha@example.com", at: iso(now - 29 * DAY) },
    vec: { status: "yes", reason: "", manager: "Meera Nair", tl: "Karan Das", scope: [], by: "asha@example.com", at: iso(now - 40 * DAY) },
    "spec-dental": { status: "yes", reason: "", manager: "", tl: "", scope: [], by: "asha@example.com", at: iso(now - 30 * DAY + 60000) }
  }));
  const set = (k, n, p) => g.props.set("CERTS_" + k, JSON.stringify({ n, people: p }));
  set("rcm", 12, people(1, 2, 3, 4, 5, 6, 7, 8, 9));
  set("denials", 7, people(1, 2, 3, 4, 5, 6));
  set("proc:abw", 5, people(1, 2, 3, 4));
  set("proc:vec", 2, people(1, 2));
  set("qa:abw", 1, people(1));
  set("spec:vision", 3, people(1, 2, 3));
  set("final", 4, people(1, 2, 3, 4));
  const rec = []; for (let i = 0; i < 60; i++) rec.push({ t: iso(now - i * 3600000), k: i % 2 ? "rcm" : "proc:abw", name: i === 0 ? "<img src=x onerror=window.__xss=1>" : "Learner " + i, pct: 80 + (i % 20) });
  g.props.set("CERT_RECENT", JSON.stringify(rec));
}
const TOTAL = 34, HOLDERS = 29;
const open = async o => { const a = await C.openCert(Object.assign({}, o)); if (!o || o.seed !== false) seed(a.g); return a; };
const go = async a => { await a.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await a.page.waitForTimeout(500); };
const nums = (a, sel) => a.page.$$eval(sel, els => els.map(e => e.textContent.trim()));

(async () => {
  /* ── locked: the Dashboard has its own sign-in ── */
  {
    const a = await C.openCert({ signedIn: false });
    await a.page.evaluate(() => showPanel("dashPanel")); await a.page.waitForTimeout(150);
    t.check(await a.page.isVisible("#dashLock") && /Send OTP/.test(await a.page.textContent("#dashLockMsg")) && await a.page.isVisible("#dsEmail") && await a.page.isVisible("#dsSend"), "locked: without a Dashboard sign-in the page shows its own sign-in (email ID and Send OTP)");
    t.check(a.calls.length === 0, "locked: no call to the script is made while locked");
    t.check(!(await a.page.isVisible("#dashRetry")) && !(await a.page.$("#dashGoCert")), "locked: no Refresh button, and no button that sends the person to Certification");
    await a.browser.close();
    const b = await C.openCert({ dashAccess: { email: C.EMAIL, until: Date.now() + 3600000, token: "" } });
    await b.page.evaluate(() => showPanel("dashPanel")); await b.page.waitForTimeout(150);
    t.check(await b.page.isVisible("#dashSign") && b.calls.length === 0, "locked: a Dashboard record with no token counts as signed out");
    await b.browser.close();
    const c = await C.openCert({ dashAccess: { email: C.EMAIL, until: Date.now() + 3600000, token: "forged.token" } });
    await c.page.evaluate(() => showPanel("dashPanel")); await c.page.waitForTimeout(400);
    t.check(await c.page.isVisible("#dashLock") && /sign-in has ended/.test(await c.page.textContent("#dashLockMsg")) && !(await c.page.isVisible("#dashBody")) && await c.page.isVisible("#dashSign"), "locked: a forged token is refused by the script and the page shows the sign-in again");
    t.check(await c.page.evaluate(() => localStorage.getItem("gk_dash_access")) === null, "locked: a refused Dashboard sign-in is forgotten on this device");
    await c.browser.close();
    const d = await C.openCert({ dash: false, dashAccess: { email: "mallory@example.com", until: Date.now() + 3600000, token: "forged" } });
    const mails = d.g.sent.length;   // the Certification sign-in made while opening sent one OTP mail
    await d.page.evaluate(() => showPanel("dashPanel")); await d.page.waitForTimeout(300);
    t.check(!(await d.page.isVisible("#dashBody")) && d.g.sent.length === mails, "locked: another person's made-up access shows no data and sends no mail");
    await d.browser.close();
  }
  /* ── a team member's one-assessment approval never opens the Dashboard ── */
  {
    const a = await C.openCert({ dash: false });
    seed(a.g);
    await a.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await a.page.waitForTimeout(300);
    t.check(await a.page.evaluate(() => !!certAccess()) && await a.page.isVisible("#dashSign") && !(await a.page.isVisible("#dashBody")), "one token: with only Certification open, the Dashboard still asks for its own sign-in");
    t.check(!a.calls.some(c => c.action === "dash-get"), "one token: the Certification token is never sent to dash-get");
    await a.browser.close();
    /* even if the one-assessment token is put where the Dashboard keeps its sign-in, the script refuses it */
    const s0 = C.server(); const one = C.accessFor(s0.g);
    const b = await C.openCert({ dash: false, dashAccess: { email: C.EMAIL, name: "", token: one.token, until: Date.now() + 3600000 } });
    seed(b.g);
    await b.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await b.page.waitForTimeout(300);
    t.check(!(await b.page.isVisible("#dashBody")) && !/Meera Nair/.test(await b.page.innerText("body")), "one token: a one-assessment token used as a Dashboard sign-in shows no data");
    await b.browser.close();
  }
  /* ── a supervisor signs in for themselves ── */
  {
    const a = await C.openCert({ signedIn: false });
    seed(a.g);
    const p = a.page;
    await p.evaluate(() => showPanel("dashPanel")); await p.waitForTimeout(150);
    await p.fill("#dsEmail", "Bala@Example.com"); await p.click("#dsSend"); await p.waitForTimeout(300);
    const send = a.calls.find(c => c.action === "otp-send");
    t.check(send && send.purpose === "self" && send.email === C.OTHER && !("name" in send), "self sign-in: Send OTP asks the script for a sign-in OTP (purpose self) to the typed email ID, with no trainee name", send);
    const mail = a.g.sent[a.g.sent.length - 1];
    t.check(mail.to === C.OTHER && /sign in to the Purview Gurukul Dashboard with this email ID/.test(mail.body) && /If it was not you/.test(mail.body), "self sign-in: the email says someone asked to sign in to the Dashboard with this email ID", mail.body);
    t.check(await p.isVisible("#dsCode") && /bala@example\.com/.test(await p.textContent("#dsSent")), "self sign-in: the OTP box opens and says where the OTP went");
    await p.fill("#dsCode", "000000"); await p.click("#dsVerify"); await p.waitForTimeout(300);
    t.check(/wrong or has expired\. 4 tries left/.test(await p.textContent("#dsErr")) && !(await p.isVisible("#dashBody")), "self sign-in: a wrong OTP is refused with tries left");
    await p.fill("#dsCode", a.g.codeOf()); await p.click("#dsVerify"); await p.waitForTimeout(600);
    t.check(await p.isVisible("#dashBody") && /3 of 8 up to date/.test(await p.textContent("#dashOverview")), "self sign-in: the right OTP opens the Dashboard with the data");
    t.check((await p.textContent("#dashWho")) === C.OTHER, "self sign-in: the Dashboard shows whose sign-in it is");
    const rec = await p.evaluate(() => JSON.parse(localStorage.getItem("gk_dash_access")));
    t.check(rec && rec.email === C.OTHER && rec.token && Math.abs(rec.until - Date.now() - 12 * 3600000) < 60000 && Object.keys(rec).sort().join() === "email,name,token,until", "self sign-in: kept under gk_dash_access as {email, name, token, until}, for 12 hours", rec);
    t.check(await p.evaluate(() => localStorage.getItem("gk_cert_access")) === null && await p.isVisible("#certLock") === false, "self sign-in: it does not open Certification");
    t.check(!(await p.evaluate(() => Object.keys(localStorage).some(k => /data:image/.test(localStorage.getItem(k))))), "self sign-in: nothing in storage holds a signature picture");
    await p.click("#dashSignOut"); await p.waitForTimeout(150);
    t.check(!(await p.isVisible("#dashBody")) && await p.isVisible("#dashSign") && await p.evaluate(() => localStorage.getItem("gk_dash_access")) === null, "sign out: the Dashboard locks and its sign-in is forgotten on this device");
    t.check(!(await p.$$eval("#dashProjects .dcard", e => e.length)) || !(await p.isVisible("#dashProjects")), "sign out: the data is no longer shown");
    t.check(!a.errors.length, "self sign-in: no page errors", a.errors);
    await a.browser.close();
  }

  /* ── data agrees everywhere ── */
  {
    const a = await open();
    await go(a);
    const p = a.page;
    t.check(await p.isVisible("#dashBody") && !(await p.isVisible("#dashLock")), "loads: with a good token the Dashboard opens");
    t.check((await p.textContent("#dashWho")) === C.EMAIL, "loads: shows whose access it is");
    const ov = await p.textContent("#dashOverview");
    t.check(/3 of 8 up to date/.test(ov) && /Up to date 3/.test(ov) && /Not updated 1/.test(ov) && /Other 1/.test(ov) && /Not recorded 3/.test(ov), "cards: overview counts 3 up to date, 1 not updated, 1 other, 3 not recorded (Brahmastra is the eighth card)", ov.slice(0, 200));
    const dov = await nums(a, "#dashOverview .dov-b b");
    t.check(dov[0] === String(TOTAL), "cards: certificates issued equals the sum of the data (34)", dov);
    t.check(dov[2] === "1", "cards: one review is due (VEC at 40 days)", dov);
    const stats = await p.$$eval("#dashStats .dstat", els => els.map(e => [e.querySelector(".dl").textContent, +e.querySelector("b").textContent, e.querySelector("em").textContent]));
    const want = { "RCM Basics": 12, "Denial management": 7, "Process training": 7, "QA certification": 1, "Specialty training": 3, "Final readiness": 4, "Brahmastra": 0 };
    t.check(stats.every(s => want[s[0]] === s[1]) && stats.length === 7, "cards: each step tile equals the data (process 5+2=7)", stats);
    t.check(stats.reduce((x, s) => x + s[1], 0) === TOTAL, "cards: the seven step tiles add up to the overview total");
    const bars = await p.$$eval("#dashCerts .drow", els => els.map(e => +e.querySelector("b").textContent));
    t.check(bars.reduce((x, y) => x + y, 0) === TOTAL, "cards: the 'by step' bars add up to the same total", bars);
    const byproj = await p.$$eval("#dashByProject tbody tr", els => els.map(e => [...e.children].map(c => c.textContent)));
    const abw = byproj.find(r => /ABW/.test(r[0]));
    t.check(abw && abw[1] === "5" && abw[2] === "1" && abw[3] === "–", "cards: ABW row in the project table shows process 5, QA 1, specialty dash", abw);
    const sumTable = byproj.reduce((x, r) => x + [1, 2, 3].reduce((y, i) => y + (/^\d+$/.test(r[i]) ? +r[i] : 0), 0), 0);
    t.check(sumTable === TOTAL - 12 - 7 - 4, "cards: project table (process, QA, specialty) adds up to the total less the three core steps", sumTable);
    const sumTxt = await p.evaluate(() => dashSummaryText());
    t.check(new RegExp("Certificates issued: " + TOTAL + " \\(RCM Basics 12, Denial management 7, Process training 7, QA 1, Specialty 3, Final readiness 4, Brahmastra 0\\)").test(sumTxt), "summary text: the same totals as the cards", sumTxt.split("\n")[1]);
    t.check(/ABW Medical \(Process\)\n  Material: Up to date\n  Manager: Meera Nair \| Team lead: Karan Das\n  Scope: AR follow-up, EV\n  Certificates: Process 5, QA 1/.test(sumTxt), "summary text: ABW block has status, owners, scope and counts", sumTxt.split("\n").slice(3, 9).join(" / "));
    t.check(/VEC .*\n  Material: Up to date \[review due\]/.test(sumTxt) && (sumTxt.match(/\[review due\]/g) || []).length === 1, "summary text: exactly one project is marked review due");
    t.check(/Hagion.*\n  Material: Not updated - SOP under <b>revision<\/b>/.test(sumTxt), "summary text: reason is included (plain text for copying)");
    t.check(/Material: Not recorded/.test(sumTxt) && /Updated: never/.test(sumTxt), "summary text: rows with no record say Not recorded and never");
    await p.click("#dashPrint"); await p.waitForTimeout(200);
    const pt = await C.sheetText(p), ph = await C.sheet(p);
    t.check(await C.printed(p) === 1 && pt.indexOf("Certificates issued: " + TOTAL) >= 0 && /RCM Basics 12 · Denial management 7 · Process training 7 · QA 1 · Specialty 3 · Final readiness 4/.test(pt), "print view: totals match the cards and the summary");
    t.check(/ABW Medical.*Up to date.*Meera Nair.*Karan Das.*AR follow-up, EV.*Process 5, QA 1/.test(pt) && /VEC.*review due/.test(pt), "print view: a project row has status, owners, scope, counts, and the review-due note");
    t.check(ph.indexOf("<b>revision</b>") < 0 && pt.indexOf("<b>revision</b>") > 0, "print view: a reason with HTML in it is printed as text");
    const rcard = await p.textContent('#dashProjects .dcard[data-id="hagion"] .dreason');
    t.check(rcard.indexOf("<b>revision</b>") > 0 && (await p.innerHTML('#dashProjects .dcard[data-id="hagion"] .dreason')).indexOf("<b>revision") < 0, "cards: a reason with HTML in it is shown as text");
    const rec = await p.$$eval("#dashRecent li", els => els.length);
    t.check(rec === 60 && /last 60/.test(await p.textContent("#dashRecentN")), "recent: 60 certificates listed and labelled 'last 60'", rec);
    t.check(!(await p.evaluate(() => window.__xss)) && (await p.innerHTML("#dashRecent")).indexOf("<img src=x") < 0, "recent: HTML in a name is shown as text");
    t.check((await p.textContent("#dashOverview .dov-b div:nth-child(2) b")) === "9", "cards: 'certificate holders' counts each person once, however many certificates they hold", "shows " + (await p.textContent("#dashOverview .dov-b div:nth-child(2) b")) + " (sum of per-step people = 29); distinct people in the data = 9");
    const procTile = stats.find(s => s[0] === "Process training");
    t.check(procTile[2] === "4 people", "cards: the Process training tile counts a person once even when they cleared two processes", procTile[2] + " (4 and 2 people overlap: only 4 distinct)");
    t.check(!a.errors.length, "dashboard: no page errors", a.errors);
    await a.browser.close();
  }

  /* ── due for review: 30 days ── */
  {
    const a = await open();
    await go(a);
    const due = id => a.page.getAttribute('#dashProjects .dcard[data-id="' + id + '"]', "data-due");
    t.check(await due("vec") === "1" && await due("abw") === "0", "review: a status 40 days old is due, 2 days old is not");
    t.check(await due("titan") === "0", "review: 29 days old is not due");
    t.check(await due("spec-dental") === "0", "review: 29 days 23 hours 59 minutes old is not due");
    const g = a.g, pj = JSON.parse(g.props.get("DASH_PROJECTS")); pj.abw.at = iso(Date.now() - 30 * DAY - 60000); g.props.set("DASH_PROJECTS", JSON.stringify(pj));
    await go(a);
    t.check(await due("abw") === "1", "review: 30 days and 1 minute old is due");
    t.check(/Review due/.test(await a.page.textContent('#dashProjects .dcard[data-id="abw"]')), "review: the card carries a Review due badge");
    const chip = n => a.page.textContent('#dashFilters .chip[data-f="' + n + '"]');
    t.check(/2$/.test(await chip("due")) && /Review due2/.test(await chip("due")), "review: the Review due filter counts 2", await chip("due"));
    t.check(/Needs attention6/.test(await chip("attention")), "review: Needs attention = not updated (1) + not recorded (3) + due (2) = 6", await chip("attention"));
    await a.page.click('#dashFilters .chip[data-f="due"]');
    t.check(await a.page.$$eval("#dashProjects .dcard:not(.hide)", e => e.length) === 2, "review: the filter shows only the 2 due cards");
    await a.page.click('#dashFilters .chip[data-f="all"]');
    t.check(await a.page.$$eval("#dashProjects .dcard:not(.hide)", e => e.length) === 8, "review: All shows 8 cards");
    await a.browser.close();
  }

  /* ── edit and save ── */
  {
    const a = await open();
    await go(a);
    const p = a.page, form = "#dashEdit form";
    const saves = () => a.calls.filter(c => c.action === "dash-save");
    await p.click('.dedit-btn[data-id="hagion"]');
    t.check(await p.isVisible(form) && /Hagion/.test(await p.textContent("#dmTitle")) && await p.inputValue("[name=dreason]") !== "", "edit: opens with the saved values");
    await p.click(".dseg label.no"); await p.fill("[name=dreason]", "   "); await p.click(form + " button[type=submit]");
    t.check(/pending and by when/.test(await p.textContent(".derr")) && saves().length === 0, "edit: No with a blank reason is refused on the page, nothing sent");
    await p.click(".dseg label.other"); await p.click(form + " button[type=submit]");
    t.check(/why there is no material/.test(await p.textContent(".derr")) && saves().length === 0, "edit: Other with a blank reason is refused on the page");
    await p.evaluate(() => { document.querySelectorAll("input[name=dstatus]").forEach(r => r.checked = false); }); await p.click(form + " button[type=submit]");
    t.check(/Choose Yes, No or Other/.test(await p.textContent(".derr")), "edit: no status chosen is refused");
    await p.click(".dseg label.yes"); await p.fill("[name=dreason]", "will be dropped"); await p.fill("[name=dmanager]", "Meera Nair"); await p.fill("[name=dtl]", "Isha Rao"); await p.fill("[name=dscope]", "AR follow-up, , EV ,PCC");
    await p.dblclick(form + " button[type=submit]"); await p.waitForTimeout(500);
    t.check(saves().length === 1, "edit: a double click on Save sends one request", saves().length);
    const sv = saves()[0];
    t.check(sv.status === "yes" && sv.reason === "" && JSON.stringify(sv.scope) === JSON.stringify(["AR follow-up", "EV", "PCC"]), "edit: Yes sends no reason and a cleaned scope list", sv);
    t.check(!(await p.isVisible(form)), "edit: the form closes after saving");
    const card = '#dashProjects .dcard[data-id="hagion"]';
    t.check(await p.getAttribute(card, "data-st") === "yes" && /Updated .* by asha@example\.com/.test(await p.textContent(card + " .dmeta")), "edit: the card now shows Up to date, updated now by the signed-in person");
    t.check(JSON.parse(a.g.props.get("DASH_PROJECTS")).hagion.status === "yes", "edit: the script holds the new row");
    t.check(/4 of 8 up to date/.test(await p.textContent("#dashOverview")), "edit: the overview moves to 4 of 8");
    t.check(/Isha Rao/.test(await p.textContent(card)), "edit: team lead shown on the card");
    await p.click('.dedit-btn[data-id="hagion"]'); await p.click(".dseg label.no"); await p.fill("[name=dreason]", "Waiting for client sign-off"); await p.focus("[name=dmanager]"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    t.check(saves().length === 2, "edit: pressing Enter twice quickly sends one save", saves().length);
    t.check(/Not updated/.test(await p.textContent(card + " .st")) && /sign-off/.test(await p.textContent(card + " .dreason")), "edit: No with a reason shows on the card");
    await p.click('.dedit-btn[data-id="vec"]'); await p.waitForTimeout(150); await p.keyboard.press("Escape");
    t.check(!(await p.isVisible(form)), "edit: Escape closes the form without saving");
    await p.click('.dedit-btn[data-id="vec"]'); await p.click("#dashEdit .dcancel >> nth=1");
    t.check(!(await p.isVisible(form)) && saves().length === 2, "edit: Cancel closes the form without saving");
    await a.browser.close();
  }
  /* ── script trouble ── */
  {
    let mode = "ok";
    const a = await open({ over: async (b, g) => { if (mode === "down" && b.action === "dash-save") return "abort"; if (mode === "false" && b.action === "dash-save") return { ok: false }; if (mode === "noaccess" && b.action === "dash-save") return { ok: false, error: "no-access" }; if (mode === "bad" && b.action === "dash-save") return { ok: false, error: "bad-id" }; if (mode === "html" && b.action === "dash-save") return "<html>"; if (mode === "large" && b.action === "dash-save") return { ok: false, error: "too-large" }; return undefined; } });
    await go(a);
    const p = a.page, form = "#dashEdit form", card = '#dashProjects .dcard[data-id="abw"]';
    const trySave = async () => { await p.click('.dedit-btn[data-id="abw"]'); await p.click(".dseg label.no"); await p.fill("[name=dreason]", "pending"); await p.click(form + " button[type=submit]"); await p.waitForTimeout(400); };
    mode = "down"; await trySave();
    t.check(await p.isVisible(form) && /Could not save/.test(await p.textContent(".derr")), "script down: Save shows 'Could not save' and keeps the form open");
    t.check(await p.getAttribute(card, "data-st") === "yes" && !(await p.isDisabled(form + " button[type=submit]")), "script down: the card is not changed and Save can be tried again");
    await p.click("#dashEdit .dcancel >> nth=1");
    mode = "false"; await trySave();
    t.check(/Could not save/.test(await p.textContent(".derr")) && await p.getAttribute(card, "data-st") === "yes", "script returns ok:false: it says could not save and the card is unchanged");
    await p.click("#dashEdit .dcancel >> nth=1");
    mode = "noaccess"; await trySave();
    t.check(/Sign in again/.test(await p.textContent(".derr")), "script says no access: the person is told to sign in to the Dashboard again");
    await p.click("#dashEdit .dcancel >> nth=1");
    mode = "html"; await trySave();
    t.check(/Could not save/.test(await p.textContent(".derr")) && !a.errors.length, "script returns a page that is not JSON: handled, no page error", a.errors);
    await p.click("#dashEdit .dcancel >> nth=1");
    mode = "large"; await trySave();
    t.check(/Too much text to save; shorten the reason or scope/.test(await p.textContent(".derr")), "script says too-large: the page asks to shorten the reason or scope, not to check the connection", await p.textContent(".derr"));
    await p.click("#dashEdit .dcancel >> nth=1");
    mode = "ok"; await trySave();
    t.check(!(await p.isVisible(form)) && await p.getAttribute(card, "data-st") === "no", "script back: the same save now works");
    await a.browser.close();
  }
  {
    let down = true;
    const a = await open({ over: async b => (down && b.action === "dash-get") ? "abort" : undefined });
    await go(a);
    t.check(/Could not reach/.test(await a.page.textContent("#dashLockMsg")) && await a.page.isVisible("#dashRetry"), "script down on load: says it could not reach the script and offers Refresh");
    down = false; await a.page.click("#dashRetry"); await a.page.waitForTimeout(400);
    t.check(await a.page.isVisible("#dashBody") && /3 of 8/.test(await a.page.textContent("#dashOverview")), "script back: Refresh loads the data");
    t.check(!(await a.page.isVisible("#dashWarn")), "after a good load there is no could-not-refresh note");
    /* A6-29: a failed Refresh keeps the data already on screen, with the error as a note above it */
    down = true; await a.page.click("#dashReload"); await a.page.waitForTimeout(400);
    const kept = await a.page.evaluate(() => ({ body: !$("#dashBody").hidden, lock: !$("#dashLock").hidden, warn: $("#dashWarn").hidden ? "" : $("#dashWarn").textContent, ov: $("#dashOverview").textContent, first: $("#dashBody").firstElementChild.id }));
    t.check(kept.body && !kept.lock && /3 of 8/.test(kept.ov), "a failed Refresh keeps the loaded data on screen and does not lock it", kept);
    t.check(/^Could not refresh\. The data below is from /.test(kept.warn) && /Could not reach the Gurukul email script/.test(kept.warn) && kept.first === "dashWarn", "a failed Refresh shows the error as a note above the data", kept.warn);
    await a.page.evaluate(() => showPanel("askPanel")); await a.page.evaluate(() => showPanel("dashPanel")); await a.page.waitForTimeout(300);
    t.check(await a.page.isVisible("#dashBody") && !(await a.page.isVisible("#dashLock")), "after a failed Refresh, going to another tab and back still shows the data");
    down = false; await a.page.click("#dashReload"); await a.page.waitForTimeout(400);
    t.check(await a.page.isVisible("#dashBody") && !(await a.page.isVisible("#dashWarn")), "a good Refresh after that removes the note");
    await a.browser.close();
    const b = await open({ over: async x => x.action === "dash-get" ? { ok: false, error: "weird" } : undefined });
    await go(b);
    t.check(/needs its new version/.test(await b.page.textContent("#dashLockMsg")), "script answers an unknown error: the page suggests updating the script");
    await b.browser.close();
    const c = await open({ over: async x => x.action === "dash-get" ? { ok: true } : undefined });
    await go(c);
    t.check(await c.page.isVisible("#dashBody") && /0 of 8 up to date/.test(await c.page.textContent("#dashOverview")) && /No certificates have been issued/.test(await c.page.textContent("#dashRecent")), "empty answer from the script: shows 0 of 8 and no recent certificates, no crash", c.errors);
    t.check(!c.errors.length, "empty answer: no page errors", c.errors);
    await c.browser.close();
    const d = await open({ over: async x => x.action === "dash-get" ? { ok: true, projects: { abw: { status: "bogus", scope: "not a list", at: "not a date" } }, counts: { rcm: { n: "x", people: null }, weird: { n: 5, people: 1 } }, recent: [{ name: null, k: "zzz", pct: null, t: "bad" }] } : undefined });
    await go(d);
    t.check(await d.page.isVisible("#dashBody") && !d.errors.length, "odd data from the script (bad status, text counts, unknown key, bad dates) does not crash the page", d.errors);
    t.check(await d.page.$$eval("#dashStats b", e => e.every(x => /^\d+$/.test(x.textContent))), "odd data: the tiles still show numbers, not NaN");
    const totalOdd = await d.page.textContent("#dashOverview .dov-b b");
    t.check(totalOdd === "5", "odd data: an unknown key still counts in the total shown (5), so the total can be larger than the six tiles", totalOdd + " vs tiles " + (await d.page.$$eval("#dashStats b", e => e.reduce((x, y) => x + +y.textContent, 0))));
    await d.browser.close();
  }
  /* ── the Submission certificates: counted in the Brahmastra tile, bars, project table and summary ── */
  {
    const a = await open({ seed: false });
    const set = (k, n, ids) => a.g.props.set("CERTS_" + k, JSON.stringify({ n, people: people(...ids) }));
    set("bra:ar", 1, [1]); set("bra:submission", 3, [1, 2, 3]); set("bra:subsup", 2, [2, 4]);
    await go(a);
    const p = a.page;
    const d = await p.evaluate(() => ({ tile: [...document.querySelectorAll("#dashStats .dstat")].map(e => [e.querySelector(".dl").textContent, e.querySelector("b").textContent, e.querySelector("em").textContent]).find(x => x[0] === "Brahmastra"),
      bars: [...document.querySelectorAll("#dashCerts .drow")].map(e => [e.querySelector(".dn").textContent, e.querySelector("b").textContent]).filter(x => /Brahmastra/.test(x[0])),
      row: [...document.querySelectorAll("#dashByProject tbody tr")].map(e => [...e.children].map(c => c.textContent)).find(x => x[0] === "Brahmastra"),
      card: (document.querySelector('.dcard[data-id="brahmastra"]') || {}).textContent || "", sum: dashSummaryText() }));
    t.check(d.tile && d.tile[1] === "6" && d.tile[2] === "4 people", "Submission: the Brahmastra tile counts AR 1 + Submission user 3 + Submission supervisor 2 = 6, held by 4 people", d.tile);
    const bar = n => (d.bars.find(x => x[0] === "Brahmastra: " + n) || [])[1];
    t.check(bar("Submission user") === "3" && bar("Submission supervisor") === "2" && bar("AR user") === "1" && d.bars.length === 8, "Submission: By step has a bar for Submission user (3) and Submission supervisor (2), one bar for each of the eight tracks", d.bars);
    t.check(d.row && d.row[4] === "6" && /Submission user/.test(d.card) && /Submission supervisor/.test(d.card), "Submission: the project table's Brahmastra column says 6 and the Brahmastra card names both Submission tracks", { row: d.row, card: d.card.slice(0, 300) });
    t.check(/Brahmastra 6\)/.test(d.sum), "Submission: the summary text counts them in Brahmastra", d.sum.split("\n")[1]);
    t.check(!a.errors.length, "Submission: no page errors", a.errors);
    await a.browser.close();
  }
  /* ── the EV certificates: counted in the Brahmastra tile, bars, project table and summary ── */
  {
    const a = await open({ seed: false });
    const set = (k, n, ids) => a.g.props.set("CERTS_" + k, JSON.stringify({ n, people: people(...ids) }));
    set("bra:sup", 1, [1]); set("bra:ev", 4, [2, 3, 4, 5]); set("bra:evsup", 2, [1, 5]);
    await go(a);
    const p = a.page;
    const d = await p.evaluate(() => ({ tile: [...document.querySelectorAll("#dashStats .dstat")].map(e => [e.querySelector(".dl").textContent, e.querySelector("b").textContent, e.querySelector("em").textContent]).find(x => x[0] === "Brahmastra"),
      bars: [...document.querySelectorAll("#dashCerts .drow")].map(e => [e.querySelector(".dn").textContent, e.querySelector("b").textContent]).filter(x => /Brahmastra/.test(x[0])),
      row: [...document.querySelectorAll("#dashByProject tbody tr")].map(e => [...e.children].map(c => c.textContent)).find(x => x[0] === "Brahmastra"),
      card: (document.querySelector('.dcard[data-id="brahmastra"]') || {}).textContent || "", sum: dashSummaryText() }));
    t.check(d.tile && d.tile[1] === "7" && d.tile[2] === "5 people", "EV: the Brahmastra tile counts AR supervisor 1 + EV user 4 + EV supervisor 2 = 7, held by 5 people", d.tile);
    const bar = n => (d.bars.find(x => x[0] === "Brahmastra: " + n) || [])[1];
    t.check(bar("EV user") === "4" && bar("EV supervisor") === "2" && bar("AR supervisor") === "1" && d.bars.length === 8, "EV: By step has a bar for EV user (4) and EV supervisor (2), one bar for each of the eight tracks", d.bars);
    t.check(d.row && d.row[4] === "7" && /EV user/.test(d.card) && /EV supervisor/.test(d.card), "EV: the project table's Brahmastra column says 7 and the Brahmastra card names both EV tracks", { row: d.row, card: d.card.slice(0, 300) });
    t.check(/Brahmastra 7\)/.test(d.sum), "EV: the summary text counts them in Brahmastra", d.sum.split("\n")[1]);
    t.check(!a.errors.length, "EV: no page errors", a.errors);
    await a.browser.close();
  }
  /* ── a certificate taken in the app shows up on the dashboard ── */
  {
    const a = await C.openCert({ trainee: "Isha Rao" });
    await C.showCert(a.page, "denials");
    await C.takeTest(a.page, "Isha Rao", "all"); await a.page.waitForTimeout(300);
    await go(a);
    const stats = await a.page.$$eval("#dashStats .dstat", els => els.map(e => [e.querySelector(".dl").textContent, +e.querySelector("b").textContent]));
    t.check(stats.find(s => s[0] === "Denial management")[1] === 1 && /Isha Rao/.test(await a.page.textContent("#dashRecent")) && /100%/.test(await a.page.textContent("#dashRecent")), "end to end: a denial certificate cleared in the app is counted and listed on the Dashboard");
    t.check(!JSON.stringify([...a.g.props.entries()]).includes("asha@example.com") || JSON.stringify([...a.g.props.entries()].filter(e => !["CERT_EMAILS"].includes(e[0]))).indexOf("asha@example.com") < 0, "end to end: the script never stored the raw email ID of the person who cleared it");
    await a.browser.close();
  }

  /* ── version 90: joining results, Check a certificate, Remove saved details, other saved entries, Sign out ── */
  {
    let mode = "";
    const a = await open({ over: (b, g) => (mode && ["cert-check", "dash-delete"].includes(b.action) ? { ok: false, error: mode } : undefined) }), p = a.page, now = Date.now();
    const dashTok = JSON.parse(await p.evaluate(() => localStorage.getItem("gk_dash_access"))).token;
    a.g.props.set("JOIN_RECENT", JSON.stringify({ n: 45, list: [
      { t: iso(now - 60000), p: "exp1-first", name: "<img src=x onerror=window.__xss=1>", s: 16, n: 20, by: "asha" },
      { t: iso(now - 3600000), p: "fresher-first", name: "Test Candidate", s: 31, n: 40, by: "asha", m: 0 },
      { t: iso(now - 7200000), p: "exp1-first", name: "Odd Row", s: 25, n: 20, by: "asha" }, null, "text" ] }));
    const all = JSON.parse(a.g.props.get("DASH_PROJECTS")); all.oldproj = { status: "yes", reason: "", manager: "", tl: "", scope: [], by: "asha@example.com", at: iso(now - DAY) };
    a.g.props.set("DASH_PROJECTS", JSON.stringify(all));
    await go(a);
    const jv = await p.evaluate(() => ({ n: $("#dashJoinN").textContent, rows: $$("#dashJoins li").map(x => x.textContent), img: $$("#dashMore img").length, note: $("#dashJoinBox .certnote").textContent, head: $$("#dashMore h3").map(x => x.textContent).join("|"),
      before: !!($("#dashMore").compareDocumentPosition($("#dashBody").lastElementChild) & Node.DOCUMENT_POSITION_FOLLOWING) }));
    t.check(jv.n === "45 received" && jv.rows.length === 2 && jv.head === "Joining assessments|Check a certificate|Other saved entries" && jv.before, "joining: the Dashboard shows the count and a short list, above the closing note", jv);
    t.check(/Experienced, up to 1 year: first assessment · self-reported/.test(jv.rows[0]) && /16 \/ 20 \(80%\) · Passed/.test(jv.rows[0]) && /Test Candidate/.test(jv.rows[1]) && /31 \/ 40 \(78%\) · Not passed/.test(jv.rows[1]) && jv.rows.every(r => /self-reported/.test(r)),
      "joining: each row has the name, the paper, the score, Passed or Not passed worked out on the page, the time, and the words self-reported", jv.rows);
    t.check(jv.img === 0 && !(await p.evaluate(() => window.__xss)) && /<img src=x/.test(jv.rows[0]), "joining: a name with HTML in it is shown as text", jv.rows[0]);
    t.check(jv.note === "These scores are self-reported: they come from the candidate's browser and are not verified. Ask the candidate to show you the result screen.", "joining: the note says the scores are not verified", jv.note);
    t.check(/self-reported · no email/.test(jv.rows[1]) && !/no email/.test(jv.rows[0]), "joining: a result that got no mail (the script marks it) says no email; the others do not", jv.rows);

    /* Check a certificate, against a code the script itself made */
    const day = new Date().toISOString().slice(0, 10);
    const made = a.g.post({ action: "cert-log", token: a.g.oneToken(C.EMAIL, "Test Candidate"), k: "rcm", name: "Test Candidate", pct: 90, day: day });
    const OUT = { yes: "Genuine: the email script recorded this certificate. The score was sent by the person's browser and is not checked by the script. The trainer, manager, signatures and certificate number are not part of this check.",
      no: "Not genuine, or a detail is typed differently from the certificate. Check the name, certificate, score, date and code.", limit: "Too many checks in the last hour. Try again later.",
      old: "The Gurukul email script needs its new version to check certificates. Please tell the Gurukul admin.", net: "Could not reach the Gurukul email script. Check your connection and try again.", retry: "The Gurukul email script had a problem just now. Try again in a minute." };
    const check = async (name, pct, code, d) => { await p.fill("#ccName", name); await p.selectOption("#ccKey", "rcm"); await p.fill("#ccPct", String(pct)); await p.fill("#ccDay", d || made.day); await p.fill("#ccCode", code); await p.click("#ccGo"); await p.waitForTimeout(300); return p.textContent("#ccOut"); };
    t.check(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(made.code || "") && await p.evaluate(() => $$("#ccKey option").length > 3 && !$$("#ccKey option").some(o => /^qa:/.test(o.value))), "check: the script gave a check code, and the box lists every certificate except the QA ones", made);
    await p.click("#ccGo");
    t.check(await p.textContent("#ccOut") === "Fill in all five boxes." && !a.calls.some(c => c.action === "cert-check"), "check: an empty box is asked for, with no call");
    t.check(await check("test   CANDIDATE", 90, made.code.toLowerCase().replace("-", " ")) === OUT.yes, "check: the right name, certificate, score, date and code are genuine (capitals, spaces and the dash do not matter)", await p.textContent("#ccOut"));
    const sentCheck = a.calls.filter(c => c.action === "cert-check").pop();
    t.check(sentCheck && sentCheck.token === dashTok && sentCheck.pct === 90 && sentCheck.k === "rcm" && sentCheck.day === made.day, "check: the call carries the Dashboard sign-in and the score as a number", sentCheck && Object.keys(sentCheck));
    t.check(await check("Test Candidate", 100, made.code) === OUT.no && await check("Other Person", 90, made.code) === OUT.no && await check("Test Candidate", 90, "AAAAA-BBBBB") === OUT.no && await check("Test Candidate", 90, made.code, "2026-01-01") === OUT.no,
      "check: a changed score, name, code or date is not genuine", await p.textContent("#ccOut"));
    t.check(await check("Test Candidate", 90.5, made.code) === OUT.no, "check: a score that is not a whole number is not genuine", await p.textContent("#ccOut"));
    await p.evaluate(() => dashRender());
    t.check(await p.inputValue("#ccName") === "Test Candidate" && await p.inputValue("#ccCode") === made.code, "check: what was typed stays when the Dashboard is drawn again");
    for (const [m, want] of [["limit", OUT.limit], ["bad-action", OUT.old], ["empty", OUT.old], ["network", OUT.net], ["busy", OUT.retry]]) { mode = m;
      t.check(await check("Test Candidate", 90, made.code) === want, "check: the script answers " + m + ": " + want, await p.textContent("#ccOut")); }
    mode = "";

    /* Remove saved details */
    const delCalls = () => a.calls.filter(c => c.action === "dash-delete");
    await p.click('.dedit-btn[data-id="spec-vision"]');
    t.check(await p.evaluate(() => !!$("#dashEdit form") && !$("#dashDel")), "remove: a row that was never saved has no Remove saved details button");
    await p.click("#dashEdit .dcancel >> nth=1");
    await p.click('.dedit-btn[data-id="abw"]');
    t.check(await p.textContent("#dashDel") === "Remove saved details", "remove: the edit form of a saved row has a Remove saved details button");
    let asked = ""; p.once("dialog", d => { asked = d.message(); d.dismiss(); }); await p.click("#dashDel"); await p.waitForTimeout(200);
    t.check(asked === "Remove the saved details of this entry? The status, reason, owners and scope are deleted for everyone." && !delCalls().length && "abw" in JSON.parse(a.g.props.get("DASH_PROJECTS")), "remove: it asks first, and Cancel changes nothing", asked);
    p.once("dialog", d => d.accept()); await p.click("#dashDel"); await p.waitForTimeout(400);
    const gone = await p.evaluate(() => ({ form: !!$("#dashEdit form"), row: "abw" in DASH.projects, card: $('.dedit-btn[data-id="abw"]').closest("article").textContent, toast: $("#toast").textContent }));
    t.check(delCalls().length === 1 && delCalls()[0].id === "abw" && delCalls()[0].token === dashTok && !("abw" in JSON.parse(a.g.props.get("DASH_PROJECTS"))) && !gone.form && !gone.row && /Never updated/.test(gone.card) && /Removed/.test(gone.toast),
      "remove: OK calls dash-delete, the script deletes the row, the form closes and the card is back to never updated", gone);
    mode = "bad-action";
    await p.click('.dedit-btn[data-id="hagion"]'); p.once("dialog", d => d.accept()); await p.click("#dashDel"); await p.waitForTimeout(300);
    t.check(/Could not remove: the email script needs its new version\. Tell the Gurukul admin\./.test(await p.textContent("#toast")) && await p.evaluate(() => "hagion" in DASH.projects && !!$("#dashEdit form")), "remove: the script that is live today does not know it: a plain message, and the row stays", await p.textContent("#toast"));
    mode = "busy"; p.once("dialog", d => d.accept()); await p.click("#dashDel"); await p.waitForTimeout(300);
    t.check(/Could not remove just now: the script is busy\. Try again in a minute\./.test(await p.textContent("#toast")), "remove: a busy script gives a try-again message");
    mode = ""; await p.click("#dashEdit .dcancel >> nth=1");

    /* an entry of no project on this page */
    const other = await p.evaluate(() => ({ rows: $$("#dashOther .certrow").map(x => x.textContent), note: $("#dashOther .certnote").textContent }));
    t.check(other.rows.length === 1 && /^oldproj/.test(other.rows[0]) && other.note === "These entries belong to no project or track on this page.", "other entries: a saved id that is no project or track on this page is listed", other);
    t.check(await p.getAttribute('#dashOther [data-del="oldproj"]', "aria-label") === "Remove oldproj", "other entries: the Remove button names the entry it removes for a screen reader");
    p.once("dialog", d => d.accept()); await p.click('#dashOther [data-del="oldproj"]'); await p.waitForTimeout(400);
    t.check(!("oldproj" in JSON.parse(a.g.props.get("DASH_PROJECTS"))) && await p.evaluate(() => $("#dashOther").innerHTML === ""), "other entries: it can be removed, and the block goes when none is left");

    /* Sign out tells the script and leaves nothing on the page */
    await p.fill("#ccName", "Test Candidate");
    await p.click("#dashSignOut"); await p.waitForTimeout(300);
    const so = a.calls.filter(c => c.action === "sign-out");
    t.check(so.length === 1 && so[0].token === dashTok && a.g.post({ action: "dash-get", token: dashTok }).error === "no-access", "sign out: one sign-out call with the Dashboard sign-in, and the script refuses that sign-in from then on", so.length);
    t.check(await p.evaluate(() => $("#dashMore").innerHTML === "" && DASH.joins == null && localStorage.getItem("gk_dash_access") === null), "sign out: the joining list, the check box and what was typed in it are gone from the page");
    t.check(!a.errors.length, "version 90 blocks: no page errors", a.errors);
    await a.browser.close();
  }

  /* ── the script that is live today: no joins in the reply, and it does not know the new actions ── */
  {
    const a = await open({ over: (b, g) => { if (b.action === "dash-get") { const r = g.post(b); delete r.joins; return r; } if (["cert-check", "dash-delete", "sign-out"].includes(b.action)) return { ok: false, error: "bad-action" }; } }), p = a.page;
    await go(a);
    const v = await p.evaluate(() => ({ joins: !!$("#dashJoins") || /Joining assessments/.test($("#dashMore").textContent), check: !!$("#ccGo"), cards: $$("#dashProjects article").length, recent: $$("#dashRecent li").length }));
    t.check(!v.joins && v.check && v.cards > 5 && v.recent > 0, "old script: the Dashboard works as before, with no Joining assessments block", v);
    await p.click("#dashSignOut"); await p.waitForTimeout(300);
    t.check(await p.isVisible("#dashLock") && await p.evaluate(() => localStorage.getItem("gk_dash_access") === null) && !a.errors.length, "old script: Sign out still signs out on this device at once, with no page error", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  dashboard test crashed  ->  " + e.stack); process.exitCode = 1; });
