/* Adversarial review of the Dashboard fixes (status limited to yes/no/other, dashClean/dashRow,
   too-large message, distinct holders). Real script code for real replies, hand-made replies for odd ones. */
"use strict";
const { suite } = require("./helpers");
const C = require("./cert-common");
const t = suite("Review: Dashboard fixes");
const DAY = 86400000, iso = ms => new Date(ms).toISOString();
const ppl = (...ids) => { const o = {}; ids.forEach(i => { o["fp" + String(i).padStart(14, "0")] = "2026-11-01"; }); return o; };

function seed(g) {
  const now = Date.now();
  g.props.set("DASH_PROJECTS", JSON.stringify({
    abw: { status: "yes", reason: "", manager: "Meera Nair", tl: "Karan Das", scope: ["Zeta", "Alpha", "Mid"], by: "bala@example.com", at: iso(now - 2 * DAY) },
    hagion: { status: "no", reason: "SOP <b>due</b>", manager: "Meera Nair", tl: "", scope: [], by: "bala@example.com", at: iso(now - 5 * DAY) },
    vec: { status: "yes", reason: "", manager: "", tl: "", scope: [], by: "asha@example.com", at: iso(now - 40 * DAY) }
  }));
  const set = (k, n, p) => g.props.set("CERTS_" + k, JSON.stringify({ n, people: p }));
  set("rcm", 12, ppl(1, 2, 3, 4, 5, 6, 7, 8, 9)); set("denials", 7, ppl(1, 2, 3, 4, 5, 6));
  set("proc:abw", 5, ppl(1, 2, 3, 4)); set("proc:vec", 2, ppl(1, 2)); set("qa:abw", 1, ppl(1));
  set("spec:vision", 3, ppl(1, 2, 3)); set("final", 4, ppl(1, 2, 3, 4));
}
/* open signed in; `reply(j)` may rewrite the real dash-get reply, `saveReply` may answer dash-save */
async function open(o) {
  o = o || {};
  const a = await C.openCert({ over: async (body, g) => {
    if (body.action === "dash-get" && o.reply) { const j = g.post(body); return o.reply(JSON.parse(JSON.stringify(j))); }
    if (body.action === "dash-save" && o.saveReply) return o.saveReply(body, g);
  } });
  seed(a.g); return a;
}
const go = async a => { await a.page.evaluate(() => { DASH.loaded = false; showPanel("dashPanel"); }); await a.page.waitForTimeout(500); };
const txt = (a, sel) => a.page.$eval(sel, e => e.textContent.trim());
const tile = (a, i) => a.page.$eval("#dashStats .dstat:nth-child(" + i + ")", e => ({ n: e.querySelector("b").textContent, p: e.querySelector("em").textContent }));
const holdersNum = a => txt(a, "#dashOverview .dov-b div:nth-child(2) b");

(async () => {
  /* ── real reply, nothing lost ── */
  {
    const a = await open(); await go(a);
    const got = await a.page.evaluate(() => JSON.parse(JSON.stringify(DASH.projects)));
    const raw = JSON.parse(a.g.props.get("DASH_PROJECTS"));
    t.check(JSON.stringify(got) === JSON.stringify(raw), "a real script reply keeps every field of every row (status, reason, manager, tl, scope order, by, at)", got);
    t.check(JSON.stringify(got.abw.scope) === '["Zeta","Alpha","Mid"]', "scope order is kept as saved, not sorted");
    t.check(await txt(a, "#dashOverview .dov-b div:nth-child(1) b") === "34", "overall certificates issued is the sum of every key (34)");
    t.check(await holdersNum(a) === "9", "overall holders shows distinct people from the script (9), not the 29 summed per key");
    const tl = []; for (let i = 1; i <= 6; i++) tl.push(await tile(a, i));
    t.check(JSON.stringify(tl.map(x => x.p)) === JSON.stringify(["9 people", "6 people", "4 people", "1 person", "3 people", "4 people"]), "each step tile shows distinct people for that step (Process 4, not 4+2=6)", tl);
    t.check(tl.map(x => x.n).join() === "12,7,7,1,3,4", "tile certificate numbers stay summed (Process 7)", tl.map(x => x.n));
    const procRows = await a.page.$$eval("#dashByProject tbody tr", rs => rs.map(r => r.children[1].textContent.trim()));
    const procSum = procRows.filter(x => /^\d+$/.test(x)).reduce((s, x) => s + Number(x), 0);
    t.check(procSum === 7, "Process column of the per-project table adds up to the Process tile (7)", { procRows, procSum });
    const cardTotals = await a.page.evaluate(() => ({ s: dashSummaryText(), tot: document.querySelector("#dashOverview .dov-b b").textContent }));
    t.check(cardTotals.s.indexOf("Certificates issued: " + cardTotals.tot + " ") >= 0, "summary text total equals the card total", cardTotals.s.split("\n")[1]);
    t.check(/Process training 7,/.test(cardTotals.s) && /QA 1,/.test(cardTotals.s) && /Specialty 3,/.test(cardTotals.s), "summary text step numbers equal the tiles");
    await a.page.evaluate(() => dashPrint()); await a.page.waitForTimeout(150);
    const ps = await a.page.evaluate(() => document.getElementById("printSheet").textContent);
    t.check(/Certificates issued: 34 .*Process training 7 .*QA 1 .*Specialty 3/.test(ps), "printed summary numbers equal the cards", ps.slice(0, 200));
    // A6-33: Copy summary and Print carry the certificate holders figure the screen shows (9 distinct, not 29)
    t.check(/\nCertificate holders: 9\n/.test(cardTotals.s), "summary text has the same certificate holders number as the screen (9)", cardTotals.s.split("\n").slice(1, 3));
    t.check(/Certificate holders: 9(?!\d)/.test(ps) && !/Certificate holders: 29/.test(ps), "printed summary has the same certificate holders number as the screen (9)", ps.slice(0, 300));
    const due = await txt(a, "#dashOverview .dov-b div:nth-child(3) b");
    t.check(due === "1" && /Review due/.test(await txt(a, '.dcard[data-id="vec"]')) && !/Review due/.test(await txt(a, '.dcard[data-id="abw"]')), "due for review still works after cleaning (vec 40 days old only)", due);
    t.check(await txt(a, "#dashByProject") .then(s => /Not updated/.test(s)), "per-project table shows material status");
    t.check(!a.errors.length, "no page errors on a real reply", a.errors);
    await a.browser.close();
  }

  /* ── holders fallbacks ── */
  {
    const a = await open({ reply: j => { delete j.holders; return j; } }); await go(a);
    const tl = []; for (let i = 1; i <= 6; i++) tl.push((await tile(a, i)).p);
    t.check(await holdersNum(a) === "29" && tl.join() === "9 people,6 people,6 people,1 person,3 people,4 people", "no holders in the reply: falls back to summed people per key (old script)", { h: await holdersNum(a), tl });
    await a.browser.close();
  }
  {
    const a = await open({ reply: j => { j.holders = { all: 9 }; return j; } }); await go(a);
    const p3 = (await tile(a, 3)).p;
    t.check(await holdersNum(a) === "9" && p3 === "6 people", "partial holders (only all): other tiles fall back to the sum", { p3 });
    await a.browser.close();
  }
  {
    const a = await open({ reply: j => { j.holders = { all: null, rcm: null, proc: "", qa: [], spec: "abc", final: -2 }; return j; } }); await go(a);
    const tl = []; for (let i = 1; i <= 6; i++) tl.push((await tile(a, i)).p);
    // info only, R1-15 judged not a bug: the real script never sends null holders.
    t.info(await holdersNum(a) !== "0", "holders null for 'all' does not show 0 certificate holders while 34 certificates exist", "shows " + await holdersNum(a));
    // info only, R1-15 judged not a bug: the real script never sends null or empty holders.
    t.info(tl[0] !== "0 people" && tl[2] !== "0 people", "holders null or empty text for a step does not show 0 people for that step", tl);
    // info only, R1-15 judged not a bug: the real script never sends negative holders.
    t.info(!/^-/.test(tl[5]), "a negative holders value is not shown as a negative number of people", tl[5]);
    await a.browser.close();
  }
  {
    const a = await open({ reply: j => { j.holders = [1, 2, 3]; return j; } }); await go(a);
    t.check(await holdersNum(a) === "29", "holders sent as a list is ignored and the old sum is used", await holdersNum(a));
    await a.browser.close();
  }
  {
    const a = await open({ reply: j => { j.holders = { all: 9, rcm: "9", proc: 4 }; return j; } }); await go(a);
    t.check((await tile(a, 1)).p === "9 people", "holders given as text digits is accepted");
    await a.browser.close();
  }
  {
    /* holders then a reply without: no stale holders kept */
    let n = 0;
    const a = await open({ reply: j => { if (n++) delete j.holders; return j; } }); await go(a);
    const first = await holdersNum(a);
    await a.page.evaluate(() => dashLoad(true)); await a.page.waitForTimeout(400);
    t.check(first === "9" && await holdersNum(a) === "29", "a refresh answered without holders drops the old holders", { first, second: await holdersNum(a) });
    await a.browser.close();
  }
  {
    /* a certificate on an old stray key: tile sums vs total */
    const a = await open(); a.g.props.set("CERTS_proc:oldclient", JSON.stringify({ n: 3, people: ppl(20, 21) }));
    await go(a);
    const procRows = await a.page.$$eval("#dashByProject tbody tr", rs => rs.map(r => r.children[1].textContent.trim()).filter(x => /^\d+$/.test(x)).reduce((s, x) => s + Number(x), 0));
    // info only, R1-14 owner decision: tiles include a removed client's counts.
    t.info(procRows === Number((await tile(a, 3)).n), "Process tile equals the per-project table even when a removed client still has counts", { table: procRows, tile: (await tile(a, 3)).n });
    t.check(await holdersNum(a) === "11", "overall holders counts people on a removed client's key too", await holdersNum(a));
    await a.browser.close();
  }

  /* ── dashRow on odd replies ── */
  {
    const a = await open({ reply: j => {
      j.projects.abw = { status: "", reason: "keep", manager: "M", tl: "T", scope: " EV , AR ,, PCC ", by: "x@example.com", at: iso(Date.now() - DAY) };
      j.projects.hagion = { status: "maybe", reason: null, manager: 5, tl: null, scope: [" A ", 7, null, "", { x: 1 }], by: null, at: null };
      j.projects.vec = { status: "no", reason: "r", scope: "Solo", at: "not a date", by: "q@example.com" };
      return j; } });
    await go(a);
    const scope = await a.page.$$eval('.dcard[data-id="abw"] .dscope span', s => s.map(x => x.textContent));
    t.check(JSON.stringify(scope) === '["EV","AR","PCC"]', "scope sent as a comma string with spaces becomes separate trimmed chips", scope);
    t.check(await txt(a, '.dcard[data-id="abw"] .st') === "Not recorded", "status empty shows Not recorded on the card");
    t.check(/Material: Not recorded - keep/.test(await a.page.evaluate(() => dashSummaryText())), "status empty shows Not recorded in the summary text");
    const ov = await txt(a, "#dashOverview .dlegend");
    t.check(/Not recorded 7/.test(ov) && /Not updated 1/.test(ov), "overview legend counts the empty and unknown statuses as Not recorded", ov);
    t.check(await txt(a, '.dcard[data-id="hagion"] .st') === "Not recorded", "unknown status maybe shows Not recorded");
    t.check(await a.page.$eval('.dcard[data-id="abw"] .dreason', e => /No one has recorded/.test(e.textContent)), "a Not recorded row with a stored reason does not show the reason on the card (reason hidden but kept)");
    const sc2 = await a.page.$$eval('.dcard[data-id="hagion"] .dscope span', s => s.map(x => x.textContent));
    // info only, R1-16 judged not a bug: the real script cannot send objects in scope.
    t.info(JSON.stringify(sc2) === '["A","7"]', "scope list with numbers, nulls and objects keeps real text only", sc2);
    // info only, R1-16 judged not a bug: the real script cannot send objects in scope.
    t.info(!sc2.some(x => /object/.test(x)), "an object inside scope is not shown as [object Object]", sc2);
    t.check(/Updated .*by x@example\.com/.test(await txt(a, '.dcard[data-id="abw"] .dmeta')), "by and at survive for a clean row");
    t.check(await txt(a, '.dcard[data-id="hagion"] .dmeta') === "Never updated", "null at shows Never updated");
    // info only, R1-16 judged not a bug: the real script always writes a readable date.
    t.info(!/Invalid Date/.test(await txt(a, '.dcard[data-id="vec"] .dmeta')), "an unreadable date does not show the words Invalid Date", await txt(a, '.dcard[data-id="vec"] .dmeta'));
    // info only, R1-16 judged not a bug: the real script always writes a readable date.
    t.info(!/Invalid Date/.test(await a.page.evaluate(() => dashSummaryText())), "summary text has no Invalid Date for an unreadable date");
    t.check(/review due/i.test(await txt(a, '.dcard[data-id="vec"]')) === false, "an unreadable date is not flagged as review due");
    /* edit after cleaned load saves the same values */
    await a.page.click('.dedit-btn[data-id="abw"]');
    t.check(await a.page.inputValue("[name=dscope]") === "EV, AR, PCC" && await a.page.inputValue("[name=dreason]") === "keep", "edit form after a cleaned load shows the cleaned scope and the kept reason");
    t.check(await a.page.$eval("input[name=dstatus]:checked", e => e.value).catch(() => "none") === "none", "edit form for an empty status has no option ticked");
    await a.page.click(".dseg label.no"); await a.page.click("#dashEdit form button[type=submit]"); await a.page.waitForTimeout(500);
    const sv = a.calls.filter(c => c.action === "dash-save")[0] || {};
    t.check(sv.reason === "keep" && sv.manager === "M" && sv.tl === "T" && JSON.stringify(sv.scope) === '["EV","AR","PCC"]' && sv.status === "no", "saving after a cleaned load sends the same values", sv);
    const saved = JSON.parse(a.g.props.get("DASH_PROJECTS")).abw;
    t.check(saved.status === "no" && JSON.stringify(saved.scope) === '["EV","AR","PCC"]' && saved.by === "asha@example.com", "the script stores the edited row with order kept", saved);
    t.check(await txt(a, '.dcard[data-id="abw"] .st') === "Not updated", "card updates after save");
    t.check(!a.errors.length, "no page errors on odd replies", a.errors);
    await a.browser.close();
  }
  {
    /* weird shapes of the whole reply */
    const a = await open({ reply: j => { j.projects = [1, 2]; j.counts = "x"; j.recent = [null, 3, { t: 1, k: null, name: null, pct: 0 }, { t: iso(Date.now()), k: "rcm", name: "Z Z", pct: "" }, { t: iso(Date.now()), k: "rcm", name: "Q", pct: { a: 1 } }]; delete j.holders; return j; } });
    await go(a);
    t.check(!a.errors.length && await a.page.isVisible("#dashBody"), "a reply with list for projects and text for counts still draws", a.errors);
    const recent = await a.page.$$eval("#dashRecent li", l => l.map(x => x.textContent));
    t.check(recent.length === 3 && /0%/.test(recent[0]), "recent keeps real rows and a 0 percent", recent);
    // info only, R1-16 judged not a bug: the real script cannot send an object as pct.
    t.info(!recent.some(x => /object/.test(x)), "a non-number pct is not shown as [object Object]%", recent);
    t.check(await holdersNum(a) === "0", "empty counts: zero holders shown");
    await a.browser.close();
  }

  /* ── save errors ── */
  {
    const a = await open({ saveReply: () => ({ ok: false, error: "too-large" }) }); await go(a);
    await a.page.click('.dedit-btn[data-id="abw"]'); await a.page.click("#dashEdit form button[type=submit]"); await a.page.waitForTimeout(300);
    t.check(/Too much text/.test(await txt(a, ".derr")) && await a.page.isVisible("#dashEdit form"), "too-large: clear message and the form stays open with the typing");
    await a.browser.close();
  }
  {
    /* real script: fill the property so the next row cannot fit */
    const a = await open(); const all = JSON.parse(a.g.props.get("DASH_PROJECTS"));
    for (let i = 0; i < 40; i++) all["spec-x" + i] = { status: "no", reason: "r".repeat(190), manager: "m", tl: "t", scope: ["a"], by: "a@b.co", at: iso(Date.now()) };
    a.g.props.set("DASH_PROJECTS", JSON.stringify(all)); await go(a);
    await a.page.click('.dedit-btn[data-id="vec"]'); await a.page.click(".dseg label.no"); await a.page.fill("[name=dreason]", "x".repeat(600)); await a.page.click("#dashEdit form button[type=submit]"); await a.page.waitForTimeout(400);
    t.check(/Too much text/.test(await txt(a, ".derr")), "real script with a full property answers too-large and the page says so", await txt(a, ".derr"));
    t.check(!/Check your connection/.test(await txt(a, ".derr")), "too-large is not blamed on the connection");
    t.check(/shorten the reason or scope/.test(await txt(a, ".derr")) && !/other (rows|projects)/.test(await txt(a, ".derr")), "too-large message only blames this row although the space is shared by all rows (suggestion: say the Dashboard is full)", await txt(a, ".derr"));
    await a.browser.close();
  }
  {
    const a = await open({ saveReply: () => ({ ok: false, error: "bad-status" }) }); await go(a);
    await a.page.click('.dedit-btn[data-id="abw"]'); await a.page.click("#dashEdit form button[type=submit]"); await a.page.waitForTimeout(300);
    // info only, R1-17 judged not a bug: bad-status cannot be reached from the page.
    t.info(!/connection/.test(await txt(a, ".derr")), "bad-status from the script is not described as a connection problem", await txt(a, ".derr"));
    await a.browser.close();
  }
  {
    const a = await open({ saveReply: () => ({ ok: true, id: "abw", row: { status: "maybe", reason: "q", manager: "", tl: "", scope: "A,B", by: "z@example.com", at: iso(Date.now()) } }) }); await go(a);
    await a.page.click('.dedit-btn[data-id="abw"]'); await a.page.click("#dashEdit form button[type=submit]"); await a.page.waitForTimeout(300);
    t.check(await a.page.getAttribute('.dcard[data-id="abw"]', "data-st") === "none" && !a.errors.length, "a saved row coming back with an odd status is cleaned to Not recorded without errors", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  review-dashboard crashed  ->  " + e.message); process.exitCode = 1; });
