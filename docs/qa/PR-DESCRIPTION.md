## Full test-and-fix round (November 2026)

Do not merge before reading `docs/qa/REPORT.md`. Nothing here is deployed.

### What this adds

- **A test suite** in `tests/` (33 plain Node files, run with `node tests/run.js`). Chromium is driven by Playwright; the Google Apps Script is always answered by a local stand-in; only made-up data is used.
- **Fixes** for the bugs the tests found (70 in all): 19 from the first round, 40 from the second round, and 11 found when reviewers tried to break the fixes.
- **QA notes** in `docs/qa/`: the test plan, the testers' findings, and the report with the NEEDS OWNER list and suggestions.

### Result

`==== 33 files, 1870 checks passed, 0 failed ====` (full run on the final code).

Plus 81 "info" lines: checks that measure an owner decision or something judged not a bug. They print what they measure and do not count as pass or fail.

### The most important fixes

- A Medicare Part B practice question marked a wrong amount as correct in about 1 draw in 8, with negative dollars in the explanation (`scenarios.js`).
- Ask: numbers with a word ("18 identifiers") were read as denial codes; general questions were answered from a client playbook; "what is ..." questions lost their first letters; hyphen and space spellings of a code gave different answers.
- Certification: a QA average of exactly 95.0% was refused; a failed save lost a QA claim silently; removing a claim in a second tab could remove a different claim; "Lock now" left the half-done paper for the next person.
- Dashboard: certificate holders were counted several times; any script error said "the script needs its new version"; the edit form lost typing on a stray mouse release.
- Email script (`tools/gurukul-email.gs`): certificate logging could stop for good once a list grew too large; rate limits blocked steady normal use.
- Offline: an error page could be saved as the app; the install file was not linked.

The full list, one line each with what it could cause and how serious, is in `docs/qa/REPORT.md`.

### Needs the owner

1. **The email script must be redeployed** for its fixes to take effect: paste `tools/gurukul-email.gs` into Apps Script, then Deploy, Manage deployments, Edit, New version.
2. Decisions listed in `docs/qa/REPORT.md` section 3 (25 items, each with a recommended answer). The first ones: certificate dates in India time, the Behavioral health denial turnaround (now 24 to 48 hours everywhere), and locking a Certification page left open past 12 hours.

### What was not changed

- No new features, rules or design changes. Ideas are listed as suggestions in the report.
- `sw.js` VER is `v67` for this release.
- No live database, sheet, mailbox or script was touched.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01NGRGkykFxRbGBS3RenbkXt
