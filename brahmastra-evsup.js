/* Purview Gurukul: Brahmastra, the "EV supervisors and team leads" track (id evsup, certificate key bra:evsup).
   It lives in its own file only because the other Brahmastra files are big (tests/speed.test.js has a limit a file).
   It loads right after brahmastra-ev.js and adds to the same lists: BRAHMASTRA_STEPS, BRAHMASTRA_STEP_CAN,
   BRAHMASTRA_COMPETENCIES, BRAHMASTRA_TRACKS (before any Coming soon track) and BRAHMASTRA_QUIZ.
   Who: the EV supervisor of a client (Supervisor (accountable) on the client card, and the backups Supervisor 2 and 3),
   EV team leads and SMEs, a team lead over AR and EV, and the managers Consulted on an EV client. The verifier's own day is
   the track "ev" in brahmastra-ev.js (take EV user first).
   Every fact was checked against Brahmastra 2.248.0 (page 2.295.0) on 29 December 2026: docs/rules/01, 02, 03, 04, 05, 06 and 11,
   app/app.jsx (navFor, evTab, evOnlyUi, EvView, EvWhen, EvNeeds, EvSyncLine, EvProd, EvBreakdown, EvQa, DentalEvBoard, EvRows,
   EvMiss, EvPending, EvFiles, FilesView, EvClaimChecks, EvDoneModal, ClientDaySummary, useScopePick, StackAssocRow,
   StackPersonModal, msForget) and worker.js (evLeads, evCanEdit, evMine, EV_ALLOWED, EV_LEAD_ALLOWED, evClaimSql, tatDepts,
   EV_ISSUE, evEmpKey, evFolderCron, evFoldersDue, evSpan, evByAppt, evPresent, evDowDays, stackLive, dentalev.setTarget,
   dentalev.summary, dentalev.board, dentalev.sync, export.log, the refusal for someone only on EV).
   6 of the 30 questions of the test are EV scenarios made fresh each time (made at the end of brahmastra-evsup.js);
   the other 24 come from its own bank.
   Update it the same way as brahmastra.js (its top comment): change the lessons, then the questions that test them,
   then the skills. Same rules: very simple English, no em dashes, no staff names, no email or web addresses, no
   client contacts, no PHI, made-up dates, numbers, claim numbers and employee IDs only. Say "the cloud folder", never the
   product name of the cloud storage. */
"use strict";
(function(){
if(typeof BRAHMASTRA_TRACKS==="undefined") return;
const V=" Brahmastra "+BRAHMASTRA_VERSION.server+" (page "+BRAHMASTRA_VERSION.page+"), 29 December 2026.";
const S=f=>"Brahmastra repo "+f+","+V;
const D=BRAHMASTRA_VERSION.date; /* lessons changed in this update */
const D9="2026-12-28"; /* lessons last changed on 28 December 2026 */

/* the EV lead's work day, in order; every question names one of these steps in "s" */
BRAHMASTRA_STEPS.evsup=["Your bar and limits","Morning check","Claims sent to EV","Sync and counting","Data issues","Quality and audits","Live, targets and tasks","Stack, feedback and emails","Client, folders and sheets"];
/* one short line per step: the printed certificate lists these */
BRAHMASTRA_STEP_CAN.evsup={"Your bar and limits":"know the EV lead's pages and limits",
  "Morning check":"read To do, Needs attention and the sync line",
  "Claims sent to EV":"clear claims sent to EV within the TAT",
  "Sync and counting":"sync the sheets and read Production",
  "Data issues":"get rows fixed at source so they count",
  "Quality and audits":"plan the 5% sample and read QA",
  "Live, targets and tasks":"run Live, set targets and give tasks",
  "Stack, feedback and emails":"use the Reports stack, Heads up, feedback, emails",
  "Client, folders and sheets":"set up EV clients, folders and sheets"};

/* EV supervisors and team leads: the skills (EVSUP-AREA-nn), one per line: [n, area, critical (1) or not (0), lessons, canDo].
   Lesson letters: a access, m morning, c claims, n count, i issues, q quality, f floor, p people, e emails, s setup, o folders, u PMS. */
const A=["Access and menu","Morning check","Sync","Counting rules","Production dashboard","Data issues","Files","Quality","Sampling and calibration","Live","Targets","Tasks and escalations","Stack","Heads up and feedback","Emails and reports","Client setup","Monthly folders","Sheets made ahead","PMS upload","Claims sent to EV"];
/* the id is EVSUP-<area code>-<n>; questions name a skill by its n alone */
const K=["ACC","MRN","SYN","CNT","PRD","DIS","FIL","QUA","SMP","LIV","TGT","TSK","STK","HUF","EML","SET","FLD","AHD","PMS","CLM"];
const L={a:"bra-evs-access",m:"bra-evs-morning",c:"bra-evs-claims",n:"bra-evs-count",i:"bra-evs-issues",q:"bra-evs-quality",f:"bra-evs-floor",p:"bra-evs-people",e:"bra-evs-emails",s:"bra-evs-setup",o:"bra-evs-folders",u:"bra-evs-pms"};
[[1,0,1,"a","Find every page from the EV team lead's bar: Work ▾ (Needs attention, Eligibility Verification, Escalation tracker, My tasks when given one), Claims, Audit, Live, SLA, Reports, To do, Ask a doubt and Manage ▾ (Team, Note templates, Clients & locations, Files), filled with EV people and claims sent to EV."],
[2,0,1,"a","Know a verifier's bar: Eligibility Verification only, My tasks when a task is theirs, Feedback inbox only for a Feedback reader; AR, Posting and Submission work is refused for them."],
[3,0,0,"a","Know the client's EV supervisor and both backups get Eligibility Verification on the menu whatever their department (under Work for a team lead or SME), while EV is in the client's scope; it opens on their EV client and they upload, set targets and remove files there."],
[4,0,0,"a","Know a manager Consulted on an EV client's RACI, who is a team lead or up and may edit the client, sees that client's EV page too."],
[5,0,1,"a","Know what an EV team lead does not get: AR's claims pool, Inventory & allocation, From ledger, repeat denials, TFL / AFL and SAAG reference; the AR, posting and submission ledgers and month files stay closed; Claims shows only claims sent to EV; the server refuses the rest ('That is AR's work...')."],
[6,0,1,"a","Know a team lead over AR and EV has the AR bar, one Heads up box and one AR & EV stack with an AR / EV tag beside each name, and the AR / EV switch on Live and Audit; an EV supervisor or backup whose verifiers report to someone else also gets the one Heads up box and the AR & EV stack, but keeps the bar of their own department."],
[7,0,0,"a","Know Manage › Files says the EV sheets are on the EV page (Data issues › Files); Roster and Data health are the admin's."],
[8,1,1,"m","Start on To do: feedback, reviews and one-on-ones to send, stages whose time is over and missed ones in red first; the morning box at the first sign-in lists what is late, what has a time today and the feedback to do."],
[9,1,1,"m","Use the red Needs attention line on top of Production (team leads and up, only when the dates picked are in this month, the whole client whatever the filters): N waiting on you (escalated, client requests, sent back), start of day and now, and the day summary with its people, Preview and Send me a test."],
[10,1,1,"m","Know the EV page has no Today block (today's floor is on Live) and Needs attention has no Day summary tab: do not ask for them back."],
[11,2,1,"n","Know the sheets are read every 3 minutes (only changed files, at most 25 files a run) and the page refreshes by itself; press Sync now on the EV page (or Read now on the client card) after a fix."],
[12,2,1,"n","Read the sync line: Last read; a red line means no appointment sheets folder link is saved for this month or next month (and there is no Sync now): fix it on the client card, EV folders; an error on the line means the folder was moved or deleted."],
[13,3,1,"n","Know a row counts on its DOW, in the DOW's month, never on the appointment date (targets, achieved and quality are always by DOW); Appointment date wise only shows the same counted rows by the appointment date; a sheet with no DOW column counts on its date (NAEC: Work Date)."],
[14,3,1,"n","Know how names are read: the Emp ID always wins; a first name counts only when exactly one person in the EV lead's span has it; two names with a slash go to the last one who is on the team; 'PHC 100' is PHC100."],
[15,3,1,"n","Know the same work twice is not counted, one patient with two appointments on different appointment dates (or a different Appt Time on a PMS sheet) worked on one DOW is two pieces of work, Recently Verified is counted but kept out of the excl. RV totals, and Urgent is for information only."],
[16,4,1,"n","Use the two filters on show, Client and Date (Day wise, Week wise, Month wise to start, From and to dates, with the ‹ › arrows), and More filters (location, team, verifier, insurance, appointment status, form type pills): everything on the page follows them, but Needs attention and the day summary stay the whole client; Clear the filters."],
[17,4,1,"n","Read Verifier performance (DOW wise): User with the employee ID, Days worked, Time on floor, Break, Idle time, Production, Target (the daily target for each day worked), Achieved, Quality score and Quality Done or Not done, with a Total row; time, target and achieved are only for the days with work on the sheets; 'not in Shastra' shows under an unknown ID; ⬇ Excel downloads it; Production is two tables only, with no number cards, charts, Insights or stack rank."],
[18,4,0,"n","Read the Production breakdown: one line a person for the dates picked, with a Total: Location, a column per form type, Present days (from Shastra), Days worked (days with work on the sheets, a half day 0.5), totals and averages incl. and excl. RV, Urgent (FYI); know the average a day is the total divided by Days worked, never Present days, that the line Not counted: N pending, N rows to fix has See Data issues, and that a client with no form type gets a column per status."],
[19,5,1,"i","Work the red 'rows not counted' box on top of Data issues (one line a person and reason, links to the sheets, Show all), Errors by sheet, Rows to fix with Open sheet and Counted rows; nothing is ever thrown away; know Rows to fix, pending and Files are the whole month whatever the dates, and Counted rows follow the dates and show DOW and Appointment date."],
[20,5,1,"i","Know each issue and its fix at source: no date, no name or employee ID, not on the EV team in Shastra (fix the person in Shastra), the same work twice, no DOW, DOW after today, not worked; a fixed row counts at the next read with nothing typed again."],
[21,5,0,"i","Tell a pending row (no Status and no DOW: not a data issue, not counted) from a data issue, and chase the red dates of Pending appointments by date."],
[22,6,0,"i","Upload a production or QA file by hand only for a client with no folder; know the same file and sheet sent again replaces its rows, Remove takes a file's rows out, and these are lead, EV supervisor and admin actions."],
[23,6,0,"i","Know a file taken out of the cloud folder takes its rows out at the next read, so a duplicate file is removed from the folder (a hand-uploaded one with Remove)."],
[24,7,1,"q","Read Quality with Month wise: production, audited, sample %, needed at 5%, still to audit, QA score, at 100%, under 95%, with an error, top error; 'QA not done · no quality score' is red, listed first and never 0%; the QA not done and Still to audit cards filter the table; CSV; with a day, week or dates picked nobody is red (No audit dated on these dates) and Needed at 5% and Still to audit are hidden: both are a whole month's."],
[25,7,1,"q","Know the Dental QA sheet: one a month for the dental clients; 9 checks marked 1 (error) or 0; fatal: Form Uploaded in PMS, TAT Maintained, Dual Coverage Verified; Final Score % is the score; a client keeps only rows whose Client names it; its QA folder points at that month's folder."],
[26,7,0,"q","Switch Quality between This client and All EV clients (team leads and the admin only)."],
[27,8,1,"q","Plan audits: needed is 5% of each verifier's counted work, rounded up; put the 'QA not done' people first; send the numbers to the client's EV auditor (Quality & Audit, step 6); nobody audits their own work."],
[28,8,0,"q","Act on QA insights: a repeat error (one check 2 or more times) needs one-on-one feedback; auditors 3 points or more apart need a calibration round."],
[29,9,1,"f","Use Live for today's EV floor (in, working, idle, out; Out today) with the client box on top; know the scope switch shows only when your people are in more than one scope."],
[30,10,1,"f","Change an EV person's target on Manage › Team (a usual target from a day, or one day's target, 0 = nothing expected), always with a comment that shows under the target, in History and to the person."],
[31,10,1,"f","Change the EV target of a helper from another desk on EV › Data issues › Files › Targets of people from another desk, with a Why; know your own row says 'your own' with no Change, nobody changes their own, and Every target change made here keeps each change."],
[32,10,0,"f","Know EV's Expected: the daily target of each day with work on the EV sheets before today (the DOW days; a half day in Shastra 0.5), not the days present; 25 a day on 4 DOW days is 100; Manage › Team shows N days worked; the client's EV default (25 a day when not set) counts until a person has a target; the client default is changed on the client card with a comment."],
[33,11,0,"f","Give Eligibility (EV) team tasks with a TAT, a count and shares; know a verifier sees them on My tasks, EV supervisors get no 10:00 task email and EV tasks are left out of it."],
[34,11,0,"f","Know EV's Escalations KPI on SLA is green at 0 and red at 1 or more in the period, and escalations are logged on the Escalation tracker (SMEs and above)."],
[35,1,0,"m","Answer your verifiers' Ask a doubt messages (From my team), or send one up to the person above you; Got it closes it, Ask again comes back to you."],
[36,12,1,"p","Read the EV people on Reports › People - Stack Rank (out of 40; the EV page has no stack rank any more): Achieved counted from the EV sheets, Expected the daily target for the days worked (DOW), Quality the month's average dental QA (no audit scores 0); only PKT is typed (yellow), by the team lead, managers above or the admin, until the month is locked."],
[37,12,1,"p","Know locking is for managers and above, from 05:00 IST on the 1st, and lists what is still empty; every EV person, also one who works AR too, is ranked on the stack in Reports, and a lead over AR and EV sees one AR & EV stack with an AR or EV tag."],
[38,13,1,"p","Read Heads up on top of People - Stack Rank: a low week is work under 95% of the Manage › Team target (for EV the target of the days worked on the EV sheets) or quality under 95% (empty weeks skipped); Dipping is 1 low week, May go to Observation 2 or more in a row; never PIP under 6 months; Give heads up goes to the bell and the coaching card."],
[39,13,1,"p","Send feedback on Reports › Feedback: daily for Observation, PIP, OJT and Training (due the next working day by 6 PM IST), weekly for everyone with 3 must boxes (due the second working day after the week); each box 2+ words and 8+ letters; Send names what is missing; Missed is the supervisor's miss."],
[40,13,0,"p","Know on your leave what is still to send goes to the backup on the person's client card (else your manager) and comes back when you return; know the weekly email is laid out like the stack Excel and Not available counts 0."],
[41,14,1,"e","Know the EV day summary: Monday to Friday by 11 PM US Eastern, To the client's EV person and backups, Cc the managers and VP above them and the RACI Accountable, Consulted and Informed, nobody twice; the list follows the RACI."],
[42,14,1,"e","Read the EV day summary: Production % in the subject is excl. RV, each verifier's form types with RV in its own column and achieved % both ways, QA, no patient names; it is switched On or Off on the client card › Emails by team leads and above."],
[43,14,0,"e","Know the Client 360 EV page reads an EV production file uploaded on the report's start screen, not the EV sheets; a new file for the same dates replaces the old rows; patient identifiers are never read."],
[44,15,1,"s","Add an EV-only client: in 'Needed to create the client' the name, Eligibility Verification ticked, the daily EV target (25 to start) and the team lead; no location and no AR target needed; the person who adds it is Supervisor (accountable)."],
[45,15,1,"s","Pick at step 5 'Brahmastra makes the sheets' (the default blank sheet with Verifier's EMP ID) or 'We already have sheets' (paste the folder link), the working days, and one sheet for all locations or a sheet per location."],
[46,15,0,"s","Pick the EV auditor at step 6 Quality & Audit: who does the EV work cannot be picked, an EV-only person audits EV only, and the auditor gets a bell line."],
[47,16,1,"o","Save this month's appointment sheets folder and QA folder for the whole client (or a location's own) on the client card, EV folders; know a link to a file is refused, and 'Add (next month) folder links' saves next month's ahead."],
[48,16,1,"o","Know the month rollover: last month's folders are read until the 5th; the new month's folder is found by name (in January under the new year's folder); until it is there the card is red and EV supervisors get a bell line and an email once a day from 9 AM IST, unless next month's folder is already in."],
[49,16,0,"o","Use Change on a saved folder (another link, location or sheet type), knowing the old folder's rows come out so nothing counts twice; know a sheet formatted to its last row is read 2,000 rows at a time."],
[50,17,0,"o","Set a Sheets made ahead plan: folder and file name patterns, working days, closed days, make day (15th by default, 1 to 15 allowed); the blank sheet holds no patients; a file there is never written over; Make (month) now."],
[51,18,0,"u","Upload the raw PMS Appointment Status Report daily on Upload appointments: no doubles (same patient, day and time), nothing a verifier typed changes, Cancelled in an empty Row Note, a moved appointment is a new row, no patient names in Brahmastra."],
[52,18,0,"u","Know who sees Upload appointments (the client's EV supervisors, its Consulted team leads and up, the admin) and that a daily-sheet client (Costa, Alpha) has no such tab."],
[53,19,1,"c","Answer the Claims from AR / Submission card: Open claim (read only), check eligibility on the portal, then Done ▾ with a note of a few words (8+ characters) to Back to who sent it (the default), AR biller, Submission or Posting."],
[54,19,1,"c","Pick where it goes: AR biller puts it first on the biller's list today (a desk that still had it closes its step as 'EV: needs AR'); another desk is refused while one still has the claim; back on a desk it shows EV answered with your note."],
[55,19,1,"c","Know the EV step has its own Due, 24 working hours from the send by default, while the sending desk's own step and clock keep running With EV, and someone only on EV is told on the bell and the red bar about late claims sent to EV only; clear the oldest first."],
[57,1,0,"m","Read Work › Needs attention, Claims tab, for the claims sent to EV: Past TAT (answer these first), Almost due (under 4 hours left), Chase the client (no answer in 3 working days) and Open now; a click on Past TAT or Open now opens the EV page, and the list under the cards says why each claim cannot wait. Team tasks is its other tab."],
[58,7,0,"q","Use Audit for every verifier's production and QA across your EV clients (the Dashboard: client, dates, team lead, show and search filters, QA not done in red on a whole month, CSV); know Rebuttals and Rework say 'in process' for EV, and Reports › Sasha's Third Eye, Manage › Note templates and Manage › Files say 'in process' for EV too: go where they point (Audit, the appointment sheets, the EV page)."],
[56,19,0,"c","Know Claims on an EV lead's bar lists only claims sent to EV, and a claim never sent to EV is refused."],
[59,4,1,"n","Pick the dates on the EV page: Day wise, Week wise, Month wise or From and to dates (at most one year), and DOW wise or Appointment date wise; know Appointment date wise shows only User, Production, Days worked and Worked on (DOW), allows dates after today, and says to pick DOW wise for time, target, achieved and quality."],
[60,4,1,"n","Tell Present days (Shastra, every day in, a half day 0.5) from Days worked (days with work on the EV sheets); know Avg / day is the total divided by Days worked and Target is the daily target for each day worked."],
[61,0,0,"an","Know every CSV or Excel download is recorded for the admin and the VP (who, when, the file's name, the rows and the client, never what is in it), and that Sign out also ends the file sign-in for the cloud folder: press Sign out on a shared computer."]
].forEach(x=>BRAHMASTRA_COMPETENCIES.push({id:"EVSUP-"+K[x[1]]+"-"+String(x[0]).padStart(2,"0"),track:"evsup",area:A[x[1]],critical:!!x[2],l:x[3].split("").map(k=>L[k]),canDo:x[4]}));

/* the track: modules and lessons in work-day order */
const TRACK={id:"evsup",name:"EV supervisors and team leads",short:"EV supervisor",who:"EV supervisors, EV team leads and SMEs, and leads over AR and EV",cert:"Brahmastra: EV supervisor and team lead",first:"ev",
 blurb:"For the EV supervisor of a client and its backups, EV team leads and SMEs, team leads over AR and EV, and managers Consulted on EV clients. Your bar and its limits, the morning check, claims sent to EV, Sync now and the counting rules, Data issues, the 5% QA sample, Live, targets and tasks, the stack in Reports, Heads up, feedback and the day summary, then EV clients, their monthly folders, sheets made ahead and the PMS upload.",
 truth:"Brahmastra itself and its docs are the source of truth. If the screen and this page differ, follow the screen and send Feedback.",
 modules:[
{id:"bra-evs-a",short:"Brahmastra EV lead start",title:"Your bar and the morning check",blurb:"What an EV lead sees and what is not theirs, then the first look of the day.",lessons:[
 {id:"bra-evs-access",title:"Your EV lead bar, who gets the EV page, and what is not yours",upd:D,
  keywords:["ev team lead","ev supervisor","supervisor (accountable)","supervisor 2","supervisor 3","backup","consulted","raci","sme","bar","work","needs attention","eligibility verification","escalation tracker","my tasks","claims","audit","live","sla","reports","manage","team","files","verifier bar","feedback inbox","ar and ev","ar / ev switch","tag","inventory","saag","tfl","refused","that is ar's work","shared computer","sign out","file sign-in","downloads","audit trail"],
  line:"Every team lead has the same bar, whatever the scope, filled with their own people. For an EV team lead or SME the pages are filled with EV people and the claims sent to EV.",
  body:[
   "**Your bar.** **Work ▾** (Needs attention, Eligibility Verification, Escalation tracker, and My tasks when a task is yours), **Claims**, **Audit**, **Live**, **SLA**, **Reports** and **Manage ▾** (Team, Note templates, Clients & locations, Files). To do (the bell) and Ask a doubt are on the bar for everyone. Workflow is the side tab above Feedback.",
   "**A verifier's bar** is much shorter: **Eligibility Verification** (their home page), **My tasks** only when a task is theirs, and **Feedback inbox** only for a Feedback reader. AR, Posting and Submission work is refused for them on the server. So when a verifier says a page is missing, it is usually not theirs.",
   "**Who gets the EV page.** The client's **EV supervisor** (Supervisor (accountable) on the client card) and both backups (Supervisor 2 and 3) get Eligibility Verification on the menu **whatever their department** (under Work for a team lead or SME), while EV is in the client's scope. It opens on their EV client, and they upload, set targets and remove files there as the supervisor does. A manager **Consulted** on the client's RACI, who is a team lead or up and may edit the client, sees it too.",
   "**A team lead over AR and EV.** Accountable for both: the AR bar, **one Heads up box** and **one AR & EV stack**, with an **AR / EV tag** beside each name. **Live** and **Audit** have the **AR / EV switch**. An EV supervisor or backup whose verifiers report to someone else also gets the one Heads up box and the AR & EV stack with the tags, but their bar stays the one their own department gives (an EV team lead keeps the EV lead bar).",
   "**What is not yours.** An EV team lead has no AR claims pool, **Inventory & allocation**, From ledger, repeat denials, **TFL / AFL** or **SAAG reference**. The AR, posting and submission ledgers and month files stay closed. **Claims** shows only the claims sent to EV. Anything else is refused by the server: 'That is AR's work. You are on Eligibility Verification: you see the EV screens.' Manage › Files tells you the EV sheets are on the EV page (Data issues › Files). Roster and Data health are the admin's.",
   "**Patients.** For a PMS-upload client (NAEC) Brahmastra shows no patient names: they are only in the sheet in the cloud folder.",
   "**Shared computer.** The file sign-in for the cloud folder ends when you press **Sign out**, at the automatic sign-out after 30 minutes without use, and when the server ends your session. The next person at that computer does the file sign-in with their own account and cannot open your files. Closing the tab without Sign out does not end it, so always press Sign out. Every CSV or Excel file you download is recorded for the admin and the VP (who, when, the file's name, the rows and the client), never what is in it."
  ],
  remember:"Bar: Work ▾ (Needs attention, Eligibility Verification, Escalation tracker), Claims (sent to EV only), Audit, Live, SLA, Reports, Manage ▾. EV supervisor and backups get the EV page whatever their department. AR and EV lead: one stack with AR / EV tags, the switch on Live and Audit. No Inventory, SAAG, TFL / AFL. Shared computer: press Sign out; it ends the file sign-in too.",
  source:S("app/app.jsx (navFor, evTab, evOnlyUi, useScopePick, FilesView) and worker.js (evOnly, EV_ALLOWED, EV_LEAD_ALLOWED, evClaimSql, evMine, the refusal) and docs/rules/01-roles-and-roster.md (Eligibility Verification, 2.211.0), docs/rules/02-dashboard-and-sla.md (Same in every scope), docs/rules/06-accounts-and-sign-in.md (Downloads and removed files, the file sign-in ends at sign-out)")},
 {id:"bra-evs-morning",title:"The morning check: To do, Needs attention and doubts",upd:D,
  keywords:["to do","bell","morning box","first sign-in","feedback to send","one-on-ones","stage time over","missed","red","needs attention","waiting on you","escalated","client requests","sent back","start of day","now","day summary","preview","send me a test","no today block","live","day summary tab","ask a doubt","from my team","send it up","got it","ask again","past tat","almost due","chase the client","open now","needs you now","team tasks"],
  line:"Before the floor gets busy, read what waits on you: To do, then the red Needs attention line on top of the EV page's Production tab, then the doubts your verifiers sent.",
  body:[
   "**To do first.** The bell holds your own tasks, and for a supervisor also the feedback, weekly reviews and one-on-ones still to do and the stages whose time is over. Missed ones come first, in red. Once a day, at your first sign-in in a browser, the **morning box** lists what is late, what has a time today and the feedback and one-on-ones to do.",
   "**Needs attention, in red on top of Production.** Only for team leads and up, and only when the dates picked on top end in this month. Pick last month, or a day or week in another month, and the line is not there: set Date back to this month. One red line, '**Needs attention · N waiting on you**': the escalated items, client requests and claims sent back that wait on the team lead. It opens to **start of day and now**, and the **day summary** email: who gets it, **Preview the email** and **Send me a test**. It is always the **whole client**, whatever filters you picked.",
   "**Work › Needs attention, the page.** Its **Claims** tab has four cards for the claims sent to EV on your clients: **Past TAT** ('answer these first'), **Almost due** (under 4 hours left), **Chase the client** (no answer in 3 working days) and **Open now** (all of them). A click on **Past TAT** or **Open now** opens the EV page, where Claims from AR / Submission lists them. The list under the cards (**Needs you now**) says why each one cannot wait. Its other tab, **Team tasks**, is where you give and follow tasks.",
   "**No Today block.** The EV page has no Today block any more: today's floor (who is in, working, idle, out) is on **Live**. Needs attention has no Day summary tab either: read the email, or preview it. Do not ask for them back.",
   "**Doubts from your verifiers.** A verifier's Ask a doubt goes to their team lead in Shastra, then the team leads and backups of their desk on their clients, never a manager. Answer it on Ask a doubt (From my team). If you cannot, send it up to the person above you. Got it closes it; Ask again comes back to you, not to the manager who answered."
  ],
  remember:"To do first (missed in red). Needs attention: red line on Production, leads only, dates in this month, whole client: start of day and now, day summary Preview and Send me a test. No Today block: use Live. Work › Needs attention, Claims: Past TAT first, then Almost due. Answer doubts, or send them up.",
  source:S("docs/rules/11-eligibility-verification.md (Needs attention, in red on top of Production), docs/rules/02-dashboard-and-sla.md (To do, Ask a doubt), docs/rules/05-tasks-escalations-digest-wfm.md (Day summary) and app/app.jsx (EvNeeds, EvView)")}
]},
{id:"bra-evs-b",short:"Brahmastra EV lead claims",title:"Claims sent to EV",blurb:"A claim a desk or an AR team lead sent to EV: check it, send it back to the right place, before the TAT runs out.",lessons:[
 {id:"bra-evs-claims",title:"Claims from AR / Submission, Done and the TAT",upd:D9,
  keywords:["claims from ar / submission","need assistance from ev","back to the department","with ev","ev answered","open claim","read only","done","send it to","back to who sent it","ar biller","submission","posting","note","8 characters","24 working hours","tat","late","bell","red bar","ev: needs ar","refused","claims sent to ev only"],
  line:"Payment posting, Submission and Rejections send a claim to EV with More ▾ › Need assistance from EV; an AR team lead sends one from Needs attention › Review › Back to the department › EV. It comes to the client's EV person (else the backup) in the card Claims from AR / Submission on top of the EV page, with a bell line.",
  body:[
   "**The card.** Open and Done · 30 days. Each row: Sent, From, Claim #, Patient, Payer, the sender's Note and **Due** (red when late). It shows only when claims were sent to EV.",
   "**Check, then Done ▾.** **Open claim** is read only (notes and history): you cannot add an AR note or edit the claim. Check eligibility on the payer portal, then **Done ▾**. **Send it to**: **Back to who sent it** (the default), **AR biller**, **Submission** or **Posting**. Write a note of a few words: the dates, primary or secondary, a reference. **Send back** stays grey under 8 characters. The note goes on the claim's timeline.",
   "**Where it goes.** Back to who sent it: the desk sees **EV answered** with your note. **AR biller**: first on the biller's list today, and a desk that still had the claim closes its step as 'EV: needs AR'. **Submission** or **Posting**: a new step for that desk, or its open step goes on. **Another desk is refused while one still has the claim.**",
   "**The TAT keeps running.** When a desk asks EV, the EV step gets its own **Due**: **24 working hours** from the send (the client's Submission TAT, if one is set). The red **Due** on Claims from AR / Submission is that EV step's Due. While the claim is **With EV** the sending desk's own step stays open and its clock keeps running too. A desk cannot send the same claim to EV twice.",
   "**Late claims.** Someone only on EV is told on the **bell** and the **red bar** about late claims sent to EV on their clients, never about Posting, Submission, Rejections or AR. The link opens Needs attention. Clear the oldest first.",
   "**Claims for an EV lead.** The Claims page lists only the claims sent to EV. A claim never sent to EV does not open: ask its AR team lead, or ask them to send it to EV."
  ],
  remember:"Open claim (read only), check the portal, Done ▾, a note of 8+ characters, Send back. Default: back to who sent it. AR biller: first on their list today. Another desk is refused while one has it. EV card Due: 24 working hours from the send; the desk's own clock keeps running With EV. Bell and red bar: late EV claims only.",
  source:S("docs/rules/04-desks-posting-submission-rejections.md (EV is one more send to; Someone only on Eligibility Verification), app/app.jsx (EvClaimChecks, EvDoneModal) and worker.js (tatDepts, evClaimSql)")}
]},
{id:"bra-evs-c",short:"Brahmastra EV lead numbers",title:"Sync, counting and Data issues",blurb:"How Brahmastra reads and counts the sheets, the Production tab, and getting every row fixed at source.",lessons:[
 {id:"bra-evs-count",title:"Sync now, the counting rules and the Production tab",upd:D,
  keywords:["sync now","read now","every 3 minutes","25 files","last read","no appointment sheets folder link","red line","dow","appointment date","dow's month","work date","emp id","first name","span","slash","phc 100","the same work twice","two appointments","recently verified","rv","excl. rv","urgent","fyi","filters","form type","pill","clear the filters","date","day wise","week wise","month wise","from and to dates","more filters","fewer filters","every insurance","every status","dow wise","appointment date wise","worked on (dow)","verifier performance","days worked","time on floor","break","idle time","target","not in shastra","production breakdown","present days","see data issues","excel"],
  line:"Nobody uploads the day's work: Brahmastra reads the sheets in the client's cloud folder and counts each row by clear rules. Your job is to keep the reading on and the rows clean.",
  body:[
   "**Every 3 minutes.** Each folder is read every 3 minutes (only the files that changed, at most 25 files a run), and the EV page refreshes by itself. The sync line says when the sheets were **Last read**. **Sync now** (anyone who sees the client's EV page) reads at once; **Read now** on the client card does the same. Use it after a verifier fixed a sheet.",
   "**The red line.** 'No appointment sheets folder link is saved for this month or next month' means there is no folder to read and no Sync now: add the folder on the client card, EV folders. An error on the line means the folder was moved or deleted in the cloud folder; the rows already read stay.",
   "**The DOW is the day.** A row counts on its **DOW**, in the DOW's month, **never on the appointment date**: targets, achieved and quality are always by DOW. January appointments verified on 22 December count on 22 December. A sheet with no DOW column counts on its date (NAEC: Work Date).",
   "**Names.** The **Emp ID always wins**. With no Emp ID, a first name counts only when **exactly one** person in the EV lead's span (by Reports to, any depth) has it; a name two people share is never guessed. Two names with a slash give the row to the **last** one who is a person on the team. 'PHC 100' is read as PHC100.",
   "**What counts.** The same Emp ID, day, patient and form type twice is **the same work twice**: not counted. One patient with **two appointments on different appointment dates** (or a different **Appt Time** on the monthly sheet filled from the PMS) worked on one DOW is **two pieces of work**. Two appointments on the **same date** on a sheet with a DOW column are the same work twice: the time is not looked at there. **Recently Verified (RV)** is counted but kept out of the **excl. RV** totals, because it is not a fresh verification. **Urgent (FYI)** is for information only.",
   "**Client and Date.** The page says: 'Pick the client and the dates. Everything on the page follows them.' Only these two filters are on show. The **Date** box has **Day wise**, **Week wise** (Monday to Sunday; this week ends today), **Month wise** (the page opens on it) and **From and to dates** (it opens on the last 7 days; at most one year, else the page says 'Pick at most one year.'). The arrows ‹ and › go to the day, week or month before or after. DOW wise, a day after today cannot be picked.",
   "**DOW wise or Appointment date wise.** Two buttons next to the Date box, on Production, Data issues and Upload appointments (not on Quality). **DOW wise** is the start. **Appointment date wise** only shows the same counted rows by the date of the appointment, so work done on 22 December for January appointments shows under January. Dates after today can be picked then. Verifier performance then shows only User, Production, Days worked and Worked on (DOW), and says: 'Time, target, achieved and quality belong to a working day: pick DOW wise to see them.' Production breakdown then has no Present days and can say 'Still pending on these appointment dates: N.'",
   "**More filters.** The link **More filters** (it turns to Fewer filters) opens the rest: Every location, Every team, Everyone (one verifier), **Every insurance**, **Every status** (the appointment status) and a pill for each form type with its count. It stays open while one is on. The red Needs attention line and the day summary stay the **whole client**. **Clear the filters** takes them all off.",
   "**Two tables only.** Production is two tables for the client and the dates picked, each with **⬇ Excel**: Verifier performance, then Production breakdown. There are no number cards, no graph, no Insights and no stack rank on this page any more: do not ask for them back. The stack is in Reports › People - Stack Rank.",
   "**Verifier performance.** One row a person: **User** (the employee ID under the name, and 'not in Shastra' under an ID Shastra does not know), **Days worked**, **Time on floor**, **Break**, **Idle time**, **Production**, **Target**, **Achieved**, **Quality score** and **Quality** (a green Done with the number of audits, or a grey Not done), then a **Total** row. Time on floor, Break and Idle time come from the Shastra floor feed. Time, target and achieved are only for the days with work on the sheets. Target is the daily target for each day worked: 25 a day on 4 days worked is 100, and a half day in Shastra is half (rest the pointer on Target to read 'N a day, N days'). Quality counts the audits dated in the dates picked.",
   "**Production breakdown.** One line a person for the client and the dates picked on top, with a **Total** row. No month rows: for another day, week or month change the Date box. Columns: User, Location (short, like BM 12), a column per form type (click a title to filter the page), **Present days**, **Days worked**, Total and Avg / day incl. RV, Total and Avg / day excl. RV, Urgent (FYI). **Present days** come from Shastra: every day in, with or without EV work (a dash when Shastra has nothing). **Days worked** are the days with work on the sheets (a half day is 0.5). **The average a day uses Days worked**: 51 done on 4 days worked is about 12.8 a day, not 3.1 over 16.5 days present. A line on top says what is not counted, for example 'Not counted: 48 pending, 6 rows to fix', with **See Data issues**. A client whose sheets have no form type (NAEC) gets a column for each status, with Total and Avg / day.",
   "**Excel.** Each table has ⬇ Excel; the file is named for the dates picked (it ends 'by appointment date' in that view). Every CSV or Excel file you download in Brahmastra is recorded for the admin and the VP: who, when, the file's name, how many rows and the client, never what is inside. It does not block or slow the download."
  ],
  remember:"Read every 3 minutes; Sync now after a fix; red line = no folder link. Counts on the DOW, not the appointment date; Appointment date wise only shows the same rows another way. Emp ID wins; a first name only with one match. Twice: not counted; two appointments: two. RV out of excl. RV. Client and Date on top; More filters for the rest. Everything follows them, but not Needs attention. Avg / day = total over Days worked, not Present days.",
  source:S("docs/rules/11-eligibility-verification.md (Client and date, Dates, DOW wise or Appointment date wise, Production, Present days are Shastra's, Names and empty rows, Production counts on the DOW, Every 3 minutes and Sync now), docs/rules/06-accounts-and-sign-in.md (Downloads and removed files) and app/app.jsx (EvSyncLine, EvView, EvWhen, EvProd, EvBreakdown) and worker.js (evEmpKey, evSpan, evByAppt, evPresent, dentalev.summary, dentalev.sync)")},
 {id:"bra-evs-issues",title:"Data issues: get every row fixed at source",upd:D,
  keywords:["data issues","rows not counted","red box","show all","errors by sheet","rows to fix","open sheet","counted rows","files","no date","no name or employee id","not on the ev team in shastra","the same work twice","no dow","dow after today","not worked","pending","pending appointments by date","red date","nothing is thrown away","fix in shastra","upload by hand","remove","replaces","duplicate file","whole month","whatever the dates picked","dow","appointment date","wrong year"],
  line:"A row that cannot count is never thrown away: it is kept as it came, left out of the counts, and listed on Data issues. You get it put right in the sheet, or in Shastra, and it counts at the next read.",
  body:[
   "**The red box on top.** '**N rows not counted**': one line a person and reason (for example: 13 rows, not on the EV team in Shastra), each with links to its own appointment sheets, 6 lines then Show all. Then **Pending appointments by date**, then three parts: **Rows to fix** (Errors by sheet, then each row with **Open sheet**), **Counted rows** and **Files**.",
   "**Whole month, whatever the dates.** Rows to fix, Pending appointments and Files are always for the whole month of the last day picked. With a day, week or dates picked the page says: 'Not counted until put right in the sheet. All of (month), whatever the dates picked.' **Counted rows** do follow the dates and the filters, and each production row shows two dates: **DOW** and **Appointment date**. Appointment date wise finds work done up to 4 months before the appointment. A row whose appointment date was typed with the wrong year in the sheet is missing from Appointment date wise (it still counts DOW wise): pick DOW wise, find it in Counted rows by its Appointment date column, and get the year corrected in the sheet.",
   "**The kinds and their fix.** **No date**: add the date in the sheet. **No name or employee ID**: the verifier types their Emp ID. **Not on the EV team in Shastra**: the ID is right but the person is not on the EV team; get their record fixed in Shastra (the roster is read every hour) and the rows count with nothing typed again. **The same work twice**: remove the extra rows. **No DOW**: fill the DOW. **DOW after today**: put the day the work was done. **Not worked**: a patient row with no name and no status; work it or close it in the sheet.",
   "**Never in Brahmastra.** There is nothing to edit or delete on the page. Fix in the sheet (or Shastra), then **Sync now**. Do not retype rows under another person's Emp ID, and do not change a target to hide a shortfall.",
   "**Pending is not an issue.** A row with **no Status and no DOW** is pending: not a data issue and not counted. Pending appointments by date shows each sheet and date with counted, pending, Emp ID on it and no Emp ID. A **red date** has passed: chase those sheets first.",
   "**Files.** The month's sheets read, their rows and how many have issues. **Upload by hand** (Production or QA report, from the cloud folder or this computer) only for a client with **no folder**. The same file and sheet sent again **replaces** its rows, so a corrected file never doubles the month. **Remove** takes a file's rows out. Only leads, the client's EV supervisors and the admin upload or remove.",
   "**A duplicate file in the folder.** A file taken out of the cloud folder takes its rows out at the next read. So a second copy of a day's sheet is removed from the folder, not left for Brahmastra to sort out."
  ],
  remember:"Red box: who, how many, why, with sheet links. Fix at source (sheet or Shastra), then Sync now; nothing is deleted in Brahmastra. Pending (no Status, no DOW) is not an issue; red dates first. Rows to fix, pending and Files: the whole month, whatever the dates; Counted rows follow the dates. Hand upload only with no folder; the same file again replaces it; Remove takes it out.",
  source:S("docs/rules/11-eligibility-verification.md (Data issues, Data issues › Files, Names and empty rows, Pending appointments, Always the whole month) and app/app.jsx (EvMiss, EvPending, EvFiles, EvRows) and worker.js (EV_ISSUE, evSpan, evApptWhere, dentalev.rows, dentalev.removeFile)")}
]},
{id:"bra-evs-d",short:"Brahmastra EV lead quality",title:"Quality and the 5% sample",blurb:"Reading Quality, planning the audits each verifier still needs, and acting on what QA shows.",lessons:[
 {id:"bra-evs-quality",title:"Quality: QA not done, the 5% sample and calibration",upd:D,
  keywords:["quality","qa not done","no quality score","never 0%","needed at 5%","still to audit","sample","qa score","pass 95%","at 100%","under 95%","top error","fatal","non fatal","dental qa sheet","9 checks","form uploaded in pms","tat maintained","dual coverage verified","final score","client column","qa folder","auditor","quality & audit","step 6","own work","repeat error","one-on-one","calibration","all ev clients","this client","csv","audit","dashboard","team lead filter","rebuttals","rework","in process","third eye","note templates","month wise","no audit dated on these dates","no audit on the dates","audit date","dates"],
  line:"Quality shows the QA for the client and the dates picked: a row a verifier with the score, the audits and what is still to audit. Your part is to make sure every verifier reaches the 5% sample and that the scores are fair.",
  body:[
   "**The table.** With **Month wise**: Production, Audited and sample %, **Needed at 5%**, **Still to audit**, **QA score**, at 100%, under 95%, with an error, fatal and non fatal, top error. The pass mark is **95%**. The KPI cards **QA not done** and **Still to audit** filter the table; CSV downloads it.",
   "**QA not done.** With Month wise picked, a verifier with production and no audit gets a red row '**QA not done · no quality score**', listed first. It is an auditing gap, **never 0%**: do not give feedback for a 0% score.",
   "**Dates on Quality.** Work counts on its DOW and an audit on its **audit date**. QA not done and the 5% belong to a whole month. So with Day wise, Week wise or From and to dates nobody is red: the row says 'No audit dated on this day' (or 'on these dates') in grey, the card reads **No audit on the dates**, and Needed at 5%, Still to audit and its card are hidden. To plan the sample, set Date to **Month wise**. Quality has no DOW wise or Appointment date wise choice: an audit has its own date.",
   "**The 5% sample.** Needed = 5% of the person's counted work, **rounded up**: 340 verifications need 17 audits. Send the number to the client's **EV auditor** (Edit profile, step 6 Quality & Audit). **Nobody audits their own work.**",
   "**The Dental QA sheet.** One monthly **Dental QA** sheet for every dental client. Each audit: **9 checks** marked **1 (error) or 0**; the **fatal** ones are **Form Uploaded in PMS**, **TAT Maintained** and **Dual Coverage Verified**; **Final Score %** is the score (a formula: never typed in Brahmastra). The **Client** column says whose row it is: a client keeps only rows whose Client names it ('Costa - Great Falls' is Costa). Each dental client's QA folder link points at that month's folder.",
   "**QA insights.** A **repeat error** (one check marked 2 or more times for a person) says 'Needs one-on-one feedback'. 'Auditors score differently' (**3 points or more** apart) says 'Worth a calibration round': both auditors mark the same rows on the 9 checks and agree how each is marked.",
   "**The Audit tab.** **Audit** on your bar opens the EV audit. Its **Dashboard** shows every verifier with their production and QA across your EV clients, with filters for client, **Dates** (Day wise, Week wise, Month wise, From and to dates), **team lead**, show and search, and a CSV. With Month wise **QA not done** is red; with a day, week or dates it reads **No audit on the dates** and no row is red. **Rebuttals** and **Rework** say '**in process**': the EV audit keeps the score and the errors today, not a rebuttal or a rework list. The audits themselves are typed on the EV page, Quality. Other screens also say 'in process' for EV: **Reports › Sasha's Third Eye** (it points to Audit), **Manage › Note templates** (EV notes are typed on the appointment sheets) and **Manage › Files** (the EV sheets are on the EV page). Go where they point; nothing is broken.",
   "**This client or All EV clients.** Team leads and the admin switch between the client and every EV client together. Everyone else sees the client's own quality."
  ],
  remember:"QA not done = no audit, red, first, never 0%, shown with Month wise. A day, week or dates: nobody red and no 5%, so plan the sample with Month wise. Needed at 5%, rounded up (340 needs 17). Send it to the EV auditor; nobody audits their own work. Dental QA: 9 checks, 1 = error, 3 fatal; Final Score %; the Client column decides the client. Repeat error: one-on-one. Spread of 3+: calibration. Audit › Dashboard: every verifier, team lead filter; Rebuttals, Rework, Third Eye and Note templates are in process for EV.",
  source:S("docs/rules/11-eligibility-verification.md (Quality, Dates, Dental EV quality board and one QA sheet), docs/rules/03-client-profile-search-digest-raci.md (An auditor for each scope), app/app.jsx (EvQa, evQaOf, DentalEvBoard, EvWhen) and worker.js (dentalev.board, dentalev.qaRows)")}
]},
{id:"bra-evs-e",short:"Brahmastra EV lead team",title:"Live, targets and tasks",blurb:"Today's floor, each person's target with its reason, team tasks and escalations.",lessons:[
 {id:"bra-evs-floor",title:"Live, targets, Expected, team tasks and escalations",upd:D,
  keywords:["live","floor","in","working","idle","out","out today","client box","scope switch","ar / ev","manage › team","usual target","day's target","0","comment","history","another desk","targets of people from another desk","why","your own","every target change made here","expected","days worked","dow days","half day","25 a day","client default","team tasks","eligibility (ev)","tat","my tasks","10:00","escalation tracker","sla","escalations kpi"],
  line:"Today is on Live. Targets are set on Manage › Team, always with a reason. Work that is not a row on a sheet is a team task.",
  body:[
   "**Live.** Today's EV floor: who is in, working, idle and out, with **Out today**, and the client box on top. The **scope switch** (AR · Eligibility Verification ...) shows only when your people are in more than one scope; a team lead over AR and EV picks EV there.",
   "**Targets on Manage › Team.** Your EV people with their usual target and the target of the picked day. A **usual target** holds from the day picked until changed; **one day's target** wins for that day (0 = nothing expected). **A comment is a must** on every change: it shows under the target, in History and to the person. A team lead or a manager above them, and the client's EV supervisor and backups, set it. **Nobody sets their own.** No target in a month whose stack is locked for the person. The month column reads done of expected · **N days worked**: the days with work on the EV sheets before today, by DOW. Other desks read N days present.",
   "**A helper from another desk.** Someone not on the EV team is not on your Manage › Team. Set their EV target on **EV › Data issues › Files › Targets of people from another desk › Change**, with a **Why** (Save stays off without it). **Every target change made here** keeps when, the month, from, to, why and who. Your own row says 'your own', with no Change button.",
   "**Expected.** For EV the target counts on the **DOW days**: the days the person has work on the EV sheets. Expected is each such day's target added up; a day that is a half day in Shastra counts 0.5. So 25 a day on 4 DOW days is 100, whatever the days present. A day in the office with no work on the EV sheets does not add to Expected and does not lower the score. The Stack report, Manage › Team, the coaching card, Heads up and the EV page's Target count the same days. A locked month does not change. AR, Posting and Submission still use the days present. Before a person has a target, the client's EV default counts: **25 a day** when the client has none. The client default is changed on the client card, with a comment.",
   "**Team tasks.** Work Needs attention › Team tasks › **+ Add task**, scope **Eligibility (EV)**, with the TAT, the count and who does it (the shares). A verifier sees it on **My tasks** and updates it there; their updates and calls for help come to you. EV supervisors get no 10:00 task email (they have the EV folders' morning reminder), and EV tasks are left out of everyone's.",
   "**Escalations.** Client escalations are logged on **Work › Escalation tracker** (SMEs and above). On **SLA**, EV's Escalations KPI is **green at 0** and **red at 1 or more** in the period."
  ],
  remember:"Live: today's floor, Out today, the scope switch only with more than one scope. Targets: Manage › Team, with a comment; a helper from another desk on EV › Data issues › Files; nobody their own. Expected = the day's target for each day worked on the EV sheets (25 default), not the days present. EV tasks: My tasks, no 10:00 email. SLA escalations: 0 green.",
  source:S("docs/rules/02-dashboard-and-sla.md (Same in every scope, Targets by day: Manage › Team, EV's target counts on the DOW), docs/rules/11-eligibility-verification.md (Data issues › Files), docs/rules/05-tasks-escalations-digest-wfm.md (Team tasks, Escalation tracker) and app/app.jsx (EvFiles, useScopePick) and worker.js (dentalev.setTarget, evDowDays, tgDeskMonth)")}
]},
{id:"bra-evs-f",short:"Brahmastra EV lead people",title:"Stack, Heads up, feedback and the emails",blurb:"Ranking the month, acting early, writing feedback that sends, and the emails Brahmastra sends for you.",lessons:[
 {id:"bra-evs-people",title:"The EV stack, Heads up and feedback",upd:D,
  keywords:["stack rank","out of 40","reports","days worked","dow","achieved","expected","quality","dental qa","no audit","0","pkt","yellow","lock","managers","05:00","1st","ar & ev","people - stack rank","heads up","low week","95%","dipping","may go to observation","pip","6 months","give heads up","coaching card","feedback","daily","weekly","6 pm ist","what went well","what to improve","goal for next week","2 words","8 letters","missed","on leave","backup","stack excel","not available"],
  line:"The stack ranks the month on the stack sheet's rules, in Reports. Heads up tells you early who is slipping. Feedback is due on time, with real words.",
  body:[
   "**The EV stack is in Reports.** Reports › People - Stack Rank (team leads and above, your own people; a lead over AR and EV sees an AR or EV tag beside each name). The EV page has no Stack rank card any more. Out of 40. **Achieved** is the work counted on the EV sheets; **Expected** is the daily target for the **days worked (DOW)**: the hint says 'Counted from the EV sheets, against the daily target for the days worked (DOW)', and the person's line says 'expected is N a day for the N days worked (DOW)'. The person's box still says N of M working days present, from Shastra (Total Present Day in the Stack Excel). **Quality** is the month's average dental QA score: **no audit is an empty quality and scores 0**, so get the audits done before the month closes.",
   "**Only PKT is typed.** Achieved, Expected, Quality and Team player are closed. **PKT** (the yellow cell) is typed by the person's team lead, the managers above them or the admin, until the month is locked. The lock lists any PKT still empty, and the weekly email counts a PKT not typed as 0.",
   "**Locking.** **Managers and above** lock the month, once it is over (from 05:00 IST on the 1st). The lock lists what is still empty and asks first. A locked month does not change. Everyone on EV is ranked there, also someone who works AR too.",
   "**Heads up** (on top of People - Stack Rank, your own people). A **low week** is a full week with work under **95%** of the Manage › Team target or quality under 95%; a week with nothing recorded is skipped, never 0%. For EV the week's target is the target of the days worked on the EV sheets (DOW), so a day in the office with no EV work does not make a low week. **Dipping**: 1 low week. **May go to Observation**: 2 or more in a row. The steps: feedback within 2 working days, 3 working days of watching, a one-on-one, then 5 working days of Observation; then PIP. Someone who **joined under 6 months** ago is never put on PIP. **Give heads up** sends it to the person's bell and keeps it on their coaching card. On an EV person's coaching card, Done · 30 days reads 'X% of target · N days worked'.",
   "**Feedback** (Reports › Feedback). **Daily** for everyone on Observation, PIP, OJT or Training, due the next working day by **6 PM IST**. **Weekly** for everyone (Monday to Sunday), due by 6 PM IST on the **second working day** after the week, with three must boxes: what went well, what to improve, the goal for next week. Each box needs **at least 2 words and 8 letters**; pressed too early, **Send** names what is still needed in red. **Missed** is the supervisor's miss, emailed with the clients' Consulted and Informed in Cc.",
   "**The weekly email (2.244.0)** is laid out like the stack Excel: productivity, quality, attendance, others and TOS, this week and the month so far, then the score. What is not there yet says **Not available** and counts 0, PKT too.",
   "**On leave.** When Shastra (or Mark out) shows you on leave, what is still to send goes to the **backup** on the person's client card, else your manager, and comes back to you when you return."
  ],
  remember:"EV stack: Reports › People - Stack Rank only, out of 40: Achieved from sheets, Expected = targets x days worked (DOW), Quality = average dental QA (no audit scores 0). Only PKT is typed. Managers lock from the 1st. Heads up: 1 low week Dipping, 2 in a row May go to Observation, never PIP under 6 months. Feedback: daily next working day, weekly second working day, 2 words and 8 letters a box.",
  source:S("docs/rules/11-eligibility-verification.md (Stack rank is in Reports), docs/rules/02-dashboard-and-sla.md (Stack, EV's target counts on the DOW, Lock the month, Heads up, Feedback) and app/app.jsx (StackAssocRow, StackPersonModal) and worker.js (stackLive, evDowDays, huFigures)")},
 {id:"bra-evs-emails",title:"The EV day summary and the Client 360 EV page",upd:D9,
  keywords:["day summary","11 pm us eastern","monday to friday","to","cc","ev person","backups","managers","vp","raci","accountable","consulted","informed","nobody twice","subject","production %","excl. rv","qa","form types","rv column","achieved","no patient names","client card","emails","on","off","preview","send me a test","client 360","upload ev","same dates","replaces"],
  line:"Brahmastra sends the client's EV day summary by itself every working day. You check its numbers make sense and keep the RACI right, so the right people get it.",
  body:[
   "**When.** Monday to Friday, by **11 PM US Eastern**. Preview it on the Needs attention line or the client card, and **Send me a test**.",
   "**Who.** **To**: the client's EV person and the backups. **Cc**: the managers and the VP above them, and whoever is Accountable, Consulted and Informed on the client's **RACI**. Nobody twice. There is no box to type an address: change the RACI and the list follows.",
   "**What.** The subject: '... EV day summary ... Production N% excl. RV · QA ...'. Each verifier: form-type counts, with **RV in its own column**, totals and average a day with and without RV, the target, **achieved % both ways**, and QA. Needs attention at the start of the day and now. **No patient names**, only counts and staff names.",
   "**Why it says less than the dashboard.** The dashboard can show 100% incl. RV while the email says 82%: the subject's Production % is **excl. RV**, because recently verified work is not a fresh verification.",
   "**On or Off.** Client card › **Emails** › Day summary: **On / Off**, switched by team leads and above on the client. Off: that email is not sent; the screens stay the same.",
   "**Client 360 report.** Its EV page reads an **EV production file uploaded on the report's start screen** (Upload EV, then Save to the report), **not the EV sheets**. A new file for the same dates replaces the old rows. The patient's name, birth date, member ID, phone and address are never read."
  ],
  remember:"Day summary: Mon to Fri by 11 PM US Eastern; To the EV person and backups, Cc managers, VP and RACI A/C/I: change the RACI, not a box. Production % excl. RV; RV in its own column; no patient names. On / Off on the client card › Emails. Client 360 EV: an uploaded file, not the sheets.",
  source:S("docs/rules/05-tasks-escalations-digest-wfm.md (Day summary, Turn a client's emails on or off), docs/rules/02-dashboard-and-sla.md (Client 360 report) and app/app.jsx (ClientDaySummary, ClientMails, EvNeeds)")}
]},
{id:"bra-evs-g",short:"Brahmastra EV lead set-up",title:"EV clients, monthly folders and sheets",blurb:"Adding an EV client, keeping its folders right month after month, sheets made ahead, and the PMS upload.",lessons:[
 {id:"bra-evs-setup",title:"Adding an EV client and its auditor",upd:D9,
  keywords:["add client","needed to create the client","eligibility verification","scope","daily ev target","25","team lead","no location","no ar target","supervisor (accountable)","supervisor 2","supervisor 3","create client","step 5","brahmastra makes the sheets","we already have sheets","verifier's emp id","working days","one sheet for all","a sheet per location","step 6","quality & audit","auditor","own work","ev only"],
  line:"A new EV-only client needs only four things: the name, the scope (Eligibility Verification ticked), the daily EV target and who is responsible. Everything else can come later.",
  body:[
   "**Add client.** Manage › Clients & locations › **Add client**. In the box '**Needed to create the client**': the client name, tick **Eligibility Verification**, the **daily EV target** (**25** to start) and its **team lead** (backups optional). Create client turns on when nothing needed is left.",
   "**Not needed.** An EV-only client has **no follow-up and no AR target**, and **no location** is needed (the client itself is the one place). The person who adds it becomes **Supervisor (accountable)**; Supervisor 2 and 3 are optional.",
   "**Step 5: the sheets.** **Brahmastra makes the sheets** is the default: Brahmastra's own blank sheet, with **Verifier's EMP ID** and DOW and lists on Form Type, Status, Patient Type and Urgent. **We already have sheets** is for a client that keeps its own format (Costa, Alpha): paste the folder link. Pick the **working days** (Monday to Friday to start) and, with locations, **one sheet for all** or **a sheet per location**. On save it makes the rest of this month and next month.",
   "**Step 6: the auditor.** Each scope gets an auditor. Who does the EV work cannot be picked, and an EV-only person audits EV only. The auditor gets a bell line."
  ],
  remember:"EV-only client: name, EV ticked, daily EV target (25), team lead. No location, no AR target. You become Supervisor (accountable). Step 5: Brahmastra makes the sheets (default) or We already have sheets (paste the folder). Step 6: an EV auditor who is not doing the work.",
  source:S("docs/rules/11-eligibility-verification.md (An EV client and its monthly folders, Brahmastra makes the sheets), docs/rules/03-client-profile-search-digest-raci.md (Add client, An auditor for each scope)")},
 {id:"bra-evs-folders",title:"Monthly folders, the new month and sheets made ahead",upd:D9,
  keywords:["ev folders","appointment sheets folder","qa folder","whole client","location","link to a file","refused","add next month folder links","next month","5th","found by name","new year","january","red card","9 am","bell","email","change","rows come out","folder not found","rangeexceedslimit","2,000 rows","sheets made ahead","plan","folder pattern","file name pattern","working days","closed days","make day","15th","1 to 15","blank sheet","no patients","never written over","make now","appointment sheets ready"],
  line:"Brahmastra counts only what is in the folders saved on the client card. Keep this month's and next month's folders right, and the counting never stops.",
  body:[
   "**Save the folders.** Client card › **Eligibility Verification · folders** (Edit profile, Files step, More for EV): this month's **appointment sheets folder** (production) and **QA folder** for the whole client; a location that keeps its own sheets may get its own. Paste a **folder** link: **a link to a file is refused**. Admins and the client's supervisors set them; every change is in the change history.",
   "**Next month ahead.** '**Add (next month) folder links**' saves next month's links any day of this month (one month ahead). They are read every 3 minutes from then on, so work done ahead counts.",
   "**The new month.** Last month's folders are still read **until the 5th** for late entries, then kept as history only. The new month's folder is **found by name** next to last month's ('12. December' to '01. January'; in January also under the new year's folder: '2026 › Great Falls › 12. December' to '2027 › Great Falls › 01. January'). Until this month's appointment sheets folder is there, the card is **red** and the client's EV supervisors get a **bell line and an email once a day from 9 AM IST**: 'Add January's EV folder links for (client)'. Production is not counted until it is added. When next month's folder is already in, nobody is reminded.",
   "**Change.** Each saved folder has **Change**: another link, another location (or the whole client), or the other sheet type. The old folder's rows come out, so nothing counts twice. Do not point last month's folder at the new month: its rows would come out. A sheet formatted to its last row (RangeExceedsLimit) is read 2,000 rows at a time.",
   "**Sheets made ahead** (client card › EV folders). A plan: the folder pattern, the file name pattern, the **working days** (Costa Monday to Friday, Alpha Monday to Saturday) and the **closed days** (like 01-01). On the **make day** (the **15th** by default, **1 to 15** allowed, so always at least 2 weeks ahead) the hourly job makes next month's folder and a sheet a working day. **Make (month) now** does it at once. The blank sheet must hold **no patients** (the plan is refused). A file already there is **never written over**. You and the admins get 'Appointment sheets ready for (month)'."
  ],
  remember:"Folder links, never a file. Add next month's ahead. Last month read until the 5th. New month found by name; else a red card and a 9 AM bell and email. Change takes the old rows out. Sheets made ahead: make day 15th (1 to 15), no patients in the blank sheet, never written over, Make now.",
  source:S("docs/rules/11-eligibility-verification.md (The folders, A new month, Next month ahead, This month left out, Change a folder, Too big, Appointment sheets made ahead) and worker.js (evFolderCron, evFoldersDue, evfolders.save)")},
 {id:"bra-evs-pms",title:"The PMS upload (NAEC): one EV sheet a month",upd:D9,
  keywords:["pms","appointment status report","raw","upload appointments","upload to the sheet","data uploaded to this sheet","please start working","one ev sheet a month","no doubles","same patient","same day","same time","pms status","row note","cancelled","moved","new row","nothing a verifier typed","no patient names","sheet card","open sheet","open folder","work date","worked ahead","costa","alpha","daily sheets","consulted"],
  line:"For a client on the PMS report (NAEC), nobody formats the report by hand: the EV supervisor uploads the raw report every day and Brahmastra adds the appointments to one EV sheet a month.",
  body:[
   "**Upload.** Work › Eligibility Verification › the client › **Upload appointments**: pick the raw **Appointment Status Report**, press **Upload to the sheet**. The page says 'Data uploaded to this sheet. Please start working.' with the sheet's link and the counts. Check the counts, then tell the verifiers to start.",
   "**Safe to upload again.** The same patient, the same day and the same time is **one appointment**, however often it is uploaded. **Nothing a verifier typed is changed**: on a row already there only PMS Status is brought up to date, and an empty **Row Note** gets **Cancelled** when the PMS cancelled it. An appointment moved to another time is a **new row**.",
   "**No patient names in Brahmastra.** The page shows counts and the link only; the names are in the sheet. Every EV tab shows the month's sheet card (Open sheet, Open folder).",
   "**Who.** Only the client's EV supervisors (the accountable one and the two others), who is Consulted on the client's RACI (a team lead or up), and the admin. A client on **daily appointment sheets** (Costa, Alpha) does **not** get the tab: keep their sheets in the folder, or set up Sheets made ahead.",
   "**Counting.** Such a sheet has no DOW column: a row counts in the month of its **Work Date**. Next month's sheet is read from its first upload, not from the 1st."
  ],
  remember:"Upload the raw report daily, Upload to the sheet, check the counts, send the link. Same patient, day and time = one row; nothing typed changes; Cancelled in an empty Row Note; moved = new row. No patient names in Brahmastra. No tab for daily-sheet clients.",
  source:S("docs/rules/11-eligibility-verification.md (The raw PMS report into the month's EV sheet) and app/app.jsx (EvUploadAppts, EvSheetCard) and worker.js (evappt.meta)")}
]}
]};
const at=BRAHMASTRA_TRACKS.findIndex(t=>t.soon);
if(at<0) BRAHMASTRA_TRACKS.push(TRACK); else BRAHMASTRA_TRACKS.splice(at,0,TRACK);

/* EV supervisors and team leads: the lead's day, step by step. Each line: [step (index in BRAHMASTRA_STEPS.evsup), skill (the n of
   EVSUP-AREA-n), question, right answer, 3 wrong answers, why each wrong one is wrong, explanation]. Made-up dates, numbers and IDs only. */
const SS=BRAHMASTRA_STEPS.evsup;
const SC=n=>{ const k=BRAHMASTRA_COMPETENCIES.find(c=>c.track==="evsup"&&c.id.endsWith("-"+String(n).padStart(2,"0"))); return k?k.id:"EVSUP-"+n; };
const addS=(t,l,list)=>list.forEach(a=>BRAHMASTRA_QUIZ.push({c:"evsup",t:t,l:l,s:SS[a[0]],comp:SC(a[1]),q:a[2],correct:a[3],wrongs:a[4],whyNot:a[5],ex:a[6]}));
const T1="Brahmastra EV lead start",T2="Brahmastra EV lead claims",T3="Brahmastra EV lead numbers",T4="Brahmastra EV lead quality",T5="Brahmastra EV lead team",T6="Brahmastra EV lead people",T7="Brahmastra EV lead set-up";

addS(T1,"bra-evs-access",[
 [0,1,"You were just made an EV team lead. Where do you find the Eligibility Verification page and the Escalation tracker?",
  "Under Work ▾, with Needs attention; Claims, Audit, Live, SLA, Reports and Manage ▾ are tabs of their own",["On My day, above the claims","Under Manage ▾, beside Roster","Only through Ctrl+K: an EV lead has no bar"],
  ["My day is the AR biller's list.","Manage holds Team, Note templates, Clients & locations and Files; Roster is the admin's.","Every team lead has the same bar."],
  "One bar for every team lead: Work ▾ · Claims · Audit · Live · SLA · Reports · Manage ▾, filled with EV people for an EV lead."],
 [0,1,"Your manager asks you to change a verifier's usual target and to add a new EV client. Where do you go?",
  "Manage ▾ › Team for the target, and Manage ▾ › Clients & locations › Add client for the client",["Reports › People - Stack Rank for both","The EV page's Production tab for both","Work ▾ › Needs attention for both"],
  ["The stack reads targets; it does not set them.","Production shows targets; a team lead changes them on Manage › Team.","Needs attention lists items waiting on you."],
  "Manage ▾ holds Team, Note templates, Clients & locations and Files."],
 [0,2,"A new verifier says her bar shows only Eligibility Verification and asks where Live and Reports are. What do you tell her?",
  "That is right for a verifier: her bar is Eligibility Verification, plus My tasks when a task is hers and Feedback inbox only for a Feedback reader",["Her account is broken: send Feedback","Ask the admin to give her the team lead bar","Live and Reports are under Settings"],
  ["Nothing is broken.","Live and Reports are lead pages.","Settings holds her password and appearance."],
  "AR, Posting and Submission work is refused for someone only on EV."],
 [0,2,"A verifier asks why My tasks is on her colleague's bar but not on hers. What is true?",
  "My tasks shows only when a team lead has given that verifier a task: give her one and it appears",["Only team leads get My tasks","She must turn it on in Settings","It shows only on Mondays"],
  ["A verifier gets it when a task is hers.","There is no such switch.","There is no such rule."],
  "A verifier (only on EV) has My tasks when a task is theirs."],
 [0,3,"A Payment posting team lead is set as Supervisor 2 (EV backup) on a client card. Her department is not EV. What happens?",
  "Eligibility Verification comes on her menu (under Work) while EV is in the client's scope, and she can upload, set targets and remove files there",["Nothing: only EV department people see the EV page","She sees the EV page but cannot do anything on it","She must be moved to the EV department in Shastra first"],
  ["The EV supervisor and both backups get it whatever their department.","A backup has the same powers as the supervisor there.","No department move is needed."],
  "It opens on her EV client (owner, 22 Dec 2026, 2.211.0)."],
 [0,4,"A manager is Consulted on an EV client's RACI and may edit the client. Can she open that client's EV page?",
  "Yes: a Consulted team lead or above who may edit the client sees its EV page",["No: only EV department people can","Only if she is also an EV backup","Only by asking the admin for a share"],
  ["Consulted managers see it too.","Being Consulted is enough.","No share is needed."],
  "She may also upload the PMS report for that client."],
 [0,5,"A colleague sends you, an EV team lead, a link to an AR claim that was never sent to EV and asks you to reassign it in Inventory & allocation. What do you do?",
  "Ask the AR team lead to act: an EV lead opens only claims sent to EV and has no Inventory & allocation, and the server refuses it",["Ask the admin for the AR department for a day","Use your AR biller friend's login","Report it as a bug on Feedback"],
  ["A department is not changed to dodge the rule.","Never share or use another login.","It is the rule, not a fault."],
  "Not an EV lead's: AR's claims pool, Inventory & allocation, From ledger, repeat denials, TFL / AFL and SAAG reference."],
 [0,5,"You open Claims as an EV team lead and see only a few claims. A colleague says AR leads see hundreds. Is something wrong?",
  "No: Claims for an EV lead lists only the claims sent to EV",["Yes: Sync now to load the rest","Yes: pick All clients","No: the rest are hidden until Monday"],
  ["Sync now reads the EV sheets.","The client box does not add AR claims.","There is no such rule."],
  "The server filters an EV lead's claims to those sent to EV (evClaimSql)."],
 [0,5,"You try to open the posting ledger for an EV client from a link. Brahmastra says 'That is AR's work. You are on Eligibility Verification: you see the EV screens.' What does it mean?",
  "The AR, posting and submission ledgers and month files stay closed for an EV lead; the server refuses them",["Your password ran out","The client has no posting ledger","Try again after the 5th"],
  ["It is a refusal, not a sign-in fault.","The refusal is about who you are.","Dates do not change it."],
  "An EV-only client has no posting or submission ledgers on its card anyway."],
 [0,61,"You uploaded a QA file from the cloud folder on a shared computer and are leaving. A verifier will use the same computer next. What do you do?",
  "Press Sign out: it also ends the file sign-in, so she must do the file sign-in with her own account",["Close the tab: that signs everything out","Leave it open so she can use your files","Ask the admin to remove your access each evening"],
  ["Closing the tab without Sign out does not forget the file sign-in.","Never let someone work under your sign-in.","Sign out is enough."],
  "The file sign-in also ends at the 30-minute sign-out and when the server ends your session."],
 [0,6,"You are accountable for both AR billers and EV verifiers. On Reports › People - Stack Rank, how do you tell who is who?",
  "There is one AR & EV stack with an AR or EV tag beside each name",["There are two separate pages, one per scope","EV people are not on the stack","Ask each person"],
  ["One stack for both.","They are there, tagged.","The tag tells you."],
  "One Heads up box and one stack for both; Live and Audit have the AR / EV switch."],
 [0,6,"You lead AR and EV. You open Audit to check the EV verifiers' QA, but it shows AR's audits. What do you do?",
  "Use the scope switch on Audit and pick Eligibility Verification",["Open the EV page's Upload appointments","Ask for a second account","Wait for the month to close"],
  ["Upload appointments is the PMS upload.","One account is enough.","The switch shows it now."],
  "Live and Audit have the AR / EV switch for a lead over both."],
 [0,7,"As an EV team lead you open Manage › Files to find this month's EV sheets. What happens?",
  "Files says the EV sheets are on the EV page: Eligibility Verification › Data issues › Files",["It lists the EV sheets by day","It is refused with an error","It opens the Roster"],
  ["The EV sheets are not in Manage › Files.","It explains where they are.","Roster is the admin's."],
  "The AR, Posting and Submission month files are in Manage › Files for their teams."],
 [0,7,"A verifier's Shastra record shows the wrong team. You look for Roster on your Manage menu. Is it there?",
  "No: Roster and Data health are the admin's; get the record fixed in Shastra, and Brahmastra reads it",["Yes, under Manage › Team","Yes, under Files","Yes, on the EV page"],
  ["Manage › Team shows targets and accounts, not the roster.","Files holds month files.","The EV page reads the roster; it does not change it."],
  "Brahmastra takes names, status and team from Shastra."]
]);

addS(T1,"bra-evs-morning",[
 [1,57,"It is 9:30. Work › Needs attention, Claims tab, shows Past TAT 2, Almost due 1, Chase the client 0 and Open now 7. What do you do first, and where does a click take you?",
  "Clear the 2 Past TAT first, then the 1 almost due: a click on Past TAT opens the EV page, where Claims from AR / Submission lists them",["Start with Open now: it is the biggest number","Wait: Past TAT claims close by themselves at the end of the day","Click Almost due: it opens the AR claims pool"],
  ["Open now is every claim, late or not. The late ones come first.","Nothing closes by itself. A late claim stays late until it is answered.","Almost due is not a link, and an EV lead has no AR claims pool."],
  "Needs attention's Claims tab: Past TAT, Almost due (under 4 hours left), Chase the client (3 working days with no answer) and Open now. Past TAT and Open now open the EV page."],
 [1,8,"It is 9:40 IST and you sign in for the first time today. A box lists two feedbacks to send and one late task. What is this, and what do you do first?",
  "The morning box: it shows once a day at the first sign-in; work the late and red items on To do first",["A pop-up ad: close it and ignore it","The day summary email: forward it","A Heads up for you from your manager"],
  ["It lists your own work.","The day summary goes out at night.","Heads up is about your people."],
  "To do lists feedback, reviews and one-on-ones to send, stage times over, and missed ones in red first."],
 [1,8,"On To do you see a red line 'Weekly review missed' for one verifier. Can you Delete it to clean the list?",
  "No: lines Brahmastra adds by itself (feedback to send) have no Delete; they go when the work is done, so send the review",["Yes: Delete, with Undo for 8 seconds","Yes, but only on Monday","Ask the admin to remove it"],
  ["Delete is only on your own tasks.","There is no such rule.","Nobody hides missed work."],
  "Missed is the supervisor's miss, emailed with the clients' Consulted and Informed in Cc."],
 [1,9,"Your Production tab shows a red line 'Needs attention · 4 waiting on you'. What is it, and who sees it?",
  "Escalated items, client requests and claims sent back that wait on the team lead; only team leads and up see it, while the dates picked are in this month",["Four verifiers absent today; everyone sees it","Four rows with data issues; verifiers see it too","Four files to upload; only the admin sees it"],
  ["Who is out is on Live.","Data issues has its own red box.","It is the lead's line, not the admin's."],
  "It opens to start of day and now, and the day summary email."],
 [1,9,"You want to check tonight's day summary email before it goes to the client. What do you do?",
  "Open the red Needs attention line on Production and use Preview, or Send me a test",["Wait till tomorrow and read it then","Ask the admin to forward last night's email","Turn the email Off and On"],
  ["You can see it now.","Preview shows today's numbers.","That does not show it."],
  "The fold also shows who gets the email."],
 [1,9,"Under More filters you picked the Recently Verified pill and one verifier. Both tables changed, but Needs attention still shows 6 waiting. What is true?",
  "Correct: Needs attention and the day summary are always the whole client, whatever the filters",["Needs attention is broken: send Feedback","Clear the filters to make it 0","It shows the last verifier picked"],
  ["It is by design.","Filters do not change it.","It is the whole client."],
  "Everything on the page follows the client, the dates and the filters; Needs attention and the day summary do not."],
 [1,9,"To check a client's question you set Date to Week wise and went back to the last week of last month. The red Needs attention line is gone from Production. What do you do?",
  "Nothing is wrong: the line shows only while the dates picked end in this month; set Date back to this month to see it",["Send Feedback: the line was lost","Press Sync now to bring it back","Ask your manager: only managers see it for old weeks"],
  ["It is by design.","Sync now reads the sheets; it does not change which dates are picked.","Nobody sees it for dates in another month."],
  "Needs attention is for team leads and up, and only when the dates picked are in this month."],
 [1,10,"A manager asks you to show 'today's numbers' for the EV team, and you look for the Today block on the EV page. Where do you go?",
  "Live, for today's floor; the EV page has no Today block any more",["Ask the admin to bring the Today block back","The Needs attention › Day summary tab","Last month's Production breakdown"],
  ["It was removed on purpose: do not bring it back.","That tab is gone since page 2.273.0.","Last month is not today."],
  "The red Needs attention line shows start of day and now."],
 [1,10,"You look for the Day summary tab in Needs attention to read yesterday's numbers. What is true?",
  "Needs attention has had no such tab since page 2.273.0: read the email, or Preview it from the Needs attention line or the client card",["It is under Reports › SLA","Ask a verifier to send you the numbers","It moved to My tasks"],
  ["SLA is its own tab with KPIs.","The email has them.","My tasks holds tasks."],
  "Owner, 26 Dec 2026: no Day summary tab in Needs attention."],
 [1,35,"A verifier asks you a doubt about which Form Type to use for a plan with frequency limits. You are not sure. What do you do?",
  "Send it up to the person above you from Ask a doubt; the answer goes back to her and to you",["Ignore it until she asks again","Tell her to ask the VP","Close it with Got it"],
  ["Doubts must be answered.","Verifiers never ask a manager or above.","Got it is hers to press."],
  "Ask again comes back to you, not to the manager who answered."],
 [1,35,"Where do you answer the doubts your verifiers send you?",
  "On Ask a doubt, in the list from your team; a line for each waiting doubt is on your To do",["By email","In My note","On the Feedback tab"],
  ["Ask a doubt sends no emails.","My note is private.","Feedback is for Brahmastra problems."],
  "Only the people a doubt was with can read it, not the admin."]
]);

addS(T2,"bra-evs-claims",[
 [2,53,"A Payment posting poster sent a claim to EV with Need assistance from EV. It is in your Claims from AR / Submission card. What do you do?",
  "Open claim (read only), check eligibility on the portal, then Done ▾ › Back to who sent it, with a note of the dates, primary or secondary and a reference",["Add an AR note on the claim and change its status","Mark it Completed on the Posting desk","Email the poster the result"],
  ["The claim is read only for EV.","The desk is not yours.","The answer goes in Brahmastra, on the timeline."],
  "Back on the desk it shows EV answered with your note."],
 [2,53,"You type 'done' as the note on Done ▾ and Send back stays grey. Why?",
  "The note needs at least 8 characters, a few words of what EV found",["Done ▾ is broken: refresh","You must pick Posting first","Only the client's EV person can send"],
  ["It is the rule.","Back to who sent it is fine.","You are the EV person."],
  "For example: Verified on portal: active 01/01/2026 to 12/31/2026, primary, ref 55412."],
 [2,53,"In Done ▾, which place is picked when you do not change it?",
  "Back to who sent it, with the sender's desk in brackets",["AR biller","Posting","Nobody: you must pick"],
  ["AR biller is a choice, not the default.","Posting is only one of the choices.","The default is set."],
  "Send it to: Back to who sent it, AR biller, Submission or Posting."],
 [2,54,"Your check shows the patient's plan ended. AR must bill another payer, but Submission still has an open step on the claim. What do you pick?",
  "Done ▾ › AR biller with your findings: it goes first on the biller's list today, and the desk closes its step as 'EV: needs AR'",["Posting, so someone sees it","Open an escalation instead","Email the biller and leave the hand-off open"],
  ["Another desk is refused while one still has the claim.","Answer the hand-off itself.","The hand-off and its TAT stay open."],
  "AR biller: first on the AR biller's list today."],
 [2,54,"An AR team lead sent the claim to EV from Needs attention › Review. You answer it. Where does Back to who sent it take it?",
  "To the AR biller, because a team lead's review sent it",["To the team lead's My tasks","To Posting","Nowhere: it closes"],
  ["It is not a task.","Posting did not send it.","It goes on with your note."],
  "When the desk that asked has finished since, it goes to the AR biller too."],
 [2,54,"You pick Posting for a claim that Submission still holds. What happens?",
  "It is refused: another desk cannot take it while one still has the claim",["Both desks get it","Posting gets it and Submission loses it","It goes to the admin"],
  ["Only one desk holds it.","Submission keeps it.","There is no such route."],
  "Send it back to who sent it, or to the AR biller."],
 [2,55,"A claim was sent to EV 20 working hours ago. A colleague says no clock runs while it is with EV. What is true?",
  "The EV card has its own Due, 24 working hours from the send by default, and the sending desk's step also keeps running: answer it before the Due",["The TAT stops until EV answers","EV has 72 working hours","There is no TAT on EV claims"],
  ["Both clocks run.","The EV step's Due is 24 working hours by default.","The Due turns red when late."],
  "A desk cannot send the same claim to EV twice."],
 [2,55,"You are an EV-only team lead. The bell and the red bar say there are late claims. Which claims are they?",
  "Claims sent to EV past their TAT on your clients only, never Posting, Submission or AR; the link opens Needs attention",["AR's past-TAT claims","Every late claim of the company","Posting claims waiting on EOBs"],
  ["You are told only about EV's.","Only your clients.","Not Posting's."],
  "Clear the oldest first with Done ▾."],
 [2,55,"Three claims wait on your card: Due today 11:00, Due yesterday (red), Due tomorrow. Which one first?",
  "The red one, already late; then the one due today",["The one due tomorrow, it is newest","Any order: the TAT stops with EV","The one with the biggest amount"],
  ["Oldest first.","The TAT keeps running.","The due time decides."],
  "A Due in red is already late."],
 [2,56,"A biller asks you to check a claim number that was never sent to EV, and Brahmastra refuses to open it. What do you do?",
  "Ask the biller or their team lead to send it to EV if it needs a check: an EV lead opens only claims sent to EV",["Open it from the AR pool","Ask the admin for AR access","Search it on Inventory"],
  ["There is no AR pool for you.","The rule stays.","No Inventory for an EV lead."],
  "AR sends it from Needs attention › Review › Back to the department › EV."],
 [2,56,"Your Claims page shows a claim marked as sent to EV yesterday and now done. What is true?",
  "Claims lists the claims sent to EV; its history shows what EV answered",["It is an AR claim you may work","You may change its SAAG","It will be deleted tonight"],
  ["You see EV's claims, not AR work.","SAAG is AR's.","Nothing is deleted."],
  "Done · 30 days on the EV page card shows what was answered."]
]);

addS(T3,"bra-evs-count",[
 [3,11,"10:15 IST: the Production numbers look the same as last night, but your verifiers say they worked 40 rows since. What do you do?",
  "Look at the sync line's Last read; if it is old, or a verifier just saved, press Sync now",["Upload the day's sheet by hand under Files","Ask the admin to restart Brahmastra","Send feedback to the verifiers for no work"],
  ["A second source to clean up when the folder is set.","Nothing to restart.","They did work: the read is what to check."],
  "The sheets are read every 3 minutes, only changed files."],
 [3,11,"A verifier fixed 12 rows in the sheet two minutes ago and wants to see them counted. What is true?",
  "Press Sync now on the EV page (or Read now on the client card); otherwise the next read within 3 minutes counts them",["Nothing counts until tomorrow","She must upload the sheet again","Only the admin can sync"],
  ["Reading is every 3 minutes.","The folder is read by itself.","Anyone who sees the client's EV page can."],
  "The page refreshes by itself every 3 minutes."],
 [3,11,"It is month end and 60 sheets changed at once. Sync now says 'The rest is read in the next minutes.' What does it mean?",
  "At most 25 changed files are read a run; the rest follow in the next runs: wait and check Last read",["The rest of the sheets are lost","You must upload them by hand","The folder is wrong"],
  ["Nothing is lost.","They are read by themselves.","It is just more files."],
  "One read of a folder at a time."],
 [3,12,"The sync line on a client is red: 'No appointment sheets folder link is saved for this month or next month.' There is no Sync now. What do you do?",
  "Add this month's appointment sheets folder on the client card, EV folders",["Press F5 until Sync now shows","Ask verifiers to email their sheets","Upload every day's sheet by hand"],
  ["No link, no read.","Not needed: the folder is read.","Hand upload is only for a client with no folder at all."],
  "Admins and the client's supervisors set the folders."],
 [3,12,"The sync line shows an error and the client card says the folder was not found. What happened, and what is true?",
  "The folder was moved or deleted in the cloud folder; the rows already read stay; save the new folder link",["All the month's rows are deleted","Brahmastra deleted the folder","The verifiers' targets reset"],
  ["Rows already read stay.","Brahmastra never deletes your folder.","Targets do not change."],
  "Use Change on the saved folder for the new link."],
 [3,13,"A verifier put tomorrow's appointment date in the DOW column, so her rows say 'DOW after today'. What do you tell her?",
  "DOW is the day she did the work: put today's date in DOW; at the next read the rows count today",["Leave it: it counts tomorrow by itself","Change the appointment date instead","Brahmastra counts on the appointment date anyway"],
  ["Until fixed it stays red, not counted.","The appointment date is not the work day.","It counts on the DOW."],
  "January appointments verified on 22 December count on 22 December."],
 [3,13,"On 22 December your team verified 300 January appointments. In which month do they count?",
  "December, on 22 December: a row counts on its DOW, in the DOW's month",["January, on the appointment dates","Half in each month","Not at all until January"],
  ["Never on the appointment date.","There is no split.","They count now."],
  "Appointment date wise shows the same rows under January, but they still count, with their target, on 22 December."],
 [3,14,"Two verifiers with the same first name both wrote only that first name in the verifier cell of an old sheet with no Emp ID column. What happens to those rows?",
  "They wait under Data issues: a first name counts only when exactly one person in the EV lead's span has it; have them type their Emp ID",["Brahmastra splits them between the two","They go to the senior one","They count for the team lead"],
  ["A shared name is never guessed.","There is no such rule.","They belong to whoever worked them."],
  "An Emp ID always wins."],
 [3,14,"A verifier cell holds two first names with a slash between them, and both are people on your EV team. Who gets the row?",
  "The last name that is a person on the team",["The first name in the cell","Both, half each","Nobody: it is a data issue"],
  ["The last one wins.","One person gets it.","It is read as the last one."],
  "A name that matches two people is still not guessed."],
 [3,14,"Verifiers typed 'PHC 245' and 'phc-245' in the Emp ID column. Do you need them to fix it?",
  "No: a space or a dash is read the same, as PHC245",["Yes: those rows are not counted","Yes: only capitals count","Only the dash one"],
  ["They count.","Case does not matter.","Both are read the same."],
  "Rule 2.214.0: 'PHC 100' is PHC100."],
 [3,15,"A patient had an appointment on 05/04/2026 and a follow-up on 05/12/2026, and a verifier worked both on one DOW. What counts?",
  "Two pieces of work: both rows count",["One: the second is the same work twice","None until you check","Only the first appointment"],
  ["The appointment dates differ, so it is not the same work.","They count by themselves.","Both count."],
  "The same Emp ID, day, patient, form type and appointment date twice is 'the same work twice'. Different appointment dates are two pieces of work."],
 [3,15,"A verifier asks why her Recently Verified rows are missing from 'Total excl. RV'. What do you tell her?",
  "RV is counted, but kept out of the excl. RV totals because it is not a fresh verification",["RV rows are thrown away","RV counts twice","She must retype them as Full Breakdown"],
  ["They are in the incl. RV totals.","They count once.","Never change a form type to raise a number."],
  "The day summary's Production % is excl. RV."],
 [3,15,"Thirty rows are marked Urgent. Do they count more than other rows?",
  "No: Urgent (FYI) is for information only; an urgent row counts once",["Yes, twice","Yes, half a row more","They do not count"],
  ["Counted once.","There is no bonus.","They count."],
  "Rows on an Urgent Request sheet count as production too."],
 [3,16,"Under More filters you picked the Short Form pill, saw low numbers, and then sent the team a note that the month is weak. What went wrong?",
  "A form type picked changes both tables on the page; press Clear the filters before you read the month",["Short Form is not counted","The numbers were wrong","Nothing: the pill only changes one table"],
  ["It is counted.","They were the filtered numbers.","It changes everything on the page."],
  "Do not download the filtered table as the month's total."],
 [3,16,"You filtered to one location and want the whole client's month again. What do you do?",
  "Press Clear the filters (or pick Every location under More filters)",["Change the Date box","Sync now","Sign out and in"],
  ["The dates are not the location filter.","Sync reads sheets.","Not needed."],
  "On show: Client and Date. Under More filters: location, team, verifier, insurance, status and the form type pills."],
 [3,17,"On top of Production breakdown a line says 'Not counted: 48 pending, 6 rows to fix.' What do you do?",
  "Press See Data issues: Pending appointments by date shows the sheets; chase the red dates first, and get the 6 rows fixed in the sheet",["Nothing: pending rows count by themselves","Delete the 48 rows","Raise the targets"],
  ["Pending rows are not counted until worked.","Never delete rows.","Targets do not fix pending work."],
  "Pending: no Status and no DOW. With a day, week or dates picked the line says 'Not counted (whole month)'."],
 [3,17,"In Verifier performance one row says 'not in Shastra' under the name. What does it mean, and what do you do?",
  "Shastra does not know that ID: check the Emp ID typed, and if it is right get the person's Shastra record fixed",["The person is on leave","The person is a new admin","Ignore it: it counts anyway"],
  ["Leave shows in attendance.","Admins are not verifiers.","Those rows are not counted."],
  "Time on floor, Break and Idle time come from the Shastra floor feed."],
 [3,17,"A verifier asks why her Time on floor in Verifier performance is lower than her hours in the office this month. Where do Time on floor, Break and Idle time come from, and for which days?",
  "The Shastra floor feed, only for the days with work on the sheets in the dates picked",["The appointment sheet, for every row","What the verifier types, for the whole month","The Shastra floor feed, for every day present in the month"],
  ["The sheet has the work, not the time.","Nobody types them.","Since 2.245.0 it is only the days with work on the sheets, so time, production and target are for the same days."],
  "Time, target and achieved are for the days with work on the sheets."],
 [3,18,"It is December. Your manager wants each verifier's totals incl. and excl. RV for 1 July to 30 September. Where do you get it?",
  "On the EV page set Date to From and to dates, 1 July to 30 September: Production breakdown shows one line a person for those dates; ⬇ Excel downloads it",["Production breakdown: pick Last 3 months in its box","Reports › SLA","Data issues › Files"],
  ["That box is gone: the Date box on top picks the period.","SLA shows KPIs.","Files lists sheets."],
  "From and to dates can cross months, up to one year. DOW wise no day after today can be picked. Rows to fix, pending and Files still show the whole month of the last day picked."],
 [3,18,"NAEC's Production breakdown has a column for each status, and only Total and Avg / day, with no incl. RV and excl. RV pair. Is it broken?",
  "No: a client whose sheets have no form type gets a column for each status, with Total and Avg / day",["Yes: report it","Yes: the filters hide them","Sync now brings them back"],
  ["It is by design.","Filters do not do this.","Sync reads sheets."],
  "Present days, Days worked and Urgent (FYI) are still there."],
 [3,59,"On Monday the client asks how many of next week's appointments are already verified and how many are still pending. What do you do on the EV page?",
  "Pick Appointment date wise and set Date to next week: Production breakdown shows the counted work for those appointment dates and says 'Still pending on these appointment dates: N.'",["Stay DOW wise and pick next week","Open Quality and pick next week","Add up the daily sheets by hand"],
  ["DOW wise cannot pick a day after today, and it counts by the day the work was done.","Quality has no such choice: an audit has its own date.","The page does it."],
  "Appointment date wise shows the same counted rows by the date of the appointment. Dates after today can be picked then."],
 [3,59,"You picked Appointment date wise and Verifier performance shows only User, Production, Days worked and Worked on (DOW). Your manager asks for Achieved. What do you do?",
  "Pick DOW wise: time, target, achieved and quality belong to a working day and show only there",["Send Feedback: the columns are lost","Work it out as Production divided by Present days","Open the Quality tab"],
  ["The page says to pick DOW wise to see them.","Achieved is against the target of the days worked, by DOW.","Quality shows audits, not Achieved."],
  "The card says: 'Time, target, achieved and quality belong to a working day: pick DOW wise to see them.'"],
 [3,59,"At 6 PM the client asks how many verifications your team did today. The page is on Month wise. What do you do?",
  "Set Date to Day wise (it starts on today): both tables show today's counted work; the ‹ arrow goes to yesterday",["Take the month's total and divide it by the days so far","Open Live and count who was working","Pick From and to dates and type next month's dates"],
  ["That is an average, not today's count.","Live shows the floor, not the counted rows.","DOW wise a day after today cannot be picked."],
  "Date: Day wise, Week wise (Monday to Sunday; this week ends today), Month wise or From and to dates (at most one year)."],
 [3,60,"A verifier helped another client most of the month. Her Production breakdown line shows Present days 16.5, Days worked 4, Total incl. RV 51. What is her Avg / day incl. RV, and why?",
  "About 12.8: the average a day uses Days worked, so days on another client do not pull it down",["About 3.1: 51 over 16.5 days present","51: the total is the average","25: the average is her target"],
  ["That was the old way. The average uses Days worked now.","It is divided by the 4 days worked.","The average is her work, not her target."],
  "Present days: from Shastra, every day in. Days worked: the days with work on the sheets, a half day is 0.5; the average a day uses them."],
 [3,60,"With Week wise picked, a verifier's Target on Verifier performance reads 100 though her daily target is 25. She was in the office 5 days. Why 100?",
  "Target is the daily target for each day worked: she has work on the sheets on 4 days (the hover says '25 a day, 4 days')",["Someone changed her target to 20","A week always counts 4 days","The fifth day is added on Sunday"],
  ["The hover shows 25 a day.","It counts her own days worked.","A day with no work on the EV sheets adds no target."],
  "Achieved is Production against that Target. A half day in Shastra is half a target."],
 [3,61,"You press ⬇ Excel on Production breakdown to send your manager the week's numbers. What does Brahmastra keep about it?",
  "A line for the admin and the VP: your name, the time, the file's name, how many rows and the client, never what is in the file; the download does not wait",["Nothing: EV downloads are not recorded","A full copy of the file, for the admin","Nothing until your manager approves the download"],
  ["Every CSV or Excel download is recorded, EV too.","Only the name, the rows and the client are kept, never the contents.","Nothing is approved or blocked: it downloads at once."],
  "The file is named for the dates picked, for example the week's two dates."]
]);

addS(T3,"bra-evs-issues",[
 [4,19,"Data issues shows '13 rows not counted, not on the EV team in Shastra' for a verifier whose Emp ID is right. What do you do?",
  "Get her Shastra record fixed (department and Reports to on the EV team); the rows count at the next read with nothing typed again",["Retype her rows under another verifier's Emp ID","Raise her target to make up for it","Remove the whole file from the month"],
  ["The work would count for the wrong person.","A target does not count rows.","That takes everyone's rows out."],
  "The rows stay listed in red until then."],
 [4,19,"A verifier asks you to delete her wrong rows in Brahmastra. What is true?",
  "Nothing is deleted in Brahmastra: she fixes the rows in the sheet (Open sheet), then Sync now",["You delete them under Rows to fix","The admin deletes them","They vanish after 3 days"],
  ["There is no delete.","Nobody deletes rows.","They stay until fixed."],
  "Nothing is ever thrown away."],
 [4,19,"The red box lists 9 lines and you need the sheet for one of them. Where is the link?",
  "Each line has links to its own appointment sheets; Show all opens every line",["Only the admin has links","In the day summary email","On Live"],
  ["Every line has them.","The email has no links to sheets.","Live shows the floor."],
  "Errors by sheet lists each sheet with its kinds of error."],
 [4,19,"A verifier wants to check that her 210 rows this month were all read. Where does she look?",
  "Data issues › Counted rows, with Month wise picked: every counted production and QA row for the dates picked, with a DOW filter and Download",["Files","Quality","SLA"],
  ["Files lists sheets, not rows.","Quality lists audits.","SLA shows KPIs."],
  "Counted rows: every row behind the numbers."],
 [4,19,"You picked Day wise for today. Production shows 40 counted, but Data issues still lists 22 rows to fix from last week. What is true?",
  "Rows to fix, pending appointments and Files are always the whole month of the last day picked; only the counted rows follow the dates",["The Date box is broken: send Feedback","Press Clear the filters to hide them","Those 22 rows were counted today"],
  ["It is by design: the page says 'All of (month), whatever the dates picked.'","Filters do not hide rows to fix of other days.","Rows to fix are not counted until put right in the sheet."],
  "Get the 22 rows fixed in the sheet, then Sync now."],
 [4,19,"In December a verifier did 40 rows for January 2027 appointments, and DOW wise her December count is right. But Appointment date wise for January 2027 shows only 25 of them. What do you do?",
  "Pick DOW wise for December and open Counted rows: the Appointment date column shows the wrong year on the 15 rows; get the year corrected in the sheet, then Sync now",["Pick January 2026 in Appointment date wise: the 15 rows show there","Change the DOW of the 15 rows to January 2027","Ask the admin to move the rows to January 2027"],
  ["They do not. Appointment date wise only finds work done up to 4 months before the appointment, so a row with a wrong year shows under no month.","The DOW is the day the work was done, and it is right.","Nothing is edited in Brahmastra: the fix is in the sheet."],
  "Counted rows show two dates for each production row: DOW and Appointment date. A wrong year takes the row out of Appointment date wise, not out of DOW wise."],
 [4,20,"The red box shows 30 rows with 'no name and no status' for yesterday's appointments. What are they, and what do you do?",
  "Not worked: a patient row with no name and no status; get them worked or closed in the sheet",["Pending: wait","Delete them so the red box goes","They count already"],
  ["Pending is no Status and no DOW in a DOW sheet.","Never delete rows.","They are not counted."],
  "A truly blank row (no patient at all) is skipped."],
 [4,20,"A verifier typed a whole day twice in a second file. The month shows rows as 'the same work twice'. What do you do?",
  "Have the duplicate file (or rows) removed from the folder; the rows go out at the next read",["Lower her target","Leave it: it counts once","Remove the right file"],
  ["Targets do not fix data.","Fix the sheet anyway.","Remove the copy, not the original."],
  "A hand-uploaded file is taken out with Remove under Data issues › Files."],
 [4,20,"Rows show 'No DOW': each has a Status but an empty DOW. What do you tell the verifier?",
  "Fill the DOW with the day the work was done; the rows count at the next read",["Clear the Status so they are pending","Put the appointment date in DOW","Nothing: they count anyway"],
  ["The work was done.","The DOW is the work day.","They are not counted."],
  "No DOW and DOW after today are red, not counted, until fixed."],
 [4,21,"Data issues shows 12 rows with no Status and no DOW for tomorrow's appointments. Are they data issues?",
  "No: they are pending, not counted and not data issues; watch them under Pending appointments by date",["Yes: escalate them","Yes: delete them","They count as half"],
  ["Not an issue.","Never delete.","Pending rows count when worked."],
  "Act when their date turns red."],
 [4,21,"Pending appointments by date shows a date in red. What does it mean?",
  "The appointment date has passed and rows still have no Status and no DOW: chase that sheet now",["The sheet is broken","The rows were counted twice","The folder is missing"],
  ["Red is about the date.","Twice is another issue.","The rows were read."],
  "Each line has Open sheet."],
 [4,22,"A client has no folder link yet and the verifiers emailed you a finished sheet. What can you do?",
  "Upload it by hand on Data issues › Files (Production), since the client has no folder",["Paste the rows into the red box","Ask a verifier to upload it","Wait for the 5th"],
  ["There is no such box.","Verifiers cannot upload.","Upload now."],
  "Hand upload is only for a client with no folder."],
 [4,22,"You uploaded a production file by hand, found mistakes, fixed it and want to load it again. What happens?",
  "Sending the same file and sheet again replaces its rows, so the month never doubles",["The month counts both","It is refused","You must Remove it first or it doubles"],
  ["It replaces.","It is accepted.","Not needed."],
  "Remove takes a file's rows out of the month."],
 [4,23,"A day's sheet was copied by mistake into the folder, so the folder now has two copies. What do you do?",
  "Take the extra copy out of the cloud folder; its rows come out at the next read",["Upload the original by hand too","Change the client's target","Ask Brahmastra to pick one"],
  ["That adds a third source.","Not about targets.","Remove the copy."],
  "A file taken out of the folder takes its rows out."]
]);

addS(T4,"bra-evs-quality",[
 [5,58,"Your manager wants each verifier's QA this month across all your EV clients, only for the verifiers under you. Where do you look?",
  "Audit › Dashboard with Month wise in its Dates box: every verifier with production and QA, with the team lead filter set to you",["Audit › Rebuttals","Reports › Sasha's Third Eye","Manage › Files"],
  ["Rebuttals says 'in process' for EV: there is no rebuttal list for EV.","Third Eye says 'in process' for EV and points to Audit.","Files says the EV sheets are on the EV page."],
  "Audit for EV opens the EV audit: the Dashboard has filters for client, dates, team lead, show and search. Rebuttals and Rework are 'in process' for EV."],
 [5,58,"A new EV team lead opens Manage › Note templates and Reports › Sasha's Third Eye, and both say 'in process' for Eligibility Verification. She thinks her access is broken. What do you tell her?",
  "Nothing is broken: those are not built for EV yet. EV notes are typed on the appointment sheets, and the EV audit scores are on Audit",["Ask the admin to give her the AR bar","Send Feedback: the pages failed to load","Use another team lead's sign-in to see them"],
  ["Her bar is right. The AR bar would not build them for EV.","'In process' is a message, not an error.","Never use someone else's sign-in."],
  "Third Eye, Note templates, Files, and Audit's Rebuttals and Rework say 'in process' for EV. Each one says where to go instead."],
 [5,58,"On Audit › Dashboard you picked Day wise for yesterday. The card reads 'No audit on the dates' 9 and no row is red. Your manager asks if 9 verifiers have a QA gap. What do you tell her?",
  "One day cannot say: an audit counts on its audit date; pick Month wise, where QA not done is red and worked out on the whole month",["Yes: all 9 have QA not done","No: a card that is not red means all 9 passed","The Dashboard is broken: use Rebuttals"],
  ["QA not done is a whole month's, not a day's.","No audit dated that day is not a pass.","Rebuttals says 'in process' for EV."],
  "The Dates box on Audit has Day wise, Week wise, Month wise and From and to dates."],
 [5,24,"With Month wise picked, Quality shows a verifier with 340 verifications in a red row 'QA not done'. What is true and what do you do?",
  "It is an auditing gap, not 0%: she needs at least 17 audits (5%, rounded up); send that to the EV auditor",["Give her feedback for a 0% score","Audit 5 rows: some sample is enough","Audit her rows yourself to fill it"],
  ["There is no score yet.","The minimum is 5% of her work.","Only if you are her auditor and not doing that work."],
  "QA not done rows are listed first, never 0%."],
 [5,24,"You want only the verifiers still short of audits. What do you do on Quality?",
  "With Month wise picked, click the Still to audit card: it filters the table",["Download and sort in Excel only","Pick a form type pill","Open Live"],
  ["The card filters the page.","Pills filter production.","Live is the floor."],
  "QA not done is a card that filters too."],
 [5,24,"To plan this week's audits you picked Week wise on Quality. Needed at 5% and Still to audit are gone, no row is red, and some rows say 'No audit dated on these dates' in grey. What do you do?",
  "Set Date to Month wise: QA not done and the 5% still to audit are worked out on the whole month",["Send Feedback: Quality lost its columns","Give feedback to the verifiers with a grey row","Pick Appointment date wise to bring the columns back"],
  ["It is by design: both belong to a whole month.","A grey 'No audit dated on these dates' is not a fail and not QA not done.","Quality has no DOW wise or Appointment date wise choice."],
  "Work counts on its DOW, an audit on its audit date."],
 [5,24,"A verifier scored 94.8% for the month. What colour is it, and what is the pass mark?",
  "Red: the pass mark is 95%",["Green: anything over 90% passes","Amber: 94% to 97% is amber","No colour until 100 audits"],
  ["The pass is 95%.","Amber is 95% to under 97%.","It is shown from the first audit."],
  "Green from 97%."],
 [5,25,"Costa's audits are on the shared Dental QA sheet but do not show on Costa's Quality tab. What do you check?",
  "The Client column on those rows ('Costa - Great Falls' counts as Costa) and that Costa's QA folder points at this month's QA folder; then Sync now",["Upload the QA sheet to every client by hand","Leave the Client column blank","The auditor's name"],
  ["Not needed with the folder.","A blank Client goes nowhere.","The Client column decides."],
  "A client keeps only rows whose Client names it."],
 [5,25,"An auditor marks 1 on Dual Coverage Verified for a verifier's row. What is true?",
  "It is an error on a fatal check: the fatal ones are Form Uploaded in PMS, TAT Maintained and Dual Coverage Verified",["It is a pass: 1 means the check was done","It is a non fatal error","It does not change the score"],
  ["On the sheet 1 means an error, 0 no error.","Dual Coverage Verified is fatal.","Final Score % takes the errors in."],
  "9 checks marked 1 (error) or 0; Final Score % is the score."],
 [5,25,"An auditor wants to change a score in Brahmastra because a formula looks wrong. What do you tell her?",
  "Scores are not typed in Brahmastra: Final Score % comes from the QA sheet; fix the 1s and 0s in the sheet, then Sync now",["Type the right score on Quality","Ask the admin to edit the table","Delete the audit"],
  ["Nothing to edit there.","Nobody edits it.","Fix it in the sheet."],
  "The sheet's formulas are locked."],
 [5,26,"You are the EV team lead over three dental clients and want one view of every verifier's QA. What do you do?",
  "On Quality pick All EV clients (team leads and the admin have the switch)",["Open each client and add up by hand","Ask a verifier for the board","Use Production"],
  ["The switch does it.","Verifiers do not see it.","Production is the work."],
  "This client shows the one client picked."],
 [5,27,"Two verifiers have no audit, three are near 5%. The auditor has time for 20 audits today. Who comes first?",
  "The two with no audit ('QA not done'), then whoever is still furthest from 5%",["The best performers","Whoever the auditor likes","Only the three near 5%"],
  ["Sampling is by need.","It is by the numbers.","The no-audit people first."],
  "Still to audit says how many each needs."],
 [5,27,"Your auditor is short this week and you, the team lead, also verify some rows. Can you audit your own rows to reach 5%?",
  "No: nobody audits their own work; the client's EV auditor (step 6) does",["Yes, any lead can","Yes, if you note it","Only on Fridays"],
  ["Never your own work.","A note does not change it.","There is no such rule."],
  "Who does that work cannot be picked as its auditor."],
 [5,27,"A verifier made 41 verifications. How many audits does she need for 5%?",
  "3 (5% of 41 is 2.05, rounded up)",["2","5","1"],
  ["It is rounded up.","5% is not 5 audits.","Too few."],
  "Needed at 5% = production x 5%, rounded up."],
 [5,28,"QA insights say 'Auditors score differently: one averages 91% and the other 98%. Worth a calibration round.' What do you do?",
  "Hold a calibration round: both auditors mark the same rows on the 9 checks and agree how each is marked",["Average the two and move on","Change the scores in Brahmastra","Tell verifiers to avoid one auditor"],
  ["The gap stays.","Scores come from the sheet.","That is not fair."],
  "The line shows when auditors are 3 points or more apart."],
 [5,28,"QA insights say 'Repeat error: a verifier made Dual Coverage Verified 3 times. Needs one-on-one feedback.' What do you do?",
  "Hold a one-on-one with her on that check and record it in her feedback",["Nothing: it is only a note","Lower her target","Move her to another client"],
  ["It asks for action.","Targets are about work.","The error goes with her."],
  "A repeat error is one check marked 2 or more times."]
]);

addS(T5,"bra-evs-floor",[
 [6,29,"You lead both AR billers and EV verifiers. On Live you see only AR people. What do you do?",
  "Use the scope switch on top of Live and pick Eligibility Verification (or All my people)",["Open the EV page for today's floor","Ask for a second account","Wait: EV people show after 12:00"],
  ["The EV page has no Today block.","One account is enough.","There is no such rule."],
  "The switch shows because your people are in more than one scope."],
 [6,29,"An EV-only team lead asks why she has no scope switch on Live. What is true?",
  "The switch shows only when your people are in more than one scope; hers are all EV",["It is broken","Only managers get it","It is in Settings"],
  ["By design.","A lead of two scopes gets it.","It is on the page."],
  "A team lead of one scope never sees it."],
 [6,29,"A verifier is sick today but Shastra has nothing yet. What do you do on Live?",
  "Mark her Out today on Live",["Lower her monthly target","Remove her from the client","Nothing"],
  ["Out today is the day's mark.","She stays on the client.","Mark it so the floor is right."],
  "Live shows who is in, working, idle and out."],
 [6,30,"A verifier is on OJT until the 20th and cannot reach the client default of 25. What do you do?",
  "On Manage › Team set her usual target (for example 15) from today, with the comment 'On OJT until the 20th'",["Change the client's default target for everyone","Save without a reason","Change it on the EV page Targets box"],
  ["That changes every verifier.","A comment is a must.","That box is for helpers from another desk."],
  "The change shows under her target, in History and to her."],
 [6,30,"The clinic is closed on Friday but your verifiers will work only half the usual volume on Thursday. How do you set Thursday?",
  "Set one day's target on Manage › Team for Thursday (with a comment); it wins over the usual one for that day",["Change the usual target for the month","Set 0 for the whole week","Tell them to skip the sheet"],
  ["The usual target holds every day.","Only that day changes.","The work still counts."],
  "A day's target of 0 means nothing is expected."],
 [6,30,"You saved a target change and someone asks where the reason is kept. What is true?",
  "The comment shows under the target, in History and to the person; every change is kept",["Nowhere: it is only for you","Only in the day summary","Only the admin sees it"],
  ["It is kept and shown.","It is on the Team page.","The person sees it too."],
  "Nobody sets their own target."],
 [6,31,"An AR biller helps on EV for two weeks and you want her EV target at 20 a day. Where do you set it?",
  "EV › Data issues › Files › Targets of people from another desk › Change: 20, with the reason",["Manage › Team","Ask her to type her own","Leave the Why box empty"],
  ["She is not on the EV team, so Team does not have her.","Nobody sets their own.","Save stays off without a reason."],
  "The change is kept in Every target change made here."],
 [6,31,"You are an EV team lead who also verifies rows. You try to lower your own target on the EV page. What happens?",
  "Your row shows 'your own' with no Change button: ask your manager to change it on Manage › Team, with a reason",["A backup changes it with no reason","Edit it in the sheet","It is a bug"],
  ["A reason is always needed.","Targets are not in the sheet.","It is the rule."],
  "Nobody changes their own target."],
 [6,31,"Where can you read every EV target change made for helpers on a client, with who made it?",
  "Every target change made here, under Data issues › Files: when, month, verifier, from, to, why and by whom",["The SLA tab","The day summary email","The Quality tab"],
  ["SLA shows KPIs.","The email has no change log.","Quality shows QA."],
  "Changes made on Manage › Team are in its History."],
 [6,32,"Before today a verifier was present 18 days in Shastra, but has work on the EV sheets on 12 of them (one of the 12 was a half day in Shastra). Her target is 25 every day. What is her Expected?",
  "287.5 (11.5 days worked x 25): EV's target counts on the days with work on the sheets",["450","300","275"],
  ["That is the 18 days present. EV does not use them any more.","A half day in Shastra counts 0.5.","The half day still counts, as 0.5."],
  "For EV, Expected is the target of each DOW day (a day with work on the EV sheets), a half day in Shastra 0.5. Manage › Team shows N days worked."],
 [6,32,"On Manage › Team a verifier shows 30 of 30 · 2 days worked, but she was in the office 8 days this month. A Submission lead says her own people show days present. Is the EV line wrong?",
  "No: for EV the month counts the target of the DOW days, the days with work on the EV sheets; other desks use days present",["Yes: ask the admin to fix her attendance","Yes: press Sync now to bring the 8 days","No: EV counts only the last 2 days of any month"],
  ["Shastra's attendance is not what EV's target counts.","Sync reads sheets; the 2 days are right.","It counts every day with work on the sheets."],
  "The note under the EV table says the month counts the target of the DOW days, the days with work on the sheets."],
 [6,32,"A new EV client has no EV target set and a verifier has no target of her own. What target does Brahmastra use?",
  "25 a day, the default until a target is set",["0","100","Her average so far"],
  ["Something is expected.","There is no such default.","The target is not her average."],
  "The client default is changed on the client card, with a comment."],
 [6,33,"You need two verifiers to recheck 80 Not Eligible rows from last week within 24 working hours. How do you give it?",
  "Needs attention › Team tasks › + Add task: scope Eligibility (EV), TAT 24 working hours, count 80, both verifiers with 40 each",["Email them the list","Write it in My note","Add it as a data issue"],
  ["Tasks are tracked in Brahmastra.","My note is private.","Data issues are read from sheets."],
  "They update it on My tasks; their updates come to you."],
 [6,33,"A verifier says she got no 10:00 reminder email for the EV task you gave her. What do you tell her?",
  "That is by design: Eligibility (EV) tasks are left out of that email; she sees the task and its TAT bar on My tasks",["Recreate it as Other so it is emailed","Track it outside Brahmastra","It was not saved"],
  ["Do not change the scope to dodge it.","Keep it in Brahmastra.","It is saved."],
  "EV supervisors get no 10:00 task email either; they have the EV folders' morning reminder."],
 [6,34,"A client complained about late verifications and the escalation was logged on the Escalation tracker. What does SLA show for EV this month?",
  "Red: EV's Escalations KPI is green at 0 and red at 1 or more in the period",["Green until 3 escalations","Nothing: EV has no SLA","Amber"],
  ["The threshold is 0.","EV has the KPI.","It is green or red."],
  "Escalations are logged by SMEs and above."],
 [6,34,"A verifier wants to log a client escalation herself. Can she?",
  "No: the Escalation tracker is for SMEs and above; you log it",["Yes, from the EV page","Yes, by email","Only on Fridays"],
  ["It is not on her page.","Log it in Brahmastra.","There is no such rule."],
  "Open over 24 hours: the team lead gives a reason and an expected close date."]
]);

addS(T6,"bra-evs-people",[
 [7,36,"It is 2 January. Your EV stack for December has empty PKT cells and quality is empty for one verifier with no audit. What do you do?",
  "Type PKT for your people in the yellow cells and get the missing audits done; then ask your manager to lock",["Type Quality and Achieved by hand","Lock it yourself now","Leave PKT empty: it is ignored"],
  ["Only PKT is typed.","Locking is for managers and above.","An empty PKT counts 0."],
  "No audit is an empty quality and scores 0."],
 [7,36,"Where does the EV stack's Quality come from?",
  "The month's average dental QA score; no audit scores 0",["The team lead types it","The day summary","The client's rating"],
  ["Only PKT is typed.","The email reads it too.","It is the QA sheet."],
  "Achieved: the EV sheets; Expected: the daily target for the days worked (DOW)."],
 [7,36,"A verifier asks why her Expected on the stack is lower than her colleague's although both have a target of 25 and both were in the office every day. Why?",
  "Expected is the daily target for the days she has work on the EV sheets (DOW); she worked fewer days on the sheets",["Her days present in Shastra were fewer","The stack is random","Her target is secret"],
  ["EV no longer counts the days present.","It is worked out.","Targets are shown."],
  "Her line says 'expected is 25 a day for the N days worked (DOW)'."],
 [7,37,"A team lead asks you, also a team lead, to lock December's stack for your EV people. Can you?",
  "No: locking is for managers and above, from 05:00 IST on the 1st; ask your manager once PKT is in",["Yes, any team lead can","Yes, after 10 PM","Only on Sunday"],
  ["Managers lock.","Time does not change who.","There is no such rule."],
  "The lock lists what is still empty and asks first."],
 [7,36,"You look for the Stack rank card on the EV page's Production tab to type December's PKT. It is not there. Where do you go?",
  "Reports › People - Stack Rank: the EV stack is only there now, and PKT is typed in the yellow cell",["Ask the admin to bring the card back","Manage › Team","The Quality tab"],
  ["It was removed on purpose: do not bring it back.","Team holds targets, not PKT.","Quality shows QA."],
  "Production is two tables only since page 2.291.0. Only PKT is typed for EV people."],
 [7,37,"A verifier works both AR and EV, and you lead both. Where is she ranked for the month?",
  "On the one AR & EV stack in Reports › People - Stack Rank, with a tag that says AR or EV",["On a Stack rank card on the EV page","On two stacks, with half her work on each","Nowhere until a manager locks the month"],
  ["The EV page has no stack rank any more.","There is one stack, with tags.","The stack shows the month so far before the lock."],
  "Managers and above lock the month, from 05:00 IST on the 1st."],
 [7,38,"Heads up shows a verifier as 'May go to Observation'. What does it mean and what do you do?",
  "2 or more low weeks in a row: follow the steps (feedback within 2 working days, 3 days of watching, a one-on-one) and record it with Give heads up",["Put her straight on PIP","Count her leave week as 0%","Tell her only by voice"],
  ["The steps come first.","Empty weeks are skipped.","Give heads up keeps it on her bell and coaching card."],
  "A low week is work under 95% of the Manage › Team target or quality under 95%."],
 [7,38,"A verifier who joined 4 months ago is short after Observation. Your manager suggests PIP. What is true?",
  "Not PIP: someone who joined under 6 months goes from Observation to Senior Management, never PIP",["PIP at once","Two PIPs in a row","Nothing can be done"],
  ["Never under 6 months.","There is no such step.","Senior Management decides."],
  "PIP needs a tick that the steps are done."],
 [7,38,"Heads up says a verifier is 'Dipping'. How many low weeks is that?",
  "1 low week",["2 in a row","4 in a month","Any day under target"],
  ["That is May go to Observation.","There is no such rule.","It is by week."],
  "A week with nothing recorded (leave) is skipped, never 0%."],
 [7,38,"Last week a verifier was in the office 5 days: 3 days in training with no work on the EV sheets, and 52 verifications on the other 2 days, at a target of 25 a day. Quality was 97%. Is it a low week on Heads up?",
  "No: for EV the week's target is the target of the days worked on the EV sheets (2 x 25 = 50), and 52 is over 95% of it",["Yes: 52 against 125 for the 5 days present is 42%","Yes: any week with training is a low week","It is skipped: a week with training is never counted"],
  ["EV no longer counts the days present.","There is no such rule.","A week is skipped only when nothing is recorded."],
  "Heads up, the Stack report, Manage › Team and the coaching card count the same days for EV: the DOW days."],
 [7,39,"Monday: you type 'ok' in What to improve and press Send on a weekly review. It is not sent. Why?",
  "Every must box needs at least 2 words and 8 letters; Send names what is missing in red and goes to the first box",["Send is broken","Weekly reviews go only on Friday","You must attach a file"],
  ["It tells you why.","They are due by the second working day after the week.","No file is needed."],
  "The three must boxes: what went well, what to improve, the goal for next week."],
 [7,39,"A verifier is on OJT. When is her daily feedback for Tuesday due?",
  "Wednesday by 6 PM IST, the next working day",["Friday","The next Monday","There is no daily feedback on OJT"],
  ["It is daily.","Too late.","OJT gets daily feedback."],
  "Daily: everyone on Observation, PIP, OJT or Training."],
 [7,39,"You missed a weekly review's due time. What happens?",
  "It is marked Missed, your miss as supervisor, emailed with the clients' Consulted and Informed in Cc, and red on your To do",["The verifier is marked missed","Nothing happens","The review is deleted"],
  ["Missed is the supervisor's.","It is recorded.","Send it still."],
  "Feedback starts from the day it went live."],
 [7,40,"You are on leave tomorrow and an OJT verifier needs her daily feedback. What do you do?",
  "Nothing by hand: when Shastra shows you on leave, it goes to the backup on her client card (else your manager) and comes back when you return",["Send tomorrow's feedback today","Ask her to write her own","It becomes missed"],
  ["Feedback is for a day worked.","You or your backup write it.","It moves to the backup."],
  "It shows on their To do and Feedback ('For ...')."],
 [7,40,"A verifier says her weekly email shows 'Not available' for PKT and her score is lower. What is true?",
  "The weekly email is laid out like the stack Excel; what is not typed yet says Not available and counts 0: type her PKT",["The email is wrong","PKT is not part of the stack","Only managers see PKT"],
  ["It shows the month so far.","PKT is part of it.","It is in her email."],
  "Server 2.244.0, owner 28 Dec 2026."]
]);

addS(T6,"bra-evs-emails",[
 [7,41,"A new manager wants the Costa EV day summary and asks you to add her email address to it. What do you do?",
  "Add her to the client's RACI (for example Consulted); the list follows, then check with Preview or Send me a test",["Forward the email to her every night","Type her address in a recipients box","Turn the email Off and On"],
  ["Not needed.","There is no such box.","That does not change who gets it."],
  "To: the EV person and backups; Cc: managers, VP and RACI A, C and I."],
 [7,41,"When does the EV day summary go out?",
  "Monday to Friday, by 11 PM US Eastern",["Every day at 9 AM IST","Only on Mondays","When you press Send"],
  ["It is sent at night US time.","It is daily on working days.","It goes by itself."],
  "That is about 9:30 AM India time the next day."],
 [7,42,"The client asks why last night's EV day summary said 'Production 82%' when the dashboard shows 100% including RV. What do you tell them?",
  "The subject's Production % is excl. RV; the email shows each verifier with and without RV",["The email is wrong","Change the target so it says 100%","Turn the day summary Off"],
  ["Both numbers are right.","Do not change targets for the email.","The client needs the email."],
  "Recently verified work is not a fresh verification."],
 [7,42,"A client wants no EV day summary for a month. Who switches it, and what changes?",
  "A team lead or above on the client card › Emails › Day summary Off; only that email stops, the screens stay",["The admin deletes the client","A verifier on the EV page","It cannot be switched"],
  ["Not needed.","Verifiers cannot.","It has an On / Off."],
  "Every change is in the client's Change history."],
 [7,42,"A client asks you to add patient names to the EV day summary so they can check rows. What is true?",
  "It cannot: the day summary carries only counts and staff names, never patient names",["Turn on patient names on the client card","Add them for urgent rows only","Attach the appointment sheet to it"],
  ["There is no such switch.","Never, urgent or not.","The email has no attachment with patients."],
  "Each verifier: form types (RV in its own column), totals, target, achieved both ways, QA."],
 [7,43,"You prepare the Costa Client 360 report and its EV page is empty, though the EV dashboard is full. What do you do?",
  "On the report's start screen upload the EV production file (Upload EV), check the columns found, then Save to the report",["Expect it to pull from the EV dashboard","Upload a file with member IDs to help","Upload the same dates twice"],
  ["It reads the uploaded file, not the sheets.","Patient identifiers are never read.","A new file for the same dates replaces the old rows."],
  "The Client 360 report opens for EV team leads too, for their clients."]
]);

addS(T7,"bra-evs-setup",[
 [8,44,"You add a new EV-only dental client. What must you fill before Create client turns on?",
  "The client name, Eligibility Verification ticked, the daily EV target (25 to start) and its team lead",["All of that plus at least one location","All of that plus an AR target","All of that plus the folder links"],
  ["No location is needed.","An EV-only client has no AR target.","Folders are optional and can come later."],
  "The person who adds it is Supervisor (accountable)."],
 [8,44,"You created an EV client. Who is its Supervisor (accountable)?",
  "You, the person who added it; Supervisor 2 and 3 are optional",["The admin","Nobody until the RACI is saved","The first verifier on it"],
  ["The adder is.","It is set at once.","Verifiers are not supervisors."],
  "The supervisor gets the EV page and the folder reminders."],
 [8,45,"A new client has no sheets of its own. At step 5 which do you pick?",
  "Brahmastra makes the sheets: its default blank sheet with Verifier's EMP ID, DOW and the lists",["We already have sheets, and leave the link empty","Nothing: the verifiers make sheets by hand","Upload appointments"],
  ["That needs a folder link.","Nobody makes daily sheets by hand.","That tab is for PMS clients."],
  "On save it makes the rest of this month and next month."],
 [8,45,"A client like Costa keeps its own sheet format. What do you pick at step 5?",
  "We already have sheets, and paste the folder link",["Brahmastra makes the sheets, to replace theirs","Upload appointments","Skip the client"],
  ["Their format stays.","That is the PMS upload.","Set it up."],
  "Columns are matched by their names, so a sheet is not rewritten."],
 [8,45,"A client has two locations that keep one shared sheet. What do you pick at step 5?",
  "One sheet for all, and the working days",["A sheet per location","No working days","Two clients"],
  ["They share one.","Working days are needed.","One client is enough."],
  "A sheet per location is for places that keep their own."],
 [8,46,"At step 6 you try to pick a verifier who works the client's EV rows as its EV auditor. What happens?",
  "Who does that scope's work cannot be picked: choose someone else",["She is picked and audits herself","Any name is fine","The step is skipped"],
  ["Nobody audits their own work.","Not those who do the work.","The step shows ! until each scope has one."],
  "An EV-only person audits EV only."]
]);

addS(T7,"bra-evs-folders",[
 [8,47,"You paste the link of one daily appointment file into the client's appointment sheets folder. What happens?",
  "It is refused: paste the folder link, not a file",["It reads that one file every day","It makes a folder from it","It works until the 5th"],
  ["Files are refused.","Nothing is made.","There is no such rule."],
  "Every Excel or CSV file in the folder is read."],
 [8,47,"It is 20 December and January's folders already exist. What do you do?",
  "Use 'Add January folder links' on the client card to save them ahead; they are read from now on",["Wait until 1 January","Point December's folder at January with Change","Upload January by hand"],
  ["Saving ahead stops the reminder.","That takes December's rows out.","Not needed."],
  "One month ahead, no more."],
 [8,48,"1 January: the Costa card is red and you got the 9 AM email 'Add January's EV folder links for Costa'. December's folder was '2026 › Great Falls › 12. December'. What do you do?",
  "Check January's folder exists as '2027 › Great Falls › 01. January' (then it is found by name), else paste the January folders on the client card",["Paste one daily file's link","Point December's folder at January with Change","Ignore it"],
  ["A file link is refused.","Change takes December's rows out.","January's production is not counted until then."],
  "Next time save January's links ahead in December."],
 [8,48,"On 3 January a verifier adds late rows for 30 December to the December sheet. What do you do?",
  "Nothing: last month's folders are read until the 5th, so they count in December (their DOW's month)",["Copy the rows into a January sheet","Upload December's sheet by hand","Tell her the rows are lost"],
  ["They would count twice or in the wrong month.","Not needed.","They count."],
  "After the 5th, December's folders are history only."],
 [8,48,"Next month's folder for a client is already saved but this month's is not. Will you get the 9 AM reminder?",
  "No: with next month's folder in, the card is not red and nobody is reminded",["Yes, every hour","Yes, until the 5th","Only the admin"],
  ["Once a day at most anyway.","Not reminded.","Nobody is."],
  "Owner, 22 Dec 2026: this month left out on purpose."],
 [8,49,"A location's folder was saved under the whole client by mistake. What do you do, and what happens to its rows?",
  "Use Change and move it to the location; the old place's rows come out and the folder is read again, so nothing counts twice",["Save it a second time under the location","Delete the client","Upload the sheets by hand"],
  ["It would count twice.","Not needed.","Change does it."],
  "Every change is in the change history."],
 [8,49,"A sheet formatted down to its last row gives RangeExceedsLimit. What does Brahmastra do?",
  "It reads it 2,000 rows at a time",["It skips the file","It deletes the empty rows","It stops the folder"],
  ["It is read.","Nothing is deleted.","The folder goes on."],
  "Hidden sheets are skipped."],
 [8,50,"It is the 14th and next month's sheets for Alpha (Monday to Saturday) do not exist yet. What do you do?",
  "Check the Sheets made ahead plan: the make day is the 15th by default, so they are made tomorrow; check working and closed days, or press Make (month) now",["Copy 26 sheets by hand","Put a sample patient row in the blank sheet","Set the make day to the 25th"],
  ["Nobody makes them by hand.","The blank sheet must hold no patients.","1 to 15 only."],
  "You and the admins get 'Appointment sheets ready for (month)'."],
 [8,50,"A plan runs Make now, but some of next month's files are already in the folder. What happens to them?",
  "A file already there is never written over; only the missing ones are made",["They are replaced","The plan stops","They are deleted"],
  ["Never written over.","It goes on.","Nothing is deleted."],
  "A folder that is there is used, not made again."]
]);

addS(T7,"bra-evs-pms",[
 [8,51,"NAEC's EV supervisor uploads today's PMS Appointment Status Report a second time after the morning upload. What happens?",
  "It is safe: the same patient, day and time is one appointment; only PMS Status is brought up to date and nothing a verifier typed changes",["The rows double","The morning rows are deleted","The verifiers' work is lost"],
  ["No doubles.","Nothing is deleted.","Typed work stays."],
  "A cancelled one gets Cancelled in an empty Row Note."],
 [8,51,"Before uploading, a new supervisor starts formatting the PMS report by hand. What do you tell her?",
  "Upload the raw report as the PMS gives it: Upload appointments › Upload to the sheet",["Format it first","Copy it into each daily sheet","Email it to the verifiers"],
  ["Nobody formats it by hand.","There are no daily sheets for NAEC.","The sheet link is enough."],
  "The page says 'Data uploaded to this sheet. Please start working.'"],
 [8,51,"A patient's appointment moved from 10:00 to 14:00 on the same day. What does the upload do?",
  "Adds a new row for 14:00; the old one says Cancelled only if the PMS report lists it as cancelled",["Changes the old row's time","Deletes the old row","Nothing"],
  ["Typed rows are not changed.","Nothing is deleted.","It is a new appointment."],
  "The time is in the last column, Appt Time."],
 [8,51,"Your manager asks to see NAEC patient names on the Brahmastra page. What is true?",
  "Brahmastra shows no patient names for a PMS-upload client: they are only in the sheet in the cloud folder",["They are on Data issues","They are in the day summary","Turn them on in Settings"],
  ["Data issues has no Patient column for it.","The email never has patients.","There is no such switch."],
  "The page shows counts and the sheet's link."],
 [8,52,"You want the Upload appointments tab for Costa, which keeps daily appointment sheets. What is true?",
  "The tab is only for PMS-report clients; Costa keeps its daily sheets in its folder or Sheets made ahead",["Upload Costa's daily sheet there each day","Ask the admin to switch it on","Make a second Costa client"],
  ["Not for daily-sheet clients.","There is no switch.","Not needed."],
  "A client on daily appointment sheets does not get the tab."],
 [8,52,"A verifier asks why she cannot see Upload appointments for NAEC. Who can?",
  "The client's EV supervisors, its Consulted people (a team lead or up) and the admin",["Every verifier","Only the client","Only AR team leads"],
  ["Verifiers work the sheet.","The client does not sign in.","It is EV's."],
  "Verifiers open the month's sheet from the sheet card: Open sheet, Open folder."]
]);
})();

/* ══════════════ EV scenarios (made fresh, for the two EV certificates) ══════════════
   An appointment row, a day's rows, a claim sent to EV or a verifier's month, with made-up dates, counts, claim numbers and
   EMP IDs (no patient names). The verifier says what goes in the row, what counts, how a data issue is fixed and where a claim
   goes back. The EV lead plans the 5% sample, reads QA not done and the stack's Quality, works out Expected (the days worked), reads Heads up,
   the day summary and the TAT of a claim sent to EV, and gets rows fixed at source.
   BRAHMASTRA_SCEN.make("ev" or "evsup", n) gives them; share: 6 of every 30. Every fact here is in the lessons they link to
   (bra-ev-sheet, -count, -claims, -issues; bra-evs-count, -issues, -claims, -quality, -floor, -people, -emails). */
(function(){
if(typeof BRAHMASTRA_SCEN==="undefined"||typeof BRAHMASTRA_TRACKS==="undefined") return;
function rng(seed){ if(seed==null) return Math.random; let a=(seed>>>0)^0x5bd1e995; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
const fd=d=>String(d.getUTCMonth()+1).padStart(2,"0")+"/"+String(d.getUTCDate()).padStart(2,"0")+"/"+d.getUTCFullYear();
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
const pick=(R,a)=>a[Math.floor(R()*a.length)];
const ri=(R,a,b)=>a+Math.floor(R()*(b-a+1));
const day=(y,m,d)=>new Date(Date.UTC(y,m,d));
const plus=(d,n)=>new Date(d.getTime()+n*86400000);
const emp=R=>"PHC"+ri(R,101,989);
const claimNo=R=>String(ri(R,1000000,9999999));
const cid=(tr,n)=>{ const k=BRAHMASTRA_COMPETENCIES.find(c=>c.track===tr&&c.id.endsWith("-"+String(n).padStart(2,"0"))); return k?k.id:""; };
const MODS={}; BRAHMASTRA_TRACKS.forEach(t=>(t.modules||[]).forEach(m=>m.lessons.forEach(l=>{ MODS[l.id]=m.short; })));
const Q=(v,s,l,n,q,correct,wrongs,whyNot,ex)=>({v:v,s:s,l:l,n:n,q:q,correct:correct,wrongs:wrongs,whyNot:whyNot,ex:ex});
/* a work day (DOW) and today, in the made-up year 2026 */
function workDay(R){ const d=day(2026,ri(R,0,10),ri(R,2,26)); return {d:d,s:fd(d),mon:MON[d.getUTCMonth()]}; }

/* ── the verifier (track ev) ── */
const WS="Working the sheet", SC="Sync and counting", CL="Claims sent to EV", DI="Data issues";
const LS="bra-ev-sheet", LN="bra-ev-count", LC="bra-ev-claims", LI="bra-ev-issues";
const ROW=[
 R=>{ const w=workDay(R), ap=plus(w.d,ri(R,2,12)), end=plus(w.d,-ri(R,10,90)), id=emp(R);
  return Q("term",WS,LS,20,"An appointment on "+fd(ap)+" on Brahmastra's default sheet. Today ("+w.s+") you check the payer portal: the patient's plan ended on "+fd(end)+". Your EMP ID is "+id+". What do you fill in the row?",
  "Form Type Terminated, Status Not Eligible, Verifier's EMP ID "+id+" and DOW "+w.s,
  ["Form Type Full Breakdown, Status Eligible, Verifier's EMP ID "+id+" and DOW "+w.s,"Form Type Terminated, Status Not Eligible, your name and DOW "+fd(ap),"Form Type N/A, Status N/A, Verifier's EMP ID "+id+" and no DOW"],
  ["The plan has ended, so the patient is not eligible.","Type your EMP ID, never your name, and the DOW is the day you did the work, not the appointment date.","A Status with no DOW is not counted, and a plan that ended is Terminated, Not Eligible."],
  "Pick Form Type and Status from the sheet's lists. A patient whose plan has ended: Form Type Terminated, Status Not Eligible. Then your EMP ID and the DOW (the day you worked it)."); },
 R=>{ const m=ri(R,0,10), w=day(2026,m,ri(R,15,27)), ap=day(2026,m+1,ri(R,2,20)), n=ri(R,6,30);
  return Q("dow",WS,LS,19,"On "+fd(w)+" you work ahead: you verify "+n+" appointments dated "+fd(ap)+" in next month's sheet. What DOW do you type, and in which month do these rows count?",
  "DOW "+fd(w)+": they count on "+fd(w)+", in "+MON[m],
  ["DOW "+fd(ap)+": they count in "+MON[m+1],"DOW "+fd(w)+", but they count on the appointment date, in "+MON[m+1],"No DOW: Brahmastra takes the appointment date"],
  ["The DOW is the day you did the work, not the appointment date.","Rows count on the DOW, in the DOW's month, never on the appointment date.","A Status with no DOW is a data issue (No DOW) and is not counted."],
  "Production counts on the DOW, in the DOW's month, never on the appointment date. Work done ahead on next month's sheet counts now."); },
 R=>{ const id=emp(R), k=ri(R,5,40);
  return Q("twoname",WS,LS,22,"Today you worked "+k+" rows and typed your first name in the Verifier's EMP ID column, not your EMP ID "+id+". Another person under the client's EV supervisor has the same first name. What happens to the rows?",
  "They are not counted and wait under Data issues: a name two people share is never guessed; type "+id+" in the sheet",
  ["They count for you, because it is your own name","They are split between the two people with that name","They count for whoever of the two is first in Shastra"],
  ["A name counts only when exactly one person has it.","Brahmastra never splits or guesses rows.","A name two people share is never guessed."],
  "With no EMP ID, a first name counts only when exactly one person under the client's EV supervisor has it. An EMP ID typed always wins. So type your EMP ID."); },
 R=>{ const n=ri(R,101,989), k=ri(R,8,40), dash=R()<0.5, typed=dash?"phc-"+n:"PHC "+n;
  return Q("empfmt",WS,LS,18,"You typed your EMP ID as '"+typed+"' on "+k+" rows today. Your EMP ID is PHC"+n+". What happens?",
  "It is read as PHC"+n+" and the rows count: nothing to fix",
  ["The rows wait under Data issues until you retype PHC"+n,"Only the first row counts","Your team lead must approve the rows first"],
  ["A space or a dash is read as the same EMP ID.","Every worked row counts.","Nothing needs approval."],
  "'PHC 245' or 'phc-245' (a space or a dash) is read as PHC245: nothing to fix."); }
];
const COUNT=[
 R=>{ const w=workDay(R), a=ri(R,6,18), b=ri(R,2,9), c=ri(R,2,8);
  return Q("rv",SC,LN,32,"On "+w.s+" you worked "+a+" rows as Full Breakdown, "+b+" as Short Form and "+c+" as Recently Verified, each with a Status, your EMP ID and the DOW. What does your day count incl. RV and excl. RV?",
  (a+b+c)+" incl. RV and "+(a+b)+" excl. RV",
  [(a+b+c)+" both ways: RV counts like any other form type",(a+b)+" both ways: RV rows are not counted at all",(a+b+c)+" incl. RV and "+a+" excl. RV"],
  ["RV is counted, but kept out of the excl. RV totals.","RV is counted: it shows in the incl. RV totals.","Only RV is left out of excl. RV. Short Form is a fresh verification."],
  "Recently Verified is counted but is not a fresh verification, so it is kept out of the excl. RV totals. The EV day summary's Production % is without RV."); },
 R=>{ const w=workDay(R), id=emp(R), a1=plus(w.d,ri(R,1,4)), a2=plus(a1,ri(R,7,14)), t1=ri(R,8,11)+":"+pick(R,["00","15","30","45"]), same=R()<0.5, f=pick(R,["Full Breakdown","Short Form"]);
  return Q(same?"twice":"twoappt",SC,LN,34,"Your appointment sheets (with a DOW column) have two rows for one patient, both with DOW "+w.s+", EMP ID "+id+" and Form Type "+f+": "+(same?"both for the same appointment on "+fd(a1)+" at "+t1+".":"one for the appointment on "+fd(a1)+" and one for the follow-up appointment on "+fd(a2)+". You worked both on that DOW.")+" How many count?",
  same?"One: the second is the same work twice, not counted, and waits under Data issues until the extra row is removed":"Two: two appointments on different appointment dates, worked on one DOW, are two pieces of work",
  same?["Two: every row with an EMP ID counts","None: both wait under Data issues","One and a half: the second counts as half"]:["One: one patient on one DOW counts once","None: both wait under Data issues as the same work twice","Two, but only if one is Recently Verified"],
  same?["The same EMP ID, day, patient and form type twice is the same work twice.","The first row counts; only the extra one waits.","There are no half counts."]:["The two rows have different appointment dates, so they are two pieces of work.","It is the same work twice only for the same appointment date.","Both count, whatever the form type."],
  "On a daily sheet the same EMP ID, DOW, patient, form type and appointment date a second time is the same work twice: not counted. The appointment time is not looked at there, so two appointments on the same date are the same work twice. Two appointments on different appointment dates (or with a different Appt Time on the monthly sheet filled from the PMS) are two pieces of work: both count."); },
 R=>{ const k=ri(R,3,25), id=emp(R);
  return Q("pending",SC,LN,35,k+" rows in a sheet have your EMP ID "+id+" but no Status and no DOW. What are they?",
  "Pending: not a data issue and not counted; Pending appointments by date on Data issues lists them, so work them, oldest date first",
  ["Data issues of the kind No DOW, in the red box","Counted, because your EMP ID is on them","Thrown away at the next read"],
  ["No DOW is a Status with an empty DOW. No Status and no DOW is pending.","A row counts only with its Status and DOW.","Nothing is ever thrown away."],
  "A row with no Status and no DOW is pending (with or without an Emp ID). It is not a data issue and not in that count. Production breakdown says 'Not counted: N pending' with the link See Data issues."); },
 R=>{ const a=ri(R,10,30), u=ri(R,2,6);
  return Q("urgent",SC,LN,33,"Today you worked "+a+" rows, each with a Status, your EMP ID and the DOW. "+u+" of them say Urgent Yes. How many count?",
  a+": Urgent is for information only, and an urgent row counts once like any other",
  [(a+u)+": an urgent row counts twice",(a-u)+": urgent rows count on another day",u+": only urgent rows count today"],
  ["An urgent row counts once.","Every row counts on its DOW.","Every worked row counts, urgent or not."],
  "Urgent (FYI) is the last column of the breakdown, for information. An urgent row counts once, like any other."); }
];
const CLAIMS=[
 R=>{ const no=claimNo(R), from=pick(R,["Submission","Payment posting","Rejections"]), mid=ri(R,1000,9999);
  return Q("back",CL,LC,14,"Claim "+no+" is in Claims from AR / Submission, from "+from+": 'check coverage on the DOS'. "+from+" still has the claim. On the portal the plan is active and primary, member ID ending "+mid+". You press Done ▾. What do you do?",
  "Leave Back to who sent it and write a note with the eligibility dates, the member ID, primary and a reference, then Send back: "+from+" sees EV answered",
  ["Pick Posting, because Posting always gets EV's answer","Write 'ok' and Send back: the portal shows the rest","Add an AR note on the claim with what you found"],
  ["Back to who sent it is the default and goes to the desk that asked.","Send back stays grey under 8 characters; write what EV found.","Open claim is read only: your answer goes in the Done note."],
  "Done ▾: Send it to (Back to who sent it by default) and a note of a few words: the eligibility dates, the member ID, primary or secondary, and a reference. The desk sees EV answered."); },
 R=>{ const no=claimNo(R);
  return Q("toar",CL,LC,15,"Claim "+no+" came from Submission, which still has it. The portal shows the patient's plan ended before the DOS, so the insurance on the claim must be fixed by AR. You pick Send it to: AR biller, with your note. What happens?",
  "It goes first on the AR biller's list today, and Submission closes its step as 'EV: needs AR'",
  ["It goes back to Submission with EV answered","It waits With EV until the AR biller opens it","It is refused: Submission still has the claim"],
  ["Back to who sent it does that, not AR biller.","Send back answers it at once.","Only another desk (Submission or Posting) is refused while one still has it."],
  "AR biller: first on the AR biller's list today; a desk that still had the claim closes its step as 'EV: needs AR'."); },
 R=>{ const no=claimNo(R);
  return Q("other",CL,LC,15,"Claim "+no+" came from Submission, which still has it. You want Posting to look at it too, so you pick Send it to: Posting. What happens?",
  "It is refused: another desk is refused while one desk still has the claim",
  ["Posting gets a new step and Submission keeps its step","Posting gets it and Submission's step closes","It goes to the AR biller instead"],
  ["Another desk is refused while one desk still has the claim.","Submission still has the claim, so another desk is refused.","AR biller is a choice you pick, not what happens by itself."],
  "Submission or Posting: a new step for that desk, or its open step goes on. Another desk is refused while one desk still has the claim."); },
 R=>{ const a=claimNo(R), b=claimNo(R), k=ri(R,10,40);
  return Q("late",CL,LC,16,"Claims from AR / Submission has claim "+a+" with its Due in red and claim "+b+" due tomorrow. Your sheet has "+k+" rows left. What do you do first?",
  "Answer claim "+a+": a red Due is already late, and the sending desk's TAT keeps running while it is With EV",
  ["Finish the "+k+" rows first: claims can wait","Answer claim "+b+" first, so it never turns red","Send claim "+a+" back with no check, to stop the clock"],
  ["A red Due is late: answer it before you go on with the sheet.","The red one is already late.","Check first, then Done with a real note."],
  "While the claim is With EV the sending desk's step stays open and its TAT keeps running. A Due in red is already late: answer it before you go on with the sheet."); }
];
const ISS=[["a Status of Eligible but the DOW cell is empty","No DOW: fill the DOW with the day you worked it"],
 ["a DOW of TOMORROW, after today","DOW after today: correct it to the day you worked it"],
 ["no appointment date","No date: add the appointment date"],
 ["no EMP ID and no name in the Verifier's EMP ID column","No name or employee ID: type your EMP ID"],
 ["your EMP ID, typed right, but Shastra does not know you on the EV team","Not on the EV team in Shastra: check the EMP ID, and as it is right, tell your team lead so Shastra is put right"]];
const ISSUES=[
 R=>{ const w=workDay(R), i=ri(R,0,ISS.length-1), x=ISS[i], o=ISS.filter((_,j)=>j!==i).sort(()=>R()-0.5).slice(0,3);
  const fix=y=>y[1].replace("TOMORROW",fd(plus(w.d,1)));
  return Q("issue"+i,DI,LI,42,"Today is "+w.s+". Data issues lists a row of yours with "+x[0].replace("TOMORROW",fd(plus(w.d,1)))+". What is wrong, and what do you do?",
  fix(x)+", in the sheet, then Sync now",
  o.map(y=>fix(y)+", in the sheet, then Sync now"),
  o.map(y=>"That is the fix for '"+y[1].split(":")[0]+"', not for this row."),
  "Each kind has its fix: no date, no name or employee ID, not on the EV team in Shastra, the same work twice, no DOW, DOW after today, not worked. Fix it in the sheet, then Sync now."); },
 R=>{ const k=ri(R,3,30);
  return Q("where",DI,LI,43,"The red box on Data issues says "+k+" of your rows are not counted. You know what is wrong with them. Where do you fix them?",
  "In the appointment sheet: Open sheet, correct the rows, then Sync now; they count at that read",
  ["On Data issues in Brahmastra: edit each row there","Ask your team lead to delete the rows in Brahmastra","Type the rows again on a new line, so they count"],
  ["There is nothing to edit in Brahmastra.","Nothing is deleted in Brahmastra: rows are fixed in the sheet.","A row typed again can be the same work twice."],
  "Fix in the sheet, never in Brahmastra: Open sheet, correct the row, then Sync now (or wait for the next read). Nothing is thrown away."); },
 R=>{ const k=ri(R,2,12);
  return Q("nosync",SC,LN,31,"You fixed "+k+" rows in the sheet and pressed Sync now. It says 'Synced: no sheet has changed.' What do you do?",
  "Make sure the sheet is saved, wait a minute, then press Sync now again",
  ["Type the rows again, because the fix was lost","Ask your team lead to upload the sheet by hand","Nothing: the rows never count this month"],
  ["The fix is in the sheet; the cloud folder has not got it yet.","Uploading by hand is only for a client with no folder.","The rows count once the change is read."],
  "'Synced: no sheet has changed.' means the cloud folder has not got your change yet: make sure the sheet is saved, wait a minute, press Sync now again."); }
];

/* ── the EV lead (track evsup) ── */
const QA="Quality and audits", LT="Live, targets and tasks", SF="Stack, feedback and emails", CE="Claims sent to EV", DS="Data issues", SY="Sync and counting";
const LQ="bra-evs-quality", LF="bra-evs-floor", LP="bra-evs-people", LE="bra-evs-emails", LCL="bra-evs-claims", LIS="bra-evs-issues", LCN="bra-evs-count";
/* four different numbers: the right one first, then three others from the list (more made up when needed) */
function nums(R,right,cands){ const seen=new Set([right]), out=[]; cands.forEach(x=>{ if(x>=0&&!seen.has(x)&&out.length<3){ seen.add(x); out.push(x); } });
  for(let d=1;out.length<3;d++) [right+d,right-d].forEach(x=>{ if(x>=0&&!seen.has(x)&&out.length<3){ seen.add(x); out.push(x); } }); return out; }
const QUAL=[
 R=>{ let P=ri(R,120,620); if(P%20===0) P+=ri(R,1,19); const need=Math.ceil(P*0.05), a=ri(R,0,need-1), still=need-a, id=emp(R);
  const w=nums(R,still,[Math.floor(P*0.05)-a,need,still+1]);
  return Q("sample",QA,LQ,27,"On Quality, with Month wise picked, "+id+" has "+P+" verifications counted this month and "+a+" audit"+(a===1?"":"s")+" done. How many more audits does the 5% sample need?",
  still+" more: "+need+" needed (5% of "+P+", rounded up), "+a+" done",
  w.map(x=>x+" more"),
  w.map(x=>x===need?"That forgets the "+a+" done: Still to audit is what is needed minus what is done.":x===Math.floor(P*0.05)-a?"Needed at 5% is rounded up, not down.":"5% of "+P+" rounded up is "+need+", and "+a+" are done."),
  "Needed = 5% of the person's counted work, rounded up (340 verifications need 17 audits). Send the number to the client's EV auditor; nobody audits their own work."); },
 R=>{ let P=ri(R,80,500); const id=emp(R), need=Math.ceil(P*0.05);
  return Q("qanot",QA,LQ,24,"On Quality, with Month wise picked, "+id+" has "+P+" verifications this month and a red row: 'QA not done · no quality score'. What does it mean, and what do you do?",
  "No audit yet, never 0%: get the "+need+" audits of the 5% sample done by the client's EV auditor, and give no feedback for a 0% score",
  ["Her QA score is 0%: give her feedback for a fail","She passed: no audit means no errors","Nothing: the row goes away by itself at month end"],
  ["QA not done is an auditing gap, never 0%.","No audit is no score, not a pass.","It stays red and listed first until she is audited."],
  "With Month wise picked, a verifier with production and no audit gets a red row 'QA not done · no quality score', listed first. It is an auditing gap, never 0%."); },
 R=>{ const x=ri(R,88,99), d=ri(R,0,6), y=R()<0.5?x-d:Math.min(100,x+d), gap=Math.abs(x-y);
  return Q("calib",QA,LQ,28,"This month the client's two EV auditors' average scores are "+x+"% and "+y+"%. What do QA insights say, and what do you do?",
  gap>=3?"'Auditors score differently': worth a calibration round, where both mark the same rows on the 9 checks and agree how each is marked":"Nothing on calibration: they are under 3 points apart",
  gap>=3?["Nothing on calibration: they are under 5 points apart","Take the lower auditor off the client","Average the two scores and change the QA sheet"]:["'Auditors score differently': worth a calibration round","Take the lower auditor off the client","Average the two scores and change the QA sheet"],
  gap>=3?["The line shows from 3 points apart.","A calibration round, not a change of auditor.","Final Score % is never typed or changed in Brahmastra."]:["The line shows only from 3 points apart.","There is nothing wrong to act on.","Final Score % is never typed or changed in Brahmastra."],
  "'Auditors score differently' (3 points or more apart) says 'Worth a calibration round': both auditors mark the same rows on the 9 checks and agree how each is marked."); },
 R=>{ const id=emp(R), k=ri(R,1,4), ck=pick(R,["Form Uploaded in PMS","TAT Maintained","Dual Coverage Verified"]);
  return Q("repeat",QA,LQ,28,"On the Dental QA sheet this month, "+id+" has the check "+ck+" marked as an error "+k+" time"+(k>1?"s":"")+". What do QA insights say?",
  k>=2?"A repeat error: 'Needs one-on-one feedback'":"Not a repeat error yet: one mark is not a repeat",
  k>=2?["Not a repeat error yet: it needs 3 marks","'Worth a calibration round'","Nothing: fatal checks are not in insights"]:["A repeat error: 'Needs one-on-one feedback'","'Worth a calibration round'","Nothing: fatal checks are not in insights"],
  k>=2?["A repeat error is one check marked 2 or more times.","Calibration is for auditors who score differently.","Every check is in the insights."]:["A repeat error needs 2 or more marks of one check.","Calibration is for auditors who score differently.","Every check is in the insights."],
  "A repeat error (one check marked 2 or more times for a person) says 'Needs one-on-one feedback'."); }
];
const TEAM=[
 R=>{ const f=ri(R,8,16), h=ri(R,1,3), n=ri(R,1,3), own=R()<0.6, T=own?pick(R,[20,22,28,30,32,35]):25, E=(f+h/2)*T, id=emp(R);
  const w=nums(R,E,[(f+h)*T,(f+h/2+n)*T,f*T]);
  return Q("expected",LT,LF,32,"Before today this month "+id+" has work on the EV sheets on "+(f+h)+" days; "+h+" of them "+(h>1?"were half days":"was a half day")+" in Shastra. She was also in the office "+n+" more day"+(n>1?"s":"")+" with no work on the EV sheets. "+(own?"Her target is "+T+" a day.":"She has no target of her own, and the client's EV default is not set.")+" What is her Expected?",
  E+" ("+(f+h/2)+" days worked x "+T+")",
  w.map(x=>String(x)),
  w.map(x=>x===(f+h)*T?"A half day in Shastra counts 0.5, not 1.":x===(f+h/2+n)*T?"A day in with no work on the EV sheets does not count: EV's target is on the DOW days.":x===f*T?"A half day counts 0.5, not 0.":"Expected is the days worked on the EV sheets (a half day 0.5) times the day's target"+(own?".":" (25 a day when the client has none).")),
  "For EV, Expected is each day's target for the days with work on the EV sheets before today (a half day in Shastra 0.5), not the days present. The client's EV default counts until a person has a target: 25 a day when the client has none."); },
 R=>{ const T=pick(R,[20,22,25,28,30]), T2=ri(R,10,18), w=workDay(R);
  return Q("daytgt",LT,LF,30,"A verifier spends "+w.s+" in training. On Manage › Team you set one day's target of "+T2+" for that day (her usual target is "+T+"). What must you add, and what holds the next day?",
  "A comment, which is a must and shows under the target, in History and to her; her usual "+T+" holds again the next day",
  ["Nothing more; and "+T2+" is her usual target from now on","A comment only if she asks; and "+T2+" holds for the rest of the month","A comment, but it is seen only by you; and "+T+" holds again the next day"],
  ["A comment is a must, and one day's target wins only for that day.","A comment is a must on every change.","The comment shows to the person too."],
  "A usual target holds from the day picked until changed; one day's target wins for that day (0 = nothing expected). A comment is a must on every change: it shows under the target, in History and to the person."); },
 R=>{ const T=pick(R,[15,20,25,30]), dept=pick(R,["Payment posting","Submission","AR"]);
  return Q("helper",LT,LF,31,"Someone from the "+dept+" desk helps on EV this month and is not on your Manage › Team. Where do you set their EV target of "+T+" a day?",
  "EV › Data issues › Files › Targets of people from another desk › Change, with a Why",
  ["Manage › Team: add them to your team first","They set it themselves on their own Production row","Nowhere: a helper always has the client default"],
  ["Someone not on the EV team is not on your Manage › Team.","Nobody sets their own target.","A lead can set a helper's EV target, with a Why."],
  "A helper from another desk: EV › Data issues › Files › Targets of people from another desk › Change, with a Why (Save stays off without it). Every target change made there is kept."); }
];
const STACK=[
 R=>{ const k=ri(R,1,5), d=ri(R,2,8);
  return Q("stackq",SF,LP,36,"The month closes in "+d+" days. "+k+" of your verifiers have production but no audit this month. If nothing changes, what is their Quality on the EV stack?",
  "0: no audit is an empty quality and scores 0, so get their audits done before the month closes",
  ["Full marks, because no audit found no error","The team's average quality","Left out until they are audited"],
  ["No audit is not a clean audit.","Quality is the person's own average dental QA score.","An empty quality scores 0 on the stack."],
  "EV stack Quality is the month's average dental QA score: no audit is an empty quality and scores 0, so get the audits done before the month closes."); },
 R=>{ const low=()=>ri(R,70,94), ok=()=>ri(R,95,112), c=ri(R,0,2), w1=c===0?low():ok(), w2=c===2?ok():low(), q1=ri(R,95,100), q2=ri(R,95,100);
  const ans=c===0?"May go to Observation: 2 low weeks in a row":c===1?"Dipping: 1 low week":"Nothing: neither week is low";
  const all=["May go to Observation: 2 low weeks in a row","Dipping: 1 low week","Nothing: neither week is low","Put on PIP at once"].filter(x=>x!==ans);
  return Q("headsup",SF,LP,38,"Heads up: a verifier's last two full weeks were "+w1+"% and then "+w2+"% of her Manage › Team target, with quality "+q1+"% and "+q2+"%. What does Heads up show?",
  ans, all,
  all.map(x=>/PIP/.test(x)?"PIP comes only after feedback, watching, a one-on-one and Observation.":/Observation/.test(x)?"May go to Observation needs 2 or more low weeks in a row.":/Dipping/.test(x)?"Dipping is 1 low week: count the weeks under 95%.":"A week under 95% of the target is a low week."),
  "A low week is a full week with work under 95% of the Manage › Team target or quality under 95%. Dipping: 1 low week. May go to Observation: 2 or more in a row."); },
 R=>{ const T=pick(R,[20,25,30]), r=ri(R,3,8), a=T-r+ri(R,-2,2), incl=Math.round((a+r)/T*100), excl=Math.round(a/T*100);
  return Q("summary",SF,LE,42,"Today a verifier's target is "+T+". She did "+a+" fresh verifications and "+r+" Recently Verified. Worked out from the Production breakdown, her day incl. RV is "+incl+"% of target, but the EV day summary's subject says Production "+excl+"%. Why?",
  "The day summary's Production % is excl. RV: RV is counted but is not a fresh verification",
  ["The email went out before the sheets were read","The email counts only Full Breakdown rows","A form type filter on Production changed the email"],
  ["The gap is exactly her RV rows.","Every form type but RV is in excl. RV.","Filters change the page, never the day summary."],
  "A day can be 100% of target incl. RV while the email says 82%: the subject's Production % is excl. RV, because recently verified work is not a fresh verification."); }
];
const LEADCLAIM=[
 R=>{ const no=claimNo(R), from=pick(R,["Payment posting","Submission","Rejections"]), h=ri(R,6,40), late=h>24;
  return Q("tat",CE,LCL,55,from+" sent claim "+no+" to EV "+h+" working hours ago. It is still open on Claims from AR / Submission. The client has no TAT of its own set, so the EV card's Due is 24 working hours from the send. Is the EV card late?",
  late?"Yes: its Due was 24 working hours after the send, so its Due shows in red. Answer it first":"Not yet: "+(24-h)+" working hours are left before its Due. "+from+"'s own step also stays open and its clock keeps running",
  late?["No: the clock stopped when it went to EV","No: EV has 48 working hours on every claim","No: only "+from+"'s own step can be late"]:["Yes: EV must answer within 4 working hours","There is no Due on a claim sent to EV, so there is no hurry","No, and it never will be while it is With EV"],
  late?["The EV step has its own Due, counted from the send.","The EV step's Due is 24 working hours by default.","The EV card has its own Due and it turns red when late."]:["The EV step's Due is 24 working hours by default.","Every EV card has a Due, counted from the send.","The Due turns red once it passes."],
  "When a desk asks EV, the EV step gets its own Due: 24 working hours from the send (the client's Submission TAT, if one is set). The Due on Claims from AR / Submission turns red when it is late. The sending desk's own step stays open meanwhile and its clock keeps running too."); },
 R=>{ const no=claimNo(R);
  return Q("twice",CE,LCL,54,"Claim "+no+": Submission still has it. You check the portal and want Posting to have it next, not Submission. You pick Send it to: Posting. What happens?",
  "It is refused: another desk is refused while one desk still has the claim",
  ["Posting gets a step and Submission's step closes","Both desks work it at the same time","It goes to the AR biller instead"],
  ["Another desk is refused while one still has the claim.","Another desk is refused while one still has the claim.","AR biller is a choice you pick, not what happens by itself."],
  "Submission or Posting: a new step for that desk, or its open step goes on. Another desk is refused while one still has the claim."); }
];
const LEADROWS=[
 R=>{ const id=emp(R), k=ri(R,5,40);
  return Q("shastra",DS,LIS,20,"The red box says: "+k+" rows, not on the EV team in Shastra, for "+id+". The EMP ID is right; the person is not on the EV team in Shastra. What do you do?",
  "Get the person's record fixed in Shastra: the roster is read every hour, and the rows count with nothing typed again",
  ["Retype the "+k+" rows under your own EMP ID","Delete the rows in Brahmastra and ask for new ones","Lower the person's target so the shortfall does not show"],
  ["Never retype rows under another person's EMP ID.","There is nothing to delete in Brahmastra.","Never change a target to hide a shortfall."],
  "Not on the EV team in Shastra: the ID is right but the person is not on the EV team; get their record fixed in Shastra and the rows count with nothing typed again."); },
 R=>{ const w=workDay(R), k=ri(R,10,45);
  return Q("dupfile",DS,LIS,23,"A second copy of the "+w.s+" appointment sheet is in the client's cloud folder, and "+k+" rows now show as the same work twice. What do you do?",
  "Remove the extra copy from the cloud folder: a file taken out takes its rows out at the next read",
  ["Leave it: Brahmastra sorts out the copies by itself","Ask each verifier to delete their rows in the copy, one by one","Lower the targets for that day"],
  ["A copy left in the folder is read as more rows.","Removing the copy takes all its rows out at once.","Never change a target to hide a data problem."],
  "A file taken out of the cloud folder takes its rows out at the next read. So a second copy of a day's sheet is removed from the folder."); },
 R=>{ const m=ri(R,0,10), w=day(2026,m,ri(R,24,28)), ap=day(2026,m+1,ri(R,3,20));
  return Q("dowlead",SY,LCN,13,"With DOW wise picked, a verifier's rows for appointments on "+fd(ap)+" have DOW "+fd(w)+". In which month's production do they count?",
  MON[m]+", on "+fd(w)+": a row counts on its DOW, in the DOW's month",
  [MON[m+1]+", on the appointment date","Both months, once each","Neither, until the appointment date has passed"],
  ["Never on the appointment date.","A row counts once.","Work done ahead counts now, on its DOW."],
  "A row counts on its DOW, in the DOW's month, never on the appointment date. Appointment date wise shows the same rows under "+MON[m+1]+", but the target and achieved stay on the DOW."); }
];

const KINDS={row:ROW,count:COUNT,claim:CLAIMS,issue:ISSUES,qual:QUAL,team:TEAM,stack:STACK,lclaim:LEADCLAIM,lrows:LEADROWS};
const MIX={ev:["row","count","claim","issue","row","count"],evsup:["qual","team","stack","lclaim","lrows","qual"]};
function makeEv(track,n,seed){
  const R=rng(seed), out=[], seen={}, comps={}, mix=MIX[track], off=Math.floor(R()*mix.length);
  for(let i=off,tries=0;out.length<n&&tries<n*40;tries++){
    const kind=mix[i%mix.length], x=pick(R,KINDS[kind])(R), comp=cid(track,x.n);
    if(!comp||seen[x.v]||comps[comp]||new Set([x.correct].concat(x.wrongs).map(o=>o.toLowerCase())).size!==4) continue;
    seen[x.v]=1; comps[comp]=1; i++;
    out.push({c:track,scen:"ev",kind:kind,s:x.s,l:x.l,t:MODS[x.l],comp:comp,q:x.q,correct:x.correct,wrongs:x.wrongs,whyNot:x.whyNot,ex:x.ex});
  }
  return out;
}
const base=BRAHMASTRA_SCEN.make;
BRAHMASTRA_SCEN.make=(track,n,seed)=>MIX[track]?makeEv(track,n,seed):base(track,n,seed);
BRAHMASTRA_SCEN.share.ev=6; BRAHMASTRA_SCEN.share.evsup=6;
BRAHMASTRA_SCEN.ev=KINDS;
BRAHMASTRA_SCEN.what=Object.assign(BRAHMASTRA_SCEN.what||{},{ev:"EV scenarios made fresh each time (what goes in an appointment row, the DOW, what counts with RV, twice and pending, a claim sent to EV and a data issue's fix)",
 evsup:"EV scenarios made fresh each time (the 5% sample, QA not done, calibration, Expected and targets, Heads up, the day summary, a claim's TAT With EV and rows fixed at source)"});
})();
