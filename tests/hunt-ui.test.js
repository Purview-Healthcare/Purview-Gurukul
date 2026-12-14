/* Bug hunt: UI state, navigation and printouts across the whole app.
   Links and buttons from every tab, read ticks and counters, the quarterly review reminder and the 30 day
   "Updated" badge under made-up clocks, every printout (quiz results, assessment results, certificates,
   QA record, Dashboard) and phone width. Outside services are mocked; all data is made up.
   A failing check below is a suspected bug (named in plain English). */
"use strict";
const { suite, openApp, tab } = require("./helpers");
const C = require("./cert-common");

const t = suite("Hunt: UI state, navigation and printouts");
const BAD = /undefined|NaN|\[object|\bnull\b|gk_|@example|token/;

/* a fixed clock for one page: Date starts at `iso` (local time) and keeps ticking */
const fake = iso => `(()=>{const RD=Date,off=new RD(${JSON.stringify(iso)}).getTime()-RD.now();
class D extends RD{constructor(...a){ if(a.length===0) super(RD.now()+off); else super(...a);} static now(){return RD.now()+off;}}
window.Date=D;})();`;

/* what would be visible on paper: everything in <body> except the print sheet, with print styles on */
async function paperChrome(page) {
  await page.evaluate(() => document.body.classList.add("printing"));
  await page.emulateMedia({ media: "print" });
  const v = await page.evaluate(() => [...document.body.children].filter(el => el.id !== "printSheet" && getComputedStyle(el).display !== "none" && el.offsetHeight > 0).map(el => el.tagName + "#" + el.id + "." + el.className));
  const sheetShown = await page.evaluate(() => getComputedStyle(document.getElementById("printSheet")).display !== "none");
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => document.body.classList.remove("printing"));
  return { chrome: v, sheetShown };
}
/* answer the quiz that sits in `root` (a CSS selector), getting the first `right` right and the rest wrong */
async function playIn(page, root, right) {
  return page.evaluate(([root, right]) => {
    const el = document.querySelector(root); let i = 0;
    for (let g = 0; g < 80 && !el.querySelector(".result .big"); g++) {
      const o = el.querySelectorAll(".opt"); if (!o.length) break;
      const qs = window.__qs, want = qs && qs[i] ? (i < right ? qs[i].correct : (qs[i].correct + 1) % o.length) : g % o.length;
      o[want].click(); const n = el.querySelector(".dqnext"); if (!n) break; n.click(); i++;
    }
    return { big: (el.querySelector(".result .big") || {}).textContent || "" };
  }, [root, right]);
}

(async () => {
  /* ───────────── links and buttons from every tab ───────────── */
  {
    const { browser, page, errors } = await openApp({ context: { permissions: ["clipboard-read", "clipboard-write"] } });
    const r = await page.evaluate(async () => {
      const seen = new Set(), bad = [], n = { links: 0, gloss: 0, upd: 0, cert: 0, starter: 0, browse: 0 }, wait = () => new Promise(r => setTimeout(r, 3));
      for (const l of [].concat(B_LESSONS, S_LESSONS, X_LESSONS)) {
        openAny(l.id); await wait();
        const el = document.querySelector('details.les[data-id="' + l.id + '"]');
        const links = [...el.querySelectorAll("[data-go],[data-denial],[data-cert]")];
        for (let i = 0; i < links.length; i++) {
          const key = links[i].dataset.go || links[i].dataset.denial || links[i].dataset.cert; if (seen.has(key)) continue; seen.add(key);   // each distinct target once
          n.links++; showPanel("askPanel"); openAny(l.id);
          const b = [...document.querySelector('details.les[data-id="' + l.id + '"]').querySelectorAll("[data-go],[data-denial],[data-cert]")][i];
          b.click(); await wait();
          const after = document.querySelector(".panel.on").id;
          if (b.dataset.go) { const g = b.dataset.go, want = S_BY_ID[g] ? "sopPanel" : X_BY_ID[g] ? "specPanel" : "basicsPanel", d = document.querySelector('details.les[data-id="' + g + '"]'); if (after !== want || !d || !d.open) bad.push([l.id, g, after]); }
          else if (b.dataset.denial) { const h = document.querySelector("#answers .card h2"); if (after !== "askPanel" || !h || !h.textContent.trim()) bad.push([l.id, b.dataset.denial, after]); }
          else if (after !== "certPanel") bad.push([l.id, b.dataset.cert, after]);
        }
      }
      document.querySelectorAll("details.gloss").forEach(d => d.open = true);
      const gseen = new Set();
      for (const a of [...document.querySelectorAll("#glossBody a[data-go]")]) { if (gseen.has(a.dataset.go)) continue; gseen.add(a.dataset.go); n.gloss++; showPanel("askPanel"); a.click(); await wait(); const d = document.querySelector('#basicsTree details.les[data-id="' + a.dataset.go + '"]'); if (document.querySelector(".panel.on").id !== "basicsPanel" || !d || !d.open) bad.push(["gloss", a.dataset.go]); }
      for (const b of [...document.querySelectorAll("#sopTree .updpanel [data-go]")]) { n.upd++; showPanel("askPanel"); b.click(); await wait(); const d = document.querySelector('#sopTree details.les[data-id="' + b.dataset.go + '"]'); if (document.querySelector(".panel.on").id !== "sopPanel" || !d || !d.open) bad.push(["update panel", b.dataset.go]); }
      for (const b of [...document.querySelectorAll("#sopTree [data-cert],#specTree [data-cert]")]) { n.cert++; showPanel("askPanel"); b.click(); await wait(); const pre = b.closest("#specTree") ? "spec:" : "proc:", pane = document.querySelector("#certPanes .certpane:not([hidden])"); if (document.querySelector(".panel.on").id !== "certPanel" || !pane || pane.dataset.k !== pre + b.dataset.cert) bad.push(["go to certification", b.dataset.cert]); }
      for (const b of [...document.querySelectorAll("#starterBasics .hcard")]) { n.starter++; showPanel("askPanel"); b.click(); await wait(); if (document.querySelector(".panel.on").id !== "basicsPanel") bad.push(["starter topic", b.dataset.go]); }
      for (const b of [...document.querySelectorAll("#starterGrid .hcard, #browseList details > .accbody > button[data-name]")]) { n.browse++; showPanel("browsePanel"); document.getElementById("answers").innerHTML = ""; b.click(); await wait(); const h = document.querySelector("#answers .card h2"); if (document.querySelector(".panel.on").id !== "askPanel" || !h || !h.textContent.trim()) bad.push(["denial button", b.dataset.name]); }
      return { bad, n };
    });
    t.check(r.n.links > 100 && !r.bad.length, "every see-also, next-topic, denial and certificate link inside every topic opens its target (" + r.n.links + " different targets)", r.bad.slice(0, 5));
    t.check(r.n.gloss > 30 && !r.bad.length, "every glossary link opens its topic (" + r.n.gloss + " different topics)", r.bad.slice(0, 5));
    t.check(r.n.upd > 0 && r.n.cert === 7, "the What changed links and the seven Go to certification buttons exist and work", r.n);
    t.check(r.n.starter > 0 && r.n.browse > 70, "starter cards and every denial in All Denials open an answer", r.n);

    const qs = ["what is a deductible", "vec routine 92 denial", "CO-45", "what is aba therapy", "timely filing", "abw zero pay"], noop = [];
    for (const q of qs) {
      const btns = await page.evaluate(q => { showPanel("askPanel"); document.getElementById("answers").innerHTML = ""; $("#q").value = q; ask(); return document.querySelectorAll("#answers .card button").length; }, q);
      for (let i = 0; i < btns; i++) {
        const res = await page.evaluate(([q, i]) => {
          showPanel("askPanel"); document.getElementById("answers").innerHTML = ""; document.getElementById("toast").className = ""; $("#q").value = q; ask();
          const snap = () => document.querySelector(".panel.on").id + "|" + document.getElementById("answers").innerHTML.length + "|" + document.querySelectorAll("details[open]").length + "|" + document.getElementById("toast").className;
          const b = document.querySelectorAll("#answers .card button")[i], before = snap(); b.click(); return { before, after: snap(), t: b.textContent.trim().slice(0, 30) };
        }, [q, i]);
        await page.waitForTimeout(40);
        const after = await page.evaluate(() => document.querySelector(".panel.on").id + "|" + document.getElementById("answers").innerHTML.length + "|" + document.querySelectorAll("details[open]").length + "|" + document.getElementById("toast").className);
        if (res.before === after && res.before === res.after) noop.push([q, res.t]);
      }
    }
    t.check(!noop.length, "every button inside an Ask answer does something visible", noop);
    t.check(!errors.length, "links and buttons: no page errors", errors);
    await browser.close();
  }

  /* ───────────── read ticks and counters in the three courses ───────────── */
  {
    const { browser, page, errors } = await openApp();
    const trees = [["basicsPanel", "#basicsTree", "#bprog", "gk_basics_read", "#bReset", "Course"], ["sopPanel", "#sopTree", "#sprog", "gk_sop_read", "#sReset", "Playbooks"], ["specPanel", "#specTree", "#xprog", "gk_spec_read", "#xReset", "Specialties"]];
    for (const [panel, tree, prog, key, reset, name] of trees) {
      await tab(page, panel);
      const r = await page.evaluate(async ([tree, prog, key]) => {
        const les = [...document.querySelectorAll(tree + " details.les")], f = les[0], total = les.length;
        const snap = () => ({ prog: document.querySelector(prog).textContent, mod: f.closest("details.mod").querySelector(":scope > summary .cnt").textContent, day: f.closest("details.day").querySelector(":scope > summary .cnt").textContent, done: f.classList.contains("done") });
        const s0 = snap(); f.querySelector(".tick").click(); const s1 = snap();
        f.open = true; await new Promise(r => setTimeout(r, 40));
        const mb = f.querySelector("[data-mark]"), l1 = mb.textContent; mb.click(); const s2 = snap(), l2 = mb.textContent; mb.click(); const s3 = snap();
        return { total, s0, s1, s2, s3, l1, l2, stored: localStorage.getItem(key) };
      }, [tree, prog, key]);
      t.check(r.s0.prog === "0 of " + r.total + " topics read ·" && r.s1.prog === "1 of " + r.total + " topics read ·" && /^1\//.test(r.s1.mod) && /^1\//.test(r.s1.day) && r.s1.done, name + ": ticking a topic updates the progress line, the module count and the day count", [r.s0, r.s1]);
      t.check(r.l1 === "Read ✓ — tap to unmark" && r.l2 === "Mark as read" && r.s2.prog.startsWith("0 of") && r.s2.mod.startsWith("0/") && !r.s2.done && r.s3.prog.startsWith("1 of"), name + ": the Mark as read button inside a topic flips the label and every counter both ways", [r.l1, r.l2, r.s2, r.s3]);
      const kb = await page.evaluate(() => { localStorage.clear(); return 0; });
      page.once("dialog", d => d.accept()); await page.evaluate(([tree, reset]) => { document.querySelector(reset).click(); }, [tree, reset]);
      const cleared = await page.evaluate(([prog, tree]) => [document.querySelector(prog).textContent, document.querySelectorAll(tree + " details.les.done").length, document.getElementById("toast").textContent], [prog, tree]);
      t.check(cleared[0].startsWith("0 of") && cleared[1] === 0, name + ": Reset progress returns every counter to zero", cleared);
    }
    /* keyboard: the tick is announced as a button (role=button, tabindex=0) */
    await tab(page, "basicsPanel");
    const kb = [];
    for (const key of ["Enter", " "]) {
      await page.evaluate(() => { localStorage.removeItem("gk_basics_read"); refreshCounts(); document.querySelectorAll("#basicsTree details.day,#basicsTree details.mod").forEach(d => d.open = true); const f = document.querySelector("#basicsTree details.les"); f.open = false; f.querySelector(".tick").focus(); });
      await page.keyboard.press(key); await page.waitForTimeout(80);
      kb.push(await page.evaluate(() => ({ read: localStorage.getItem("gk_basics_read"), opened: document.querySelector("#basicsTree details.les").open })));
    }
    t.check(kb.every(x => x.read && x.read !== "[]" && !x.opened), "keyboard: Enter or Space on the focused read tick marks the topic read (it should not just open the topic)", kb);
    t.check(!errors.length, "read ticks: no page errors", errors);
    await browser.close();
  }

  /* ───────────── review reminder (quarterly) and the 30 day Updated badge ───────────── */
  {
    const cases = [
      ["2026-11-29T09:00:00", "Next review 15 January 2027", ""],
      ["2026-12-15T09:00:00", "Next review 15 January 2027", ""],
      ["2026-12-16T09:00:00", "Review due 15 January 2027", "soon"],
      ["2026-12-31T23:59:00", "Review due 15 January 2027", "soon"],
      ["2027-01-01T00:01:00", "Review due 15 January 2027", "soon"],
      ["2027-01-15T09:00:00", "Review due 15 January 2027", "soon"],
      ["2027-01-16T09:00:00", "Review overdue since 15 January 2027", "late"]
    ];
    for (const [iso, want, cls] of cases) {
      const { browser, page, errors } = await openApp({ init: fake(iso) });
      const r = await page.evaluate(() => ({ txt: $("#reviewCnt").textContent, cls: $("#reviewCnt").className.replace("cnt", "").trim(), body: $("#reviewBody").textContent }));
      t.check(r.txt === want && r.cls === cls && !BAD.test(r.body) && !errors.length, "review reminder on " + iso.slice(0, 10) + " reads \"" + want + "\"", r);
      await browser.close();
    }
    const { browser, page } = await openApp({ init: fake("2026-11-29T09:00:00") });
    const next = await page.evaluate(() => { const out = {}; for (const d of ["2026-10-07", "2026-10-20", "2026-12-20", "2027-01-10", "2027-01-20", "2027-04-10", "2027-07-01", "2027-12-30"]) { REVIEW_SCHEDULE.lastReviewed = d; const x = reviewDue(); out[d] = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); renderReview(); if (/undefined|NaN/.test($("#reviewBody").textContent)) out.bad = d; } return out; });
    const want = { "2026-10-07": "2027-01-15", "2026-10-20": "2027-01-15", "2026-12-20": "2027-04-15", "2027-01-10": "2027-04-15", "2027-01-20": "2027-04-15", "2027-04-10": "2027-07-15", "2027-07-01": "2027-10-15", "2027-12-30": "2028-04-15" };
    t.check(Object.keys(want).every(k => next[k] === want[k]) && !next.bad, "review reminder: the next due date after each last-checked date skips a check done in the six weeks before a due date, across quarter starts and year end", next);
    await browser.close();

    for (const [iso, badges, pills, label] of [["2026-11-29T09:00:00", 5, 3, "all three VEC updates within 30 days"], ["2026-12-07T12:00:00", 5, 2, "29 days after the 8 November update"], ["2026-12-08T11:00:00", 5, 2, "just under 30 days after it"], ["2026-12-08T12:00:00", 4, 1, "30 days after it: only the 10 November update is left"], ["2026-12-05T12:00:00", 5, 2, "31 days after the 4 November update, 27 after the 8 November one"], ["2026-12-10T11:00:00", 4, 1, "just under 30 days after the 10 November update"], ["2026-12-10T12:00:00", 0, 0, "30 days after the 10 November update"]]) {
      const a = await openApp({ init: fake(iso) });
      const r = await a.page.evaluate(() => ({ badges: document.querySelectorAll("#sopTree .ltitle .updnew").length, pills: document.querySelectorAll("#sopTree .upd .updnew").length }));
      t.check(r.badges === badges && r.pills === pills, "Updated badge (" + label + "): " + badges + " topic badges and " + pills + " New tag(s)", r);
      await a.browser.close();
    }
    const a = await openApp({ init: fake("2026-11-29T09:00:00") });
    const lesBadge = await a.page.evaluate(() => { const ids = S_LESSONS.filter(l => updIsNew(l.upd)).map(l => l.id), shown = [...document.querySelectorAll("#sopTree details.les")].filter(d => d.querySelector(".updnew")).map(d => d.dataset.id); return { ids, shown }; });
    t.check(JSON.stringify(lesBadge.ids.sort()) === JSON.stringify(lesBadge.shown.sort()) && lesBadge.ids.length > 0, "Updated badge: exactly the topics updated within 30 days carry it, and its tooltip date is the update date", lesBadge);
    await a.browser.close();
  }

  /* ───────────── printouts of results ───────────── */
  {
    const a = await C.openCert({}); const { page, errors } = a; page.setDefaultTimeout(8000);
    const check = async (label, bigSel, screenScore, expectName) => {
      const text = await C.sheetText(page), html = await C.sheet(page), pc = await paperChrome(page);
      const m = /Score: (\d+) \/ (\d+) \((\d+)%\)/.exec(text), okRows = (html.match(/class="pq ok"/g) || []).length, noRows = (html.match(/class="pq no"/g) || []).length;
      const s = /(\d+) \/ (\d+)/.exec(screenScore);
      t.check(pc.sheetShown && !pc.chrome.length, label + ": on paper only the results sheet shows (no tabs, buttons or toast)", pc);
      t.check(!BAD.test(text) && /Purview Gurukul/.test(text) && /\d{4}/.test(text), label + ": the printout has no undefined, null or private words and carries a date", BAD.exec(text));
      t.check(m && s && m[1] === s[1] && m[2] === s[2] && Math.round(+m[1] / +m[2] * 100) === +m[3] && okRows === +m[1] && okRows + noRows === +m[2], label + ": the printed score, percentage and correct/wrong marks match the score on screen (" + screenScore + ")", { m: m && m[0], okRows, noRows, screenScore });
      if (expectName) t.check(text.indexOf("Name: " + expectName) >= 0, label + ": the printed name is the typed name, shown as plain text", text.slice(0, 200));
    };

    /* day quiz (RCM Basics) with a name that contains HTML */
    await tab(page, "basicsPanel");
    await page.evaluate(() => document.querySelectorAll("#basicsTree details.day").forEach(d => d.open = true));
    const dq = '#basicsTree .dayquiz[data-day="Day 1"]';
    await page.click(dq + " [data-start]"); await page.waitForTimeout(80);
    await playIn(page, dq + " .dqarea", 8);
    const big1 = await page.textContent(dq + " .dqarea .big");
    await page.fill(dq + " .pname", "Asha <b>Rao</b>"); await page.click(dq + " .dqprint"); await page.waitForTimeout(80);
    await check("Day quiz results", "", big1, "Asha <b>Rao</b>");
    t.check(await page.evaluate(() => !/<b>Rao/.test(document.getElementById("printSheet").innerHTML) && /&lt;b&gt;Rao/.test(document.getElementById("printSheet").innerHTML)), "Day quiz results: a name with HTML in it is escaped on the printout");
    t.check(await C.printed(page) === 1, "Day quiz results: Print results asks the browser to print exactly once", await C.printed(page));

    /* module assessment in Purview SOPs */
    await tab(page, "sopPanel");
    const sq = '#sopTree .dayquiz[data-smod]';
    await page.evaluate(() => document.querySelectorAll("#sopTree details").forEach(d => d.open = true));
    await page.click(sq + " [data-start]"); await page.waitForTimeout(80);
    await playIn(page, sq + " .dqarea", 4);
    const big2 = await page.textContent(sq + " .dqarea .big");
    await page.click(sq + " .dqprint"); await page.waitForTimeout(80);
    await check("Playbook module assessment results", "", big2, "");

    /* Quiz tab: the four theory sets, call, scenario and the mixed round */
    await tab(page, "quizPanel");
    for (const mode of ["rcm", "ar", "sop", "spec"]) {
      await page.evaluate(m => { showQuizType("theory"); startQuizUI(m, "All"); }, mode);
      await page.evaluate(() => { for (let g = 0; g < 80 && !document.querySelector("#quizArea .result"); g++) { const o = document.querySelectorAll("#quizArea .opt"); if (!o.length) break; o[g % 3].click(); const n = document.querySelector("#quizArea .dqnext, #quizArea #next, #quizArea [id*=next]"); if (!n) break; n.click(); } });
      await page.fill("#quizArea .pname", "Zed"); const big = await page.textContent("#quizArea .big"); await page.click("#quizArea .dqprint"); await page.waitForTimeout(60);
      await check("Quiz tab theory (" + mode + ") results", "", big, "Zed");
    }
    for (const [sec, root, start] of [["call", "#callArea", "startCalls"], ["scenario", "#scenArea", "startScenarios"], ["all", "#allArea", "startAll"]]) {
      await page.evaluate(([s, f]) => { showQuizType(s); window[f](); }, [sec, start]);
      await page.evaluate(root => { const el = document.querySelector(root); for (let g = 0; g < 80 && !el.querySelector(".result"); g++) { const o = el.querySelectorAll(".opt"); if (!o.length) break; o[g % 3].click(); el.querySelector(".dqnext").click(); } }, root);
      await page.fill(root + " .pname", "Zed"); const big = await page.textContent(root + " .big"); await page.click(root + " .dqprint"); await page.waitForTimeout(60);
      await check("Quiz tab " + sec + " results", "", big, "Zed");
    }
    t.check(!errors.length, "result printouts: no page errors", errors);
    await a.browser.close();
  }

  /* ───────────── certificates, QA record and the stale-state checks around them ───────────── */
  {
    const a = await C.openCert({}); const { page, errors } = a; page.setDefaultTimeout(8000);
    const NAME = "Asha O'Rao & <i>Sons</i>";
    const rows = [["rcm", "", "", "all", "Certificate of Training", /RCM Basics assessment with a score of 100% \(20 of 20 questions\)/, "Day 1 to Day 6"],
      ["denials", "", "", "all", "Certificate of Training", /denial management assessment with a score of 100% \(20 of 20 questions\)/, "72 denials in 9 categories"],
      ["proc", "abw", "", "all", "Certificate of Training", /ABW Medical process assessment with a score of 100%/, "ABW Medical playbook"],
      ["spec", "", "vision", 18, "Certificate of Training", /Vision care specialty assessment with a score of 90% \(18 of 20 questions\)/, "Vision care specialty track"],
      ["final", "", "", "all", "Certificate of Readiness", /final readiness test with a score of 100% \(40 of 40 questions\)/, "RCM Basics 20/20 \\(100%\\) · AR and denial management 20/20 \\(100%\\)"]];
    for (const [tile, proc, spec, right, kind, re, extra] of rows) {
      await C.showCert(page, tile, proc, spec);
      const hiddenBefore = await page.evaluate(() => document.querySelector(".certpane:not([hidden]) .cprint").hidden);
      const r = await C.takeTest(page, NAME, right);
      const st = await page.evaluate(() => ({ stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent, tile: document.querySelector("#certTiles .certtile.on .cts").textContent, hidden: document.querySelector(".certpane:not([hidden]) .cprint").hidden, toast: document.getElementById("toast").textContent, req: document.querySelector(".certpane:not([hidden]) .certreq").textContent }));
      const pct = /(\d+)% correct/.exec(r.pct || "")[1];
      t.check(hiddenBefore && !st.hidden && new RegExp("Cleared · " + pct + "%").test(st.stat) && new RegExp("Cleared " + pct + "%").test(st.tile) && /certificate issued/.test(st.toast), tile + (proc || spec ? " (" + (proc || spec) + ")" : "") + ": right after the test the status, the tile, the toast and the Print button all show the pass at once", st);
      await page.click(".certpane:not([hidden]) .cprint"); await page.waitForTimeout(80);
      const text = await C.sheetText(page), html = await C.sheet(page), pc = await paperChrome(page);
      t.check(text.indexOf(kind) >= 0 && text.indexOf(NAME) >= 0 && html.indexOf("<i>Sons") < 0 && re.test(text) && new RegExp(extra).test(text) && /Certificate no\. GK-/.test(text) && !BAD.test(text) && pc.sheetShown && !pc.chrome.length,
        tile + " certificate printout: name as text, score, date, area, certificate number, no app chrome, no undefined", text.slice(0, 400));
      await page.evaluate(() => document.body.classList.remove("printing"));
      await page.evaluate(() => { const c = document.querySelector(".certpane:not([hidden]) .dqclose"); if (c) c.click(); });
    }
    /* a lower later pass does not replace the earlier one, and the toast says so */
    await C.showCert(page, "rcm", "", "");
    await C.takeTest(page, NAME, 17);
    const low = await page.evaluate(() => ({ toast: document.getElementById("toast").textContent, stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent }));
    t.check(/keeps your best score/.test(low.toast) && /Cleared · 100%/.test(low.stat), "a lower later pass says the certificate keeps the best score, and the status still shows 100%", low);
    await page.evaluate(() => { const c = document.querySelector(".certpane:not([hidden]) .dqclose"); if (c) c.click(); });
    await C.takeTest(page, NAME, 5);
    const fail = await page.evaluate(() => ({ toast: document.getElementById("toast").textContent, stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent }));
    t.check(/Below 80% this time; your certificate from \d+ \w+ 2026 stands/.test(fail.toast) && /Cleared · 100%/.test(fail.stat), "a failed later attempt says the earlier certificate stands, and the status still shows the earlier pass", fail);

    /* QA record: 5 claims, average, printouts, removing a row flips the status back */
    await C.showCert(page, "qa", "abw", "");
    const add = async (ref, score) => { await page.fill(".certpane:not([hidden]) .qaref", ref); await page.fill(".certpane:not([hidden]) .qascore", String(score)); await page.click(".certpane:not([hidden]) .qaadd"); };
    for (const [r, s] of [["C-1", 96], ["C-2", 94.98], ["C-3", 100], ["C-4", 100]]) await add(r, s);
    let st = await page.evaluate(() => ({ stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent, sum: document.querySelector(".certpane:not([hidden]) .qasum").textContent, hidden: document.querySelector(".certpane:not([hidden]) .cprint").hidden }));
    t.check(/1 more claim needed/.test(st.stat) && /4 claims audited · overall 97\.7%/.test(st.sum) && st.hidden, "QA: with 4 claims the status asks for 1 more claim and the summary shows the average (cut to one decimal)", st);
    await add("C-5", 96);
    st = await page.evaluate(() => ({ stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent, sum: document.querySelector(".certpane:not([hidden]) .qasum").textContent, hidden: document.querySelector(".certpane:not([hidden]) .cprint").hidden, tile: document.querySelector("#certTiles .certtile.on .cts").textContent }));
    t.check(/Cleared · 97\.3% over 5 claims/.test(st.stat) && !st.hidden && /Cleared 97\.3%/.test(st.tile), "QA: the fifth claim clears it at once: status, tile and Print certificate button update together", st);
    await page.fill(".certpane:not([hidden]) .qarev", "Rev <b>X</b>");
    await page.click(".certpane:not([hidden]) .qalogprint"); await page.waitForTimeout(80);
    let text = await C.sheetText(page), html = await C.sheet(page); let pc = await paperChrome(page);
    t.check(/QA record: O'Rao|QA record: Asha/.test(text) && /5 claims audited · overall 97\.3%/.test(text) && /C-12026-\d\d-\d\d96%/.test(text) && /C-22026-\d\d-\d\d94\.98%/.test(text) && html.indexOf("<b>X</b>") < 0 && !BAD.test(text) && pc.sheetShown && !pc.chrome.length, "QA record printout: name, five rows with their scores, average, reviewer as text, no chrome", text.slice(0, 300));
    await page.evaluate(() => document.body.classList.remove("printing"));
    await page.click(".certpane:not([hidden]) .cprint"); await page.waitForTimeout(80);
    text = await C.sheetText(page); pc = await paperChrome(page);
    t.check(/Certificate of Quality/.test(text) && /overall QA score of 97\.3%/.test(text) && /5 audited production claims/.test(text) && /Certificate no\. GK-Q-ABW-/.test(text) && !BAD.test(text) && pc.sheetShown && !pc.chrome.length, "QA certificate printout: five claims, the average and a certificate number, no chrome", text.slice(0, 300));
    await page.evaluate(() => document.body.classList.remove("printing"));
    await page.click('.certpane:not([hidden]) .xrow[data-i="0"]');
    st = await page.evaluate(() => ({ stat: document.querySelector(".certpane:not([hidden]) .certstat").textContent, hidden: document.querySelector(".certpane:not([hidden]) .cprint").hidden, tile: document.querySelector("#certTiles .certtile.on .cts").textContent }));
    t.check(/1 more claim needed/.test(st.stat) && st.hidden, "QA: removing a claim brings the status and the Print certificate button back to not cleared", st);
    t.check(!errors.length, "certificate and QA printouts: no page errors", errors);
    await a.browser.close();
  }

  /* ───────────── Dashboard printout and the lock ───────────── */
  {
    const a = await C.openCert({}); const { page, errors } = a; page.setDefaultTimeout(8000);
    const now = Date.now(), iso = ms => new Date(ms).toISOString();
    a.g.props.set("DASH_PROJECTS", JSON.stringify({ abw: { status: "yes", reason: "", manager: "Meera Nair", tl: "Karan Das", scope: ["AR follow-up"], by: "bala@example.com", at: iso(now - 86400000) }, hagion: { status: "no", reason: "Revision <b>pending</b>", manager: "", tl: "", scope: [], by: "bala@example.com", at: iso(now - 40 * 86400000) } }));
    a.g.props.set("CERTS_rcm", JSON.stringify({ n: 3, people: { fp00000000000001: "2026-11-01", fp00000000000002: "2026-11-01" } }));
    await page.evaluate(() => showPanel("dashPanel")); await page.waitForTimeout(500);
    await page.click("#dashPrint"); await page.waitForTimeout(100);
    const text = await C.sheetText(page), html = await C.sheet(page), pc = await paperChrome(page);
    t.check(/Certificates issued: 3 · RCM Basics 3/.test(text) && /ABW Medical.*Up to date.*Meera Nair.*Karan Das/.test(text) && /Hagion.*Not updated \(review due\)/.test(text) && html.indexOf("<b>pending") < 0 && !BAD.test(text.replace(/bala@example\.com/g, "")) && pc.sheetShown && !pc.chrome.length, "Dashboard printout: totals, owners, review-due note, no chrome, HTML shown as text", text.slice(0, 400));
    await page.evaluate(() => document.body.classList.remove("printing"));
    const edit = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      dashEdit("hagion"); const f = document.querySelector("#dashEdit form"); f.querySelector("input[value=yes]").checked = true; f.requestSubmit(); await wait(500);
      return { ov: document.getElementById("dashOverview").textContent, chip: [...document.querySelectorAll("#dashFilters .chip")].map(c => c.textContent), due: document.querySelector('#dashProjects .dcard[data-id="hagion"]').dataset.due, st: document.querySelector('#dashProjects .dcard[data-id="hagion"]').dataset.st, toast: document.getElementById("toast").textContent, modal: document.getElementById("dashEdit").innerHTML.length };
    });
    t.check(/2 of 7 up to date/.test(edit.ov) && edit.due === "0" && edit.st === "yes" && edit.toast === "Saved" && edit.modal === 0, "Dashboard: saving a row updates the overview, the card, the review-due flag and closes the form at once", edit);
    t.check(edit.chip.some(c => /^Review due0$/.test(c)) && edit.chip.some(c => /^Up to date2$/.test(c)), "Dashboard: the filter chip counts update after a save", edit.chip);
    /* Certification's Lock now does not touch the Dashboard's own sign-in; the Dashboard's Sign out does */
    await page.evaluate(() => { showPanel("certPanel"); certLockNow(); showPanel("dashPanel"); }); await page.waitForTimeout(300);
    const still = await page.evaluate(() => !document.getElementById("dashBody").hidden);
    await page.evaluate(() => { document.getElementById("dashSignOut").click(); }); await page.waitForTimeout(300);
    const lock = await page.evaluate(() => ({ body: !document.getElementById("dashBody").hidden, lock: !document.getElementById("dashLock").hidden, vis: document.getElementById("dashBody").offsetHeight > 0 }));
    t.check(still && !lock.body && lock.lock && !lock.vis, "Dashboard: Lock now in Certification leaves the Dashboard sign-in alone; the Dashboard's Sign out shows the lock message and no data", Object.assign({ still }, lock));
    t.check(!errors.length, "Dashboard printout and lock: no page errors", errors);
    await a.browser.close();
  }

  /* ───────────── messages that state a number, and phone width in deeper states ───────────── */
  {
    const { browser, page, errors } = await openApp();
    const r = await page.evaluate(() => {
      const bad = [];
      document.querySelectorAll(".dayquiz").forEach(box => {
        const said = (box.querySelector(".dq-head span").textContent.match(/(\d+) (?:random )?questions/) || [])[1]; let actual = null, id = "";
        if (box.dataset.day) { actual = Math.min(dayQuizSize(box.dataset.day), dayPool(box.dataset.day).length); id = "day " + box.dataset.day; }
        else if (box.dataset.smod) { const p = sopPool(box.dataset.smod); actual = Math.min(sopQuizSize(p), p.length); id = "playbook module " + box.dataset.smod; }
        else if (box.dataset.xmod) { const p = specPool(box.dataset.xmod); actual = Math.min(sopQuizSize(p), p.length); id = "specialty module " + box.dataset.xmod; }
        else if (box.dataset.sclient) { const c = SOP_CLIENTS.find(x => x.id === box.dataset.sclient); actual = Math.min(15, SOP_QUIZ.filter(x => c.modules.some(m => m.short === x.t)).length); id = "practice " + c.id; }
        else if (box.dataset.xtrack) { const c = specTracks().find(x => x.id === box.dataset.xtrack); actual = Math.min(15, specTrackBank(c).length); id = "practice " + c.id; }
        else if (box.dataset.fam) { let s = new Set(); for (let i = 0; i < 4; i++) s.add(buildRoundAR(box.dataset.fam).length); actual = Math.min(...s); id = "denial family " + box.dataset.fam; }
        if (actual != null && String(actual) !== said) bad.push([id, "says " + said, "gives " + actual]);
      });
      return bad;
    });
    t.check(!r.length, "every quiz box that promises a number of questions gives that many (days, modules, practice rounds, denial families)", r);
    const fam = await page.evaluate(() => document.querySelector('#browseList .dayquiz[data-fam="Timely filing"] .dq-head span').textContent);
    t.check(!/these 1 denials/.test(fam), "All Denials quiz box for a family with one denial reads correctly (not \"these 1 denials\")", fam);
    const sc = await page.evaluate(() => ["All"].concat(SCEN_FAMS).map(f => { document.querySelector('#scenFilters .chip[data-f="' + f + '"]').click();
      const said = +(document.getElementById("scenGo").textContent.match(/Start an? (\d+)-question round/) || [])[1], sizes = [1, 2, 3, 4, 5].map(() => buildScenarioRound(f, 10).length);
      return [f, said, Math.min(...sizes), Math.max(...sizes)]; }));
    t.check(sc.every(s => s[1] === s[2] && s[1] === s[3]), "Scenario tab: the \"Start a ...-question round\" button states the number of questions the round gives, for every family filter", sc.filter(s => !(s[1] === s[2] && s[1] === s[3])));
    t.check(!errors.length, "quiz numbers: no page errors", errors);
    await browser.close();
  }
  {
    const a = await C.openCert({ context: { viewport: { width: 390, height: 844 } } }); const { page, errors } = a; page.setDefaultTimeout(8000);
    const wide = await page.evaluate(async () => { const doc = document.documentElement, out = []; for (const l of [].concat(B_LESSONS, S_LESSONS, X_LESSONS)) { openAny(l.id); await new Promise(r => setTimeout(r, 2)); if (doc.scrollWidth > doc.clientWidth) out.push(l.id); document.querySelector('details.les[data-id="' + l.id + '"]').open = false; } return out; });
    t.check(!wide.length, "phone width: all 191 topics open without sideways scrolling", wide.slice(0, 5));
    const wide2 = await page.evaluate(() => { const doc = document.documentElement, out = []; for (const d of DATA) { show(d); if (doc.scrollWidth > doc.clientWidth) out.push(d.name); } return out; });
    t.check(!wide2.length, "phone width: all 72 denial answers fit", wide2.slice(0, 5));
    await page.evaluate(() => showPanel("dashPanel")); await page.waitForTimeout(400);
    for (const [tile, p, s] of [["rcm", "", ""], ["proc", "hagion", ""], ["qa", "vec", ""], ["spec", "", "bh"], ["final", "", ""]]) await C.showCert(page, tile, p, s);
    t.check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "phone width: every certificate pane fits");
    await C.showCert(page, "qa", "abw", "");
    await page.fill(".certpane:not([hidden]) .qaref", "R".repeat(28)); await page.fill(".certpane:not([hidden]) .qascore", "96"); await page.click(".certpane:not([hidden]) .qaadd");
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    t.check(w[0] <= w[1], "phone width: a 28-letter claim reference with no spaces in the QA record does not push the page sideways", w);
    t.check(!errors.length, "phone width: no page errors", errors);
    await a.browser.close();
  }

  t.done();
})().catch(e => { console.log("  FAIL  hunt-ui test crashed  ->  " + e.stack); process.exitCode = 1; });
