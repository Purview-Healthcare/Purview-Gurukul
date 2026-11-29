# Purview Gurukul: test-and-fix report (November 2026)

This report is written in simple English. The plan is in `TEST-PLAN.md`. The testers' raw notes are in the `findings-*.md` files next to this one.

Nothing here was merged, deployed or sent to any outside system. Every test uses made-up data, and Google (the email script) is always replaced by a local stand-in.

## 1. What was tested

| Round | What | Test files | Checks | Result before fixes | Result after fixes |
|---|---|---|---|---|---|
| 1 | Every main workflow, edge cases, access, numbers, dates, uploads and emails, every screen, errors and recovery, speed, security, content | 14 | 843 | 808 passed, 39 failed | 843 passed, 0 failed |
| 2 | Six reviews of the round 1 fixes, then twelve hunts in less-covered areas (quiz generators, Ask routing, content accuracy, two tabs at once, the Dashboard edit form, screenshots, the live assessment flow, script access rules, playbook meaning) | 32 | 1,863 | 1,731 passed, 132 failed | all passing: see the last row |
| Review of the fixes | Reviewers tried to break the round 2 fixes; two skeptics checked each finding | 33 | 1,870 | not applicable | 1,870 passed, 0 failed |

How a suspected bug was judged: each one was checked against the app's own rules (README and the test plan). In round 2 every suspected bug went to two separate skeptics who had to reproduce it, with a third as tie-breaker. Only confirmed bugs were fixed. Checks that turned out to be owner decisions or not bugs are kept as "info" lines: they still print what they measure, but they do not count as pass or fail (81 of them in the final run).

Areas covered: Ask, RCM Basics, All Denials, the four playbooks, the three specialty tracks, the Quiz tab, Certification (OTP lock, assessments, certificates, the QA record), the Dashboard and its edit form, feedback and screenshots, the email script (run in a local copy with stand-in Google services), offline use and install, phone and desktop screens, keyboard use, speed, and basic security.

## 2. Bugs found and fixed

Seriousness: High = teaches or shows something wrong to many people. Medium = wrong result or lost work in a normal situation. Low = rare, cosmetic, or only with unusual input.

### Round 1 (19 fixed)

| # | Bug | What it could cause | Serious? |
|---|---|---|---|
| 1 | The running score of a Theory quiz was written into another quiz on the page | A learner sees "0 / 0" on the quiz they are doing | Medium |
| 2 | A very long question in Ask crashed the search | No answer and an error for a long pasted question | Low |
| 3 | Search highlighting broke text that contains "&" or quotes | Odd characters such as "&amp" on screen | Low |
| 4 | A damaged saved certificate record stopped the whole page working | Quiz, Dashboard and feedback dead until site data is cleared | Medium |
| 5 | With browser storage blocked, a correct OTP said "open" but the page stayed locked | An approved person cannot get in | Medium |
| 6 | With storage full, progress ticks vanished silently and "certificate issued" was announced although nothing was saved | Lost progress and a certificate that does not exist afterwards | Medium |
| 7 | The offline copy could save an error page as the app | The app opens as an error page when offline | Low to medium |
| 8 | The install file was not linked from the page | The app could not be installed although the README says it can | Medium |
| 9 | Saved score numbers were printed on the certificate without cleaning | Odd text on a printed certificate (own device only) | Low |
| 10 | Odd data from the script could break the Dashboard or reach the page uncleaned | A blank Dashboard for everyone until the data is fixed | Low |
| 11 | Feedback sent from the Dashboard said "Where: App" | The maintainers do not know which screen the feedback is about | Low |
| 12 | The Ask box had no label and the page had no main or navigation landmarks | Harder to use with a screen reader | Low |
| 13 | The default "Date audited" used the UTC date | Between midnight and 5:30 am India time the form showed yesterday | Low to medium |
| 14 | The QA message could say "Overall 95.0%, below 95%" | A confusing message that looks wrong | Low |
| 15 | The same QA claim reference could be added twice | The same claim counted twice toward the 5 claims and the average | Low to medium |
| 16 | The feedback and OTP limits reset their timer on every request | Steady normal use gets blocked for no reason | Low to medium |
| 17 | The Dashboard save accepted an invalid status, and gave "check your connection" when the data was too big | Wrong status saved; a misleading error | Low |
| 18 | "Certificate holders" counted one person several times | The Dashboard over-states how many people are certified | Medium |
| 19 | A long feedback message was cut at 4,000 characters without warning | The end of a message is lost | Low |

### Round 2 (40 fixed)

| ID | Bug | What it could cause | Serious? |
|---|---|---|---|
| R1-1 | A Medicare Part B practice question marked a wrong amount as correct when the allowed amount was below the deductible left, and showed negative dollars | Learners are marked wrong for the right answer and taught wrong arithmetic (about 1 draw in 8) | High |
| R1-24 | Short questions with a number and a word ("18 identifiers", "13 steps") were read as denial codes | Ask opens an unrelated denial | High |
| R1-25 | General questions (UB-04, patient responsibility, practice management system) were answered from one client's playbook or a specialty topic | A fresher reads a client-specific rule as the general rule | High |
| R1-2 | Some scenario questions showed a filler option "(variant)" that repeated the right answer | A question with two "right" options | Medium |
| R1-7 | Saved QA scores outside 0 to 100 (or not numbers) were accepted | A damaged record could show QA as cleared | Medium |
| R1-9 | When a save failed, a QA claim or a test result was lost with no message | Lost work without knowing | Medium |
| R1-12 | A QA average of exactly 95.0% could be judged "below 95%" | A person who meets the standard is refused the certificate | Medium |
| R1-22 | The denial library said a rejected claim is proof of timely filing; the lessons say it is not | Staff appeal with the wrong proof | Medium |
| R1-26 | Adding the word "denial" to a question opened a general lesson instead of the matching denial | The useful denial card is not shown | Medium |
| R1-27 | The same code or phrase gave different answers with a hyphen or a space (CO-16, MA 04, pre-auth, timely-filing) | Wrong or no answer depending on how it is typed | Medium |
| R1-28 | "What is ..." questions lost their first letters when the term began with a, i, we, the and similar | "Nothing here matches" or a wrong denial for terms the course teaches | Medium |
| R1-33 | Any script error on the Dashboard said "the script needs its new version" | The admin is sent to redeploy a script that is fine | Medium |
| R2-1 | Pressing Enter twice sent two OTP calls | A false "wait a minute" error, or one wrong code using two of the five tries | Medium |
| R2-2 | Removing a QA claim in a second tab could remove a different claim | The wrong claim is deleted | Medium |
| R2-6 | Selecting text in the Dashboard edit form and letting go outside closed the form | Typed changes are lost | Medium |
| R2-7 | Tab could leave the Dashboard edit form | Keyboard users end up behind the form | Medium |
| R2-11 | Quick drops or pastes could attach more than 3 screenshots, and the page said more were sent than really were | The sender believes screenshots arrived that did not | Medium |
| R3-3 | Logging certificates stopped for good once the recent list grew past the size limit, and failed tries still added to the count | The Dashboard stops counting new certificates and over-counts | Medium |
| R1-3 | The Timely filing quiz promised 10 questions and "these 1 denials" but gave 5 | Confusing text | Low |
| R1-4 | "A new set every time" was promised where a module has only as many questions as the round | Confusing text | Low |
| R1-5 | The Scenario button said "10-question round" where only 4 exist | Confusing text | Low |
| R1-6 | The Dashboard sat outside the page's main landmark | Harder to reach with a screen reader | Low |
| R1-11 | OTP access was lost if storage took the write but could not read it back | An approved person is locked out | Low |
| R1-20 | The offline copy could save an error answer for the fonts | Wrong fonts offline | Low |
| R1-23 | An example diagnosis code (S35.2) was not a complete code | Teaches an incomplete code | Low |
| R1-30 | Enter or Space on a read tick opened the topic instead of ticking it | Keyboard users cannot mark topics read | Low |
| R1-31 | A long claim reference pushed the QA record wider than a phone screen | Sideways scrolling on a phone | Low |
| R1-35 | A very long feedback email ID was cut, and the cut one was used for replies | A reply goes to a wrong address | Low |
| R2-4 | "Mark as read" in an out-of-date tab un-marked the topic | Progress goes backwards | Low |
| R2-5 | Text typed while feedback was being sent was erased when the send finished | Lost typing | Low |
| R2-8 | Focus was not returned to the Edit button when the form closed | Keyboard users lose their place | Low |
| R2-9 | Escape did nothing after clicking a blank spot in the edit form | The form seems stuck | Low |
| R2-12 | Two screenshots could get the same name | One attachment may replace the other in mail | Low |
| R2-13 | Feedback said "could not be reached" when the service had answered with an error | Misleading message | Low |
| R2-14 | The feedback "Where" line named an older Ask answer | Maintainers look at the wrong topic | Low |
| R2-15 | The feedback "Where" line kept naming a topic after it was closed | Maintainers look at the wrong topic | Low |
| R3-1 | "Lock now" in the middle of a test left the half-done paper for the next person | The next person on a shared computer inherits someone's test | Low |
| R3-5 | One unusual line-break character was not removed from email subject lines | Untidy subject line (no security effect found) | Low |
| R3-8 | Behavioral health denial turnaround was written two ways (24 to 48 hours, and 2 business days) | Staff follow different deadlines. Now 24 to 48 hours everywhere; see NEEDS OWNER | Low |
| R3-9 | The ABW rules text said a timely-filing adjustment is allowed "everywhere" although the Upstate answer is blank | Staff adjust at Upstate without asking | Low |

### Found by the reviewers of the fixes, and fixed (11 fixed)

| Bug | What it could cause | Serious? |
|---|---|---|
| After the hyphen fix, "pre-certification" opened a lab denial | Wrong answer for a common term | Medium |
| "re-" words ("re-credentialing", "re-authorization") found nothing | No answer | Medium |
| Logging certificates still failed once one certificate had about 287 holders | The Dashboard stops counting | Medium |
| "What does ... mean" questions opened a denial instead of the lesson | Wrong answer | Low |
| The feedback window had the same Tab and focus gaps as the edit form | Keyboard users end up behind the window | Low |
| A late Save reply closed a different edit form that was opened meanwhile | Lost typing | Low |
| "Lock now" left a half-typed QA claim for the next person | The next person sees someone's typing | Low |
| Two screenshots with the same file name got the same attachment name | One attachment may replace the other | Low |
| The new "what does ... mean" rule sent 28 named denials ("what does Duplicate claim mean") to a general lesson | Wrong answer for a denial asked by its full name | Medium |
| A Dashboard save that failed after its form was closed gave no message | The person believes a change was saved when it was not | Low |
| "Lock now" left the previous person's email ID in the sign-in box | The next person on a shared computer sees someone's email ID | Low |

The fixes were reviewed twice. The first review confirmed 8 problems, the second confirmed 2 and raised the "what does" one; all 11 are fixed. For Ask, the top answer to 17,367 questions was compared before and after: the last correction changed exactly the 28 named-denial questions back and nothing else.

## 3. NEEDS OWNER

These need a decision or an action from the owner. Nothing was changed for them unless the line says so. Most important first.

| # | Item | Recommended answer |
|---|---|---|
| 1 | **Deploy the email script.** Several fixes are in `tools/gurukul-email.gs` (fair rate limits, certificate holders count, certificate logging that cannot get stuck, long email IDs, bad status). They only work after the owner pastes the file into Apps Script and uses Deploy, Manage deployments, Edit, New version. | Do this after the pull request is merged. |
| 2 | **Certificate dates follow the device clock and time zone.** The same moment prints 1 December in India and 30 November in New York. | Fix all certificate dates to India time. |
| 3 | **Behavioral health denial turnaround.** The content said both "24 to 48 hours" and "2 business days". It now says 24 to 48 hours everywhere (the stricter one, and what the quiz already taught). | Confirm 24 to 48 hours, or say which is right. |
| 4 | **A Certification page left open for more than 12 hours stays unlocked.** A test can still be taken and a certificate printed. | Lock the page by a timer at 12 hours. |
| 5 | **The Certification lock is on the page only.** Someone who edits their own browser storage can open it. The questions are public in the code anyway; the Dashboard is protected by the script. | Accept for an internal tool. |
| 6 | **Certificate counts trust the browser.** Any approved person could add counts, and a second, higher pass counts as a new certificate. | Accept for an internal tool, but count each person once per certificate. |
| 7 | **Who may edit Dashboard rows?** Today every approved person can. | Managers only. |
| 8 | **Two people editing the same Dashboard row.** The second save silently replaces the first person's change. | Warn when the row changed since the form was opened. |
| 9 | **Feedback recipients' email IDs are written in public files** (the script and the page). | Move them to Script Properties, like the approved list. |
| 10 | **The Dashboard accepts any row id.** | Accept only the real project and track ids. |
| 11 | **After a "wait" answer there is no box to type the OTP that was already emailed.** | Show the code box on a "wait" answer. |
| 12 | **When the server has an error while the learner is online, the error page replaces the saved good copy.** | Show the saved copy when the server answers with an error. |
| 13 | **Rate limit counts can lose a count when two requests overlap** (feedback and OTP). | Add a script lock around the counters. |
| 14 | **The Dashboard logs the QA average rounded (98) while the certificate shows it cut (97.9).** | Log the same cut value. |
| 15 | **Tiles and the per-project table can disagree when a removed client still has counts.** | Add an "Other" row for removed clients. |
| 16 | **A wrong script link (an HTML page as the answer) is shown on the Dashboard as a connection problem.** | Say "the script link or its access setting is wrong". |
| 17 | **VEC COB topic** is listed under both "What changed" entries, but its source line cites only the April 2026 AR SOP. | Confirm and add the second source. |
| 18 | **ABW Upstate patient balances.** One place says after three attempts the account "may go to collections"; the October 2026 rule says it goes to the client through the CAR. | Confirm which rule governs Upstate. |
| 19 | **Hagion note that the Superior contract ends in November 2026** is still written as a future event. | Confirm what happened and update the note. |
| 20 | **Pass mark on rounded score.** A score is rounded to a whole percent before the 80% rule. Today's papers (20 or 40 questions) cannot hit a rounding edge. | Keep, and write the rule down. |
| 21 | **Unknown email IDs get a different OTP reply than approved ones**, and the count of approved people is public. | Accept for an internal tool. |
| 22 | **Very large numbers of holders.** Past about 250 holders of one certificate, the oldest holders' marks are dropped so logging never gets stuck (when many share one day, which of them is dropped is arbitrary). The certificates-issued count stays exact; the "holders" figure can then read a little low. | Accept for now. |
| 23 | **Certificate "Date" line is the print date**; the body shows the date the test was cleared. | Keep as is (this is what was asked on 25 November). |
| 24 | **A denial asked by its exact name with "what is"** ("what is Duplicate claim", or "Pre-existing condition" on its own) opens a general lesson that shares a word with it. This is old behaviour; "what does Duplicate claim mean" opens the denial. | Make a denial asked by its full name open that denial in every form. |
| 25 | **GitHub upload.** GitHub refused uploads from the test session. | Reconnect GitHub with write access so the pull request can be opened. |

## 4. Suggestions (not built)

Most valuable first. These would change how the app behaves, so they are listed and not built.

1. Certificate verification: a short code on each certificate that the script can look up.
2. Fix certificate dates, the QA default date and "Updated" badges to India time with one date function.
3. Re-lock Certification by a timer at 12 hours, and drop saved access when the script refuses an expired token.
4. Tell the person when a certificate could not be counted on the Dashboard, and retry once.
5. A Content-Security-Policy tag, and host the two fonts locally (privacy and offline use).
6. Keep the fonts cache across releases, and serve the saved copy when the server has an error.
7. Give every wrong option its own why-not sentence (42 questions share one), and add why-not lines to scenario questions in certificate papers.
8. Self-contained wording for questions used in mixed rounds ("Original Medicare covers:" appears in two tracks with different answers).
9. When a code belongs to two denials (22 and 96), show both with a "which one" hint. Label modifiers 76 and 77 in the Duplicate claim codes list.
10. Show holders in the Dashboard summary and print; print the date without the editor's email ID.
11. Treat QA claim references that differ only by spaces or hyphens as the same claim.
12. Warning messages in a different style from success messages, shown longer.
13. Say so when only the first 500 characters of a long question are used; show a counter for the 4,000 character feedback limit; keep the "Open in email" link short enough for Outlook.
14. Tell the sender when the script dropped a screenshot (too large, wrong type, or a fourth file).
15. Browser Back and links to a tab.
16. Do not show "Updated" or "New" for updates dated in the future.
17. Narrow two Ask rules: "implants" (dental only when dental is meant) and "Title 19" (general Medicaid questions).
18. Read approved lists pasted from Outlook ("Name <address>"), or warn that nobody was approved.
19. Refresh the default QA date after midnight; cap the Ask answer list or add "Clear answers"; a "forget my name" link for shared computers.
20. Dashboard small fixes: clearing the scope shows the default scope again; a missing date prints "Invalid Date"; a very long name with no spaces makes the recent list scroll sideways on a phone.
21. Replace non-official source links (three found) or change the line that says all sources are official.
22. A larger "Lock now" tap target on phones; a skip link and tab roles for screen readers.

## 5. How to run the tests

`node tests/run.js` runs every file (about 20 minutes). `node tests/run.js ask cert` runs only files whose names contain those words. Each line is `pass`, `FAIL` or `info`. The last line gives the totals.
