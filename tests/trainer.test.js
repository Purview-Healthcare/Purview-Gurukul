/* The Trainer, Manager and Date lines of a training certificate: the names come from the email script
   (Script Property STAFF_ROSTER) when the supervisor signs in, and are kept with the certificate.
   Real script code with mocked Google services; made-up names only. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const C = require("./cert-common");
const t = suite("Trainer and manager names on the certificate");
const A = C.EMAIL, B = C.OTHER, OUT = "cara@example.com";
const ROSTER = { [A]: { name: "Meera Nair", manager: "Dev Kapoor" }, [B]: { name: "Bala Iyer", manager: "Meera Nair" } };
const day = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const signIn = async (a, email) => {
  const p = a.page; await p.evaluate(() => showPanel("certPanel"));
  await C.sendOtp(p, email); await p.fill("#clCode", a.g.codeOf()); await p.click("#clVerify"); await p.waitForTimeout(300);
};
const print = async p => { await p.click(".certpane:not([hidden]) .cprint"); await p.waitForTimeout(200); return C.sheetText(p); };

(async () => {
  /* ── the script ── */
  {
    const g = load(); g.setList(A + "," + B + "," + OUT); g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER));
    const send = g.post({ action: "otp-send", email: A }), code = g.codeOf();
    const wrong = g.post({ action: "otp-verify", email: A, code: code === "000000" ? "000001" : "000000" });
    t.check(!("name" in send) && !("manager" in send) && !("name" in wrong) && !("manager" in wrong), "the script gives no name before the right OTP is typed", { send, wrong });
    const ok = g.post({ action: "otp-verify", email: A, code });
    t.check(ok.ok === true && ok.name === "Meera Nair" && ok.manager === "Dev Kapoor" && ok.token, "the right OTP returns the supervisor's name and the manager's name", Object.assign({}, ok, { token: "…" }));
    const out = g.login(OUT);
    t.check(out.ok === true && out.name === "" && out.manager === "", "an approved email ID that is not in the roster still signs in, with two empty names", Object.assign({}, out, { token: "…" }));
    t.check(!/Meera|Kapoor|STAFF/.test(JSON.stringify(g.get())), "the status page of the script shows nothing from the roster", g.get());
    for (const [label, raw] of [["no roster", null], ["a roster that is not JSON", "{oops"], ["a roster that is a list", "[1,2]"], ["a roster that is a word", "\"x\""], ["a roster that is null", "null"],
      ["an entry that is a word", JSON.stringify({ [B]: "Bala" })], ["an entry that is null", JSON.stringify({ [B]: null })], ["names that are numbers", JSON.stringify({ [B]: { name: 7, manager: { a: 1 } } })]]) {
      const h = load(); h.setList(B); if (raw !== null) h.props.set("STAFF_ROSTER", raw);
      const r = h.login(B);
      t.check(r.ok === true && r.name === "" && r.manager === "" && !!r.token, "with " + label + " the sign-in still works and the names are empty", Object.assign({}, r, { token: "…" }));
    }
    const h = load(); h.setList(B);
    h.props.set("STAFF_ROSTER", JSON.stringify({ ["  " + B.toUpperCase() + " "]: { name: "  Bala\n Iyer\u0007 ", manager: "M".repeat(200) } }));
    const r = h.login(B);
    t.check(r.name === "Bala Iyer" && r.manager.length === 80, "a roster key typed in capitals with spaces still matches; names come back as one clean line of at most 80 characters", { name: r.name, len: r.manager.length });
    const h2 = load(); h2.setList(B); h2.props.set("STAFF_ROSTER", JSON.stringify({ ["x" + B]: { name: "Wrong Person", manager: "Wrong" } }));
    t.check(h2.login(B).name === "", "a roster entry for a different email ID is never used", h2.login(B));
  }

  /* ── the page: sign in, take the test, print ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER));
    await signIn(a, A);
    const acc = await p.evaluate(() => certAccess());
    t.check(acc && acc.name === "Meera Nair" && acc.manager === "Dev Kapoor" && acc.email === A, "after sign-in the page keeps the supervisor's name and the manager's name with the access record", acc && { name: acc.name, manager: acc.manager });
    const who = await p.evaluate(() => document.getElementById("certAccess").textContent);
    t.check(who.includes("Meera Nair") && who.includes("Asha Rao") && !/Dev Kapoor/.test(who), "the bar names the approving supervisor and the team member", who);
    await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", "all");
    const rec = await p.evaluate(() => certLoad().train.rcm), today = day(new Date());
    t.check(rec && rec.trainer === "Meera Nair" && rec.manager === "Dev Kapoor" && rec.started === today, "the certificate record keeps the trainer, the manager and the day the assessment was started", rec);
    let text = await print(p);
    t.check(text.includes("Meera NairTrainerDev KapoorManager" + today + "Date"), "the printout shows the trainer's name, the manager's name and the start day on the three lines", text.slice(-220));
    t.check(!/Trainer signature/.test(text) && !text.includes(A), "the printout has no empty 'Trainer signature' line and no email ID", text.slice(-220));
    t.check(await p.evaluate(() => document.querySelectorAll("#printSheet .certsign > div").length) === 3, "the certificate has three lines: Trainer, Manager, Date");

    /* another supervisor signs in later and reprints: the certificate keeps its own trainer */
    await p.evaluate(() => certLockNow()); await signIn(a, B); await C.showCert(p, "rcm");
    text = await print(p);
    t.check(text.includes("Meera NairTrainerDev KapoorManager") && !/Bala Iyer/.test(text), "reprinted under another supervisor's sign-in, the certificate still names the supervisor who started it", text.slice(-220));

    /* a certificate saved before names were kept: the signed-in supervisor is shown */
    await p.evaluate(() => { const c = certLoad(); c.train.rcm = { name: "Asha Rao", date: "20 November 2026", score: 18, n: 20, pct: 90, id: "GK-R-OLD001" }; certSave(c); certRefresh(); });
    text = await print(p);
    t.check(text.includes("Bala IyerTrainerMeera NairManager20 November 2026Date"), "an older certificate (no trainer saved) shows the supervisor signed in now, and the day it was cleared", text.slice(-220));

    /* a better score under the second supervisor replaces the record, a repeat of the same score does not */
    await C.takeTest(p, "Asha Rao", "all");
    const rec2 = await p.evaluate(() => certLoad().train.rcm);
    t.check(rec2.pct === 100 && rec2.trainer === "Bala Iyer" && rec2.manager === "Meera Nair", "clearing with a higher score under another supervisor issues the certificate with that supervisor", rec2);
    await p.evaluate(() => certLockNow()); await signIn(a, OUT_OR(a)); await C.showCert(p, "rcm");
    await p.click(".certpane:not([hidden]) .dqclose").catch(() => {});
    await C.takeTest(p, "Asha Rao", "all");
    const rec3 = await p.evaluate(() => certLoad().train.rcm);
    t.check(rec3.trainer === "Bala Iyer" && rec3.id === rec2.id, "clearing again with the same score keeps the certificate and its trainer", rec3);
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── no roster yet, and names that look like code ── */
  {
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    await signIn(a, A); await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", "all");
    const today = day(new Date()); let text = await print(p);
    t.check(text.includes("TrainerManager" + today + "Date"), "with no roster the Trainer and Manager lines are empty lines to sign, and the Date is filled", text.slice(-200));
    const blank = await p.evaluate(() => certLoad().train.rcm);
    t.check(!("trainer" in blank) && !("manager" in blank) && blank.started === today, "a certificate issued while no names are known saves no empty names", blank);
    /* the names arrive later (roster set up, supervisor signs in again): the same certificate now shows them */
    await p.evaluate(() => certLockNow());
    a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER));
    const accB = C.accessFor(a.g, B);
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, accB);
    await C.showCert(p, "rcm"); text = await print(p);
    t.check(text.includes("Bala IyerTrainerMeera NairManager" + today + "Date"), "once the names are known, a certificate issued without them shows the supervisor signed in now", text.slice(-200));
    await p.evaluate(() => { const c = certLoad(); c.train.rcm.trainer = ""; c.train.rcm.manager = ""; certSave(c); });
    text = await print(p);
    t.check(text.includes("Bala IyerTrainerMeera NairManager"), "a certificate saved with empty names (an earlier build) also falls back to the supervisor signed in now", text.slice(-200));
    await p.evaluate(() => certLockNow());
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, Object.assign({}, accB, { name: "<img src=x onerror=window.__x=1>", manager: "<b>Dev</b> & \"Co\"" }));
    await C.showCert(p, "denials"); await C.takeTest(p, "Asha Rao", "all");
    text = await print(p); await p.waitForTimeout(200);
    const dom = await p.evaluate(() => ({ imgs: document.querySelectorAll("#printSheet .certsign img, #printSheet .certsign b").length, x: window.__x || 0 }));
    t.check(dom.imgs === 0 && dom.x === 0 && text.includes("<img src=x onerror=window.__x=1>Trainer<b>Dev</b> & \"Co\"Manager"), "names with HTML in them are printed as plain text, never run", { dom, tail: text.slice(-200) });
    /* a tampered access record with names that are not text */
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem("gk_cert_access")); x.name = { a: 1 }; x.manager = 5; localStorage.setItem("gk_cert_access", JSON.stringify(x)); const c = certLoad(); delete c.train.denials.trainer; delete c.train.denials.manager; certSave(c); });
    text = await print(p);
    t.check(/TrainerManager\d+ \w+ \d{4}Date/.test(text), "an access record whose names are not text prints empty lines, not '[object Object]'", text.slice(-200));
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── "New set of questions" after a failed attempt: the retry takes its own supervisor and start day ── */
  {
    const a = await C.openCert({ signedIn: false, context: { timezoneId: "Asia/Kolkata" }, fixedTime: Date.UTC(2026, 10, 30, 6, 0) }); const p = a.page;
    const until = Date.UTC(2026, 11, 5);
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, { email: A, name: "Meera Nair", manager: "Dev Kapoor", until, token: "" });
    await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", 0);
    t.check(!(await p.evaluate(() => certLoad().train.rcm)), "a failed attempt issues no certificate");
    /* the result screen stays open; a day passes and another supervisor signs in */
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + 86400000); } static now() { return R.now() + 86400000; } } window.Date = D; certLockRefresh(); },
      { email: B, name: "Bala Iyer", manager: "Meera Nair", until, token: "" });
    await p.click(".certpane:not([hidden]) .dqagain");
    await p.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    const rec = await p.evaluate(() => certLoad().train.rcm);
    t.check(rec && rec.pct === 100 && rec.trainer === "Bala Iyer" && rec.manager === "Meera Nair" && rec.started === "1 December 2026", "a retry with 'New set of questions' the next day, under another supervisor, saves that supervisor and that day", rec);
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── signature pictures (Script Properties SIGN_<name>) ── */
  {
    const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    const g = load(); g.setList(A + "," + B); g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); g.props.set("SIGN_dev_kapoor", "  " + PNG + "\n");
    g.post({ action: "otp-send", email: A }); const code = g.codeOf();
    const wrong = g.post({ action: "otp-verify", email: A, code: code === "000000" ? "000001" : "000000" });
    t.check(!("sign" in wrong) && !("managerSign" in wrong) && !JSON.stringify(g.get()).includes("iVBOR"), "the script gives no signature before the right OTP, and none on its status page", wrong);
    const ok = g.post({ action: "otp-verify", email: A, code });
    t.check(ok.ok === true && ok.managerSign === PNG && ok.sign === "", "the right OTP returns the manager's signature picture; a person with no picture gets none", { sign: ok.sign, m: (ok.managerSign || "").slice(0, 30) });
    const rb = g.login(B);
    t.check(rb.sign === "" && rb.managerSign === "", "a supervisor whose manager has no picture gets none", { s: rb.sign, m: rb.managerSign });
    for (const [label, v] of [["a JPG", "data:image/jpeg;base64,/9j/4AAQ"], ["an SVG", "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="], ["a link", "https://example.com/s.png"], ["a script link", "javascript:alert(1)"],
      ["a PNG with a quote in it", PNG + "\" onerror=\"x"], ["a PNG that is too large", "data:image/png;base64," + "A".repeat(9000)], ["an empty value", ""]]) {
      const h = load(); h.setList(A); h.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); h.props.set("SIGN_dev_kapoor", v); h.props.set("SIGN_meera_nair", v);
      const r = h.login(A);
      t.check(r.ok === true && r.sign === "" && r.managerSign === "", "a signature setting that is " + label + " is not sent, and the sign-in still works", { s: String(r.sign).slice(0, 40), m: String(r.managerSign).slice(0, 40) });
    }
    const h = load(); h.setList(A); h.props.set("STAFF_ROSTER", JSON.stringify({ [A]: { name: " Meera  Nair-Rao Jr. ", manager: "" } })); h.props.set("SIGN_meera_nair_rao_jr", PNG); h.props.set("SIGN_", PNG);
    const r = h.login(A);
    t.check(r.sign === PNG && r.managerSign === "", "the setting name is the person's name in small letters with _ between the words; an empty manager name finds no picture", { s: r.sign.slice(0, 30), m: r.managerSign });

    /* the page */
    const a = await C.openCert({ signedIn: false }); const p = a.page;
    a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER)); a.g.props.set("SIGN_dev_kapoor", PNG);
    await signIn(a, A);
    await C.showCert(p, "rcm"); await C.takeTest(p, "Asha Rao", "all");
    const rec = await p.evaluate(() => certLoad().train.rcm);
    t.check(rec.manager === "Dev Kapoor" && !JSON.stringify(await p.evaluate(() => localStorage.getItem("gk_cert"))).includes("iVBOR"), "the saved certificates hold the names but never a signature picture", rec);
    await print(p);
    const cols = () => p.evaluate(() => ({ cols: [...document.querySelectorAll("#printSheet .certsign > div")].map(d => { const i = d.querySelector("img"); return { text: d.textContent, img: i ? i.getAttribute("src") : "", cls: i ? i.className : "", w: i ? i.naturalWidth : 0 }; }) }));
    let v = await cols();
    t.check(v.cols.length === 3 && v.cols[1].img === PNG && v.cols[1].cls === "sgimg" && v.cols[1].w === 1 && v.cols[1].text === "Dev KapoorManager" && !v.cols[0].img && !v.cols[2].img, "the printout shows the signature picture above the manager's name, and nowhere else", v.cols.map(c => Object.assign({}, c, { img: c.img.slice(0, 30) })));
    await p.emulateMedia({ media: "print" });
    const hh = await p.evaluate(() => { const s = document.querySelector("#printSheet .certsheet"), i = s.querySelector(".sgimg"); s.style.minHeight = "0"; const withImg = s.getBoundingClientRect().height, shown = i.getBoundingClientRect().height, top = document.elementFromPoint(i.getBoundingClientRect().left + 1, i.nextElementSibling.getBoundingClientRect().top + 2); i.remove(); return { withImg, without: s.getBoundingClientRect().height, shown, nameOnTop: !!top && top.className === "sgv" }; });
    await p.emulateMedia({ media: "screen" });
    t.check(hh.shown > 30 && hh.withImg === hh.without, "the signature picture adds no height to the certificate (it must stay on one page)", hh);
    t.check(hh.nameOnTop, "where the picture and the name meet, the name is drawn on top", hh);
    /* an older certificate with the same manager: the picture is printed while this supervisor is signed in */
    await p.evaluate(() => { const c = certLoad(); c.train.denials = { name: "Asha Rao", date: "20 November 2026", score: 18, n: 20, pct: 90, id: "GK-D-OLD001", trainer: "Someone Else", manager: "Dev Kapoor" }; c.train["proc:" + sopClients()[0].id] = { name: "Asha Rao", date: "20 November 2026", score: 18, n: 20, pct: 90, id: "GK-P-OLD001" }; certSave(c); certRefresh(); });
    await C.showCert(p, "denials"); await print(p); v = await cols();
    t.check(v.cols[1].img === PNG && !v.cols[0].img && v.cols[0].text === "Someone ElseTrainer", "a certificate saved earlier under the same manager gets the manager's picture; a trainer who is not signed in gets none", v.cols.map(c => c.text));
    await C.showCert(p, "proc", await p.evaluate(() => sopClients()[0].id)); await print(p); v = await cols();
    t.check(v.cols.every(c => !c.img) && v.cols[0].text === "Meera NairTrainer", "a certificate saved with no trainer shows the signed-in names but no signature picture", v.cols.map(c => c.text));
    /* the same manager written with other capitals or spacing still gets the picture */
    await p.evaluate(() => { const c = certLoad(); c.train.denials.manager = "dev  KAPOOR"; certSave(c); });
    await C.showCert(p, "denials"); await print(p); v = await cols();
    t.check(v.cols[1].img === PNG && v.cols[1].text === "dev  KAPOORManager", "a saved manager name that differs only in capitals or spacing still gets that manager's picture (the name prints as saved)", v.cols.map(c => c.text));
    /* a picture that is not a small PNG in the access record is never printed */
    for (const bad of ["javascript:alert(1)", "https://example.com/x.png", PNG + "\" onerror=\"window.__x=1", "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", 7]) {
      await p.evaluate(b => { const x = JSON.parse(localStorage.getItem("gk_cert_access")); x.managerSign = b; x.sign = b; localStorage.setItem("gk_cert_access", JSON.stringify(x)); }, bad);
      await C.showCert(p, "rcm"); await print(p); v = await cols();
      t.check(v.cols.every(c => !c.img) && !(await p.evaluate(() => window.__x)), "a signature in the access record that is not a small PNG (" + String(bad).slice(0, 24) + ") is never put on the printout", v.cols.map(c => c.img.slice(0, 30)));
    }
    /* another supervisor (another manager), Lock now, and an ended sign-in: no picture, and none left on the device */
    await p.evaluate(() => certLockNow());
    t.check(!(await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)))).includes("iVBOR"), "after Lock now no signature picture is left in the browser's storage");
    await signIn(a, B); await C.showCert(p, "rcm"); await print(p); v = await cols();
    t.check(v.cols.every(c => !c.img) && v.cols[1].text === "Dev KapoorManager" && v.cols[0].text === "Meera NairTrainer", "reprinted under a supervisor with another manager, the certificate keeps its names and has no signature picture", v.cols.map(c => c.text));
    await p.evaluate(([x, png]) => { localStorage.setItem("gk_cert_access", JSON.stringify({ email: x, name: "Meera Nair", manager: "Dev Kapoor", sign: png, managerSign: png, until: Date.now() - 1000, token: "" })); CERT_ACCESS_MEM = null; certLockRefresh(); }, [A, PNG]);
    const left = await p.evaluate(() => ({ raw: localStorage.getItem("gk_cert_access"), locked: !document.getElementById("certLock").hidden }));
    t.check(left.raw === null && left.locked, "a sign-in that has ended is removed from the browser's storage, with its signature pictures", { raw: left.raw && left.raw.slice(0, 40), locked: left.locked });
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }

  /* ── started just before midnight, cleared just after ── */
  {
    const a = await C.openCert({ signedIn: false, context: { timezoneId: "Asia/Kolkata" }, fixedTime: Date.UTC(2026, 10, 30, 18, 29, 0) }); const p = a.page;   // 30 November 23:59:00 in India
    a.g.props.set("STAFF_ROSTER", JSON.stringify(ROSTER));
    await p.evaluate(x => { localStorage.setItem("gk_cert_access", JSON.stringify(x)); certLockRefresh(); }, { email: A, name: "Meera Nair", manager: "Dev Kapoor", until: Date.UTC(2026, 11, 1, 6), token: "" });
    await C.showCert(p, "rcm");
    await p.fill("#certName", "Asha Rao"); await p.click(".certpane:not([hidden]) .cstart");
    await p.evaluate(() => { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + 120000); } static now() { return R.now() + 120000; } } window.Date = D; });   // two minutes later: past midnight
    await p.evaluate(() => { const area = document.querySelector(".certpane:not([hidden]) .carea"), qs = window.__qs; for (let i = 0; i < qs.length; i++) { area.querySelectorAll(".opt")[qs[i].correct].click(); area.querySelector(".dqnext").click(); } });
    const rec = await p.evaluate(() => certLoad().train.rcm);
    t.check(rec && rec.started === "30 November 2026" && rec.date === "1 December 2026", "an assessment started at 23:59 and cleared after midnight keeps both days", rec);
    const text = await print(p);
    t.check(/on 1 December 2026/.test(text) && text.includes("Manager30 November 2026Date"), "its Date line shows the start day (30 November); the text shows the day it was cleared (1 December)", text.slice(-420));
    t.check(!a.errors.length, "no page errors", a.errors);
    await a.browser.close();
  }
  t.done();
})().catch(e => { console.log("  FAIL  crashed: " + (e && e.stack || e)); process.exit(1); });
function OUT_OR(a) { a.g.setList(A + "," + B + "," + OUT); return OUT; }
