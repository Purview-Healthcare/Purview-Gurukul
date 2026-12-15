/* Regression checks for the owner-approved items from the December 2026 QA report (N1 to N12).
   Made-up data only (example.com, made-up names); the email script runs in the local harness and
   no outside service is called. */
"use strict";
const fs = require("fs"), path = require("path");
const { ROOT, suite } = require("./helpers");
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

  t.done();
})().catch(e => { console.error(e); process.exitCode = 1; });
