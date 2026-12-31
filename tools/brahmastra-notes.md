# Brahmastra files: notes for the maintainer

These notes were the top comments of the Brahmastra files. They live here so the files a learner downloads stay small
(tests/speed.test.js has a limit). Each file keeps a short top comment. How to update: the top comment of brahmastra.js.

## How to update

("This file" is brahmastra.js, where these steps used to be.)

1. Every Brahmastra fact and every Brahmastra question lives in this file, or in brahmastra-sup.js (the lessons and questions of
   AR supervisors, account leaders and AR backups), brahmastra-posting.js (Posting users),
   brahmastra-postsup.js (Posting supervisors and team leads), brahmastra-submission.js (Submission users) and
   brahmastra-subsup.js (Submission supervisors and team leads), brahmastra-ev.js (EV verifiers) and brahmastra-evsup.js (EV supervisors and team leads). Longer notes: tools/brahmastra-notes.md. index.html only draws it. Do not copy facts into index.html.
2. Change BRAHMASTRA_VERSION: the new server and page versions and the date you read the docs and made the
   update (the label also names the date of the docs). The module page shows it.
3. Add one line at the TOP of BRAHMASTRA_UPDATES: date (YYYY-MM-DD), title, a short summary and
   the ids of the lessons you changed. Put the same date in the "upd" of each changed lesson.
4. Change the lesson text, then the questions that test it. Every question names its lesson in
   "l" and its module in "t", and has 1 right answer, 3 wrong answers and a why-not for each.
   Every AR, supervisor and posting question also names the skill it tests in "comp" (an id of BRAHMASTRA_COMPETENCIES). A new screen or rule
   in Brahmastra: add or change its skill there (with the lessons that teach it), then at least 1 question (2 for a
   must-know skill, critical:true).
5. A track marked soon:true ("Coming soon") has lessons but no questions and no certificate.
   To open it: write at least 5 questions per module, then remove soon:true. Then add its id to
   CERT_KEY_RE in tools/gurukul-email.gs (bra:(?:ar|sup|posting|postsup|submission|subsup|ev|evsup) today) and redeploy the script, or its
   certificates are not counted or emailed. Redeploy the script FIRST, before the sw.js VER bump or the release that
   makes the track live: a pass under a key the live script does not know uses the trainee's one approval, but is
   not counted on the Dashboard and its email is refused.
6. Rules for this file (the repo is public): very simple English, no em dashes, no staff
   names, no email addresses, no web addresses or server names, no client contacts, no PHI.
7. Run: node tests/run.js brahmastra content. Then bump VER in sw.js for the release.
8. Claim scenarios (the section at the end of this file) are made from the SAAG matrix in
   brahmastra-saag.js. When Brahmastra changes lib/saag.js, copy it there (its top comment says how),
   then check the stories, the outcomes (OUT) and the next-step cases (NEXT) still match.

## brahmastra-ev.js

Purview Gurukul: Brahmastra, the "EV verifiers" track (id ev, certificate key bra:ev).
It lives in its own file only because brahmastra.js and the other track files are big (tests/speed.test.js has a limit a file).
It loads right after brahmastra-subsup.js and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before any Coming soon track) and BRAHMASTRA_QUIZ.
Who: the verifiers of the dental Eligibility Verification (EV) team, and anyone whose Shastra department is EV and who is on no
AR, Posting, Submission, Subcheck or Rejection department. The EV team lead's own work is not in this track.
6 of the 30 questions of the test are EV scenarios made fresh each time (made at the end of brahmastra-evsup.js);
the other 24 come from its own bank.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up dates, patients, claim numbers and employee IDs only. Say "the cloud folder", never the
product name of the cloud storage.

## brahmastra-evsup.js

Purview Gurukul: Brahmastra, the "EV supervisors and team leads" track (id evsup, certificate key bra:evsup).
It lives in its own file only because the other Brahmastra files are big (tests/speed.test.js has a limit a file).
It loads right after brahmastra-ev.js and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before any Coming soon track) and BRAHMASTRA_QUIZ.
Who: the EV supervisor of a client (Supervisor (accountable) on the client card, and the backups Supervisor 2 and 3),
EV team leads and SMEs, a team lead over AR and EV, and the managers Consulted on an EV client. The verifier's own day is
the track "ev" in brahmastra-ev.js (take EV user first).
Every fact was checked against Brahmastra 2.306.0 (page 2.353.0) on 31 December 2026: docs/rules/01, 02, 03, 04, 05, 06, 07 and 11,
app/app.jsx (navFor, evTab, evOnlyUi, EvView, EvWhen, EvNeeds, EvSyncLine, EvProd, EvBreakdown, EvQa, DentalEvBoard, EvRows,
EvMiss, EvPending, EvFiles, FilesView, EvClaimChecks, EvDoneModal, ClientDaySummary, useScopePick, StackAssocRow,
StackPersonModal, msForget) and worker.js (evLeads, evCanEdit, evMine, EV_ALLOWED, EV_LEAD_ALLOWED, evClaimSql, tatDepts,
EV_ISSUE, evEmpKey, evFolderCron, evFoldersDue, evSpan, evByAppt, evPresent, evDowDays, stackLive, dentalev.setTarget,
dentalev.summary, dentalev.board, dentalev.sync, export.log, the refusal for someone only on EV). New in this update:
MyPerformance, FbStack, NewClientNeeded, ReportColumns and AuditorTable (page), stack.mineLive, people.fbStack, newClientTeam,
columns.save, auditorPicks, odMine and odPlace (server).
6 of the 30 questions of the test are EV scenarios made fresh each time (made at the end of brahmastra-evsup.js);
the other 24 come from its own bank.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up dates, numbers, claim numbers and employee IDs only. Say "the cloud folder", never the
product name of the cloud storage.

### EV scenarios (made fresh, for the two EV certificates) 

An appointment row, a day's rows, a claim sent to EV or a verifier's month, with made-up dates, counts, claim numbers and
EMP IDs (no patient names). The verifier says what goes in the row, what counts, how a data issue is fixed and where a claim
goes back. The EV lead plans the 5% sample, reads QA not done and the stack's Quality, works out Expected (the days worked), reads Heads up,
the day summary and the TAT of a claim sent to EV, and gets rows fixed at source.
BRAHMASTRA_SCEN.make("ev" or "evsup", n) gives them; share: 6 of every 30. Every fact here is in the lessons they link to
(bra-ev-sheet, -count, -claims, -issues; bra-evs-count, -issues, -claims, -quality, -floor, -people, -emails).

## brahmastra-posting.js

Purview Gurukul: Brahmastra, the "Posting users" track (id posting, certificate key bra:posting).
It lives in its own file only because brahmastra.js is near the 600 KB limit a single file may have (tests/speed.test.js).
It loads right after brahmastra-sup.js (which loads right after brahmastra.js) and before brahmastra-postsup.js, and adds to the same lists: BRAHMASTRA_STEPS,
BRAHMASTRA_STEP_CAN, BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before the Coming soon tracks) and BRAHMASTRA_QUIZ.
The Posting EOB scenarios of this certificate are made in brahmastra-postsup.js (its end), with the posting lead's.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up amounts and dates only.

## brahmastra-postsup.js

Purview Gurukul: Brahmastra, the "Posting supervisors and team leads" track (id postsup, certificate key bra:postsup).
It lives in its own file only because brahmastra.js is near the 600 KB limit a single file may have (tests/speed.test.js).
It loads right after brahmastra-posting.js (which loads right after brahmastra.js) and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before the Coming soon tracks) and BRAHMASTRA_QUIZ.
At its end it also holds the Posting EOB scenarios of both Posting certificates (posting and postsup), made fresh
for each test through BRAHMASTRA_SCEN.make, 6 of every 30 questions.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up amounts and dates only.

### Posting claim scenarios (made fresh, for the Posting certificates) 

An EOB with made-up amounts: allowed, paid, patient responsibility (deductible, co-insurance or co-pay) and the
adjustment. The poster says what they pick and what happens next: Completed (closed as Payment posted), a balance
left, a credit, a refusal, supervisor review, the ledger Next step (Posted - closed, Posted - balance left, Denial,
Credit / overpayment) and the More choices. The posting lead checks a posting, clears an amounts review and decides
Supervisor review rows. BRAHMASTRA_SCEN.make("posting" or "postsup", n) gives them; share: 6 of every 30.
Every fact here is in the lessons they link to (bra-post-complete, -choices, -ledger; bra-ps-handoffs, -ledger, -review).

## brahmastra-submission.js

Purview Gurukul: Brahmastra, the "Submission users" track (id submission, certificate key bra:submission).
It lives in its own file only because brahmastra.js is near the 600 KB limit a single file may have (tests/speed.test.js).
It loads right after brahmastra-postsup.js and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before the Coming soon tracks) and BRAHMASTRA_QUIZ.
Who: Submission people, Rejections people, and Submission backups 1 and 2 (the recheck was removed on 31 December 2026).
The Submission team lead's own work is the track "subsup" in brahmastra-subsup.js, which loads right after this file.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up amounts, dates and claim numbers only.

## brahmastra-subsup.js

Purview Gurukul: Brahmastra, the "Submission supervisors and team leads" track (id subsup, certificate key bra:subsup).
It lives in its own file only because brahmastra.js is near the 600 KB limit a single file may have (tests/speed.test.js).
It loads right after brahmastra-submission.js and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before any Coming soon track) and BRAHMASTRA_QUIZ.
Who: Submission team leads, the Submission supervisor named on a client card, and Submission backups 1 and 2
(who take Submission user first). The submitter's own day is the track "submission" in brahmastra-submission.js.
Every fact was checked against Brahmastra 2.232.0 (page 2.268.0); the day, ledger, rows and reports lessons and their
questions again against 2.244.0 (page 2.290.0) on 28 December 2026, and the whole track against 2.306.0 (page 2.353.0) on
31 December 2026: docs/rules/02, 03, 04, 07, docs/handoff.md,
app/app.jsx (navFor, DeskAttention, DeskDashboard, LedgerBoard, SubAudit, the Live page, Reports) and worker.js
(ledgerSupervisorOk, ledgerWorkOk, ledger.decide, ledger.assign, ledgerSharePlan, handoffs.assign, tat.hold,
live.setOut, deskShare, people.coach, SQA_PARAMS, sqaScore, sqaAuditor, sqa.*, sqaPip, pipOk, SSTACK_RULES,
stackSubScore, stackSubTlScore, SUB_WORK_SQL, ADMIN_OPS).
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up amounts, dates and claim numbers only.
Its end holds the Submission claim scenarios of both Submission certificates (6 of every 30, made fresh each time).

### Submission claim scenarios (made fresh, for the two Submission certificates) 

A claim with a made-up claim number, DOS, billed amount and batch number. The submitter says what they pick and
what happens next: a Rejections hand-off, a Need to Resubmit hand-off, what goes back to AR by itself, the desk
choices when they cannot submit yet, what happens after Completed and the Submission ledger Next step and its checks. The Submission
lead holds a late claim, decides Kept open rows, gives rows back, shares to-work rows, knows how a claim rejected later comes back, scores an
audit, answers a rebuttal and works out the stack's Quality points.
BRAHMASTRA_SCEN.make("submission" or "subsup", n) gives them; share: 6 of every 30. Every fact here is in the lessons
they link to (bra-sub-handoff, -complete, -choices, -recheck, -ledger, -board; bra-ss-handoffs, -ledger, -rows, -audit, -answers, -reports).

## brahmastra-sup.js

Purview Gurukul: Brahmastra, the "AR supervisors, account leaders and AR backups" track (id sup, certificate key bra:sup).
It lives in its own file only because brahmastra.js is near the 600 KB limit a single file may have (tests/speed.test.js).
It loads right after brahmastra.js and adds to the same lists: BRAHMASTRA_TRACKS (right after the AR user track) and
BRAHMASTRA_QUIZ. Its steps (BRAHMASTRA_STEPS.sup), its skills (SUP-... in BRAHMASTRA_COMPETENCIES) and its claim
scenarios (BRAHMASTRA_SCEN) stay in brahmastra.js; at its end this file calls BRAHMASTRA_SCEN.addSup, which adds the
lead claim scenarios module and its fixed sample.
Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
client contacts, no PHI, made-up amounts and dates only.

## brahmastra.js

### Claim scenarios (SAAG matrix in brahmastra-saag.js)

Scenario questions built from the real SAAG matrix: a short claim story, then the status and sub-status, the
action, what happens when the entry is saved, the EOB paths to Payment posting, and the next step in Brahmastra.
Every right SAAG answer is a row of BRAHMASTRA_SAAG; every wrong SAAG option is a real pair or action of the
matrix that does not fit the story. Amounts and dates are made up each time (no real claim, no patient).
BRAHMASTRA_SCEN.make(track, n) gives n fresh questions; the certificate test takes share[track] of every 30 from it.
A static sample (made with a fixed seed) sits in BRAHMASTRA_QUIZ for the module assessment. To change the rules,
change OUT (what happens), the stories (ST), the EOB questions (EOBQ) and the next-step cases (NEXT) below.

### The Brahmastra certificate test (index.html draws it)

One assessment per live role track. Passing it means the person can use Brahmastra in full:
- 30 questions when the track has at least 100 questions of its own (not claim scenarios), else 25;
- every step of the work day (BRAHMASTRA_STEPS) has at least 2 questions, then every topic, then must-know skills;
- a fixed share of fresh claim scenarios (BRAHMASTRA_SCEN.share: 9 of 30 for AR user, 7 of 30 for supervisor,
  6 of 30 EOB scenarios for each Posting certificate, made in brahmastra-postsup.js, 6 of 30 claim
  scenarios for each Submission certificate, made in brahmastra-subsup.js, and 6 of 30 EV scenarios for each
  EV certificate, made at the end of brahmastra-evsup.js);
- cleared only with CERT_PASS (80%) or more in total AND 50% or more in every step.
The practice round uses the same build and the same rule, and saves nothing.
These functions use helpers of index.html (shuffle, spreadPick, authored, areaStats, esc, listJoin); they run
only after the page has loaded.
