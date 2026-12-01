# Session handoff: Purview Gurukul test-and-fix round

Written on 30 November 2026 for the next session. Read this, check it against the real files, then continue from "Next step". If this note and the files disagree, trust the files.

## 1. The goal

Find and fix everything that makes the app wrong, broken, slow or confusing; prove it with automatic tests; save the work on a new branch; open a pull request. Do not merge, do not push to main, do not deploy.

## 2. Current state

- All work is committed on the branch `claude/qa-full-test-round` (based on main at v66).
- Final full run: `==== 33 files, 1870 checks passed, 0 failed ====`, plus 81 "info" lines (owner decisions and things judged not bugs).
- 70 bugs are fixed: 19 in round 1, 40 in round 2, 11 found when reviewers tried to break the fixes.
- The branch is on GitHub and the pull request is open: https://github.com/Purview-Healthcare/Purview-Gurukul/pull/64 (opened 1 December 2026). It is not merged and not deployed.
- The app on the live site is unchanged (v66). `sw.js` VER on this branch is `v67`.

## 3. Active files

| File | What it is |
|---|---|
| `docs/qa/REPORT.md` | The full report: what was tested, every bug fixed, NEEDS OWNER (25 items), suggestions |
| `docs/qa/TEST-PLAN.md` | The app's roles, workflows, numbers, and the test plan |
| `docs/qa/findings-*.md` | The testers' raw notes |
| `tests/` | 33 test files. Run all with `node tests/run.js` (about 17 minutes); run some with `node tests/run.js ask cert` |
| `index.html` | The app engine (most fixes are here) |
| `scenarios.js`, `basics.js`, `spec-bh.js`, `sops-abw.js` | Content fixes |
| `sw.js` | Offline copy fixes |
| `tools/gurukul-email.gs` | Email script fixes (need the owner to publish a new version) |

## 4. Changes made

See `docs/qa/REPORT.md` section 2 for the full list, one line each. In short:

- Ask: numbers with a word are no longer read as denial codes; general questions are no longer answered from a client playbook; "what is" questions keep their first letters; hyphen and space spellings give the same answer; a denial asked by its full name opens that denial.
- Quiz: the Medicare Part B practice question no longer marks a wrong amount correct; no filler options; texts state the real number of questions.
- Certification: QA average of exactly 95.0% passes; failed saves give a message; removing a claim removes the right claim; "Lock now" clears the paper, typed claim and email ID.
- Dashboard and feedback: correct error messages; the edit form and feedback window work by keyboard; screenshot limit and names are correct.
- Email script: fair rate limits, distinct certificate holders, certificate logging that cannot get stuck.
- Offline: error pages are never saved as the app; the install file is linked.

## 5. What failed and why

- **Upload to GitHub failed with "403 Forbidden" from 28 November to 1 December.** Cause: Claude was connected to a second GitHub account that could only read this repository (`permissions.push` was false); the repository belongs to another account of the owner. Wrong assumptions that were ruled out: it was not the network, not the spelling of the repository address, and not a stale session. Fixed when the connected account got write access. If uploads fail again, check `permissions.push` first.
- **Starting a helper session to test access** was refused by the safety rules. Do not try to go around that.
- **A "what does X mean" rule** added during review sent 28 named denials to a general lesson. It was corrected and a check was added (`tests/review2.test.js`). Lesson: every Ask change must be compared on a large list of questions before and after.
- **Test subagents cannot write `.md` files**; the main session saves their notes.
- **Long test runs** must be split so each command stays under 10 minutes, or run in the background.

## 6. Next step

1. Wait for the owner to review pull request 64. Do not merge and do not deploy unless the owner says so.
2. After it is merged, remind the owner to publish a new version of the email script (Deploy, Manage deployments, Edit, New version), or the script fixes do not take effect.
3. Ask the owner for answers to the NEEDS OWNER list in `docs/qa/REPORT.md` section 3.
4. Any new change to Ask must be compared on a large list of questions before and after (see section 5).

## Standing rules from the owner

- Reply in very simple English. No em dashes. No technical words where a plain one will do.
- Start each reply to the owner with a short reminder: 1. UPDATES MADE, 2. NEEDED FROM YOU (most important first, with a recommended answer), 3. WHAT IS NEXT.
- Never publish personal contact details, patient, claim or account numbers, staff names, phone numbers, screenshots from client documents, internal links, addresses, tax IDs or NPIs.
- The approved certification email list stays out of the repository (it lives only in the script's private settings).
- Tests use made-up data only and never touch live systems; outside services are always replaced by local stand-ins.
- No secrets in code or chat. No model names in commits or pull requests.
- New features, new rules and design changes are not built without the owner's yes; list them as suggestions.
