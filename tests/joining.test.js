/* Joining assessments (joining.js, the Joining assessment box at the top of the Certification tab).
   Six fixed papers for new joiners, pass mark 80%. A trainer OTP opens the questions and the result goes to that trainer
   (answered here by the real script code in tests/gas-harness.js, or by a mock). More on the OTP: tests/appr-v93.test.js.
   Checks the data (counts, four options, one answer, the answer keys, the text rules, the wiring) and, in the browser,
   a pass and a fail for every kind of joiner, the next step, the pass mark edges, a refresh in the middle, bad stored
   data, two tabs, print and copy, and that the Certification lock and the certificates work as before.
   Made-up names only. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite, openApp, tab } = require("./helpers");
const { openCert, showCert, server, EMAIL } = require("./cert-common");

/* the answer keys, typed from the trainer's papers (after the hand-over decisions), so a later slip in joining.js is caught */
const PAPERS = [
  { id: "fresher-first", kind: "fresher", attempt: "first", n: 40, key: "BABCBBABBABCABABCBABBBABBBBABABABAAABAAB" },
  { id: "fresher-second", kind: "fresher", attempt: "second", n: 39, key: "BCBBBABBBBBBBABBACBBBBABABBAAAABBAABBBC" },
  { id: "exp1-first", kind: "exp1", attempt: "first", n: 20, key: "CDCBADCDCDABBDCBBBBB" },
  { id: "exp1p-first", kind: "exp1p", attempt: "first", n: 20, key: "CBCDBACBBDDCAABBBBBA" },
  { id: "exp1-second", kind: "exp1", attempt: "second", n: 17, key: "BBBCDBCCCBBCCBCCD" },
  { id: "exp1p-second", kind: "exp1p", attempt: "second", n: 20, key: "ABBCCBCBABDCBDCBCDCB" }
];
const NEXT = {
  "fresher first 1": "You passed. Next step: you move forward to the next stage of your training. Your trainer will tell you when it starts.",
  "fresher first 0": "You did not pass this time. Next step: refresher training. After it, you take the second assessment (after refresher training).",
  "fresher second 1": "You passed after refresher training. Next step: you move forward to the next stage of your training.",
  "fresher second 0": "You did not pass the second assessment. Next step: talk to your trainer. Your trainer and manager will decide what happens next.",
  "exp first 1": "You passed. Next step: your project training starts. Your trainer will plan it with you.",
  "exp first 0": "You did not pass this time. Next step: refresher training. After it, you take the second assessment (after refresher training).",
  "exp second 1": "You passed after refresher training. Next step: your project training starts.",
  "exp second 0": "You did not pass the second assessment. Next step: talk to your trainer. Your trainer and manager will decide if you can work on a project."
};
const nextFor = (kind, attempt, pass) => NEXT[(kind === "fresher" ? "fresher" : "exp") + " " + attempt + " " + (pass ? 1 : 0)];
const SECTIONS = [["RCM Fundamentals", 5], ["Patient and Provider Fundamentals", 8], ["Types of Services and Healthcare Facilities", 5], ["Insurance Fundamentals", 12], ["RCM Terminology and Claim Fundamentals", 10]];
const CERT_KEYS = ["gk_cert", "gk_cert_access", "gk_cert_run", "gk_name"];

/* the app with the real script. The limits have their own tests, so here every OTP starts with fresh counts */
async function joinApp(o) { const S = server(), A = await openApp(Object.assign({ script: S.handler }, o || {})); A.g = S.g; A.page.g = S.g; return A; }
/* pick the kind and the attempt, type the name and the trainer, press Send OTP */
async function ask(page, P, name, to) {
  await page.click('#joinKinds [data-jk="' + P.kind + '"]');
  await page.click('#joinAtt [data-ja="' + P.attempt + '"]');
  await page.fill("#joinName", name === undefined ? "Asha Rao" : name); await page.fill("#joinTrainer", to || EMAIL);
  if (page.g) { page.g.cacheMap.clear(); page.g.props.delete("MAIL_COUNT"); }
  await page.click("#joinSend"); await page.waitForTimeout(80);
}
/* type the OTP from the mail and start */
async function enter(page, code) {
  await page.fill("#joinCode", code || page.g.codeOf()); await page.click("#joinStart"); await page.waitForSelector("#joinQuiz .opt");
}
async function begin(page, P, name, to) { await ask(page, P, name, to); await enter(page); }
/* Take this assessment again: back in the box with everything filled in; a new OTP starts it */
async function retake(page) {
  await page.click("#joinAgain");
  page.g.cacheMap.clear(); page.g.props.delete("MAIL_COUNT");
  await page.click("#joinSend"); await page.waitForTimeout(80); await enter(page);
}
const none = calls => calls.filter(c => !/^(otp-send|otp-verify|join-result)$/.test(c.action));
/* answer the questions from `from` on: the first `right` of the whole paper right, the rest wrong; `stopAt`: stop before that question */
function answer(page, right, from, stopAt) {
  return page.evaluate(([right, from, stopAt]) => {
    const area = document.getElementById("joinQuiz"), qs = joinQs(joinPaper(joinRunGet().paper));
    for (let i = from; i < (stopAt == null ? qs.length : stopAt); i++) {
      area.querySelectorAll(".opt")[i < right ? qs[i].correct : (qs[i].correct + 1) % 4].click();
      area.querySelector(".dqnext").click();
    }
  }, [right, from || 0, stopAt == null ? null : stopAt]);
}
const result = page => page.evaluate(() => {
  const r = document.getElementById("joinResult"); if (!r) return null;
  const tx = s => { const e = r.querySelector(s); return e ? e.textContent : ""; };
  return { pass: r.dataset.pass, big: tx(".big"), pct: tx(".pct"), h3: tx("h3"), next: tx("#joinNextStep"), meta: tx("#joinMeta"), show: tx("#joinShow"),
    rows: [...r.querySelectorAll(".arearow")].map(x => x.textContent), weak: r.querySelectorAll(".arearow.weak").length, miss: r.querySelectorAll(".missrow").length,
    mine: r.querySelectorAll(".missmine").length, tries: tx("#joinTries"), sentHidden: r.querySelector("#joinSent").hidden };
});
const store = (page, k) => page.evaluate(k => localStorage.getItem(k), k);

(async () => {
  const t = suite("Joining assessments");

  /* ── the data, read as a file ── */
  const src = fs.readFileSync(path.join(ROOT, "joining.js"), "utf8");
  const J = new Function("certCleanName", src + ";return {JOINING,joinNext,joinPassed,JOIN_SEND}")(s => s);
  const D = J.JOINING, flat = p => p.sections.reduce((a, s) => a.concat(s.qs), []);
  t.check(D.papers.map(p => p.id).join() === PAPERS.map(p => p.id).join(), "six papers: fresher first and second, experienced up to 1 year first and second, more than 1 year first and second", D.papers.map(p => p.id));
  t.check(PAPERS.every((P, i) => flat(D.papers[i]).length === P.n && D.papers[i].kind === P.kind && D.papers[i].attempt === P.attempt), "question counts are 40, 39, 20, 20, 17 and 20, each paper under its kind and attempt", D.papers.map(p => flat(p).length));
  t.check(D.papers[0].sections.map(s => s.name + ":" + s.qs.length).join("|") === SECTIONS.map(s => s.join(":")).join("|"), "the fresher first paper has its five sections", D.papers[0].sections.map(s => s.name + ":" + s.qs.length));
  t.check(D.papers.slice(1).every(p => p.sections.length === 1 && p.sections[0].name === ""), "the other five papers have no sections");
  const badQ = [];
  D.papers.forEach(p => flat(p).forEach((q, i) => {
    const ok = Array.isArray(q) && q.length === 3 && typeof q[0] === "string" && q[0].trim() && Array.isArray(q[1]) && q[1].length === 4 && q[1].every(o => typeof o === "string" && o.trim() && o === o.trim()) &&
      new Set(q[1].map(o => o.replace(/\W+/g, "").toLowerCase())).size === 4 && Number.isInteger(q[2]) && q[2] >= 0 && q[2] <= 3 && !/^[A-D][.)]\s/.test(q[1][0]);
    if (!ok) badQ.push(p.id + " " + (i + 1));
  }));
  t.check(!badQ.length, "every question has a question text, four different options with no letter in front, and one right answer", badQ);
  t.check(new Set(D.papers.map(p => flat(p).map(q => q[0])).map(a => new Set(a).size === a.length)).has(false) === false, "no question is twice in one paper");
  const keys = D.papers.map(p => flat(p).map(q => "ABCD"[q[2]]).join(""));
  PAPERS.forEach((P, i) => t.check(keys[i] === P.key, P.id + ": the answer key is the checked one", keys[i]));
  const all = D.papers.map(p => flat(p).map(q => q[0] + " " + q[1].join(" ")).join(" ")).join(" ");
  t.check(!/\$94\?/.test(all) && !/Coinsurance: 20% of the remaining allowed amount/.test(all) && !/UB-04 has 80 fields/.test(all),
    "the questions waiting for the trainer's answer (two right options, or a key that looks wrong) are not in any paper");
  const pcp = flat(D.papers[0]).filter(q => /generally requires a PCP and referrals to specialists/.test(q[0]));
  t.check(pcp.length === 1 && pcp[0][1].join("|") === "PPO|HMO|POS|Medicare Part B" && pcp[0][2] === 1 && flat(D.papers[0]).indexOf(pcp[0]) === 28, "the fresher first paper has the PCP and referrals question as question 29, keyed HMO as on the trainer's paper");
  t.check(/waiting for the trainer/.test(src) && /questions 3, 4 and 6 of the sheet/.test(src) && /more than 1 year: questions 3 and 4/.test(src), "the header of joining.js names the questions that are left out");
  t.check(/Current Procedural Terminology/.test(all) && !/Current Procedure Terminology/.test(all), "CPT is spelled out as Current Procedural Terminology");
  const cob = flat(D.papers[3]).find(q => /COB stand for/.test(q[0])), ps = flat(D.papers[4]).find(q => /3 Ps/.test(q[0]));
  t.check(cob && cob[1][cob[2]] === "Coordination of Benefits" && ps && ps[1][ps[2]] === "Patient, Provider, Payer", "COB and the 3 Ps are keyed the same way in every paper that asks them");
  t.check(!/[\u2013\u2014\u2012\u2015]/.test(src) && !/onedrive/i.test(src) && !/@/.test(src) && !/https?:|www\./i.test(src) && !/[\w.]+@[\w.]+\.\w+/.test(src), "joining.js has no long dash, no banned word, no email or web address");
  t.check(!/\b(password|secret|token|api[_-]?key)\b/i.test(src), "joining.js holds no secret");
  t.check(D.pass === 80 && D.ver === 1 && J.JOIN_SEND === true, "the pass mark is 80% and the result can be sent to a trainer");
  const nx = []; ["fresher", "exp1", "exp1p"].forEach(k => ["first", "second"].forEach(a => [true, false].forEach(p => { if (J.joinNext(k, a, p) !== nextFor(k, a, p)) nx.push([k, a, p]); })));
  t.check(!nx.length && Object.keys(NEXT).length === 8, "the next step is the right sentence for all 12 outcomes (3 kinds, first or second, pass or fail)", nx);
  t.check(J.joinPassed(32, 40) && !J.joinPassed(31, 40) && J.joinPassed(32, 39) && !J.joinPassed(31, 39) && J.joinPassed(16, 20) && !J.joinPassed(15, 20) && J.joinPassed(14, 17) && !J.joinPassed(13, 17) && J.joinPassed(18, 22) && !J.joinPassed(17, 22) && !J.joinPassed(0, 0),
    "the pass rule is exact: 80% or more, with no rounding up (31 of 39 is 79.5%, not a pass)");
  t.check(D.kinds.map(k => k.id).join() === "fresher,exp1,exp1p" && D.kinds[0].flow[0][0] === "Training" && D.kinds[1].flow[0][0] === "First assessment on joining" && D.kinds.every(k => k.flow.length === 2 && k.flow[1][0] === "Fail" && k.flow[1][1] === "Refresher training" && k.flow[1][2] === "Second assessment"),
    "the flow: a fresher is trained first, an experienced joiner is assessed on joining, and a fail leads to refresher training and the second assessment");

  /* ── wiring ── */
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  t.check(/<script src="brahmastra-evsup\.js"><\/script>\s*<script src="joining\.js"><\/script>\s*<script>/.test(html), "joining.js is loaded right after brahmastra-evsup.js and before the main script");
  t.check(/"\.\/brahmastra-evsup\.js", "\.\/joining\.js"/.test(sw), "joining.js is in the offline list of sw.js");
  t.check(/"brahmastra-evsup\.js", "joining\.js"/.test(fs.readFileSync(path.join(ROOT, "tests", "speed.test.js"), "utf8")), "joining.js is counted by the speed test");
  t.check(/^- `joining\.js` /m.test(fs.readFileSync(path.join(ROOT, "README.md"), "utf8")), "the README has a line for joining.js");
  t.check(Buffer.byteLength(src) < 80 * 1024 && fs.statSync(path.join(ROOT, "index.html")).size < 614400, "joining.js is under 80 KB and index.html stays under 600 KB", [Buffer.byteLength(src), fs.statSync(path.join(ROOT, "index.html")).size]);
  t.check(html.indexOf('id="joinBox"') > html.indexOf('id="certPanel"') && html.indexOf('id="joinBox"') < html.indexOf('id="certLock"') && !/joinBox[^\n]*pname/.test(html), "the box sits in the Certification tab, above the lock card");

  /* ── the box, with Certification locked ── */
  {
    const A = await joinApp(), page = A.page;
    await tab(page, "certPanel");
    const v = await page.evaluate(() => {
      const vis = e => !!e && !e.hidden && e.getClientRects().length > 0, b = $("#joinBox"), l = $("#certLock");
      return { box: vis(b), lock: vis(l), body: vis($("#certBody")), above: b.getBoundingClientRect().bottom <= l.getBoundingClientRect().top, tabs: $$(".navtab").length, tiles: $$("#joinKinds [data-jk]").map(x => x.dataset.jk).join(),
        pick: $("#joinPick").hidden, band: $("#certPanel .band p").textContent, head: $("#joinBox summary").textContent, busy: certQuizBusy() };
    });
    t.check(v.box && v.above && v.lock && !v.body, "with no sign-in the Joining assessment box shows above the lock card, and Certification itself stays locked", v);
    t.check(v.tabs === 9 && v.tiles === "fresher,exp1,exp1p" && v.pick && /New joiner\? Take your joining assessment in the first box below\. Your trainer gives you an OTP to start it\./.test(v.band) && /Joining assessment/.test(v.head), "still nine tabs; three kinds to choose from; the band points to the box", v);

    await page.click('#joinKinds [data-jk="fresher"]');
    let f = await page.evaluate(() => ({ flow: $$("#joinFlow .jflow").map(r => $$r("span", r).map(s => s.textContent).join(" > ")), note: $("#joinFlow .certnote").textContent, att: $$("#joinAtt [data-ja]").map(b => b.textContent), on: $('#joinKinds [data-jk="fresher"]').getAttribute("aria-pressed") }));
    t.check(f.flow.join(" | ") === "Training > First assessment > Pass: next stage of training | Fail > Refresher training > Second assessment > Pass: next stage of training" && /no test on day one/.test(f.note) && f.on === "true", "a fresher sees their flow: training, first assessment, and after a fail refresher training and the second assessment", f);
    t.check(f.att.join("|") === "First assessment (40 questions)|Second assessment, after refresher training (39 questions)", "the two assessments say how many questions they have", f.att);
    await page.click("#joinSend");
    t.check(await page.evaluate(() => !$("#joinErr").hidden && /Choose who you are and which assessment first/.test($("#joinErr").textContent) && !$$("#joinBox .opt").length), "Send OTP with no assessment chosen: a plain message, no question");
    await page.click('#joinAtt [data-ja="first"]'); await page.click("#joinSend");
    t.check(await page.evaluate(() => !$("#joinErr").hidden && /Type your full name first/.test($("#joinErr").textContent) && !$$("#joinBox .opt").length && localStorage.getItem("gk_join_run") === null), "Send OTP with no name: a plain message, no question, nothing saved");
    await page.click('#joinKinds [data-jk="exp1"]');
    f = await page.evaluate(() => ({ flow: $$("#joinFlow .jflow").map(r => $$r("span", r).map(s => s.textContent).join(" > ")), att: $$("#joinAtt [data-ja]").map(b => b.textContent) }));
    t.check(f.flow.join(" | ") === "First assessment on joining > Pass: project training starts | Fail > Refresher training > Second assessment > Pass: project training starts" && /\(20 questions\)/.test(f.att[0]) && /\(17 questions\)/.test(f.att[1]), "an experienced joiner sees their flow: first assessment on joining, then project training or refresher training", f);

    /* a name with HTML in it */
    await page.click('#joinKinds [data-jk="fresher"]'); await page.click('#joinAtt [data-ja="first"]');
    await page.fill("#joinName", '<img src=x onerror="window.__x=1"> Asha   Rao <b>'); await page.fill("#joinTrainer", EMAIL); await page.click("#joinSend"); await page.waitForTimeout(100); await enter(page);
    const who = await page.evaluate(() => ({ who: $("#joinWho").textContent, img: $$("#joinBox img").length, x: window.__x, name: JSON.parse(localStorage.getItem("gk_join_run")).name }));
    t.check(who.img === 0 && !who.x && who.name === certCleanNameNode(who.name) && !/[<>="]/.test(who.name) && who.who.indexOf(who.name) === 0, "a name with HTML in it is cleaned and nothing is injected", who);

    /* the first question: quiet, in source order, changeable */
    const q1 = await page.evaluate(() => {
      const a = $("#joinQuiz"), o = () => $$r(".opt", a), p = joinPaper("fresher-first");
      const before = { meta: $$r(".qmeta span", a).map(x => x.textContent), text: a.querySelector(".qtext").textContent, opts: o().map(x => x.textContent), next: a.querySelector(".dqnext").style.display, stop: !!a.querySelector(".dqstop") };
      o()[1].click();
      const one = { sel: o().map(x => x.classList.contains("sel")), right: a.querySelectorAll(".opt.right,.opt.wrong").length, fb: a.querySelector(".dqfb").innerHTML, score: !!a.querySelector(".score"), dis: o().some(x => x.disabled), next: a.querySelector(".dqnext").style.display, label: a.querySelector(".dqnext").textContent };
      o()[3].click();
      const two = { sel: o().map(x => x.classList.contains("sel")), pressed: o().map(x => x.getAttribute("aria-pressed")), saved: JSON.parse(localStorage.getItem("gk_join_run")).picks.length };
      return { before, one, two, data: p.sections[0].qs[0], busy: certQuizBusy(), bodyHidden: $("#joinBody").hidden };
    });
    t.check(q1.before.meta.join("|") === "Question 1 of 40|RCM Fundamentals" && q1.before.text === q1.data[0] && q1.before.opts.join("|") === q1.data[1].map((o, i) => "ABCD"[i] + o).join("|") && q1.before.next === "none" && !q1.before.stop && q1.bodyHidden,
      "the first question: Question 1 of 40, the section as its label, the options in the order of the paper, no Next before a pick, no Close button", q1.before);
    t.check(q1.one.sel.join() === "false,true,false,false" && q1.one.right === 0 && q1.one.fb === "" && !q1.one.score && !q1.one.dis && q1.one.next === "" && q1.one.label === "Next question", "after a pick: no right or wrong shown, no explanation, no running score", q1.one);
    t.check(q1.two.sel.join() === "false,false,false,true" && q1.two.pressed.join() === "false,false,false,true" && q1.two.saved === 0, "the pick can be changed until Next is pressed, and only Next saves it", q1.two);
    t.check(q1.busy === false, "a joining paper on screen does not count as a certificate assessment in progress");

    /* Lock now and the idle lock leave the joining attempt alone */
    await page.evaluate(() => { certLockNow(); });
    await page.waitForTimeout(150);
    const lk = await page.evaluate(() => ({ run: !!localStorage.getItem("gk_join_run"), opts: $$("#joinQuiz .opt").length, lock: !$("#certLock").hidden }));
    t.check(lk.run && lk.opts === 4 && lk.lock, "Lock now leaves the joining assessment on screen and its saved answers in place", lk);

    /* finish: D on question 1 (wrong), the rest right */
    await page.click("#joinQuiz .dqnext");
    const last = await page.evaluate(() => { const a = $("#joinQuiz"), qs = joinQs(joinPaper("fresher-first")); let lbl = "";
      for (let i = 1; i < qs.length; i++) { a.querySelectorAll(".opt")[qs[i].correct].click(); lbl = a.querySelector(".dqnext").textContent; a.querySelector(".dqnext").click(); } return lbl; });
    const r = await result(page);
    t.check(last === "Finish and see the result" && r && r.pass === "1" && r.big === "39 / 40" && /98% correct · pass mark 80%/.test(r.pct) && r.h3 === "Passed" && r.miss === 1 && r.mine === 1, "one wrong of 40: 39 / 40, 98%, Passed, and the missed question is listed with the right answer", r);
    t.check(r.rows.length === 5 && /^RCM Fundamentals4 \/ 5 · 80%/.test(r.rows[0]) && r.weak === 0, "the score by section shows all five sections", r.rows);
    t.check(A.calls.map(c => c.action).join() === "otp-send,otp-verify,join-result" && (await store(page, "gk_join_run")) === null, "three calls in all: the OTP, its check and the result; the attempt in progress is cleared at the end", A.calls);

    /* print and copy */
    await page.click("#joinPrint"); await page.waitForTimeout(120);
    const pr = await page.evaluate(() => ({ n: window.__printed || 0, text: $("#printSheet").textContent, tables: $$("#printSheet table").length, sign: $$("#printSheet .certsign > div").map(x => x.textContent), copy: joinText(JOIN_REC), name: JOIN_REC.name }));
    t.check(pr.n === 1 && pr.text.indexOf("Joining assessment result: " + pr.name) >= 0 && /Result: Passed/.test(pr.text) && pr.text.indexOf(NEXT["fresher first 1"]) >= 0 && pr.tables === 2 && pr.sign.join("|") === "Trainer signature|Candidate signature|Date", "Print: the sheet has the name, the result, the next step, the sections, the question to review and three signature lines", pr.text.slice(0, 300));
    t.check(pr.copy.indexOf("Name: " + pr.name) >= 0 && /Score: 39 \/ 40 \(98%\), pass mark 80%/.test(pr.copy) && /Result: Passed/.test(pr.copy) && pr.copy.indexOf(NEXT["fresher first 1"]) >= 0 && /- Insurance Fundamentals: 12 \/ 12 \(100%\)/.test(pr.copy) && /1\. What does RCM stand for\? Right answer: Revenue Cycle Management/.test(pr.copy), "Copy as text holds the same facts", pr.copy);
    await page.evaluate(() => { document.body.classList.remove("printing"); });

    /* the result survives a reload */
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(250); await tab(page, "certPanel");
    const hid = await page.evaluate(() => $("#joinLast").textContent);
    t.check(/^Last result on this device: an attempt under another name, \d{1,2} \w+ \d{4}.*Is it yours\? Choose who you are in Step 1, then type the same full name in Step 3 to see it/.test(hid) && !/Asha|39|Passed/.test(hid), "after a reload the box names nobody and shows no score until the same name is typed", hid);
    const mine = await page.evaluate(() => JSON.parse(localStorage.getItem("gk_join_last")).name);
    await page.click('#joinKinds [data-jk="exp1"]'); await page.fill("#joinName", "  " + mine.toUpperCase().replace(/ /g, "  "));
    const lb = await page.evaluate(() => ({ t: ($("#joinLast") || {}).textContent || "", used: $("#joinLast").classList.contains("used"), res: !!$("#joinResume") }));
    t.check(/Last result on this device: .*Asha Rao.*, Fresher: first assessment, 39 \/ 40 \(98%\), Passed, \d{1,2} \w+ \d{4}/.test(lb.t) && !lb.used && !lb.res, "after a reload the box shows the last result on this device", lb);
    await page.click("#joinLastShow");
    const r2 = await result(page);
    t.check(r2 && r2.big === "39 / 40" && r2.pass === "1" && r2.rows.length === 5 && r2.miss === 1 && r2.mine === 0 && r2.next === NEXT["fresher first 1"], "Show it draws the result again, with the question to review and its right answer", r2);
    await page.click("#joinClose");
    t.check(await page.evaluate(() => !$("#joinResult") && !$("#joinBody").hidden && !!$("#joinLast")), "Close goes back to the box, and the last result stays");
    await page.click("#joinLastClear");
    t.check((await store(page, "gk_join_last")) === null && await page.evaluate(() => !$("#joinLast")), "Remove it clears the last result from this device");
    t.check(!A.errors.length && A.calls.length === 3, "no page error and no other call to the script in the whole visit", A.errors.concat(A.calls.map(c => JSON.stringify(c))));
    await A.browser.close();
  }

  /* ── every paper: a pass and a fail, with the right next step ── */
  {
    const A = await joinApp(), page = A.page;
    await tab(page, "certPanel");
    const before = await page.evaluate(k => k.map(x => localStorage.getItem(x)), CERT_KEYS);
    for (const P of PAPERS) {
      for (const pass of [true, false]) {
        const right = pass ? P.n : Math.ceil(P.n * 0.8) - 1;   // all right, or one short of the pass mark
        await begin(page, P, pass ? "Asha Rao" : "Bala Iyer");
        await answer(page, right);
        const r = await result(page), pct = Math.round(right / P.n * 100);
        t.check(r && r.pass === (pass ? "1" : "0") && r.big === right + " / " + P.n && r.pct.indexOf(pct + "% correct") === 0 && r.h3 === (pass ? "Passed" : "Not passed") && r.next === nextFor(P.kind, P.attempt, pass) &&
          r.meta.indexOf("Name: " + (pass ? "Asha Rao" : "Bala Iyer")) === 0 && /Finished: \d{1,2} \w+ \d{4}/.test(r.meta) && /Show this screen to your trainer/.test(r.show) && r.rows.length === (P.id === "fresher-first" ? 5 : 0) && r.miss === P.n - right,
          P.id + ": " + right + " of " + P.n + " is " + (pass ? "a pass" : "a fail (one short of 80%)") + ", with the name, the date, the missed questions and the right next step", r);
        if (pass) {   // one more: exactly at the pass mark
          await retake(page); await answer(page, Math.ceil(P.n * 0.8));
          const e = await result(page);
          t.check(e && e.pass === "1" && e.big === Math.ceil(P.n * 0.8) + " / " + P.n && e.meta.indexOf("Name: Asha Rao") === 0, P.id + ": Take this assessment again starts it afresh for the same person; " + Math.ceil(P.n * 0.8) + " of " + P.n + " is just a pass", e);
          t.check(r.tries === "" && e.tries.indexOf("Attempt 2 of this assessment on this device. Earlier: Asha Rao, " + P.n + " / " + P.n + " (100%), Passed, ") === 0, P.id + ": the first result names no earlier attempt; the second says Attempt 2 and shows the earlier score", [r.tries, e.tries]);
        } else {
          t.check(/^Attempt 3 of this assessment on this device\. Earlier: an attempt under another name, [^;]+; an attempt under another name, [^;]+\.$/.test(r.tries) && !/Asha|Passed|%|\//.test(r.tries), P.id + ": a third attempt under another name says there were two attempts under another name, with no name or score", r.tries);
        }
        await page.click("#joinClose");
      }
    }
    const after = await page.evaluate(k => k.map(x => localStorage.getItem(x)), CERT_KEYS);
    t.check(JSON.stringify(before) === JSON.stringify(after) && after.every(x => x === null), "twelve full runs never create or change the certificate records, the certificate access, or the saved name", after);
    const lastRec = JSON.parse(await store(page, "gk_join_last"));
    t.check(lastRec && lastRec.paper === "exp1p-second" && lastRec.name === "Bala Iyer" && Object.keys(lastRec).sort().join() === "at,missed,n,name,paper,score,startedAt,ver", "only the last result is kept on the device: name, paper, score, missed question numbers and times", lastRec && Object.keys(lastRec));
    const lg = JSON.parse(await store(page, "gk_join_log"));
    t.check(lg && lg.ver === 1 && lg.list.length === 10 && lg.list.every(x => Object.keys(x).sort().join() === "at,n,name,paper,score") && lg.list[9].paper === "exp1p-second" && lg.list[9].name === "Bala Iyer" && lg.list.every((x, j) => !j || x.at > lg.list[j - 1].at),
      "every finished result is added to a short list on the device (the newest 10 of 18), so a fail before a pass stays visible", lg && lg.list.length);
    const lh = await page.evaluate(() => $$r("div", $("#joinLog")).map(x => x.textContent));
    t.check(lh.length === 10 && lh.every(x => /^An attempt under another name, \d/.test(x)), "with no name typed the list shows only the times", lh.slice(0, 2));
    await page.click('#joinKinds [data-jk="exp1p"]'); await page.click('#joinAtt [data-ja="second"]'); await page.fill("#joinName", "bala iyer");
    const lv = await page.evaluate(() => { const d = $("#joinLog"); return { sum: d ? d.querySelector("summary").textContent : "", rows: d ? $$r("div", d).map(x => x.textContent) : [] }; });
    t.check(lv.sum === "All results on this device (10)" && lv.rows.length === 10 && /^Bala Iyer, Experienced, more than 1 year: second assessment \(after refresher training\), 15 \/ 20 \(75%\), Not passed, /.test(lv.rows[0]) && lv.rows.filter(x => /^An attempt under another name, /.test(x)).length === 6 && !/Asha/.test(lv.rows.join()), "the box lists all results on this device, newest first: the own ones in full, the others with the time only", lv);
    await page.click("#joinLastShow");
    const again = await result(page);
    t.check(again && /^Attempt 3 of this assessment on this device/.test(again.tries), "a kept result opened again still says which attempt it was", again && again.tries);
    await page.click("#joinClose");
    await page.evaluate(() => { $("#joinLog").open = true; });
    page.once("dialog", d => d.dismiss()); await page.click("#joinLogClear");
    const keptLog = await store(page, "gk_join_log");
    page.once("dialog", d => d.accept()); await page.click("#joinLogClear");
    t.check(keptLog !== null && (await store(page, "gk_join_log")) === null && (await store(page, "gk_join_last")) === null && await page.evaluate(() => !$("#joinLog") && !$("#joinLast")), "Remove all results asks first, then clears the list and the last result");
    t.check(!none(A.calls).length && A.calls.filter(c => c.action === "join-result").length === 18 && await page.evaluate(() => JOIN_SEND === true), "18 runs, 18 results sent, and no other kind of call to the script", A.calls.length);
    t.check(!A.errors.length, "no page error in any run", A.errors);
    await A.browser.close();
  }

  /* ── a refresh in the middle, discard, and two tabs ── */
  {
    const A = await joinApp(), page = A.page;
    await tab(page, "certPanel");
    await begin(page, PAPERS[0], "Asha Rao");
    await answer(page, 3, 0, 5);                                    // 5 answered: 3 right, 2 wrong
    await page.evaluate(() => { $$("#joinQuiz .opt")[0].click(); });   // a pick on question 6, not confirmed with Next
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(250); await tab(page, "certPanel");
    const rs = await page.evaluate(() => ({ t: ($("#joinResume") || {}).textContent || "", opts: $$("#joinBox .opt").length }));
    t.check(/^Fresher: first assessment is not finished \(5 of 40 answered\)\. Only the person who started it goes on\./.test(rs.t) && !/Asha/.test(rs.t) && rs.opts === 0, "after a refresh in the middle the box says 5 of 40 answered and names nobody", rs);
    await ask(page, PAPERS[2], "Bala Iyer");
    t.check(A.calls.filter(c => c.action === "otp-send").length === 1 && await page.evaluate(() => /not finished on this device\. Resume it or discard it first/.test($("#joinErr").textContent) && !$$("#joinBox .opt").length), "a new assessment cannot start over an unfinished one: resume it or discard it first");
    await page.fill("#joinResumeName", "asha  rao"); await page.click("#joinResumeGo");
    const q6 = await page.evaluate(() => ({ meta: $("#joinQuiz .qmeta span").textContent, sel: $$("#joinQuiz .opt.sel").length, who: $("#joinWho").textContent }));
    t.check(q6.meta === "Question 6 of 40" && q6.sel === 0 && /^Asha Rao/.test(q6.who), "Resume goes on from question 6, for the same person; the pick that was not confirmed is not kept", q6);

    /* a second tab takes the attempt over */
    const page2 = await A.context.newPage(); page2.g = A.g; const err2 = []; page2.on("pageerror", e => err2.push(e.message));
    await page2.goto(page.url(), { waitUntil: "load" }); await page2.waitForTimeout(250); await tab(page2, "certPanel");
    await page2.fill("#joinResumeName", "Asha Rao"); await page2.press("#joinResumeName", "Enter");
    await page.evaluate(() => { $$("#joinQuiz .opt")[0].click(); $("#joinQuiz .dqnext").click(); });
    const gone = await page.evaluate(() => ({ t: $("#joinArea").textContent, opts: $$("#joinBox .opt").length, body: !$("#joinBody").hidden, picks: JSON.parse(localStorage.getItem("gk_join_run")).picks.length }));
    t.check(/This assessment is now open in another tab\. Go on there\./.test(gone.t) && gone.opts === 0 && gone.body && gone.picks === 5, "two tabs: the tab that resumed last owns the attempt; the other one says so and saves nothing", gone);
    await page.close();
    await page2.evaluate(() => { const a = $("#joinQuiz"), qs = joinQs(joinPaper("fresher-first")); for (let i = 5; i < qs.length; i++) { a.querySelectorAll(".opt")[qs[i].correct].click(); a.querySelector(".dqnext").click(); } });
    const fin = await result(page2);
    t.check(fin && fin.big === "38 / 40" && fin.miss === 2 && fin.meta.indexOf("Name: Asha Rao") === 0, "the final score counts the answers given before the refresh (3 right and 2 wrong, then all right: 38 / 40)", fin);
    await page2.click("#joinClose");

    /* discard */
    await begin(page2, PAPERS[3], "Bala Iyer"); await answer(page2, 2, 0, 2);
    await page2.reload({ waitUntil: "load" }); await page2.waitForTimeout(250); await tab(page2, "certPanel");
    page2.once("dialog", d => d.dismiss()); await page2.click("#joinDiscard");
    const kept = await store(page2, "gk_join_run");
    page2.once("dialog", d => d.accept()); await page2.click("#joinDiscard");
    t.check(kept !== null && (await store(page2, "gk_join_run")) === null && await page2.evaluate(() => !$("#joinResume")), "Discard it asks first, then removes the unfinished assessment");
    t.check(!A.errors.length && !err2.length && !none(A.calls).length && A.calls.filter(c => c.action === "join-result").length === 1, "no page error and one result sent with a refresh, two tabs and a discard", A.errors.concat(err2));
    await A.browser.close();
  }

  /* ── bad data in storage is ignored and removed ── */
  {
    const good = { id: "abcdef12", ver: 1, paper: "fresher-first", name: "Asha Rao", startedAt: 1, picks: [1, 0], tab: "t" };
    const goodLast = { ver: 1, paper: "exp1-first", name: "Asha Rao", score: 18, n: 20, missed: [3, 7], startedAt: 1, at: 2 };
    const bad = [["{broken", "{broken"], ["[]", "null"], ['"text"', "7"],
      [Object.assign({}, good, { paper: "nope" }), Object.assign({}, goodLast, { paper: "nope" })],
      [Object.assign({}, good, { picks: [9] }), Object.assign({}, goodLast, { score: 21 })],
      [Object.assign({}, good, { picks: "11" }), Object.assign({}, goodLast, { missed: [3] })],
      [Object.assign({}, good, { picks: new Array(41).fill(0) }), Object.assign({}, goodLast, { missed: [7, 3] })],
      [Object.assign({}, good, { name: '<img src=x onerror="window.__x=1">' }), Object.assign({}, goodLast, { name: '<img src=x onerror="window.__x=1">' })],
      [Object.assign({}, good, { ver: 2 }), Object.assign({}, goodLast, { n: 21 })],
      [Object.assign({}, good, { id: "<b>" }), Object.assign({}, goodLast, { missed: [3, 99] })],
      [Object.assign({}, good, { picks: [1.5] }), Object.assign({}, goodLast, { at: "now" })]];
    const A = await openApp(), page = A.page, fails = [];
    for (const [r, l] of bad) {
      await page.evaluate(([r, l]) => { localStorage.setItem("gk_join_run", typeof r === "string" ? r : JSON.stringify(r)); localStorage.setItem("gk_join_last", typeof l === "string" ? l : JSON.stringify(l)); }, [r, l]);
      await page.reload({ waitUntil: "load" }); await page.waitForTimeout(120);
      const s = await page.evaluate(() => ({ run: localStorage.getItem("gk_join_run"), last: localStorage.getItem("gk_join_last"), bars: $$("#joinResume,#joinLast").length, img: $$("#joinBox img").length, x: window.__x, box: !$("#joinBox").hidden && $$("#joinKinds [data-jk]").length === 3 }));
      if (s.run !== null || s.last !== null || s.bars || s.img || s.x || !s.box) fails.push([r, l, s]);
    }
    const gl = { paper: "exp1-first", name: "Asha Rao", score: 5, n: 20, at: 5 }, lfails = [];
    for (const b of ["{broken", "[]", { ver: 1, list: [] }, { ver: 2, list: [gl] }, { ver: 1, list: [Object.assign({}, gl, { paper: "nope" })] }, { ver: 1, list: [Object.assign({}, gl, { score: 21 })] }, { ver: 1, list: [Object.assign({}, gl, { n: 19 })] },
      { ver: 1, list: [Object.assign({}, gl, { name: '<img src=x onerror="window.__x=1">' })] }, { ver: 1, list: [gl, Object.assign({}, gl, { at: 1 })] }, { ver: 1, list: new Array(11).fill(gl) }, { ver: 1, list: [null] }]) {
      await page.evaluate(b => { localStorage.setItem("gk_join_log", typeof b === "string" ? b : JSON.stringify(b)); }, b);
      await page.reload({ waitUntil: "load" }); await page.waitForTimeout(120);
      const s = await page.evaluate(() => ({ log: localStorage.getItem("gk_join_log"), el: !!$("#joinLog"), img: $$("#joinBox img").length, x: window.__x }));
      if (s.log !== null || s.el || s.img || s.x) lfails.push([b, s]);
    }
    t.check(!lfails.length, "a broken or made-up list of results is ignored and removed", lfails);
    await page.evaluate(gl => { localStorage.setItem("gk_join_log", JSON.stringify({ ver: 1, list: [gl] })); }, gl);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(120);
    await page.evaluate(() => { JOIN_ME = "Asha Rao"; joinDraw(); });
    t.check(await page.evaluate(() => !!$("#joinLog") && /Asha Rao, Experienced, up to 1 year: first assessment, 5 \/ 20 \(25%\), Not passed/.test($("#joinLog").textContent)), "a good list of results is shown, with pass or fail worked out from the score");
    await page.evaluate(() => localStorage.removeItem("gk_join_log"));
    t.check(!fails.length, "broken or made-up stored data (bad JSON, wrong types, an unknown paper, a pick of 9, a name with HTML, a score over the total) is ignored and removed", fails);
    await page.evaluate(([r, l]) => { localStorage.setItem("gk_join_run", JSON.stringify(r)); localStorage.setItem("gk_join_last", JSON.stringify(Object.assign(l, { pct: 100, passed: true, score: 2, missed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] }))); }, [good, goodLast]);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(150); await tab(page, "certPanel");
    await page.click('#joinKinds [data-jk="exp1"]'); await page.click('#joinAtt [data-ja="first"]'); await page.fill("#joinName", "Asha Rao");
    const ok = await page.evaluate(() => ({ res: ($("#joinResume") || {}).textContent || "", last: ($("#joinLast") || {}).textContent || "", used: !!$("#joinLast.used") }));
    t.check(/2 of 40 answered/.test(ok.res) && /2 \/ 20 \(10%\), Not passed/.test(ok.last) && ok.used, "good stored data is shown; pass or fail is worked out again from the score, never taken from storage", ok);
    t.check(!A.errors.length, "no page error with bad stored data", A.errors);
    await A.browser.close();
  }

  /* ── the certificates work as before ── */
  {
    const A = await openCert(), page = A.page; page.g = A.g;
    await showCert(page, "rcm");
    const v = await page.evaluate(() => ({ box: !$("#joinBox").hidden && $("#joinBox").getClientRects().length > 0, body: !$("#certBody").hidden, lock: $("#certLock").hidden }));
    t.check(v.box && v.body && v.lock, "signed in: the Certification page is open and the Joining assessment box is still the first box", v);
    await begin(page, PAPERS[2], "Bala Iyer"); await answer(page, 0, 0, 3);
    await page.fill("#certName", "Asha Rao"); await page.click(".certpane:not([hidden]) .cstart"); await page.waitForTimeout(200);
    const c = await page.evaluate(() => { const a = $(".certpane:not([hidden]) .carea"); a.querySelector(".opt").click();
      return { marked: a.querySelectorAll(".opt.right,.opt.wrong").length, sel: a.querySelectorAll(".opt.sel").length, score: (a.querySelector(".score") || {}).textContent, next: a.querySelector(".dqnext").textContent, busy: certQuizBusy(), join: $$("#joinQuiz .opt").length, jq: $("#joinQuiz .qmeta span").textContent }; });
    t.check(c.marked >= 1 && c.sel === 0 && /^Score: [01] \/ 1$/.test(c.score) && c.busy === true, "a certificate assessment still shows right or wrong and the running score after each answer", c);
    t.check(c.join === 4 && c.jq === "Question 4 of 20", "a joining paper and a certificate assessment on the same page do not disturb each other", c);
    const run = await store(page, "gk_join_run");
    await page.evaluate(() => { certLockNow(); }); await page.waitForTimeout(150);
    t.check(run !== null && (await store(page, "gk_join_run")) === run && (await store(page, "gk_cert_access")) === null && await page.evaluate(() => $$("#joinQuiz .opt").length === 4 && !$("#certLock").hidden), "Lock now locks Certification and leaves the joining attempt as it was");
    t.check(!A.errors.length, "no page error with a certificate and a joining paper together", A.errors);
    await A.browser.close();
  }

  /* ── phone width ── */
  {
    const A = await joinApp({ context: { viewport: { width: 360, height: 740 } } }), page = A.page;
    await tab(page, "certPanel");
    await page.click('#joinKinds [data-jk="exp1p"]'); await page.click('#joinAtt [data-ja="second"]');
    const m = await page.evaluate(() => { const b = $("#joinBox"), tops = $$("#joinKinds .certtile").map(x => Math.round(x.getBoundingClientRect().top));
      return { over: b.scrollWidth - b.clientWidth, page: document.documentElement.scrollWidth - innerWidth, rows: new Set(tops).size, right: Math.max.apply(null, $$("#joinBox *").map(x => x.getBoundingClientRect().right)), w: innerWidth }; });
    t.check(m.over <= 0 && m.page <= 0 && m.rows >= 2 && m.right <= m.w, "on a 360 px phone the box has no sideways scroll and the three tiles wrap", m);
    await ask(page, PAPERS[5], "Asha Rao");
    const wt = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, !!$("#joinCode")]);
    t.check(wt[0] <= 0 && wt[1], "on a phone the OTP step has no sideways scroll", wt);
    await enter(page);
    const amt = await page.evaluate(() => { const a = $("#joinQuiz"), qs = joinQs(joinPaper("exp1p-second")); let n = 0;
      while (!/<br>/.test(qs[n].q)) { a.querySelectorAll(".opt")[0].click(); a.querySelector(".dqnext").click(); n++; }
      return { br: a.querySelectorAll(".qtext br").length, over: document.documentElement.scrollWidth - innerWidth, text: a.querySelector(".qtext").innerText }; });
    t.check(amt.br >= 1 && amt.over <= 0 && /\n/.test(amt.text), "a question with several lines is shown with its line breaks, with no sideways scroll", amt);
    /* a name that is one very long word */
    const long = "A".repeat(80);
    await page.evaluate(long => { joinDrop("gk_join_run"); localStorage.setItem("gk_join_last", JSON.stringify({ ver: 1, paper: "exp1-first", name: long, score: 18, n: 20, missed: [3, 7], startedAt: 1, at: 2 }));
      localStorage.setItem("gk_join_log", JSON.stringify({ ver: 1, list: [{ paper: "exp1-first", name: long, score: 5, n: 20, at: 1 }, { paper: "exp1-first", name: long, score: 18, n: 20, at: 2 }] })); joinBack(); JOIN_ME = long; joinDraw(); $("#joinLog").open = true; }, long);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const w1 = await over();
    await page.click("#joinLastShow"); await page.waitForTimeout(100);
    const w2 = await over(), hasTries = await page.evaluate(() => /^Attempt 2 /.test(($("#joinTries") || {}).textContent || ""));
    await page.click("#joinClose"); await page.evaluate(() => { joinDrop("gk_join_last"); joinDrop("gk_join_log"); joinBack(); });
    await begin(page, PAPERS[2], long); await page.waitForTimeout(100);
    const w3 = await over();
    t.check(w1 <= 0 && w2 <= 0 && w3 <= 0 && hasTries, "a name that is one 80 letter word wraps: no sideways scroll on the box, the result or the question screen", [w1, w2, w3, hasTries]);
    t.check(!A.errors.length, "no page error at phone width", A.errors);
    await A.browser.close();
  }


  /* ── the trainer email ID and the result report ── */
  const SENT = "Result sent to your trainer.", NOT_SENT = "Result could not be sent. Show this screen to your trainer.";
  const sentLine = page => page.evaluate(() => { const e = $("#joinSent"); return e ? { hidden: e.hidden, text: e.textContent } : null; });
  const everywhere = (page, text) => page.evaluate(text => { const out = []; [localStorage, sessionStorage].forEach(st => { for (let i = 0; i < st.length; i++) { const k = st.key(i); if ((k + st.getItem(k)).toLowerCase().indexOf(text) >= 0) out.push(k); } }); return out; }, text);
  {
    const A = await joinApp(), page = A.page, P = PAPERS[2], S = { g: A.g };
    const mails = () => S.g.sent.filter(m => m.subject === "Gurukul joining assessment result");
    const joins = () => A.calls.filter(c => c.action === "join-result");
    await tab(page, "certPanel");
    await page.click('#joinKinds [data-jk="exp1"]'); await page.click('#joinAtt [data-ja="first"]');
    const box = await page.evaluate(() => { const i = $("#joinTrainer"), l = $('label[for="joinTrainer"]'); return { label: l && l.textContent, type: i.type, max: i.maxLength, note: i.parentNode.nextElementSibling.textContent, foot: $("#joinBody").lastElementChild.textContent }; });
    t.check(box.label === "Step 4: your trainer's email ID" && box.type === "email" && box.max === 120 && box.note === "The OTP goes to your trainer, not to you. Ask your trainer for it. One OTP starts one attempt.", "the box asks for the trainer's email ID and says who gets the OTP", box);
    t.check(/You need an OTP from your trainer to start\. Your result is sent to that trainer by email when you finish, and it is kept on this device\./.test(box.foot), "the note under the box says who gets the result", box.foot);
    for (const bad of ["not an email", "a@b", "two@example.com, three@example.com", "x@" + "y".repeat(120) + ".com"]) {
      await page.fill("#joinName", "Test Candidate"); await page.evaluate(v => { const i = $("#joinTrainer"); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, bad); await page.click("#joinSend");
      const e = await page.evaluate(() => ({ err: $("#joinErr").hidden ? "" : $("#joinErr").textContent, opts: $$("#joinBox .opt").length, run: localStorage.getItem("gk_join_run"), focus: document.activeElement.id }));
      t.check(e.err === "Type your trainer's full email ID." && !A.calls.length && !e.opts && e.run === null && e.focus === "joinTrainer", "a trainer email ID that is not one email address (" + bad.slice(0, 20) + "): a plain message, nothing is sent and nothing starts", e);
    }
    await page.click('#joinKinds [data-jk="exp1p"]'); await page.click('#joinKinds [data-jk="exp1"]'); await page.click('#joinAtt [data-ja="first"]');
    t.check(await page.inputValue("#joinTrainer") !== "" && await page.inputValue("#joinName") === "Test Candidate", "the typed name and trainer email ID stay when the box is drawn again");

    /* a listed trainer, with a reload in the middle */
    await page.fill("#joinTrainer", "  Asha@Example.com "); await page.press("#joinTrainer", "Enter"); await page.waitForTimeout(100);
    await page.fill("#joinCode", S.g.codeOf()); await page.press("#joinCode", "Enter"); await page.waitForTimeout(100);
    const run = JSON.parse(await store(page, "gk_join_run"));
    t.check(run && run.trainer === EMAIL && await page.evaluate(() => $$("#joinQuiz .opt").length === 4), "Enter in the boxes sends the OTP and starts; the trainer email ID is kept, in small letters, with the attempt in progress only", run && run.trainer);
    await answer(page, 16, 0, 6);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(300); await tab(page, "certPanel");
    await page.fill("#joinResumeName", run.name); await page.click("#joinResumeGo"); await page.waitForTimeout(100);
    await answer(page, 16, 6); await page.waitForTimeout(500);
    let line = await sentLine(page), c = joins();
    t.check(line && !line.hidden && line.text === SENT, "after a reload in the middle the result is still sent at the end, and the result screen says: " + SENT, line);
    t.check(c.length === 1 && Object.keys(c[0]).sort().join() === "action,approval,at,n,name,paper,score,startedAt,trainer,tries" && c[0].trainer === EMAIL && c[0].name === "Test Candidate" && c[0].paper === "exp1-first" && c[0].score === 16 && c[0].n === 20 && c[0].tries === 1 &&
      c[0].startedAt === run.startedAt && c[0].at > c[0].startedAt, "exactly one join-result call, with the name, paper, score, number of questions, start and finish time, attempt number and the approval, and nothing else (no message, no percent, no passed)", c);
    const m = mails()[mails().length - 1];
    t.check(mails().length === 1 && /OTP approval: yes/.test(m.body) && m.to === EMAIL && /Score: 16 of 20 \(80%\)/.test(m.body) && /Result: Passed/.test(m.body) && /reported by the candidate's browser/.test(m.body) && /not verified/.test(m.body) && !/16|Passed/.test(m.subject),
      "the script mails the listed trainer once: the score, Passed worked out by the script, and that the score is not verified", m && m.subject);
    t.check(!(await everywhere(page, "asha@example.com")).length && (await store(page, "gk_join_run")) === null, "after the finish the trainer email ID is in no storage key", await everywhere(page, "asha@example.com"));
    t.check(!/approved|listed|not on/i.test(await page.evaluate(() => $("#joinResult").textContent.replace(/Questions to review[\s\S]*/, ""))), "the result screen says nothing about the trainer being approved");

    /* Take this assessment again: the same trainer, attempt 2, a fail */
    await retake(page);
    await answer(page, 15, 0); await page.waitForTimeout(500);
    line = await sentLine(page); c = joins();
    t.check(c.length === 2 && c[1].tries === 2 && c[1].score === 15 && c[1].trainer === EMAIL && line.text === SENT && /Result: Not passed/.test(mails()[1].body) && /Attempt on that device: 2/.test(mails()[1].body), "Take this assessment again sends the next result to the same trainer as attempt 2, and the mail says Not passed", [c.length, line]);
    await page.click("#joinClose");

    /* a trainer email ID that is not on the list: the page shows the same line, and no mail goes out */
    await ask(page, P, "Test Candidate", "nobody@example.com");
    const nb = await page.evaluate(() => $("#joinWait").textContent), sentN = S.g.sent.length;
    t.check(/^If nobody@example\.com is an approved trainer, an OTP for Test Candidate has been sent there/.test(nb), "an email ID that is not approved gets the same OTP step; the page does not tell", nb);
    await page.evaluate(([r, to]) => { joinOtpSet(null); joinBegin(joinPaper(r), "Test Candidate", to, ""); }, [P.id, "nobody@example.com"]); await page.waitForTimeout(100);   // an attempt begun before the update, with that email ID
    await answer(page, 20, 0); await page.waitForTimeout(500);
    line = await sentLine(page); c = joins();
    t.check(sentN === S.g.sent.length && c.length === 3 && line.text === SENT && mails().length === 2 && !/nobody/.test(S.g.props.get("JOIN_RECENT") || ""), "an email ID that is not approved gets the same line on the result screen; no mail goes out and nothing is stored", [line, mails().length]);
    await page.click("#joinClose");

    /* a kept result opened again later: nothing is sent, no line */
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(300); await tab(page, "certPanel");
    await page.click('#joinKinds [data-jk="exp1"]'); await page.click('#joinAtt [data-ja="first"]'); await page.fill("#joinName", "test candidate");
    await page.click("#joinLastShow"); await page.waitForTimeout(100);
    line = await sentLine(page);
    t.check(line && line.hidden && joins().length === 3 && !(await everywhere(page, "nobody@example.com")).length, "a kept result opened again sends nothing and shows no line", line);
    await page.click("#joinAgain"); await page.waitForTimeout(100);
    const ag = await page.evaluate(() => ({ err: $("#joinErr").textContent, name: $("#joinName").value, to: $("#joinTrainer").value, opts: $$("#joinBox .opt").length }));
    t.check(ag.err === "A new attempt needs a new OTP from your trainer. Press Send OTP." && ag.name === "Test Candidate" && ag.to === "" && !ag.opts && joins().length === 3, "Take this assessment again from a kept result asks for the trainer and a new OTP first", ag);
    t.check(!A.errors.length, "no page error with a trainer email ID", A.errors);
    await A.browser.close();
  }

  /* ── the script that is live today (it does not know join-result), a broken reply and no network ── */
  {
    let mode = "bad-action";
    const A = await openApp({ script: b => b.action === "otp-send" ? { ok: true, minutes: 10, rid: "0123456789abcdef" } : b.action === "otp-verify" ? { ok: true, kind: "one", email: "trainer@example.com", hours: 4, token: "t.one", trainee: "Test Candidate" } : mode === "drop" ? "abort" : mode === "slow" ? new Promise(r => setTimeout(() => r({ ok: true }), 1200)) : { ok: false, error: mode } }), page = A.page;
    page.g = { cacheMap: new Map(), props: new Map(), codeOf: () => "123456" };
    await A.context.route(/^https:\/\/script\.google(usercontent)?\.com\//, route => mode === "500" && /join-result/.test(route.request().postData()) ? route.fulfill({ status: 500, contentType: "text/html", body: "<html><body>Error</body></html>" }) : route.fallback());
    await tab(page, "certPanel");
    for (const md of ["bad-action", "empty", "500", "drop", "limit", "busy"]) {
      mode = md;
      await begin(page, PAPERS[4], "Test Candidate", "trainer@example.com"); await page.waitForTimeout(100);
      await answer(page, 14, 0); await page.waitForTimeout(400);
      const line = await sentLine(page), r = await result(page);
      t.check(line && !line.hidden && line.text === NOT_SENT && r && r.big === "14 / 17" && !/bad-action|empty|limit|busy|500/.test(line.text), "the script answers " + (md === "drop" ? "nothing (no network)" : md === "500" ? "with an error page" : md) + ": the result shows, with the line: " + NOT_SENT, line);
      await page.click("#joinClose");
    }
    mode = "slow";
    await begin(page, PAPERS[4], "Test Candidate", "trainer@example.com"); await page.waitForTimeout(100);
    await answer(page, 14, 0); await page.waitForTimeout(200);
    const first = await sentLine(page); await page.waitForTimeout(1500);
    t.check(first.text === "Sending the result to your trainer…" && (await sentLine(page)).text === SENT, "while the script has not answered the line says the result is being sent", first);
    await page.click("#joinClose");
    t.check((await store(page, "gk_join_last")) !== null && !(await everywhere(page, "trainer@example.com")).length, "the result is kept on the device as before, without the trainer email ID");
    t.check(!A.errors.length, "no page error with the old script, an error page or no network", A.errors);
    await A.browser.close();
  }

  /* ── a run saved by the version before (no trainer field) still resumes, and sends nothing ── */
  {
    const old = JSON.stringify({ id: "abc123def456", ver: 1, paper: "exp1-second", name: "Test Candidate", startedAt: Date.now() - 60000, picks: [1, 1], tab: "oldtab" });
    const A = await openApp({ init: new Function(`try{ if(location.protocol!=="about:"&&window.name!=="seeded"){ window.name="seeded"; localStorage.setItem("gk_join_run",${JSON.stringify(old)}); } }catch(e){}`) }), page = A.page;
    await tab(page, "certPanel");
    await page.fill("#joinResumeName", "Test Candidate"); await page.click("#joinResumeGo"); await page.waitForTimeout(100);
    await answer(page, 17, 2); await page.waitForTimeout(300);
    const r = await result(page);
    t.check(r && r.big === "17 / 17" && r.sentHidden && A.calls.length === 0 && !A.errors.length, "an unfinished attempt saved by the version before resumes, finishes and sends nothing", [r && r.big, A.calls.length, A.errors]);
    await A.browser.close();
  }

  t.done();
})().catch(e => { console.error(e); process.exit(1); });

/* the page's name cleaner, as the test expects it to behave for a plain name: letters, digits, spaces and . ' - only, single spaces */
function certCleanNameNode(s) { return String(s).replace(/[^\p{L}\p{M}\p{N} .'’-]+/gu, " ").replace(/\s+/g, " ").trim(); }
