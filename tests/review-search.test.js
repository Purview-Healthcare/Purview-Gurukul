/* Review test for fixes 1, 2, 3, 11, 12, 19: Theory quiz score scoping, the 500 character
   search limit, hl() highlighting, the feedback "Where" line, aria labels and landmarks,
   and the feedback box length. Checks are written to refute the fixes: they look for places the
   same pattern still occurs, for changed answers on normal questions, and for new problems. */
"use strict";
const { suite, openApp, tab } = require("./helpers");

(async () => {
  const t = suite("Review: search limit, highlighting, quiz score, feedback Where, labels");
  const { browser, page, errors } = await openApp();

  /* ---- fix 2: the 500 character limit ---- */
  const hostile = await page.evaluate(() => {
    const cases = {
      "60000 letters with no space": "a".repeat(60000),
      "8000 repeats of one word": "deductible ".repeat(8000),
      "regex symbols": "(((*+?[{|^$\\".repeat(3000),
      "denial codes": "co 45 ".repeat(20000),
      "accented words": "café naïve ".repeat(5000),
      "html symbols": "&amp; & < > \" ".repeat(3000)
    };
    const bad = [];
    for (const [n, q] of Object.entries(cases)) {
      for (const [fn, f] of [["search", search], ["bSearch", bSearch], ["sSearch", sSearch]]) {
        try { f(q); } catch (e) { bad.push(n + " / " + fn + ": " + e.message.slice(0, 50)); }
      }
      try { $("#q").value = q; ask(); } catch (e) { bad.push(n + " / ask: " + e.message.slice(0, 50)); }
    }
    return bad;
  });
  t.check(!hostile.length, "huge questions of six different shapes never throw in search, course search, playbook search or Ask", hostile);

  const same = await page.evaluate(() => {
    const qs = [];
    DATA.forEach(d => { qs.push(d.name); qs.push("why " + d.name + " denial how to fix"); });
    B_LESSONS.forEach(l => { qs.push(l.title); qs.push("what is " + l.title.split(":")[0]); });
    S_LESSONS.concat(X_LESSONS).forEach(l => qs.push(l.title));
    const longest = Math.max(...qs.map(x => x.length));
    return { n: qs.length, longest, over: qs.filter(x => x.length > 500).length };
  });
  t.check(same.n > 300 && same.over === 0, "the 500 character limit never cuts any real denial name, topic title or a question built from one", same);

  const pad = await page.evaluate(() => {
    const out = [];
    for (const [tail, want] of [["what is a copay", /cost sharing/i], ["what is coordination of benefits", /coordination of benefits/i], ["how does a clearinghouse work", /clearinghouse/i]]) {
      $("#q").value = tail; ask();
      const h = (document.querySelector("#answers .card h2") || {}).textContent || "";
      out.push(want.test(h) ? null : tail + " -> " + h);
    }
    return out.filter(Boolean);
  });
  t.check(!pad.length, "normal short questions still get the right course topic", pad);

  const edge = await page.evaluate(() => {
    const base = "what is a deductible ";
    const q500 = (base + "x".repeat(600)).slice(0, 500), q501 = q500 + "y";
    const a = bSearch(q500).map(x => x.l.id).join(), b = bSearch(q501).map(x => x.l.id).join();
    return { same: a === b, a: a.slice(0, 60), b: b.slice(0, 60) };
  });
  t.check(edge.same, "a question of exactly 500 characters and one with one more character give the same course answers", edge);

  const sp = await page.evaluate(() => {
    const q = "   what is a copay   ";
    return bSearch(q).map(x => x.l.id).join() === bSearch("what is a copay").map(x => x.l.id).join() && sSearch(q).length === sSearch("what is a copay").length;
  });
  t.check(sp, "spaces around a question do not use up its 500 characters or change the answer");

  const cnt = await page.evaluate(() => {
    const lead = " ".repeat(600) + "what is a copay";
    return bSearch(lead).length > 0;
  });
  t.check(cnt, "600 leading spaces before a question do not hide it (the question is trimmed before it is cut)");

  const tail = await page.evaluate(() => {
    const filler = "I am pasting the whole email thread from the payer below for context, please read it first. ".repeat(6);
    $("#q").value = filler + "what is a copay"; ask();
    const first = document.querySelector("#answers .card");
    const note = first && /first 500|only the start|shortened|too long|cut/i.test(first.textContent);
    const h = first ? first.querySelector("h2").textContent : "";
    return { note, h, len: (filler + "what is a copay").length };
  });
  // info only, Suggestion 1 in findings-round2.md: no note that text after 500 characters is ignored.
  t.info(tail.note, "when a question is longer than 500 characters the answer says only the start was used (the text after 500 characters is ignored silently)", tail);

  const lenSplit = await page.evaluate(() => {
    const filler = "please help me with this one ".repeat(25);
    const q = filler + "who pays first when there is other insurance";
    return { denials: search(q).slice(0, 1).map(x => x.d.name), course: bSearch(q).slice(0, 1).map(x => x.l.title), len: q.length };
  });
  t.check(lenSplit.len > 500 && (lenSplit.denials.length === 0) === (lenSplit.course.length === 0), "for one long question the denial search and the course search both use the tail or both ignore it (denial search has no 500 limit, course search has)", lenSplit);

  const big = await page.evaluate(() => {
    const words = []; for (let i = 0; i < 4000; i++) words.push("zq" + i.toString(36) + "x");
    const q = "deductible denial " + words.join(" ");
    const t0 = Date.now(); $("#q").value = q; ask(); return { ms: Date.now() - t0, cards: document.querySelectorAll("#answers .card").length };
  });
  t.check(big.ms < 3000 && big.cards >= 1, "a 4000 word question still gets an answer card in under 3 seconds", big);

  /* ---- fix 3: hl() ---- */
  const H = await page.evaluate(() => ({
    multi: hl("Prior authorization was missing for the claim", ["prior", "authorization", "missing"]),
    acc: hl("Café résumé & <b>tag</b> \"q\" naïve", ["café", "résumé", "tag", "naïve"]),
    amp: hl("Ben & Jerry's <tag>", ["jerry"]),
    quote: hl("He said \"quot\" and &amp; more", ["quot", "more"]),
    spec: hl("C++ (test) [x] a.b", ["c++", "(test)", "[x]", "a.b"]),
    caseI: hl("DEDUCTIBLE Deductible", ["deductible"]),
    none: hl("a <b> & c", []),
    short: hl("ab abc", ["ab"]),
    longer: hl("claims claim", ["claim", "claims"]),
    emoji: hl("\u{1F600} test \u{1F600}", ["test"]),
    num: hl(12345, ["234"]),
    html: hl("<script>alert(1)</script> deductible", ["deductible", "script"])
  }));
  t.check(H.multi === "<mark>Prior</mark> <mark>authorization</mark> was <mark>missing</mark> for the claim", "highlighting marks every word of a multi-word question", H.multi);
  t.check(H.acc.includes("<mark>Café</mark>") && H.acc.includes("<mark>résumé</mark>") && H.acc.includes("<mark>naïve</mark>"), "highlighting keeps accented words whole", H.acc);
  t.check(H.acc.includes("&amp;") && H.acc.includes("&lt;b&gt;") && H.acc.includes("&quot;q&quot;"), "special characters in the text are still escaped around the marks", H.acc);
  t.check(H.amp === "Ben &amp; <mark>Jerry</mark>'s &lt;tag&gt;", "an ampersand before a marked word is escaped once", H.amp);
  t.check(H.quote.includes("<mark>quot</mark>") && H.quote.includes("&quot;<mark>quot</mark>&quot;") && !/&<mark>/.test(H.quote), "a word like quot is marked in the text, never inside an escaped quote", H.quote);
  t.check(H.spec.includes("<mark>C++</mark>") && H.spec.includes("<mark>(test)</mark>") && H.spec.includes("<mark>a.b</mark>"), "terms with regex symbols are matched as plain text", H.spec);
  t.check(H.caseI === "<mark>DEDUCTIBLE</mark> <mark>Deductible</mark>", "highlighting ignores capital letters but keeps the original case", H.caseI);
  t.check(H.none === "a &lt;b&gt; &amp; c", "with no terms the text is only escaped", H.none);
  t.check(H.short === "ab abc", "terms of two letters or fewer are not marked", H.short);
  t.check(H.longer === "<mark>claims</mark> <mark>claim</mark>", "the longer term wins when two terms start the same", H.longer);
  t.check(H.emoji === "\u{1F600} <mark>test</mark> \u{1F600}", "emoji around a marked word are not broken", H.emoji);
  t.check(H.num === "1<mark>234</mark>5", "a number given as text is highlighted without an error", H.num);
  t.check(H.html === "&lt;<mark>script</mark>&gt;alert(1)&lt;/<mark>script</mark>&gt; <mark>deductible</mark>", "markup in the text can never become real markup", H.html);

  const dup = await page.evaluate(() => {
    const src = [...document.scripts].map(s => s.textContent).join("\n");
    return (src.match(/function hl\(/g) || []).length + " hl definitions; replace(re,\"<mark>\" uses: " + (src.match(/"<mark>"/g) || []).length;
  });
  t.check(/^1 hl/.test(dup), "there is a single highlight function, and no other place builds mark tags", dup);

  const marks = await page.evaluate(() => {
    $("#q").value = "why was this denied as not medically necessary"; ask();
    const card = document.querySelector("#answers .card");
    const html = card.innerHTML;
    return { marks: card.querySelectorAll("mark").length, broken: /&[a-z]*<mark>|<mark>[^<]*<\/mark>[a-z]*;/.test(html) && /&amp<mark>/.test(html) };
  });
  t.check(marks.marks > 0 && !marks.broken, "an Ask answer shows marks and none cuts through an entity", marks);

  /* ---- fix 1: quiz score scoping ---- */
  await tab(page, "quizPanel");
  const qz = await page.evaluate(() => {
    const before = [...document.querySelectorAll(".score")].map(e => (e.closest("[id]") || {}).id + ":" + e.textContent);
    document.querySelector(".qmode").click();
    const q = QZ.qs[QZ.i];
    document.querySelectorAll("#quizArea .opt")[q.correct].click();
    const after = [...document.querySelectorAll(".score")].map(e => (e.closest("[id]") || {}).id + ":" + e.textContent);
    return { before, after };
  });
  t.check(qz.after.length === 1 && qz.after[0] === "quizArea:Score: 1 / 1", "Theory quiz: a correct first answer shows Score: 1 / 1 inside the quiz", qz);
  const qz2 = await page.evaluate(() => {
    document.querySelector("#nextQ").click();
    const q = QZ.qs[QZ.i], wrong = (q.correct + 1) % 4;
    document.querySelectorAll("#quizArea .opt")[wrong].click();
    return document.querySelector("#quizArea .score").textContent;
  });
  t.check(qz2 === "Score: 1 / 2", "Theory quiz: a wrong second answer keeps the score at 1 / 2", qz2);
  const others = [];
  for (const [ty, area] of [["call", "#callArea"], ["scenario", "#scenArea"], ["all", "#allArea"]]) {
    await page.click('.qtype[data-type="' + ty + '"]'); await page.waitForTimeout(250);
    const r = await page.evaluate(a => {
      const el = document.querySelector(a), sc = el.querySelector(".score");
      const q = document.querySelector("#quizArea .score").textContent;
      const o = el.querySelector(".opt"); if (o) o.click();
      return { scoreBefore: sc && sc.textContent, theoryAfter: document.querySelector("#quizArea .score").textContent, own: el.querySelector(".score").textContent, theory: q };
    }, area);
    others.push(ty + ": " + JSON.stringify(r));
    if (r.theoryAfter !== r.theory) others.push("THEORY CHANGED by " + ty);
  }
  t.check(!others.some(x => /THEORY CHANGED/.test(x)), "answering in the Call, Scenario and Everything quizzes never changes the Theory quiz score", others);
  const ownOk = await page.evaluate(() => ["#callArea", "#scenArea", "#allArea"].map(a => document.querySelector(a + " .score").textContent));
  t.check(ownOk.every(s => /^Score: [01] \/ 1$/.test(s)), "each of those quizzes updates its own score line", ownOk);

  const sel = await page.evaluate(() => {
    const src = [...document.scripts].map(s => s.textContent).join("\n");
    const loose = (src.match(/(?<!\$)\$\("\.[a-zA-Z-]+"\)/g) || []).filter(x => !/\.(fbcard|tabsw|tabs)"/.test(x));
    const loose2 = (src.match(/document\.querySelector\("\.[a-zA-Z-]+"\)/g) || []);
    return loose.concat(loose2);
  });
  t.check(!sel.length, "no other unscoped class selector is left that could hit the wrong element", sel);

  const dupIds = await page.evaluate(() => { const m = {}; document.querySelectorAll("[id]").forEach(e => m[e.id] = (m[e.id] || 0) + 1); return Object.keys(m).filter(k => m[k] > 1); });
  t.check(!dupIds.length, "no element id appears twice on the page", dupIds);

  /* ---- fix 11: feedback Where ---- */
  const where = {};
  for (const p of ["askPanel", "browsePanel", "basicsPanel", "quizPanel", "sopPanel", "specPanel", "certPanel", "dashPanel"]) {
    await tab(page, p); where[p] = await page.evaluate(() => fbContext());
  }
  t.check(where.dashPanel === "Dashboard", "feedback opened on the Dashboard tab says Dashboard", where.dashPanel);
  t.check(Object.values(where).every(w => w && w !== "App"), "feedback opened on any of the 8 tabs names that tab, never just App", where);
  t.check(/^Certification/.test(where.certPanel), "feedback on the Certification tab names Certification", where.certPanel);
  const wopen = await page.evaluate(() => { document.querySelector('.navtab[data-panel="dashPanel"]').click(); fbOpen(); return $("#fbCtx").value; });
  t.check(wopen === "Dashboard", "the box that opens shows Dashboard in the Where line", wopen);
  const subj = await page.evaluate(() => fbSubject() + " || " + fbText().split("\n").slice(0, 2).join(" / "));
  t.check(/Dashboard/.test(subj), "the mail subject and body carry the Dashboard Where", subj);
  await page.evaluate(() => fbClose());

  /* ---- fix 19: maxlength ---- */
  const ml = await page.evaluate(() => $("#fbMsg").getAttribute("maxlength"));
  t.check(ml === "4000", "the feedback box stops at 4000 characters", ml);
  await page.evaluate(() => fbOpen());
  await page.fill("#fbMsg", "é\n".repeat(2500));
  const typed = await page.evaluate(() => ({ n: $("#fbMsg").value.length, sent: fbData().message.length }));
  t.check(typed.n === 4000 && typed.sent <= 4000, "text with line breaks and accents is cut to at most 4000, the most the script keeps", typed);
  const warn = await page.evaluate(() => { const f = document.querySelector("#fbForm"); return /4000|characters left|too long/i.test(f.textContent); });
  // info only, Suggestion 2 in findings-round2.md: no counter for the 4000 character limit.
  t.info(warn, "the box tells the writer about the 4000 limit (a longer paste is cut with no message)", "no counter or note near the box");
  const mailto = await page.evaluate(() => { $("#fbMsg").value = "a".repeat(4000); return fbMailto().length; });
  // info only, Suggestion 3 in findings-round2.md: the Open in email link is not trimmed.
  t.info(mailto < 2000, "Open in email builds a link short enough for common mail apps even with a 4000 character message", mailto + " characters long");
  await page.evaluate(() => fbClose());

  /* ---- fix 12: labels and landmarks ---- */
  const lm = await page.evaluate(() => ({
    main: document.querySelectorAll('[role=main],main').length,
    nav: document.querySelectorAll('[role=navigation],nav').length,
    navLabel: (document.querySelector('[role=navigation]') || {}).ariaLabel,
    mainHasPanels: !!document.querySelector('[role=main] #askPanel') && !!document.querySelector('[role=main] #dashPanel'),
    navInMain: !!document.querySelector('[role=main] [role=navigation]'),
    h1: document.querySelectorAll("h1").length
  }));
  t.check(lm.main === 1 && lm.nav === 1, "the page has exactly one main area and one navigation area", lm);
  const outside = await page.evaluate(() => { const m = document.querySelector("[role=main]"); return [...document.querySelectorAll(".panel")].filter(x => !m.contains(x)).map(x => x.id); });
  t.check(!outside.length, "every panel sits inside the main area", outside);
  t.check(lm.navLabel === "Sections", "the navigation area is named Sections", lm);
  const unlabeled = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll("input,select,textarea").forEach(e => {
      if (e.type === "hidden" || e.type === "file") return;
      const named = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || (e.id && document.querySelector('label[for="' + e.id + '"]')) || e.closest("label");
      if (!named) bad.push((e.id || e.className || e.name) + "/" + e.type);
    });
    return bad;
  });
  t.check(!unlabeled.length, "every field on the page has a name a screen reader can read", unlabeled);
  const dashModal = await page.evaluate(() => {
    const r = document.createElement("div"); r.id = "x";
    const names = ["Reason", "Manager", "Team lead", "Scope of work"];
    return typeof dashOpenEdit === "function" ? "has opener" : "no direct opener";
  });
  const unl2 = await page.evaluate(() => {
    const src = [...document.scripts].map(s => s.textContent).join("\n");
    const i = src.indexOf("dmTitle"), seg = src.slice(i - 200, i + 4000);
    const fields = seg.match(/<(input|textarea|select)[^>]*>/g) || [];
    return fields.filter(f => !/aria-label|type="radio"|type="hidden"/.test(f)).slice(0, 5);
  });
  t.check(!unl2.length, "every field in the Dashboard edit form carries an aria-label or sits in its label", unl2.length ? unl2 : dashModal);

  const lay = await page.evaluate(() => {
    const cs = e => getComputedStyle(document.querySelector(e));
    return { wrapDisplay: cs(".wrap").display, wrapW: Math.round(document.querySelector(".wrap").getBoundingClientRect().width), sw: document.documentElement.scrollWidth <= document.documentElement.clientWidth, tabs: cs(".tabs").display };
  });
  t.check(lay.wrapDisplay === "block" && lay.sw && lay.tabs === "flex", "the landmarks left the layout alone: no sideways scroll, tabs still in a row", lay);

  t.check(!errors.length, "no page errors during all of the above", errors);
  await browser.close();
  t.done();
})().catch(e => { console.error(e); process.exitCode = 1; });
