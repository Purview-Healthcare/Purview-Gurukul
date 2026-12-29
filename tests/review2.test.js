/* Review of the second round of fixes: the Ask spelling rules (hyphens, "re-" words, "what does X mean"),
   cert-log when one certificate has many holders, the feedback dialog keyboard, a late Dashboard save,
   Lock now in the QA pane and screenshot names. Real script code with mocked Google services; made-up data. */
"use strict";
const { suite, openApp, tab } = require("./helpers");
const { load } = require("./gas-harness");
const C = require("./cert-common");
const t = suite("Review of the second round of fixes");
const A = "asha@example.com", B = "bala@example.com";

(async () => {
  /* ── Ask: hyphens and "what does X mean" ── */
  {
    const { browser, page, errors } = await openApp();
    await tab(page, "askPanel");
    const top = q => page.evaluate(x => {
      $("#q").value = x; ask();
      const c = document.querySelector("#answers .card"), h = c && c.querySelector(".hit h2, h2"), a = c && c.querySelector(".answer-h");
      const s = a ? a.textContent : "";
      return { src: !c ? "none" : !h ? "nothing" : /Purview SOPs/.test(s) ? "sop" : /Specialties/.test(s) ? "spec" : /RCM Basics/.test(s) ? "basics" : "denial", title: h ? h.textContent.trim() : "" };
    }, q);
    for (const q of ["pre-certification", "what is pre-certification", "Pre-Certification required", "pre certification", "precertification"]) {
      const r = await top(q); t.check(r.src === "denial" && /Authorization absent/.test(r.title), "'" + q + "' opens the denial Authorization absent or missing, not the CLIA number denial", r);
    }
    for (const q of ["re-credentialing", "what is re-credentialing"]) {
      const r = await top(q); t.check(r.src === "basics" && /credentialing/i.test(r.title), "'" + q + "' still reaches the credentialing lesson, not 'Nothing here matches'", r);
    }
    for (const q of ["re-authorization", "what does re-authorization mean"]) {
      const r = await top(q); t.check(r.src !== "nothing" && r.src !== "none", "'" + q + "' finds a topic, not 'Nothing here matches'", r);
    }
    const pairs = [["co-pay", "copay"], ["re-bill", "rebill"], ["co-insurance", "coinsurance"]];
    for (const [x, y] of pairs) { const a = await top(x), b = await top(y); t.check(a.title === b.title && a.src === b.src && a.title, "'" + x + "' still gives the same answer as '" + y + "' (the course spells it joined)", [a, b]); }
    let r = await top("what does Third-party liability mean");
    t.check(r.src === "basics" && /^Liability plans/.test(r.title), "'what does Third-party liability mean' answers with the Basics lesson, like 'what is Third-party liability'", r);
    r = await top("what does Facility vs non-facility mean");
    t.check(r.src === "basics" && /Place of service/.test(r.title), "'what does Facility vs non-facility mean' answers with the Place of service lesson, like 'what is Facility vs non-facility'", r);
    r = await top("what does CO 45 mean");
    t.check(r.src === "denial" && /fee schedule/.test(r.title), "'what does CO 45 mean' is still read as code 45", r);
    // a denial asked by its full name still opens that denial (28 of 72 went to a general lesson after the 'what does' rule was added)
    const names = await page.evaluate(() => DATA.map(d => d.name)), missN = [];
    for (const n of names) { const x = await top("what does " + n + " mean"); if (!(x.src === "denial" && x.title === n)) missN.push(n + " -> " + x.src + " | " + x.title); }
    t.check(names.length > 60 && !missN.length, "'what does <denial name> mean' opens the denial with that name, for every denial", missN.slice(0, 6));
    r = await top("what does duplicate claim mean on an eob");
    t.check(r.src === "denial" && r.title === "Duplicate claim", "'what does duplicate claim mean on an eob' opens the Duplicate claim denial", r);
    t.check(!errors.length, "no page errors while asking", errors);
    await browser.close();
  }

  /* ── cert-log: one key with many holders ── */
  {
    const g = load(); g.setList(A + ", " + B); const tok = g.loginSelf(A).token;
    const people = {}; for (let i = 0; i < 300; i++) people["f" + String(i).padStart(15, "0")] = "2026-0" + (1 + i % 9) + "-1" + (i % 10);
    g.props.set("CERTS_rcm", JSON.stringify({ n: 300, people }));
    const rs = []; for (let i = 0; i < 3; i++) rs.push(g.post({ action: "cert-log", token: g.oneToken(A, "Asha " + i), k: "rcm", name: "Asha " + i, pct: 90 }));
    const c = JSON.parse(g.props.get("CERTS_rcm")), rec = JSON.parse(g.props.get("CERT_RECENT") || "[]");
    t.check(rs.every(x => x.ok === true), "with 300 holders already stored, three more rcm certificates are all logged", rs);
    t.check(c.n === 303 && rec.length === 3, "the count goes to 303 and the recent list has 3 entries", { n: c.n, recent: rec.length });
    t.check(Buffer.byteLength(g.props.get("CERTS_rcm")) <= 9 * 1024 && g.exp.digest_(A + "|asha 2").slice(0, 16) in c.people, "the stored holders fit in one Script Property and keep the newest holder (the oldest are dropped)", Buffer.byteLength(g.props.get("CERTS_rcm")));
    const gone = Object.keys(people).filter(f => !(f in c.people)), kept = Object.keys(people).filter(f => f in c.people);
    t.check(gone.length > 0 && gone.every(f => kept.every(k => people[f] <= people[k])), "the holders dropped are the ones with the oldest dates", { dropped: gone.length, kept: kept.length });
    /* a refused write changes nothing */
    const g2 = load(); g2.setList(A); const tok2 = g2.loginSelf(A).token;
    g2.post({ action: "cert-log", token: g2.oneToken(A, "Asha"), k: "denials", name: "Asha", pct: 80 });
    const before = [g2.props.get("CERTS_denials"), g2.props.get("CERT_RECENT")];
    const orig = g2.run("PropertiesService").getScriptProperties;
    g2.run("PropertiesService").getScriptProperties = function () { const p = orig(); return Object.assign({}, p, { setProperty(k, v) { if (k === "CERT_RECENT") throw new Error("Exception: Property value too large: " + k); return p.setProperty(k, v); } }); };
    const bad = g2.post({ action: "cert-log", token: g2.oneToken(A, "Asha"), k: "denials", name: "Asha", pct: 80 });
    t.check(bad.ok === false && g2.props.get("CERTS_denials") === before[0] && g2.props.get("CERT_RECENT") === before[1], "a cert-log whose recent-list write is refused leaves the count and the recent list unchanged", { bad, n: JSON.parse(g2.props.get("CERTS_denials")).n });
    g2.run("PropertiesService").getScriptProperties = function () { const p = orig(); return Object.assign({}, p, { setProperty(k, v) { if (k === "CERTS_final") throw new Error("Exception: Property value too large: " + k); return p.setProperty(k, v); } }); };
    const bad2 = g2.post({ action: "cert-log", token: g2.oneToken(A, "Asha"), k: "final", name: "Asha", pct: 80 });
    t.check(bad2.ok === false && g2.props.get("CERT_RECENT") === before[1] && g2.props.get("CERTS_final") === undefined, "a cert-log whose count write is refused adds nothing to the recent list", bad2);
  }

  /* ── the feedback dialog keyboard ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.focus("#fbOpen"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    const out = [];
    for (let i = 0; i < 12; i++) { await p.keyboard.press("Tab"); out.push(await p.evaluate(() => document.querySelector("#fbWrap .fbcard").contains(document.activeElement) ? "in" : (document.activeElement.id || document.activeElement.tagName))); }
    t.check(out.every(x => x === "in"), "Tab stays inside the open feedback dialog", out);
    const back = [];
    for (let i = 0; i < 12; i++) { await p.keyboard.press("Shift+Tab"); back.push(await p.evaluate(() => document.querySelector("#fbWrap .fbcard").contains(document.activeElement) ? "in" : (document.activeElement.id || document.activeElement.tagName))); }
    t.check(back.every(x => x === "in"), "Shift+Tab stays inside the open feedback dialog", back);
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    t.check(await p.evaluate(() => document.activeElement && document.activeElement.id === "fbOpen"), "after Escape focus is back on the Feedback button", await p.evaluate(() => document.activeElement.id || document.activeElement.tagName));
    await p.click("#fbOpen"); await p.waitForTimeout(100); await p.click("#fbClose"); await p.waitForTimeout(100);
    t.check(await p.evaluate(() => document.activeElement && document.activeElement.id === "fbOpen"), "after the close button focus is back on the Feedback button", await p.evaluate(() => document.activeElement.id || document.activeElement.tagName));
    t.check(!a.errors.length, "no page errors in the feedback dialog", a.errors);
    await a.browser.close();
  }

  /* ── a late Dashboard save reply ── */
  {
    let hold = false;
    const a = await C.openCert({ over: async b => { if (b.action === "dash-save" && hold) { await new Promise(r => setTimeout(r, 1500)); return undefined; } return undefined; } });
    const p = a.page;
    await p.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await p.waitForTimeout(500);
    const ids = await p.evaluate(() => dashItems().map(i => i.id));
    hold = true;
    await p.click('.dedit-btn[data-id="' + ids[0] + '"]'); await p.waitForTimeout(100);
    await p.click('#dashEdit .dseg label.yes'); await p.click('#dashEdit button[type=submit]');
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    await p.click('.dedit-btn[data-id="' + ids[1] + '"]'); await p.waitForTimeout(100);
    await p.fill("#dashEdit textarea[name=dreason]", "Waiting on the client SOP");
    await p.waitForTimeout(1800);
    const v = await p.evaluate(() => { const f = document.querySelector("#dashEdit form"); return f ? { id: f.dataset.id, text: f.dreason.value } : null; });
    t.check(v && v.id === ids[1] && v.text === "Waiting on the client SOP", "a late Save reply for the first project leaves the second project's open form and its typing alone", v);
    t.check(JSON.parse(a.g.props.get("DASH_PROJECTS"))[ids[0]].status === "yes" && await p.evaluate(id => DASH.projects[id] && DASH.projects[id].status === "yes", ids[0]), "the first project's save still reaches the script and the page");
    t.check(!a.errors.length, "no page errors with a late save", a.errors);
    await a.browser.close();
  }

  /* ── a failed Dashboard save after its form was closed ── */
  {
    let hold = false;
    const a = await C.openCert({ over: async b => { if (b.action === "dash-save" && hold) { await new Promise(r => setTimeout(r, 1500)); return { ok: false, error: "network" }; } return undefined; } });
    const p = a.page;
    await p.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await p.waitForTimeout(500);
    const id = await p.evaluate(() => dashItems()[0].id);
    hold = true;
    await p.evaluate(() => { const t = document.getElementById("toast"); window.__toasts = []; new MutationObserver(() => window.__toasts.push(t.textContent)).observe(t, { childList: true, subtree: true }); });
    await p.click('.dedit-btn[data-id="' + id + '"]'); await p.waitForTimeout(100);
    await p.click('#dashEdit .dseg label.yes'); await p.click('#dashEdit button[type=submit]');
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    await p.click('.dedit-btn[data-id="' + id + '"]'); await p.waitForTimeout(1800);
    const toasts = await p.evaluate(() => window.__toasts);
    const stored = JSON.parse(a.g.props.get("DASH_PROJECTS") || "{}")[id];
    t.check(!stored && toasts.some(x => /Could not save/.test(x)), "a Save that fails after its form was closed still tells the person, in a toast, that it was not saved", { stored, toasts });
    t.check(!a.errors.length, "no page errors with a late failed save", a.errors);
    await a.browser.close();
  }

  /* ── Lock now clears the sign-in email ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await p.evaluate(() => showPanel("certPanel"));
    await C.sendOtp(p, A);
    await p.fill("#clCode", a.g.codeOf()); await p.click("#clVerify"); await p.waitForTimeout(300);
    const open = await p.evaluate(() => !!certAccess());
    await p.evaluate(() => certLockNow()); await p.waitForTimeout(100);
    const v = await p.evaluate(() => ({ email: $("#clEmail").value, code: $("#clCode").value, step2: !$("#clStep2").hidden }));
    t.check(open && v.email === "" && v.code === "" && !v.step2, "after Lock now the next person sees an empty sign-in box, not the first person's email", { open, v });
    t.check(!a.errors.length, "no page errors around sign-in and Lock now", a.errors);
    await a.browser.close();
  }

  /* ── Lock now in the QA pane ── */
  {
    const a = await C.openCert({ email: A }); const p = a.page;
    await C.showCert(p, "qa", "abw");
    const pane = ".certpane:not([hidden]) ";
    await p.evaluate(pn => { const q = s => document.querySelector(pn + s); q(".qaref").value = "CLM-77"; q(".qascore").value = "88"; q(".qarev").value = "Reviewer A"; q(".qadate").value = "2026-11-02"; }, pane);
    await p.evaluate(() => certLockNow());
    const acc = C.accessFor(a.g, B);
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, acc);
    await C.showCert(p, "qa", "abw");
    const v = await p.evaluate(pn => { const q = s => document.querySelector(pn + s).value; return { ref: q(".qaref"), sc: q(".qascore"), rev: q(".qarev"), date: q(".qadate") }; }, pane);
    t.check(v.ref === "" && v.sc === "" && v.rev === "" && v.date !== "2026-11-02", "after Lock now the next person does not see the claim, score, reviewer or date typed (not added) by the first person", v);
    t.check(!a.errors.length, "no page errors around Lock now", a.errors);
    await a.browser.close();
  }

  /* ── screenshot names ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    const names = await p.evaluate(async () => {
      const mk = async n => { const c = document.createElement("canvas"); c.width = 40; c.height = 30; c.getContext("2d").fillRect(0, 0, 9, 9); const b = await new Promise(r => c.toBlob(r, "image/png")); return new File([b], n, { type: "image/png" }); };
      const f = await mk("Screenshot.png"), g = await mk("screenshot.png");
      FB_FILES = []; await fbAddFiles([f, f]); await fbAddFiles([g]); return FB_FILES.map(x => x.name);
    });
    t.check(names.length === 3 && new Set(names.map(n => n.toLowerCase())).size === 3, "two or more screenshots with the same file name get distinct attachment names", names);
    t.check(names.join() === "screenshot-1.png,screenshot-2.png,screenshot-3.png", "the original file names are dropped: screenshots are numbered screenshot-1, -2, -3", names);
    t.check(!a.errors.length, "no page errors adding screenshots", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  crashed: " + (e && e.stack || e)); process.exit(1); });
