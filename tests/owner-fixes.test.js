/* Regression checks for the owner-approved items from the December 2026 QA report (N1 to N12).
   Made-up data only (example.com, made-up names); the email script runs in the local harness and
   no outside service is called. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite } = require("./helpers");
const { load } = require("./gas-harness");
const A = "asha@example.com", OUT = "zed@example.com";
const t = suite("Owner fixes: privacy, OTP limits, QA supervisor, readiness, lock, page policy");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

(async () => {
  /* N1: the old QA reports are gone, and nothing links to them */
  t.check(!fs.existsSync(path.join(ROOT, "docs", "qa")), "N1: the docs/qa folder of old QA reports is removed");
  const linkers = ["README.md", "index.html", "sw.js"].concat(fs.readdirSync(path.join(ROOT, "tests")).map(f => "tests/" + f)).filter(f => f !== "tests/owner-fixes.test.js" && /docs\/qa/.test(read(f)));
  t.check(!linkers.length, "N1: no file links to docs/qa", linkers);

  /* N2: update entries and source lines name a role, never a staff first name */
  const content = fs.readdirSync(ROOT).filter(f => /^(sops|spec)-.*\.js$/.test(f));
  const bys = [], named = [];
  content.forEach(f => { const s = read(f);
    (s.match(/[{,]\s*by:"[^"]*"/g) || []).forEach(m => bys.push(f + " " + m));
    (s.match(/(?:confirmed|shared) by (?!the\b)[A-Z][a-z]+\b/g) || []).forEach(m => named.push(f + " " + m));
    (s.match(/ex:"[A-Z][a-z]+(?: [a-z]+)*, \d{1,2} [A-Z][a-z]+ \d{4}:/g) || []).filter(m => !/^ex:"(?:Meeting|Client|Purview|Confirmed|Update)\b/.test(m)).forEach(m => named.push(f + " " + m)); });
  t.check(bys.length > 0 && bys.every(b => /by:"(?:client team lead|client team|Purview team)"/.test(b)), "N2: every update's 'by' is a role (client team lead, client team or Purview team)", bys);
  t.check(!named.length, "N2: no 'confirmed by' or 'shared by' line names a person", named);

  /* N4: an email ID that is not on the list is answered like one that is, and the status page shows no count */
  {
    const g = load(); g.setList(A + ",bala@example.com");
    const shape = r => Object.keys(r).sort().join() + "|" + r.ok + "|" + r.minutes + "|" + (/^[a-f0-9]{16}$/.test(r.rid));
    const inList = g.post({ action: "otp-send", email: A }), outList = g.post({ action: "otp-send", email: OUT });
    t.check(shape(inList) === shape(outList) && g.sent.length === 1 && g.sent[0].to === A, "N4: otp-send for an email not on the list replies exactly like a listed one, and sends no mail", { inList, outList });
    const inSelf = g.post({ action: "otp-send", email: "bala@example.com", purpose: "self" }), outSelf = g.post({ action: "otp-send", email: "yan@example.com", purpose: "self" });
    t.check(shape(inSelf) === shape(outSelf) && g.sent.length === 2, "N4: the same for a Dashboard sign-in OTP", { inSelf, outSelf });
    const wrong = g.codeOf() === "000000" ? "111111" : "000000";
    const vIn = g.post({ action: "otp-verify", email: A, code: wrong, rid: inList.rid }), vOut = g.post({ action: "otp-verify", email: OUT, code: g.codeOf(), rid: outList.rid });
    t.check(JSON.stringify(vIn) === JSON.stringify(vOut) && vIn.error === "wrong", "N4: otp-verify gives the same 'wrong' answer for a mistyped code and for an email not on the list", { vIn, vOut });
    let lastOut; for (let i = 0; i < 4; i++) lastOut = g.post({ action: "otp-verify", email: OUT, code: String(100000 + i), rid: outList.rid });
    t.check(lastOut.error === "too-many" && g.post({ action: "otp-verify", email: OUT, code: "123456", rid: outList.rid }).error === "expired", "N4: tries run out the same way for an email not on the list", lastOut);
    t.check(g.post({ action: "otp-send", email: OUT }).error === "wait" && g.post({ action: "otp-send", email: A }).error === "wait", "N4: the wait between requests is the same for both");
    t.check(!("approved" in g.get()) && !/\b2\b/.test(JSON.stringify(g.get())), "N4: the public GET no longer shows how many are approved", g.get());
    const gs = read("tools/gurukul-email.gs");
    t.check(!/error: "not-allowed"/.test(gs), "N4: the script never answers not-allowed");
  }
  /* N5: the OTP is in the body only */
  {
    const g = load(); g.setList(A);
    g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }); const m1 = g.sent[0], c1 = g.codeOf();
    g.post({ action: "otp-send", email: A, purpose: "self" }); const m2 = g.sent[1], c2 = g.codeOf();
    t.check(m1.subject === "Purview Gurukul OTP for Ravi Kumar" && !/\d/.test(m1.subject) && m1.body.indexOf(c1) > 0 && m1.htmlBody.indexOf(c1) > 0, "N5: the assessment OTP is in the body, never in the subject", m1.subject);
    t.check(m2.subject === "Purview Gurukul Dashboard OTP" && !/\d/.test(m2.subject) && m2.body.indexOf(c2) > 0, "N5: the Dashboard OTP is in the body, never in the subject", m2.subject);
  }
  /* N6: at most 6 OTP emails per email ID per hour, 20 per 10 minutes overall, and the wait stays */
  {
    const gs = read("tools/gurukul-email.gs");
    t.check(/const OTP_PER_HOUR = 6;/.test(gs) && /const OTP_BURST = 20;/.test(gs) && /const OTP_GAP = 60;/.test(gs), "N6: the limits are named constants: 6 an hour per email ID, 20 in 10 minutes overall, 60 seconds between requests");
    const g = load(); g.setList(A); const r = [];
    for (let i = 0; i < 7; i++) { r.push(g.post({ action: "otp-send", email: A, name: "Trainee " + "ABCDEFG"[i] })); g.clock.now += 1000; }
    t.check(r.slice(0, 6).every(x => x.ok) && r[6].error === "limit" && g.sent.length === 6, "N6: the 7th OTP email to one email ID in an hour is refused", r.map(x => x.ok || x.error));
    const h = load(); const many = []; for (let i = 0; i < 21; i++) many.push("p" + i + "@example.com"); h.setList(many.join(","));
    const out = many.map(e => h.post({ action: "otp-send", email: e }));
    t.check(out.slice(0, 20).every(x => x.ok) && out[20].error === "busy" && h.sent.length === 20, "N6: the 21st OTP email in 10 minutes for everyone is refused", out.map(x => x.ok || x.error).slice(18));
    const k = load(); k.setList(A); k.post({ action: "otp-send", email: A, name: "Ravi Kumar" });
    t.check(k.post({ action: "otp-send", email: A, name: "Ravi Kumar" }).error === "wait", "N6: the wait between two requests from the same person is kept");
  }
  /* N7 (script): QA certificates need the supervisor's own sign-in */
  {
    const g = load(); g.setList(A);
    const one = g.login(A); g.clock.now += 61000; const sup = g.loginSelf(A);
    const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 32)]).toString("base64");
    const l1 = g.post({ action: "cert-log", token: one.token, k: "qa:abw", name: "Test Person", pct: 98 }), m1 = g.post({ action: "cert-mail", token: one.token, k: "qa:abw", name: "Test Person", pdf });
    const l2 = g.post({ action: "cert-log", token: sup.token, k: "qa:abw", name: "Test Person", pct: 98 }), m2 = g.post({ action: "cert-mail", token: sup.token, k: "qa:abw", name: "Test Person", pdf });
    t.check(l1.error === "no-access" && m1.error === "no-access" && l2.ok && m2.ok, "N7: cert-log and cert-mail for a QA certificate need the supervisor's own sign-in (sup token)", { l1, m1, l2: l2.ok, m2: m2.ok });
  }

  t.done();
})().catch(e => { console.error(e); process.exitCode = 1; });
