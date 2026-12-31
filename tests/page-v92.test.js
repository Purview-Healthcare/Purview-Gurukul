/* Page changes of version 92: the worker's own cache, the print area after a lock, the script version line,
   sign-out sent again, patient details in project text, and the role play note. Made-up data only. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite, openApp, tab, serveApp } = require("./helpers");
const t = suite("Page, version 92");
const OLD = "The email script is not the latest version. Tell the Gurukul admin.";
const signedIn = () => { if (localStorage.getItem("t_seed")) return; localStorage.setItem("t_seed", "1"); localStorage.setItem("gk_last_active", String(Date.now()));
  localStorage.setItem("gk_dash_access", JSON.stringify({ email: "sup@example.com", name: "", token: "t.dash", until: Date.now() + 3600000 })); };
const dash = v => Object.assign({ ok: true, projects: {}, counts: {}, recent: [] }, v === undefined ? {} : { version: v });

(async () => {
  /* ── the worker looks only in its own cache ── */
  {
    const srv = await serveApp(), base = srv.url.replace("127.0.0.1", "localhost").replace("index.html", "");
    const { chromium } = require("playwright"), br = await chromium.launch(), cx = await br.newContext();
    await cx.route(/fonts\./, r => r.abort());
    const p = await cx.newPage(); await p.goto(base + "favicon-16.png");
    await p.evaluate(async b => { const c = await caches.open("another-site"), h = { headers: { "Content-Type": "text/html" } };
      for (const u of ["", "index.html", "basics.js", "icon-192.png?v=2"]) await c.put(b + u, new Response("<p>PLANTED</p>", h)); }, base);
    await p.goto(base + "index.html"); await p.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await p.waitForTimeout(500);
    const icon = () => p.evaluate(async () => (await (await fetch("icon-192.png?v=2")).text()).includes("PLANTED"));
    t.check(!(await icon()), "worker: an icon planted in another cache is not used");
    await srv.close();
    await p.goto(base + "index.html"); const text = await p.evaluate(() => document.body.innerText);
    t.check(!/PLANTED/.test(text) && await p.evaluate(() => typeof BASICS_MODULES !== "undefined" && typeof ask === "function"), "worker: offline, the app opens from its own cache, not a page planted in another cache", text.slice(0, 80));
    t.check(!/caches\.match/.test(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8")), "worker: it never looks in every cache");
    await br.close();
  }
  /* ── the print area is emptied by a lock, after a print in progress ── */
  {
    const a = await openApp({ script: () => dash("93.1"), init: signedIn }), p = a.page;
    const sheet = () => p.evaluate(() => $("#printSheet").textContent);
    await p.evaluate(() => { printHTML("<p>Asha Rao sheet</p>"); }); await p.waitForTimeout(100);
    await p.evaluate(() => { dashSignOut(true); lockClearScreen(); }); await p.waitForTimeout(700);
    await p.emulateMedia({ media: "print" });
    t.check(await p.isVisible("#printSheet") && await sheet() === "Asha Rao sheet", "print: a lock while a print is in progress does not spoil it");
    await p.emulateMedia({ media: "screen" });
    await p.evaluate(() => dispatchEvent(new Event("afterprint"))); await p.waitForTimeout(700);
    t.check(await sheet() === "", "print: when that print ends the area is emptied");
    await p.evaluate(() => { $("#printSheet").innerHTML = "<p>Old sheet</p>"; lockClearScreen(); });
    t.check(await sheet() === "", "print: with no print in progress a lock empties it at once");
    await p.evaluate(() => printHTML("<p>Next sheet</p>")); await p.waitForTimeout(700);
    t.check(await sheet() === "Next sheet" && !a.errors.length, "print: the next print works after a lock", a.errors);
    await a.browser.close();
  }
  /* ── the script version line ── */
  {
    let v; let down = false;
    const a = await openApp({ script: b => b.action === "dash-get" ? (down ? "abort" : dash(v)) : { ok: true }, init: signedIn }), p = a.page;
    const line = async x => { v = x; await p.evaluate(() => dashLoad(true)); return p.evaluate(() => $("#dashWarn").hidden ? "" : $("#dashWarn").textContent); };
    await tab(p, "dashPanel");
    for (const x of [undefined, null, "", "abc", "90.1", "91", "92", "92.1", "93.0", "9.21", "88.10"]) t.check(await line(x) === OLD, "version: " + JSON.stringify(x) + " shows the line", x);
    for (const x of ["93.1", "93.1.0", "93.2", "93.10", "94", "100.0"]) t.check(await line(x) === "", "version: " + JSON.stringify(x) + " shows nothing");
    await line("90.1"); down = true; const both = await line("90.1");
    t.check(/^Could not refresh\./.test(both) && both.endsWith(OLD) && await p.isVisible("#dashBody"), "version: a failed Refresh keeps the data and both notes", both);
    const need = await p.evaluate(() => SCRIPT_NEED), gs = /const SCRIPT_VERSION = "([\d.]+)"/.exec(fs.readFileSync(path.join(ROOT, "tools/gurukul-email.gs"), "utf8"))[1];
    t.check(need === "93.1" && await p.evaluate(x => !scriptOld(x), gs), "version: the script file in this repository is new enough for the page", { need, gs });
    await p.click("#dashSignOut"); await p.waitForTimeout(100);
    t.check(!(await p.isVisible("#dashWarn")) && !a.errors.length, "version: a signed-out person never sees the line", a.errors);
    await a.browser.close();
  }
  /* ── sign-out with no internet is sent again when it is back ── */
  {
    let down = true;
    const a = await openApp({ script: b => down ? "abort" : b.action === "sign-out" ? { ok: true } : dash("93.1"), init: signedIn }), p = a.page;
    const outs = () => a.calls.filter(c => c.action === "sign-out"), online = async () => { await p.evaluate(() => dispatchEvent(new Event("online"))); await p.waitForTimeout(250); };
    await tab(p, "dashPanel"); await p.evaluate(() => $("#dashSignOut").click()); await p.waitForTimeout(250);
    t.check(outs().length === 1 && /Signed out/.test(await p.textContent("#toast")), "sign-out: with no internet the person is signed out here, after one try");
    t.check(await p.evaluate(() => !JSON.stringify([Object.assign({}, localStorage), Object.assign({}, sessionStorage)]).includes("t.dash")), "sign-out: the sign-in is not kept in the browser's storage");
    await online(); t.check(outs().length === 2, "sign-out: sent again when the internet is back");
    down = false; await online(); await online(); await online();
    t.check(outs().length === 3 && outs().every(c => c.token === "t.dash"), "sign-out: after one good answer it is not sent any more", outs().length);
    down = true; await p.evaluate(() => { localStorage.setItem("gk_dash_access", JSON.stringify({ email: "sup@example.com", token: "t.two", until: Date.now() + 500 })); gkBye(1); }); await p.waitForTimeout(700);
    down = false; await online();
    t.check(outs().length === 4 && !a.errors.length, "sign-out: a sign-in that would have ended is dropped", [outs().length, a.errors]);
    await a.browser.close();
  }
  /* ── patient details in project text ── */
  {
    let reply = { ok: false, error: "phi" };
    const a = await openApp({ script: b => b.action === "dash-get" ? dash("93.1") : reply, init: signedIn }), p = a.page, saves = () => a.calls.filter(c => c.action === "dash-save").length;
    const MSG = "This looks like it may hold patient details. Remove them, and write dates in words, for example 15 November 2026.";
    await tab(p, "dashPanel"); await p.waitForTimeout(200); await p.click(".dedit-btn");
    const f = n => '#dashEdit [name="' + n + '"]', err = () => p.textContent("#dashEdit .derr"), save = async () => { await p.click("#dashEdit button[type=submit]"); await p.waitForTimeout(200); };
    await p.check(f("dstatus") + '[value="no"]', { force: true });
    for (const [n, bad] of [["dreason", "Waiting, DOB 02/14/1971"], ["dreason", "SOP due 15/11/2026"], ["dmanager", "123456789"], ["dtl", "SSN 123-45-6789"], ["dscope", "AR, member ID W12345"]]) {
      for (const x of ["dmanager", "dtl", "dscope"]) await p.fill(f(x), ""); await p.fill(f("dreason"), "SOP under revision, expected 15 November 2026");
      await p.fill(f(n), bad); await save();
      t.check(await err() === MSG && await p.inputValue(f(n)) === bad && !saves() && await p.evaluate(x => document.activeElement.name === x, n), "patient details: \"" + bad + "\" is not sent, the message is shown and the text stays", await err());
    }
    await p.fill(f("dscope"), "AR follow-up, CPT 92015"); await save();
    t.check(saves() === 1 && await err() === MSG && await p.inputValue(f("dscope")) === "AR follow-up, CPT 92015", "patient details: the script's own \"phi\" answer shows the same message and keeps the text", await err());
    reply = { ok: true }; await save();
    t.check(saves() === 2 && !(await p.$("#dashEdit form")) && !a.errors.length, "patient details: good text is saved as before", a.errors);
    await a.browser.close();
  }
  /* ── role play note ── */
  {
    const a = await openApp({ script: () => ({ ok: false }) }), p = a.page, NOTE = "All patients, IDs and claims here are invented for practice.";
    const r = await p.evaluate(n => { const all = CALLS.map(callTurns).concat(DATA.map(d => denialCall(d))); return { calls: all.length, bad: all.filter(c => c.map(q => q.pre.split(n).length - 1).join("") !== "1" + "0".repeat(c.length - 1) || c.some(q => q.q.includes(n))).length }; }, NOTE);
    t.check(r.calls > 10 && !r.bad, "role play: every call has the note once, at its start, outside the question", r);
    await tab(p, "quizPanel"); await p.evaluate(() => startCalls());
    t.check((await p.evaluate(() => $("#callArea").textContent)).includes(NOTE), "role play: the note is on the page");
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  page v92 test crashed  ->  " + e.stack); process.exit(1); });
