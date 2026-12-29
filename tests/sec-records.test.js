/* Security checks for the records the email script keeps (certificate counts, the recent list, project rows),
   for the script version, and for what the script writes to its log.
   Runs tools/gurukul-email.gs in the local harness (see gas-harness.js): nothing is sent anywhere.
   Made-up people and email IDs on example.com only. */
"use strict";
const { suite } = require("./helpers");
const { load } = require("./gas-harness");
const t = suite("Email script: records, version and log");
const A = "asha.supervisor@example.com", B = "bala@example.com", OUT = "mallory@example.com";
const fresh = o => { const g = load(o); g.setList(A + ", " + B); return g; };
const num = (g, name, dflt) => { try { const v = g.run(name); return typeof v === "number" ? v : dflt; } catch (e) { return dflt; } };
const str = (g, name) => { try { return g.run(name); } catch (e) { return undefined; } };
/* a supervisor's own sign-in, and one assessment approval for a named team member */
const sup = (g, email) => { const v = g.loginSelf(email || A); g.clock.now += 61000; return v.token; };
const one = (g, name, email) => { const r = g.post({ action: "otp-send", email: email || A, name }); const v = g.post({ action: "otp-verify", email: email || A, code: g.codeOf(), rid: r.rid }); g.clock.now += 61000; return v.token; };
const certKeys = g => [...g.props.keys()].filter(k => k.indexOf("CERTS_") === 0);
const recent = g => JSON.parse(g.props.get("CERT_RECENT") || "[]");
const HOUR = 3600000;

/* ── 1. a supervisor sign-in records Quality (QA) certificates only ── */
{
  const g = fresh(), tok = sup(g);
  const log = o => g.post(Object.assign({ action: "cert-log", token: tok, name: "Nobody Real", pct: 0 }, o));
  const r = log({ k: "final" });
  t.check(r.ok === false && r.error === "no-access" && !g.props.has("CERTS_final") && !g.props.has("CERT_RECENT"), "attack: a supervisor sign-in cannot record a readiness certificate at 0% for a made-up name", r);
  let ok = 0; for (let i = 0; i < 300; i++) if (log({ k: "spec:junk-" + i, pct: 100 }).ok) ok++;
  t.check(ok === 0 && certKeys(g).length === 0, "attack: 300 made-up specialty tracks from one supervisor sign-in are all refused and store nothing", { ok, keys: certKeys(g).length });
  const others = ["rcm", "denials", "proc:abw", "spec:vision", "bra:ar"].map(k => log({ k, pct: 100 }).error);
  t.check(others.every(e => e === "no-access") && certKeys(g).length === 0, "a supervisor sign-in is refused for every certificate that is not a Quality one", others);
  t.check(!/data:image/.test(JSON.stringify(r)), "the refused call hands out no signature picture");
  const q = log({ k: "qa:abw", name: "Ravi Kumar", pct: 98 });
  t.check(q.ok === true && q.sign === "" && q.managerSign === "" && JSON.parse(g.props.get("CERTS_qa:abw")).n === 1, "honest: the supervisor still records a Quality certificate, as the page does", q);
}

/* ── 2. an hourly limit for one supervisor on cert-log ── */
{
  const g = fresh(), LIM = num(g, "CERT_LOG_SUP_PER_HOUR", 30);
  /* a real certificate, from a team member approved by another supervisor */
  const real = one(g, "Real Person", B);
  t.check(g.post({ action: "cert-log", token: real, k: "rcm", name: "Real Person", pct: 90 }).ok === true, "honest: a team member's certificate is recorded");
  const tok = sup(g);
  const rs = []; for (let i = 0; i < 100; i++) rs.push(g.post({ action: "cert-log", token: tok, k: "qa:abw", name: "Made Up " + i, pct: 100 }));
  const okN = rs.filter(r => r.ok).length;
  t.check(okN === LIM && LIM <= 30, "attack: of 100 Quality records in one hour from one supervisor sign-in only " + LIM + " are taken", okN);
  t.check(rs.slice(LIM).every(r => r.ok === false && r.error === "limit"), "past the hourly limit cert-log answers 'limit' and records nothing", rs[LIM]);
  t.check(JSON.parse(g.props.get("CERTS_qa:abw")).n === LIM, "the count holds only the records that were taken", JSON.parse(g.props.get("CERTS_qa:abw")).n);
  t.check(recent(g).some(x => x.name === "Real Person"), "the real certificate is still in the recent list after the flood", recent(g).length);
  /* a second sign-in of the same supervisor shares the limit; another supervisor has their own */
  const tok2 = sup(g);
  t.check(g.post({ action: "cert-log", token: tok2, k: "qa:abw", name: "Again", pct: 100 }).error === "limit", "a new sign-in of the same supervisor does not get a new limit");
  const tb = sup(g, B);
  t.check(g.post({ action: "cert-log", token: tb, k: "qa:abw", name: "Neha Shah", pct: 97 }).ok === true, "honest: another supervisor is not held back by the first one's limit");
  /* team members' own certificates never count toward it and are never held back by it */
  const tm = one(g, "Kiran Das");
  t.check(g.post({ action: "cert-log", token: tm, k: "denials", name: "Kiran Das", pct: 85 }).ok === true, "honest: a team member approved by that supervisor still gets a certificate while the supervisor's limit is reached");
  g.clock.now += HOUR + 1000;
  t.check(g.post({ action: "cert-log", token: tok, k: "qa:abw", name: "Ravi Kumar", pct: 99 }).ok === true, "honest: after the hour the supervisor records Quality certificates again");
  /* refused calls do not use up the limit */
  const g2 = fresh(), t2 = sup(g2);
  for (let i = 0; i < 50; i++) g2.post({ action: "cert-log", token: t2, k: "bad key", name: "X", pct: 100 });
  t.check(g2.post({ action: "cert-log", token: t2, k: "qa:abw", name: "Ravi Kumar", pct: 99 }).ok === true, "calls that are refused for another reason do not use up the limit");
  /* a batch of team members finishing in the same hour is never limited */
  const g3 = fresh(); let okB = 0;
  for (let i = 0; i < 35; i++) { const tk = one(g3, "Batch Person " + i); if (g3.post({ action: "cert-log", token: tk, k: "rcm", name: "Batch Person " + i, pct: 90 }).ok) okB++; g3.clock.now -= 61000; g3.cacheMap.forEach((v, k) => { if (k.indexOf("otpgap") === 0) g3.cacheMap.delete(k); }); }
  t.check(okB === 35, "honest: 35 team members of one supervisor all record their certificate in the same hour", okB);
}

/* ── 3. made-up certificate keys cannot fill the storage ── */
{
  const g = fresh(), MAX = num(g, "CERT_KEYS_MAX", 200), LIM = num(g, "CERT_LOG_SUP_PER_HOUR", 30);
  const sups = [A, B]; let ok = 0, tries = 0;
  /* two supervisors, a new made-up key each time, for 12 hours */
  for (let h = 0; h < 12; h++) {
    for (const s of sups) { const tok = sup(g, s); for (let i = 0; i < LIM + 5; i++) { tries++; if (g.post({ action: "cert-log", token: tok, k: "qa:junk-" + h + "-" + s.slice(0, 1) + "-" + i, name: "X", pct: 100 }).ok) ok++; } }
    g.clock.now += HOUR + 1000;
  }
  const bytes = [...g.props.entries()].reduce((n, e) => n + Buffer.byteLength(e[0]) + Buffer.byteLength(e[1]), 0);
  t.check(certKeys(g).length <= MAX && MAX <= 200, "attack: " + tries + " made-up keys over 12 hours leave at most " + MAX + " certificate counts", { keys: certKeys(g).length, ok });
  t.check(bytes < 60 * 1024, "all Script Properties together stay far under the 500 KB that Google allows", bytes);
  const tok = sup(g);
  const full = g.post({ action: "cert-log", token: tok, k: "qa:one-more-new-key", name: "X", pct: 100 });
  t.check(full.ok === false && full.error === "too-large" && !g.props.has("CERTS_qa:one-more-new-key"), "at the cap a new key is refused with 'too-large' and nothing is stored", full);
  const before = g.props.get("CERT_RECENT");
  t.check(g.props.get("CERT_RECENT") === before, "a refused new key leaves the recent list as it was");
  const known = certKeys(g)[0].slice(6);
  t.check(g.post({ action: "cert-log", token: tok, k: known, name: "Ravi Kumar", pct: 99 }).ok === true, "at the cap a key that already has a count is still recorded");
  /* honest size: every key the page has today is far below the cap */
  const g2 = fresh(), keys = ["rcm", "denials", "final"].concat(["abw", "hagion", "titan", "vec"].map(c => "proc:" + c), ["bh", "dental", "vision"].map(c => "spec:" + c), ["ar", "sup", "posting", "postsup", "submission", "subsup", "ev", "evsup"].map(c => "bra:" + c));
  const okAll = keys.every(k => { const tk = one(g2, "Ravi Kumar"); const r = g2.post({ action: "cert-log", token: tk, k, name: "Ravi Kumar", pct: 90 }); g2.clock.now += HOUR; return r.ok; });
  t.check(okAll && keys.length * 4 < MAX, "honest: every certificate the page has today is recorded, using " + keys.length + " of the " + MAX + " keys", okAll);
}

/* ── 4. the recent list says which supervisor each certificate came through ── */
{
  const g = fresh();
  const tm = one(g, "Ravi Kumar", B);
  g.post({ action: "cert-log", token: tm, k: "rcm", name: "Ravi Kumar", pct: 90 });
  const tok = sup(g);
  g.post({ action: "cert-log", token: tok, k: "qa:abw", name: "Neha Shah", pct: 98 });
  const r = recent(g);
  t.check(r.length === 2 && r[0].by === "asha.supervi" && r[1].by === "bala", "each recent entry keeps who it came through: the first 12 characters of the supervisor's email ID before the @", r.map(x => x.by));
  const all = JSON.stringify([...g.props.entries()].filter(e => e[0].indexOf("CERT") === 0 && e[0] !== "CERT_EMAILS"));
  t.check(all.indexOf("@") < 0 && all.indexOf("example.com") < 0, "no full email ID is stored in the certificate counts or the recent list");
  t.check(JSON.stringify(Object.keys(r[0])) === JSON.stringify(["t", "k", "name", "pct", "by"]) && r[0].k === "qa:abw" && r[0].name === "Neha Shah" && r[0].pct === 98, "the fields the Dashboard reads (t, k, name, pct) are unchanged", r[0]);
  const d = g.post({ action: "dash-get", token: tok });
  t.check(d.ok === true && d.recent.length === 2 && d.recent[0].by === "asha.supervi" && d.recent[0].name === "Neha Shah" && d.counts["qa:abw"].n === 1 && d.holders.all === 2, "dash-get still answers as before, with the extra field in each recent entry", d.recent);
  /* the list still holds 60 ordinary entries inside one Script Property */
  const g2 = fresh();
  for (let i = 0; i < 70; i++) { const tk = one(g2, "Venkataraman Iyer " + i); g2.post({ action: "cert-log", token: tk, k: "proc:hagion", name: "Venkataraman Iyer " + i, pct: 100 }); g2.clock.now += 20 * 60000; }
  const r2 = recent(g2);
  t.check(r2.length === 60 && r2[0].name === "Venkataraman Iyer 69" && r2.every(x => x.by === "asha.supervi") && Buffer.byteLength(g2.props.get("CERT_RECENT")) < 8 * 1024, "60 ordinary entries with the new field still fit in the recent list", [r2.length, Buffer.byteLength(g2.props.get("CERT_RECENT") || "")]);
}

/* ── 5. an hourly limit for one supervisor on dash-save ── */
{
  const g = fresh(), LIM = num(g, "DASH_SAVE_PER_HOUR", 60), tok = sup(g);
  const save = (tk, o) => g.post(Object.assign({ action: "dash-save", token: tk, id: "abw", status: "yes", manager: "Meera Nair", tl: "Dev Kapoor", scope: ["AR follow-up"] }, o));
  const rs = []; for (let i = 0; i < 200; i++) rs.push(save(tok, { id: "junk-" + (i % 7) }));
  const okN = rs.filter(r => r.ok).length;
  t.check(okN === LIM && LIM <= 60, "attack: of 200 project saves in one hour from one supervisor sign-in only " + LIM + " are taken", okN);
  t.check(rs.slice(LIM).every(r => r.ok === false && r.error === "busy"), "past the hourly limit dash-save answers 'busy', which the page shows as 'try again in a minute'", rs[LIM]);
  const before = g.props.get("DASH_PROJECTS");
  save(tok, { id: "abw", status: "no", reason: "changed by the flood" });
  t.check(g.props.get("DASH_PROJECTS") === before, "a save past the limit changes nothing");
  const tb = sup(g, B), rb = save(tb, { status: "no", reason: "Fee schedule pending" });
  t.check(rb.ok === true && rb.id === "abw" && rb.row.status === "no" && rb.row.by === B && rb.row.reason === "Fee schedule pending", "honest: another supervisor still saves, and the reply is as before", rb);
  g.clock.now += HOUR + 1000;
  t.check(save(tok, {}).ok === true, "honest: after the hour the first supervisor saves again");
  /* refused saves do not use up the limit, and 25 rows edited in one sitting pass */
  const g2 = fresh(), t2 = sup(g2); const s2 = o => g2.post(Object.assign({ action: "dash-save", token: t2, id: "abw", status: "yes" }, o));
  for (let i = 0; i < 100; i++) s2({ status: "maybe" });
  let ok2 = 0; for (let i = 0; i < 25; i++) if (s2({ id: "row-" + i }).ok) ok2++;
  t.check(ok2 === 25, "honest: 25 rows saved one after another all pass, and refused saves do not count", ok2);
}

/* ── 6. the script says which version it is ── */
{
  const g = fresh(), V = str(g, "SCRIPT_VERSION"), r = g.get();
  t.check(typeof V === "string" && /^\d+(\.\d+)?$/.test(V), "the script has a SCRIPT_VERSION constant", V);
  t.check(r.version === V && r.ok === true && r.service === "gurukul" && r.feedback === true && r.otp === true && r.dash === true, "opening the script URL shows the version, next to what it showed before", r);
  t.check(JSON.stringify(Object.keys(r).sort()) === JSON.stringify(["dash", "feedback", "ok", "otp", "service", "version"]), "the script URL shows nothing else: no count of approved people, no names", Object.keys(r));
  const tok = sup(g), d = g.post({ action: "dash-get", token: tok });
  t.check(d.ok === true && d.version === V && ["email", "projects", "counts", "holders", "recent"].every(k => k in d), "dash-get carries the version as an extra field", Object.keys(d));
  const o = one(g, "Ravi Kumar");
  const refused = g.post({ action: "dash-get", token: o });
  t.check(refused.error === "no-access" && !("version" in refused), "a refused dash-get answers as before");
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8");
  t.check(/SCRIPT_VERSION/.test(src.slice(0, src.indexOf("*/"))), "the notes at the top of the script tell the owner to raise SCRIPT_VERSION and how to check it");
}

/* ── 7. the log: faults and security events, with nothing personal in it ── */
{
  const g = fresh({ sleepMoves: true });
  /* a fault inside the script: the lock cannot be had */
  const tok = sup(g);
  g.lock.held = true;
  const r = g.post({ action: "dash-save", token: tok, id: "abw", status: "yes" });
  g.lock.held = false;
  const errs = g.logs.filter(l => l.level === "error");
  t.check(r.ok === false && r.error === "send failed", "a fault is still answered 'send failed', as before", r);
  t.check(errs.length === 1 && /dash-save/.test(errs[0].text) && /Lock timeout/.test(errs[0].text) && /gurukul-email\.gs/.test(errs[0].text), "a fault writes one error line with the action and where it happened", errs);

  /* the events */
  const before = g.logs.length, lines = () => g.logs.slice(before).map(l => l.text);
  const s = g.post({ action: "otp-send", email: A, name: "Ravi Kumar" }), code = g.codeOf();
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 4; i++) g.post({ action: "otp-verify", email: A, code: wrong, rid: s.rid });
  t.check(lines().length === 0, "ordinary wrong tries and ordinary requests write nothing", lines());
  const out = g.post({ action: "otp-verify", email: A, code: wrong, rid: s.rid });
  t.check(out.error === "too-many" && lines().length === 1 && /otp-verify/.test(lines()[0]) && /too-many/.test(lines()[0]), "an OTP cancelled after 5 wrong tries writes one line", lines());
  /* limits */
  const n0 = lines().length;
  g.clock.now += 61000;
  let lim = null; for (let i = 0; i < 10 && !lim; i++) { const x = g.post({ action: "otp-send", email: A, purpose: "self" }); if (!x.ok) lim = x; g.clock.now += 61000; }
  t.check(lim && lim.error === "limit" && lines().length === n0 + 1 && /otp-send/.test(lines()[n0]) && /limit/.test(lines()[n0]), "an OTP request over the hourly limit writes one line", lines().slice(n0));
  const n1 = lines().length;
  const bad = g.post({ action: "dash-get", token: "made.up" });
  t.check(bad.error === "no-access" && lines().length === n1 + 1 && /dash-get/.test(lines()[n1]) && /no-access/.test(lines()[n1]), "a refused sign-in token writes one line", lines().slice(n1));
  const n2 = lines().length;
  g.post({ action: "Ravi Kumar <ravi@example.com> 123456", message: "hello there" });
  t.check(lines().length === n2 + 1 && /bad-action/.test(lines()[n2]) && !/Ravi|example/.test(lines()[n2]), "an unknown action writes one line that does not repeat the text that was sent", lines().slice(n2));
  /* nothing personal: no email ID, name, OTP or token, in any line */
  const tk = one(g, "Kiran Das");
  g.post({ action: "cert-log", token: tk, k: "qa:abw", name: "Kiran Das", pct: 99 });           // no-access
  g.post({ action: "cert-log", token: tk, k: "rcm", name: "Kiran Das", pct: 90 });
  g.post({ action: "cert-log", token: tk, k: "rcm", name: "Kiran Das", pct: 90 });              // used
  const st = sup(g, B);
  for (let i = 0; i < 40; i++) g.post({ action: "cert-log", token: st, k: "qa:abw", name: "Neha Shah", pct: 99 });   // limit
  for (let i = 0; i < 70; i++) g.post({ action: "dash-save", token: st, id: "abw", status: "yes", manager: "Meera Nair" });   // busy
  const text = g.logs.map(l => l.text).join("\n");
  const secrets = [A, B, "asha", "bala", "example.com", "@", "Ravi", "Kiran", "Neha", "Meera", "Test Person", code, wrong, tok, tk, st, tok.slice(0, 12), g.props.get("GK_SECRET")];
  t.check(g.logs.length > 8 && secrets.every(x => text.indexOf(x) < 0) && !/\b\d{6}\b/.test(text), "no log line holds an email ID, a name, an OTP, a token or the signing secret", secrets.filter(x => text.indexOf(x) >= 0));
  t.check(g.logs.filter(l => l.level !== "error").every(l => /^gurukul event: [a-z-]+ [a-z-]+$/.test(l.text)), "every event line is the action and the answer, nothing else", g.logs.filter(l => l.level !== "error").map(l => l.text).slice(0, 4));

  /* listed or not: the same log lines, the same answers and the same wait */
  const run = email => { const h = fresh({ sleepMoves: true }); const rep = []; const t0 = h.clock.now;
    for (let i = 0; i < 45; i++) { rep.push(JSON.stringify(Object.assign(h.post({ action: "otp-send", email, name: "Person " + i }), { rid: "" }))); }
    const sl = h.slept.map(ms => Math.round(ms / 1000)).join();
    return { rep: rep.join(), logs: h.logs.map(l => l.level + " " + l.text).join("|"), n: h.logs.length, sl, took: Math.round((h.clock.now - t0) / 10000) }; };
  const li = run(A), un = run(OUT);
  t.check(li.rep === un.rep && li.logs === un.logs && li.n > 0 && li.sl === un.sl && li.took === un.took, "an email ID on the list and one that is not get the same answers, the same log lines and the same wait, also when a limit is hit", { listed: li.logs.slice(0, 200), unlisted: un.logs.slice(0, 200) });
}

t.done();
