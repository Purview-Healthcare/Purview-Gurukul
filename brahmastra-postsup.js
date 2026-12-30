/* Purview Gurukul: Brahmastra, the "Posting supervisors and team leads" track (id postsup, certificate key bra:postsup). It loads right after brahmastra-posting.js; its end makes the EOB scenarios of both Posting certificates.
   Notes and sources: tools/brahmastra-notes.md. Update it the same way as brahmastra.js (its top comment). Same rules: very simple English, no em dashes, no staff names, no email or web
   addresses, no client contacts, no PHI, made-up data only. */
"use strict";
(function(){
if(typeof BRAHMASTRA_TRACKS==="undefined") return;
const V=" Brahmastra "+BRAHMASTRA_VERSION.server+" (page "+BRAHMASTRA_VERSION.page+"), 30 December 2026.";
const S=f=>"Brahmastra repo "+f+","+V;
const DN=BRAHMASTRA_VERSION.date; /* lessons changed in this update */

/* the posting lead's work day, in order; every question names one of these steps in "s" */
BRAHMASTRA_STEPS.postsup=["Morning desk check","Floor and assigning","Hand-offs that need you","Ledger board","Supervisor review","Rows and returns","Posting audit","Reports and Stack","Team and client setup"];
/* one short line per step: the printed certificate must stay 184 mm or less (tests/brahmastra.test.js 4b) */
BRAHMASTRA_STEP_CAN.postsup={"Morning desk check":"read the desk queue and its TAT",
 "Floor and assigning":"run the floor and assign",
 "Hand-offs that need you":"clear amounts reviews",
 "Ledger board":"read the Posting ledger and its checks",
 "Supervisor review":"decide Supervisor review rows",
 "Rows and returns":"give rows and return lines",
 "Posting audit":"audit checks and answer rebuttals",
 "Reports and Stack":"use Team status and the Stack",
 "Team and client setup":"run tasks, escalations and setup"};

/* the skills (POSTSUP-AREA-nn), one per line: [n, area, critical (1) or not (0), lessons, canDo].
   Lesson letters: d day, f floor, h hand-offs, g ledger, r review, w rows, u audit, p reports, t team, s setup. */
const A=["Navigation and limits","Desk queue and counts","Assign, hold and close","Backups","Ledger board","Test mode and Live","Supervisor review","Rows and returns","Posting audit","Posting Stack","Targets","Dashboard and reports","RACI, SLA and Third Eye","Team tasks","Escalations","Files","Team and templates","Hand-offs from AR","Client setup"];
const K=["NAV","QUE","ASG","BKP","LED","TST","REV","RET","AUD","STK","TGT","DSH","RAC","TSK","ESC","FIL","TEM","ARR","CLI"];
const L={d:"bra-ps-day",f:"bra-ps-floor",h:"bra-ps-handoffs",g:"bra-ps-ledger",r:"bra-ps-review",w:"bra-ps-rows",u:"bra-ps-audit",p:"bra-ps-reports",t:"bra-ps-team",s:"bra-ps-setup"};
[[1,1,1,"d","Read the desk's whole queue for every client you lead or back up: Total, Past TAT, Open and Closed (On hold and Waiting on client show when there is one), with the client and Sent to the desk filters."],
[2,1,1,"d","Know each hand-off has the client's Payment posting TAT in working hours (24 to start, Saturday and Sunday not counted), red once past, and that posting works to a $ target, not a claim count."],
[3,1,0,"d","Use Hide claims waiting on the client, the desk filters and Download CSV to answer what AR sent on a day and what is past due with whom."],
[4,2,1,"f","Give or move a hand-off only to a Payment posting person who works that client, one at a time or with Assign all to, and handle 'someone was just given it'."],
[5,2,1,"h","Pick the right desk choice (Completed, In process, Pending, Need assistance from AR, client or EV, Other) and know which keep the TAT running."],
[6,2,1,"h","Check a posting is right: Allowed = Paid + Patient responsibility to the cent (no adjustment), a balance left with a reason and a next action, No action needed only for Claim already posted, the credit tick, Post it again."],
[7,2,1,"h","Clear a 'Supervisor review: amounts' hand-off: check the EOB, tick I checked the amounts, write a comment, then complete it or send it for assistance."],
[8,2,0,"f","Put a past-TAT hand-off on hold with Can't close yet (why, and a date up to 30 days) and take the hold off with Clear hold."],
[9,3,1,"fs","Explain backups: a hand-off comes under the person, else backup 1, else backup 2 (whoever is active first), and Brahmastra then gives it to a Responsible poster; backup 2 needs a backup 1; backups see the whole client queue and may assign, close and open its claims."],
[10,4,1,"g","Open the right client's Posting ledger on the Ledger board (from the client list when you have more than one client) and read its cards, the five filters with their counts (Search, Next step, Supervisor decision, Brahmastra result, Payer) and More filters, Breakdown, In AR inventory column and line History."],
[11,4,1,"g","Use the ledger cards (All rows, Payments posted, Charge backs, My claims to work, Late to work, AR posting, Regular posting, Supervisor review, Sent to AR, Sent to client, Closed, Needs fixing; a card is a filter) and know when tick boxes show."],
[12,4,1,"g","Know the closing checks of a Posted - closed row and what a failed check does: Kept open, or Supervisor review when only the sums are off."],
[13,4,1,"g","Know a passing Posted - closed row, or your Close, closes the AR claim as posted (balance $0, open for audit only), and that a later inventory file does not open it again: only a person does (Return to biller, or your Send to AR)."],
[14,4,1,"g","Clear EOB missing on a Denial row: the EOB goes in the client's EOB folder with the Claim # in the file name, then Sync now."],
[15,4,0,"g","Keep the sheet rules: Emp IDs only, never type in the purple, Supervisor or Balance left columns, decide only in Brahmastra; Row ID keeps sorting safe, a deleted row undoes nothing (More filters › Show rows deleted in Excel shows it), one sync at a time."],
[16,5,1,"g","Tell Test mode from Live: Test mode only shows what Brahmastra would do and refuses your actions; only the admin turns a ledger Live, with a note."],
[17,6,1,"r","Decide Supervisor review rows in the Supervisor decision column (Pick an action…) with a comment, row by row or ticked rows with one button; find them with Supervisor decision › Not decided yet, and read the skipped list."],
[18,6,1,"r","Know what each action does: Send to AR or client keeps the poster's reason and note and adds your comment; Close means no help is needed and the claim closes as posted; As the poster said is offered only on Supervisor review rows, set already, and sends on as the poster asked or, on a Posted - closed row held only for its sums, closes it with your OK of the amounts."],
[19,7,1,"w","Give To check, Needs fixing and On hold rows to the poster on the row's Emp ID (or to one person) with a note and a fix-by time, then follow Done, rows that come back and late rows."],
[20,7,1,"w","Return a ledger line to the poster as Error (audit categories, each with a note: quality goes down, rework needed) or No error (a new update, no score change)."],
[21,8,1,"u","Audit a check: pick it from Suggested to audit or My audit set, type the true check amount, mark every line Yes, No or FYI on the 20 categories with words on every Yes, and submit."],
[22,8,1,"u","Score an audit: a line is 100% minus its Yes weights, any fatal error makes it 0%, FYI takes nothing; a check is the average of its lines; quality is the average line score, pass 98%; read Score Achieved, Score Deducted, Error Type and Auditor Comments in the download."],
[23,8,1,"u","Know the sample and who audits: the poster's stage share counted on checks, plus payers with a recent error; the client's posting supervisor, a posting team lead of the client (not an SME), the auditor picked for Payment posting on the client card, or the admin; never your own error line."],
[24,8,1,"u","Run rework and rebuttals: the poster fixes and clicks Fixed it; a rebuttal within 48 working hours comes to you; Agree takes the error off, Disagree keeps it, always with why."],
[25,9,1,"p","Read and fill the Posting Stack on Reports › People - Stack Rank (the posting Team status & Stack Rank): a poster out of 35 (Stack 5 at 95.51%), a team lead out of 50; know a poster sees their own stack while the month runs (So far, not final); type PKT, Team player and the quality fallback for your people; a posting manager locks the month."],
[26,10,1,"p","Set targets: the client's Payment posting $ target (a change needs a comment) and each poster's usual and day's $ target on Manage › Team › Targets, with a comment (empty = usual, 0 = nothing that day, inflow Split); never your own; Brahmastra never makes up a target."],
[27,11,1,"fp","Use your pages: Live (Out today, Share out), Reports › People - Stack Rank (Team status & Stack Rank, one row a poster), the Team numbers box over the desk list, and the Coaching card."],
[28,11,0,"p","Use Compare with on Reports › People - Stack Rank (Last week, Last month, Pick month, Custom dates), the Day summary posting table and the Monday digest line when posting quality is under 98%."],
[29,12,0,"s","Keep the Payment posting line on RACI (Reports › RACI): A is the desk team lead with up to two backups, R comes from Shastra (Edit, Back to Shastra); read its missed tasks."],
[30,12,0,"p","Read the SLA scorecard for your clients, the Payment Posting card and the Escalations KPI (green at 0, red at 1 or more)."],
[31,12,0,"u","Know Sasha's Third Eye gives a posting lead Quality only, for their own work: trends, repeat errors and category charts are there, not in Audit › Dashboard."],
[32,13,0,"t","Give and run team tasks for work that is not a claim (an ERA batch, a client list) with scope Payment posting."],
[33,14,0,"t","Log a client escalation with every field, give the 24-hour reason and expected close date, and close it with Error (Y/N), root cause, corrective and preventive action."],
[34,15,0,"t","Find the month's Posting production file in Manage › Files, and the Posting ledger, Posting QA and EOB folder lines on the client card; only what is inside the client's own shared folder can be linked, else ask the admin."],
[35,16,0,"s","Keep the team right: Sync from Purview Shastra on Manage › Team; know that taking someone off a client takes away their access."],
[36,16,0,"t","Write desk comment templates For: Posters in Manage › Note templates."],
[37,17,1,"h","Understand what comes from AR: Need to Post / Posting Correction hand-offs, the hourly return when AR notes or the EOB are missing, and claims given to an AR person leaving the desk."],
[38,17,1,"h","Work a Posting-closed claim an AR team lead returned with Where is the error? = Payment posting: a pending hand-off on your desk with the client's TAT and the note."],
[39,0,1,"s","Name your limits: no Turn Live, imports or stack unlock (admin), no Return to biller, exclude or reopen from Claims, no Inventory & allocation or AR's own pages, no audit of your own posting, no stack lock (posting manager)."],
[40,18,0,"s","Check a posting client is ready: the posting person and backups, who does the work (Responsible), the TAT, the $ target, this month's Posting ledger (Brahmastra makes it by itself), its mode and the EOB folder."],
[41,0,1,"d","Find every page on a posting lead's bar: Payment posting first, then Work (Needs attention, Claims, Escalation tracker), Audit, Live, SLA, Reports (People - Stack Rank, Feedback, Sasha's Third Eye, Client 360 report, RACI), To do (the bell), Ask a doubt and Manage (Team, Note templates, Clients & locations, Files); Workflow is the side tab above Feedback."],
[42,1,0,"d","Start the day from the 08:30 IST past-TAT email and the 10:00 IST reminder of open tasks and the claims AR sent to your desk."],
[43,18,0,"s","Use the Workflow side tab (right edge, above Feedback): a chart for each client you are set on, only your part of the work; green is your step; it follows the client card."],
[44,1,1,"d","Run Needs attention for your desk: Claims (Past TAT, Almost due, Chase the client, Open now, and Needs you now) and Team tasks; there is no Day summary tab (page 2.273.0): read the Day summary email or Preview the email on the client card."],
[45,11,0,"p","Use what every team lead has: the scope switch on Stack Rank, Live and Audit when your people work in more than one scope, Expand all and Collapse all, and Reports › Client 360 report for your own clients."],
[46,11,1,"p","Use Heads up on top of Reports › People - Stack Rank: who is Dipping, May go to Observation or May go to PIP, and the policy's next step (Give heads up, One-on-one done, Start Observation, Start PIP, Back to production)."],
[47,1,0,"dfg","Use the client box on top of the desk page and Live: it moves the cards, Team numbers, the list and the Ledger board; on Live each row keeps the person's whole day with the client's $ under it, while the top Posted today card shows only that client's $ (on this client)."],
[48,4,1,"gw","Assign Posting ledger rows nobody worked yet: Assign to… one person or Share evenly (people in today, never the team lead, the same number each, longest waiting first, at most 300); the Emp ID goes into Posted by, and an AR posting row's desk hand-off goes to the same person; read Category (AR posting, Regular posting), Waiting and Late to work, and the 9:00 morning bell line."],
[49,11,1,"p","Use Reports › Feedback for posters: daily for Observation, PIP, OJT and Training by 6 PM IST the next working day, weekly for everyone by the second working day, the marks, missed ones (Missed is the supervisor's miss), the person's own stack on the window, Stack not available where no work is counted, stage times and Extend or close; Send says in red what a box still needs."],
[50,0,0,"d","Use the To do tab (the bell, before Ask a doubt and Manage): its filters, Delete with Undo on your own tasks (none on the lines Brahmastra adds), your tasks and the feedback still to send, Reminders, repeat, Remind me on a claim, Notifications, the morning box; and Sarthi's Everything you can do."],
[54,0,1,"d","Answer your posters' doubts on Ask a doubt › From my team (a To do line each, red after 4 working hours): Send answer, or Send up to the person you report to; a poster never asks a manager."],
[52,0,0,"d","Know the side tabs (Workflow, Feedback, My note) and that My note is each person's own sticky note: it saves by itself, and no team lead can open a poster's."],
[53,18,1,"s","Use the client card's Workflow line: the badge, Open the workflow and Ask a change; know a change goes by email to the people set to get Feedback, and only they or the admin mark it done."],
[55,11,0,"p","Read a poster's weekly review email laid out like the stack (this week, the month so far up to Sunday and its score, the total of 35, % and Stack; a week over two months counts in the month of its Thursday) and type PKT and Team player in time, as Not available counts 0."],
[56,15,0,"d","Know your and your posters' CSV and Excel downloads are kept in the Audit trail, and ask the admin or the Vice President (filter Downloads) when you must know who took a file."],
[57,15,0,"t","On a shared computer press Sign out so the file sign-in is forgotten (closing the tab does not forget it), and know a file removed from a claim is a line in the Audit trail."],
[58,3,1,"f","Know the backup certificate path: Posting user first, then the Posting supervisor certificate; posting backups must take both."],
[59,2,1,"f","Know the claims AR sends to Payment posting go by themselves, within about a minute, to the Responsible posters on the client card, the same number each a day, only to who is in today; with nobody Responsible they wait for you, and you can still move one."],
[60,4,0,"g","Use Columns on the Ledger page to add or remove columns in a client's Posting ledger and Production file: removed is hidden, never deleted; a new column goes after the last one and is never a must."],
[51,18,0,"su","Know Edit profile's 9 steps (RACI step 5 with C up to 5, Quality & Audit step 6 with an auditor for each scope, Files step 7) and that the picked Payment posting auditor audits posting too."]
].forEach(x=>BRAHMASTRA_COMPETENCIES.push({id:"POSTSUP-"+K[x[1]]+"-"+String(x[0]).padStart(2,"0"),track:"postsup",area:A[x[1]],critical:!!x[2],l:x[3].split("").map(k=>L[k]),canDo:x[4]}));

/* the track: modules and lessons in work-day order */
const TRACK={id:"postsup",name:"Posting supervisors and team leads",short:"Posting supervisor",who:"Posting desk supervisors, team leads and posting backups",cert:"Brahmastra: Posting supervisor and team lead",first:"posting",
 blurb:"For posting desk supervisors, team leads and posting backups. Your bar and morning check, the floor and the queue, hand-offs that need you, the Ledger board and Supervisor review, rows to fix and Return to poster, the check-wise audit, Team status & Stack Rank, targets by day and the Posting Stack, tasks, escalations and client setup.",
 truth:"Brahmastra itself and its docs are the source of truth. If the screen and this page differ, follow the screen and send Feedback.",
 modules:[
{id:"bra-ps-a",short:"Brahmastra Posting lead desk",title:"Your bar, the morning check and the floor",blurb:"The pages a posting lead has, the desk cards and TAT, the morning emails, Live, Share out, assigning, holds and backups.",lessons:[
 {id:"bra-ps-day",title:"Your bar and your morning desk check",upd:DN,
  keywords:["ask a doubt","from my team","send up","delete a task","posting team lead","posting supervisor","posting lead menus","to do tab","reminders","morning box","morning ledger line","everything you can do","raci","sla","third eye","reports","needs attention","payment posting tab","work menu","audit posting","team tasks","escalation tracker","files","note templates","clients & locations","claims tab","08:30 email","10:00 reminder","past tat","hide claims waiting on the client","desk filters","total card","closed card","download csv","my note","sticky note","side tabs"],
  line:"A posting lead's bar (page 2.250.0): Payment posting first, then Work ▾ (Needs attention, Claims, Escalation tracker, My tasks when given one), Audit (the Posting audit), Live, SLA, Reports (People - Stack Rank, Feedback, Sasha's Third Eye, Client 360 report, RACI), To do (the bell, page 2.263.0), Ask a doubt and Manage ▾ (Team, Note templates, Clients & locations, Files).",
  body:[
   "**Your bar (pages 2.248.0 and 2.250.0).** Since 23 December 2026 every team lead has the same tabs, dashboards and reports, filled with their own people. For a posting lead the desk comes first: **Payment posting**, then **Work ▾** (Needs attention, Claims, Escalation tracker), **Audit**, **Live**, **SLA**, **Reports**, **To do**, **Ask a doubt** and **Manage ▾**. Claims is inside Work: it is AR's list, and you need it little. Audit opens the Posting audit, not AR's; it shows AR on a scope switch only when you are picked as a client's AR QA person or saved as A, C or I on its RACI. You still have no Inventory & allocation, From ledger, repeat denials, TFL / AFL or SAAG reference: those are AR's own pages.",
   "**Needs attention (page 2.248.0).** Work › Needs attention is yours now, for your own desk. **Claims**: the cards Past TAT, Almost due (under a few hours left), Chase the client (no answer in 3 working days) and Open now, and **Needs you now** (past the TAT, almost due, the client to chase, returned again and again). **Team tasks**: the tasks you give or get. There is no Day summary tab (page 2.273.0): read the Day summary email (it has a Payment posting table) or press Preview the email on the client card. AR's lists (sent back to AR, repeat denials, TFL) stay AR's.",
   "**Live, Reports and Workflow.** **Live** is its own tab (page 2.243.0; it was Dashboard › Floor now): your posters right now. There is no Dashboard tab now (page 2.248.0): Team status & Stack Rank is **Reports › People - Stack Rank**, and the Desk dashboard is the **Team numbers** box over the desk list. **Workflow** is the side tab on the right edge, above Feedback (page 2.247.0): how the work runs for each client you are set on.",
   "**The To do tab (the bell, page 2.263.0).** The bell is a tab just before Ask a doubt and Manage. **To do**: your own tasks and, by themselves, the feedback, weekly reviews and one-on-ones still to send and the stages whose time is over (missed ones first, in red). **Reminders**: tasks with a time (India time), red once passed; a pop-up 10 minutes before on any page (Done, Open, Reschedule, OK); a task can repeat every working day, every week or on the last working day of the month; a claim has ⏰ Remind me (never a patient name). **Notifications**: what needs you, in groups. The morning box at your first sign-in of the day shows what is late, tasks with a time today, feedback to send and one-on-ones. Sarthi's **Everything you can do** (page 2.264.0) lists every feature your login opens, with its steps.",
   "**Lists, filters, Delete and Ask a doubt (2.237.0 to 2.241.0).** To do has four lists: To do, Reminders, Notifications and Done (no All), with **Find**, **Scope**, **Issue** and **When** filters; the numbers never change with a filter. Your own tasks have **Delete**, with **Undo** for 8 seconds. The lines Brahmastra adds by itself (feedback to send, a doubt waiting) have no Delete: they go only when the work is done. **Ask a doubt** is the tab right after To do. Your people's doubts come to **From my team** and as a To do line each (red after 4 working hours; the doubt's words are not on it): **Send answer**, or **Send up to** the person you report to, and the answer comes back to you both. You ask your own doubts to the person you report to. Your people can ask you and the leads and backups of their desk, never a manager or above. Only the people a doubt was with can read it, not the admin.",
   "**The morning ledger line (2.229.0).** From 9:00 India time on a working day, once, the client's Payment posting person and backups get one bell line a ledger: how many claims have nobody and how many are late to work. Counts only; no line when both are 0.",
   "**The morning emails.** The past-TAT email for Payment posting comes at 08:30 IST, Monday to Friday (Shastra holidays left out). At 10:00 IST each supervisor gets one reminder with the team tasks they gave or got and, for a posting lead, the claims AR sent to the desk on their clients (open, past TAT, due in the next 4 hours, on hold). The bell and the red bar on other pages also open the desk.",
   "**The desk cards.** Payment posting › Desk (the desk list) shows every hand-off of the clients you lead or back up. Cards: **Total** (open and closed in the last 30 days), **Past TAT** (part of Open), **Open** (still to work; it says how many are not given to anyone yet) and **Closed** (completed, rejected or sent back in the last 30 days, with the % within TAT). **On hold** and **Waiting on client** are part of Open and show only when there is one. A card filters the list. The **client box** on top of the page (page 2.257.0) moves the cards, the Team numbers box, the list and the Ledger board together, and Clear filters leaves it as it is. A lead of both desks (Payment posting & submission) also sees a client's Fax entry ledger box, only when that client is picked; on All clients there is a small button for each client that has one. The Sent to the desk dates (All time, Today, This week, This month, Custom: the day the biller saved the entry) narrow the cards too. The list comes 500 rows a page with Prev and Next, and the counts on top always count every row.",
   "**Past TAT.** Each hand-off has the client's Payment posting TAT in working hours (24 to start; Saturday and Sunday not counted). Past TAT rows are on top in red. A row on hold goes after the rest and is not counted or shown red as past the TAT. **Hide claims waiting on the client** takes those out of Open and of the Past TAT count, so you see the real late ones.",
   "**Filters and CSV.** Payer, Provider, Patient, Claim # / account, Assigned to (or nobody); More filters: Location, AR status (SAAG), AR action, Sent by, Balance from / to. The counts, pages and Download CSV follow them. The CSV has the production file's columns, then Desk status, Sent by (AR), Sent at (IST), TAT, TAT due, Within TAT, AR SAAG and AR note.",
   "**Downloads are kept (2.247.0).** Every CSV or Excel file you or your posters download is a line in the Audit trail: Downloaded a desk file (the desk list: name, rows, client, and part X of Y for a big list), Downloaded a production file (from Files) or Downloaded a file (any other CSV or Excel, such as the Ledger board or the stack). It keeps the name, the rows and the client, never what is in the file. It does not block or slow the download. Print / PDF is not kept. You cannot open the Audit trail: only the admin and the Vice President can, with the filter Downloads.",
   "**No claim-count target.** Only AR has a claim-count target. Posting hand-offs work to the TAT, and each poster works to a $ posted a day target.",
   "**Claims.** The Claims tab lists the claims that were ever sent to the Payment posting desk, and every claim of a client you are responsible for. Search and filter it, and open a claim to read its details and history. A claim the AR team lead gave to an AR person is hidden until it comes to the desk again. Claims is for reading: you cannot exclude, reprioritise, reopen or Return to biller there. To act on a hand-off, use Payment posting.",
   "**My note and the side tabs (2.235.0, page 2.272.0).** Every account, yours and each of your people's, has its own sticky note: the **My note** tab on the right edge, under Feedback. Workflow, Feedback and My note, top to bottom, are one set: the same size, shape and letters, in the theme's own colour. There is no Save button: it saves a moment after the typing stops, when it is closed, when the page is hidden or closed and before sign out; the bottom line says Saving, Saved, or Not saved yet, trying again. Only its own person sees it: no team lead, manager or admin can open anyone else's. It is the same on any computer, holds up to 10,000 characters, and is deleted with the account."
  ],
  remember:"Bar: Payment posting, Work (Needs attention, Claims, Escalation tracker), Audit, Live, SLA, Reports (with Feedback), To do (the bell; your own tasks have Delete), Ask a doubt (answer your posters or send up), Manage (Files). Workflow, Feedback and My note = the side tabs; My note is each person's own and saves by itself. 08:30 IST past-TAT email, 10:00 IST reminder. The client box on top moves the cards, list and Ledger board. Cards: Total, Past TAT, Open, Closed; they follow the filters and count every row. Hide claims waiting on the client shows the real late ones. TAT in working hours. Every CSV or Excel download is a line in the Audit trail; only the admin and the Vice President read it.",
  source:S("app/app.jsx (navFor, DeskAttention) and docs/rules/02 (Same in every scope), 04-desks-posting-submission-rejections.md (Past TAT inside the tabs, Filters, Download CSV), 05 (Daily task reminder), 06 (Downloads and removed files) and 07 (who audits)")},
 {id:"bra-ps-floor",title:"Live, assigning, holds and backups",upd:DN,
  keywords:["live","floor now","out today","share out","working idle out not started","coaching card","team status","assign","assign all to","someone was just given it","can't close yet","clear hold","30 days","team numbers","desk dashboard","needs you now","backup 1","backup 2","posting person","whole queue","client box","on this client","given by itself","responsible posters","shared equally"],
  line:"Live (its own tab since page 2.243.0; it was Dashboard › Floor now) shows who is working, idle, out or not started; there you mark someone Out today and Share out their open desk claims. The Team numbers box over the desk list counts what came in and went out.",
  body:[
   "**Live.** Each poster is working, idle, out or not started, with their open desk claims and past due, and the claims nobody has been given yet. **Out today** takes a reason. **Share out** gives an absent poster's open desk claims to the client's posters who are in today, the same number each, the oldest due first; each claim's history and each receiver get a line.",
   "**Live by client (page 2.258.0).** A client box sits on top of Live. Pick a client to see only the posters on it and their open claims of it. Posted today and the target in the table stay the person's whole day, on every client, with the $ on that client under it. The cards on top follow the client: Posted today shows only that client's $ (on this client, with no % of target), and Not given to anyone counts only that client's claims. Only your own clients show.",
   "**Coaching card.** Click a name on Live, or Coaching card on Reports › People - Stack Rank: the last 30 days ($ posted a day against the target, quality, returns, desk work, attendance) and 1:1 notes (1:1, praise, concern, goal). It is never shown to the poster.",
   "**Team numbers (page 2.250.0).** The desk list and its dashboard are one page now. Over the list, the **Team numbers** box gives, for the dates you pick and the client in the client box on top: Received, Posted, Within TAT, the average working hours and Back to AR. **By day, person, client ▾** opens the rest: By day, By person, By client, why claims needed AR's help and from which biller. **Needs you now** is on Work › Needs attention. Old links to the Desk dashboard still work.",
   "**AR's claims go out by themselves.** Every minute Brahmastra gives the open claims AR sent to Payment posting that nobody has to the posters who are **Responsible** for it on the client card. With two or more, each gets the same number a day (who was given the fewest today is next). Only who is in today shares; when nobody is in, all of them do. The claim's history says Brahmastra gave it, and a ledger row that is already there and not worked yet takes the poster's Emp ID. With nobody Responsible the claim waits for you. A claim someone already has is never moved; you can still give it to another poster. A poster does not see the claims nobody has.",
   "**Assigning.** The lead or a backup gives a hand-off to a person of the Payment posting desk who works that client. The list offers only those people and the server refuses anyone else. Tick claims and use **Assign all to** for many: it offers only the people every ticked claim can go to. If two people give the same hand-off at once, the second is told who was just given it.",
   "**Can't close yet.** On a row past its TAT, a team lead with edit access to the client gives why and an expected close date (up to 30 days). No reminders until that date; then it is back, marked past the expected date. **Clear hold** undoes it. A poster cannot hold a claim.",
   "**Backups 1 and 2.** On the client card each desk has a person and up to two backups; backup 2 needs a backup 1. A hand-off comes under the person, else backup 1, else backup 2 (whoever is active first); then, if nobody has it, it goes to a Responsible poster by itself. The person and both backups see the client's whole queue and its count, and may assign, close and open its claims, and they get the bells for rows done and late rows. On amounts that do not add up, the person and backup 1 may tick I checked the amounts and post; backup 2 with a poster's role sends the hand-off to supervisor review instead. A backup with a poster's role still cannot decide ledger rows or audit: that needs a posting supervisor. **Certificates for backups.** A posting backup must take both certificates: Posting user first, then Posting supervisor. A certificate does not change what your sign-in can do."
  ],
  remember:"Live: Out today with a reason, then Share out (even split, oldest due first). Coaching card: never shown to the poster. AR's claims go to the Responsible posters by themselves, shared equally; nobody Responsible = you give them. Assign only to posters of that client. Can't close yet: why + date up to 30 days. Person, else backup 1, else backup 2. Backups take both certificates: Posting user, then Posting supervisor.",
  source:S("docs/rules/02 (Same in every scope: the desk page is one page) and 04 (Posting team performance, Live, Assigning within the desk, Past TAT, AR's claims go to the Responsible person by themselves) and 01 and 03 (backups), app/app.jsx (DeskDashboard, PostFloorNow)")}
]},
{id:"bra-ps-b",short:"Brahmastra Posting lead hand-offs",title:"Hand-offs that need you",blurb:"Supervisor review: amounts, the desk choices, a balance left, refusals, and what comes to the desk from AR.",lessons:[
 {id:"bra-ps-handoffs",title:"Amounts reviews, desk choices and claims from AR",upd:DN,
  keywords:["supervisor review amounts","i checked the amounts","allowed paid patient responsibility","balance left","reason next action","no action needed","claim already posted","credit overpayment","post it again","negative payment","need assistance from ar","need assistance from client","client answered","need assistance from ev","third return","no notes no desk","eob missing","given to ar","return to biller payment posting","returned to payment posting"],
  line:"A poster whose amounts do not add up sends the hand-off to you: the desk list shows 'Supervisor review: amounts'. You check the EOB, tick I checked the amounts, write a comment, then complete it or send it for assistance.",
  body:[
   "**The amounts check.** Allowed = Paid + Patient responsibility (deductible + co-insurance + co-pay), to the cent. The adjustment is not part of it. With no amount entered (a correction with no payment) there is nothing to check.",
   "**Supervisor review: amounts.** The hand-off stays open with you, not posted and not blocked. Open it, read the poster's amounts and comment, check the EOB. If the EOB really says so, tick **I checked the amounts**, write why and mark it Completed (the balance-left rule still applies). If the EOB is unclear, send it for assistance. The posting keeps who approved the amounts.",
   "**A balance left.** The poster picks a reason (Claim already posted, Partial payment received, Underpayment, Claim denied and more) and a next action. **No action needed** is only for Claim already posted, with the confirm tick (the earlier check / EFT number is the reference); then the claim closes as posted. Any other answer goes to the client's AR team lead (Needs attention › Sent back) with the balance left.",
   "**Refusals.** Paid over the balance needs the tick This is a credit / overpayment and a comment (it goes to the AR team lead for review). A negative payment or write-off is refused: reversals are done in the practice system. The same claim with the same Check / EFT number is refused until **Post it again** is ticked for a true second payment.",
   "**Desk choices.** Completed (with proof), In process, Pending (a comment), Other (a reason and a comment), Need assistance from AR, Need assistance from client and, under More, Need assistance from EV. Every choice but Completed keeps the TAT running. Waiting on client keeps running too; **Client answered** puts it back in Open. EV gets a claim once; it comes back as EV answered. The third Need assistance from AR on a claim tells the biller's team lead. Completed on posting is one claim at a time; other choices work in bulk.",
   "**From AR.** A biller's Need to Post / Posting Correction sends the claim to the client's Payment posting desk; within about a minute Brahmastra gives it to a Responsible poster. Every hour, an open posting hand-off whose claim has no AR notes or no EOB goes back to AR by itself ('Sent without what the desk needs: …'), held for the AR team lead. Once an AR team lead gives a sent-back claim to an AR person, the desks no longer see it, until it is sent to the desk again.",
   "**Returned to Payment Posting.** An AR team lead (or an account manager and up) can Return to biller a claim Posting closed and pick Where is the error? = Payment posting. It opens again on your desk as a pending hand-off with the client's TAT and the note. Like any claim nobody has, it goes to a Responsible poster by itself within about a minute; you can still move it to the poster who posted it. The hourly auto return leaves it alone; no AR QA score changes; its older entries stay locked. You and posters cannot press Return to biller."
  ],
  remember:"Amounts off: check the EOB, tick I checked the amounts, comment, complete or send for help. No action needed = Claim already posted + tick. Over the balance = credit tick. Negative = refused. Every choice but Completed keeps the TAT running. No AR notes or no EOB: back to AR within the hour. Return to biller (Payment posting) = a pending hand-off for you.",
  source:S("docs/rules/04 (Posting a balance left, Desk choices, No notes no desk, Given to AR), 07 (Amounts that do not add up) and 09 (Return to biller)")}
]},
{id:"bra-ps-c",short:"Brahmastra Posting lead ledger",title:"The Ledger board and Supervisor review",blurb:"Finding the ledger, the closing checks, Test mode, the EOB folder, deciding Supervisor review rows, giving rows to fix and Return to poster.",lessons:[
 {id:"bra-ps-ledger",title:"The Ledger board, closing checks, Test mode and the EOB folder",upd:DN,
  keywords:["ledger board","posting ledger","client list","ledger cards","breakdown","payments posted","charge backs","net posted","in ar inventory","line history","tick boxes","closing checks","kept open","posted and closed","already closed posted","audit only","my claims to work","all columns","columns button","test mode","turn live","150 rows","eob folder","eob missing","sync now","locked columns","row id","emp id","five filters","supervisor decision","not decided yet","more filters","late to fix","show rows deleted in excel","late to work card"],
  line:"Payment posting › Ledger board: with more than one client, start on the client list and open one client's ledger. The badge says Test mode or Live. Read the cards, the five filters and each row's Brahmastra result.",
  body:[
   "**The board (page 2.246.0).** The Posting page lists only Posting ledgers. With more than one client you start on a **client list**: each client's ledger, rows, Supervisor review, Needs fixing and last read, clients with work waiting first. Open one client's ledger at a time: Open picks that client in the **client box** on top of the page (page 2.257.0), which moves the desk cards and list too, and another client there starts the filters clean (with one client it opens at once). The console is gone: its months, top carriers and payment status are in the **Breakdown** popup. The row and claim counts are in a line on top. CSV has the filtered rows. **History** under a row number has four tabs, Earlier work, Operations, Audit and All columns (every column of the sheet's row), even with no AR claim.",
   "**Filters (page 2.289.0).** Five always show, with the Excel's titles: **Search** (it finds a patient too), **Next step**, **Supervisor decision** (Not decided yet, or a decision saved), **Brahmastra result** and **Payer**. Each choice shows its row count, for example Need AR assistance (5). **More filters**: Posted by, Date worked, DOS, Location, Reason, Payment type, Payment status, Denial code (CARC / RARC), Posted month, AR / TL answer, In AR inventory, Assigned to (with Late to fix) and Show rows deleted in Excel. The table and the CSV use the Excel's titles too. To see what needs AR, pick Next step: Need AR assistance.",
   "**Cards.** One row of cards takes the place of the tabs and the count badges: All rows, Payments posted, Charge backs, My claims to work (rows with your own Emp ID), Late to work, AR posting, Regular posting, Supervisor review, Sent to AR, Sent to client, Closed, Needs fixing. A poster's ledger opens on My claims to work when they have such rows. All rows, Payments posted and Needs fixing always show; any other card shows only when the client's rows use it. A card is a filter, and its count follows the other filters. Tick boxes show only on rows you can act on (rows still to work, Kept open, To check, On hold, and review rows); when none show, a line says why, and Test mode is one reason.",
   "**Closing checks of Posted - closed.** The claim found once; Check / EFT #, Check / EFT date and Posted date filled and not in the future; Paid 0 or more and not over Allowed; Billed - Paid - Adjustment - Write-off - Patient resp = $0.00; Patient resp = Deductible + Co-insurance + Co-pay; no repeated Check / EFT # on the claim; Billed the same as Brahmastra's. A failed check is Kept open with the problem in the row. A row whose only problems are the sums goes to Supervisor review instead. A charge back on Posted - closed says to pick Posted - balance left.",
   "**A passing row closes the claim.** A Posted - closed row whose checks pass (or your Close) closes the AR claim as posted: balance $0, off every list, open for audit only. The row says 'Posted and closed' (yours: 'Supervisor: posted and closed'), and the claim's open hand-off on the desk ends too. A second posted row says 'Already closed (posted)' and does nothing. A balance left, a denial, a credit or help needed still goes to Supervisor review and then to AR. **It stays closed:** a later inventory file that still lists the claim does not open it. A person does, for example when the payer takes money back: the AR team lead with Return to biller, or you with Send to AR on a ledger row.",
   "**Test mode or Live.** A new ledger is in Test mode: each row shows what Brahmastra would do and nothing changes in AR. Your actions on it are refused: 'This ledger is in Test mode: nothing changes in AR until the admin turns it Live.' Only the admin turns it Live, with a note. Live acts on 150 rows a sync. Next month's ledger is made on the 1st in the same mode.",
   "**Columns.** The lead of Payment posting on the client has a **Columns** button on the Ledger page: remove or add columns in the client's Posting ledger and Payment posting Production file. Removed is hidden, never deleted: tick it on again and it is back with its data. A column Brahmastra reads or fills is locked. A new column goes after the last one, is never a must, and changes nothing in AR. This month's file changes right after the save; older months stay. The client's AR team lead and the admin can do it too; everyone else only looks.",
   "**The EOB folder.** Denial rows need their EOB in the client's EOB folder (Production › Payment posting › EOB; on the board: EOB folder, Copy EOB path) with the Claim # in the file name. Until a file is found the row says EOB missing with a red tag, a chip 'EOB missing: N' filters them, and your action on that row is skipped. With the file, the note to AR carries the EOB link. Nothing is uploaded into Brahmastra.",
   "**Sheet rules.** The team types in the sheet with the dropdowns and Emp IDs only. Nobody types in the purple Brahmastra columns, the Supervisor columns or Balance left: you decide only in Brahmastra. A row is known by its Row ID, so sorting is safe. A deleted row undoes nothing; team leads hear of it, and More filters › Show rows deleted in Excel shows such rows, greyed. Brahmastra reads every 2 minutes, or on Sync now (at most every 20 seconds); one sync of a ledger runs at a time, so a second says busy. Last month's ledger is read for the first 5 days."
  ],
  remember:"Client list, then one client's ledger. Cards, five filters (Search, Next step, Supervisor decision, Brahmastra result, Payer) and More filters, Breakdown, History. Posted - closed must balance to $0.00; sums only = Supervisor review. A passing Posted - closed row closes the claim: audit only, and a later file does not open it. Columns = add or hide columns. Test mode refuses your actions; only the admin turns Live. Denial = EOB in the EOB folder with the Claim # in the name. Decide only in Brahmastra.",
  source:S("docs/rules/04 (Ledgers, closing checks, Ledger page and AR, Denial EOB folder, Locked columns, Ledger page: client wise, cards, filters, then the rows) and 07 (EOB, Files table), worker.js (ledger.decide)")},
 {id:"bra-ps-review",title:"Supervisor review: deciding rows",upd:DN,
  keywords:["supervisor review","action box","as the poster said","send to ar","send to client","close no help needed","comment","do each row's action","one button for all","skipped list","reopened by the payment posting supervisor","need ar assistance","need client assistance","denial","posted - balance left","credit / overpayment","supervisor decision column","not decided yet","pick an action","amounts approved by supervisor"],
  line:"Rows the poster sends on (Need AR assistance, Need client assistance, Denial, Posted - balance left, Credit / overpayment) wait in Supervisor review once their checks pass. You pick each row's Supervisor decision (the box says Pick an action…) and write a comment.",
  body:[
   "**Who decides.** The client's posting supervisor, a team lead of the client, or the admin. A comment of a few words is always needed. The decision is made only on the Ledger board, never in the sheet. Each row has a box in the **Supervisor decision** column (Pick an action…) and a comment box. The filter **Supervisor decision › Not decided yet** lists every row still waiting for you (Kept open, To check, On hold and review rows).",
   "**The actions.** As the poster said, Send to AR, Send to client, Close: no help needed. **As the poster said** is offered only on rows in Supervisor review, and there it is set already: it sends to AR or the client as the poster asked, or, on a Posted - closed row held only for its sums, closes it as posted with your OK of the amounts (Amounts approved by supervisor). On a Kept open, To check or On hold row the poster sent nothing, so pick Send to AR, Send to client or Close. Pick one per row and press **Do each row's action**, or tick rows and use one button for all.",
   "**What happens.** Send to AR or Send to client keeps the poster's reason and note and adds your comment. The claim goes to the AR team lead (Needs attention › Sent back to AR › By Payment posting, and From ledger), or first on the biller's list when a biller has it. A claim not in AR is added for the team lead. A claim Posting already closed opens again for the AR team lead ('Reopened by the Payment Posting supervisor'; its older entries stay locked). The note carries the posting details, the poster's note and your comment.",
   "**Close: no help needed.** No help is needed: the claim closes as posted (balance $0), off every list and open for audit only, so never use it when a balance or a denial still needs work. Close on a Supervisor review row whose claim is not in AR is recorded only; on any other row it is skipped (the claim is not in Brahmastra).",
   "**Tags in AR.** Denial · pending biller review, Posted · balance left · pending AR review, Credit / overpayment · pending AR review, With AR team lead · pending review. They show on the biller's worklist and the claim until the biller acts.",
   "**The skipped list.** After you act, Brahmastra lists rows it did not do, with why: no action picked, no comment, not waiting for the supervisor, EOB missing, or the claim not in Brahmastra."
  ],
  remember:"Supervisor decision + comment on every row; Not decided yet finds them. Send to AR / client: poster's reason and note + your comment, to the AR team lead. Close: no help needed, the claim closes as posted. As the poster said: only on review rows, set already; on a sums-only Posted - closed row it closes with your OK of the amounts. Read the skipped list.",
  source:S("docs/rules/04 (Supervisor review, Sending a ledger claim to AR, Ledger claim to AR: reopen and details), worker.js (ledger.decide)")},
 {id:"bra-ps-rows",title:"Assign ledger claims, give rows to fix and Return to poster",upd:DN,
  keywords:["assign to","share evenly","late to work","waiting","category","ar posting","regular posting","going into the sheet","give rows to someone","to check","needs fixing","on hold","emp id","one person","note","fix by","assigned to me","done","comes back","3 times","late rows","return to poster","error","no error","new update","audit categories","fix by time","posted by column","late to fix","desk hand-off"],
  line:"Rows nobody worked yet: tick them and press Assign to… (one person, or Share evenly); the Emp ID goes into Posted by (Emp ID). Rows to fix: tick To check, Needs fixing or On hold rows, then Give rows to someone: each to who worked it (the row's Emp ID) or all to one person, with a note and a fix-by time.",
  body:[
   "**Assign ledger claims (2.229.0).** On a month's Posting ledger, rows nobody worked yet (no Next step, and no Posted date or Date worked) have a tick box. The Payment posting team lead, the admin, or the client's Payment posting person and backups press **Assign to…**: **To one person** (someone of the desk who works the client and has an Emp ID; no note needed) or **Share evenly** (the people of the desk on the client who are in today, not marked out and not out in Shastra, never the team lead: the same number each, the longest waiting first, the odd one to who has the fewest; one claim's lines stay with one person; the box shows who gets how many first; at most 300 rows at a time). The Emp ID goes into Posted by (Emp ID) at once, or at a later sync when the file is open in the Excel app (going into the sheet). Each person gets one bell line. For an AR posting row (a claim AR sent), the claim's open desk hand-off goes to the same person too, so do not give it again on the desk. The other way round too: when Brahmastra or you give out a claim AR sent, a ledger row it already has, not worked yet, takes that poster's Emp ID. A row with a Next step keeps the Emp ID of who worked it.",
   "**Category, AR rows and Waiting (2.229.0).** Every claim AR sent that is open with Payment posting has a row in this month's ledger (AR's entry adds it; each sync adds any missed; a row the team deleted is not added again). Category is a locked column: AR posting or Regular posting, with a card for each (AR posting, Regular posting). **Waiting**: the working days since AR sent the claim (other rows: since Brahmastra first read it), the longest on top, red past the client's Posting TAT; the **Late to work** card shows only those. A row posted on the desk page says Done on the desk and is no longer to work. A row with a Posted date or Date worked but no Next step is the poster's own to fix, not one to assign.",
   "**Give rows to someone.** A note is needed; a fix-by time tells you when it is late. The person gets a bell with the claim number only. A row with no Emp ID, or an Emp ID not in Brahmastra, is skipped; fix the Emp ID or give it to one person.",
   "**The loop.** The poster fixes the sheet and marks **Done** with what they fixed; you and the backups are told. After the next read, a row that still has its problem **comes back** to the person (up to 3 times), with a bell. A row not done by its time tells you and the backups once; More filters › Assigned to › Late to fix shows them.",
   "**Return to poster.** From the **Posted by** column of the Ledger board (the ↩ Return to poster link under the poster), you (or the poster's team lead) return any line, any number of times. **Error**: pick errors from the 20 posting audit categories, each with a note; it is saved as a posting audit error line, so the poster's quality goes down and the line needs rework (Fixed it, or a rebuttal). **No error**: a new update came (a new EOB, a client answer); no score change. Both need a why, a to do and a fix-by time, go on the poster's Assigned to me with a bell, and add a line to the claim's timeline when the claim is in AR. The board shows every earlier return.",
   "**Limits.** You cannot return your own posting as an error. A line with no Emp ID shows no Return to poster link: it has no poster to return it to, so get the poster's Emp ID onto the row first."
  ],
  remember:"Assign to…: one person or Share evenly (in today, same number each, longest waiting first, max 300); Emp ID goes into Posted by (an AR posting row's desk hand-off goes to them too). Category AR posting / Regular posting; Late to work = red past the TAT. Give rows to fix: Emp ID or one person, note, fix-by. Done, then back up to 3 times if still wrong; late tells you once. Return to poster: Error = audit error and rework; No error = new update, no score change. Never your own posting as an error.",
  source:S("docs/rules/04 (Give rows to someone, Return to poster), worker.js (ledger.assign, pqa.returnLine)")}
]},
{id:"bra-ps-d",short:"Brahmastra Posting lead quality",title:"Posting audit, reports and the Posting Stack",blurb:"The check-wise audit, scores, sampling, rework and rebuttals, Team status, targets, the Posting Stack, SLA and Third Eye.",lessons:[
 {id:"bra-ps-audit",title:"The check-wise posting audit, rework and rebuttals",upd:DN,
  keywords:["posting audit","check-wise","suggested to audit","my audit set","check amount","matches","short","over","20 categories","yes no fyi","what is wrong","submit audit","save draft","fatal","major","non-fatal","line score","check score","average line score","98%","sample","own posting","rework","fixed it","rebuttal","agree","disagree","checks","dashboard","set target","error list","third eye","score achieved","score deducted","auditor comments"],
  line:"Audit › Checks (the first tab; then Dashboard, Rebuttals, Rework and Error list; page 2.248.0): one row is one check or EFT. Type the true check amount from the EOB or the bank, mark every line on the 20 categories Yes, No or FYI, write what is wrong on every Yes, and submit.",
  body:[
   "**Picking checks.** **Suggested to audit** = the sample (the poster's stage share, 5% for experienced production up to 100% on PIP, counted on checks, tagged sample) plus checks with a payer that had a posting error by one of the check's posters in the last 30 days (at most 3 a poster). **My audit set**: tick checks and add them.",
   "**The check amount.** Until audited the list says After audit; then Matches, Short $x or Over $x. Posted is read from the ledger each time, so when the poster fixes a line the check adds up again by itself.",
   "**Marking.** Every line on the 20 categories: Yes, No or FYI. Every Yes needs a few words: Submit audit stays off until each has them (Go to row n). Save draft works with boxes empty. Submit is refused without the true check amount. An error belongs only to that line's poster. A submitted audit changes only through a rebuttal.",
   "**Scores.** Each category has a type and a weight, shown while marking. Fatal 8%: Payment Application, Payment Reversal, Patient Responsibility, Duplicate / Previous Payment. Non-fatal 2%: Documentation / Notes, Task / Follow-up, System / Application, Timeliness, Quality Control. The rest Major, 4% or 5% (Adjustment is 5%). A line = 100% minus its Yes weights; any fatal = 0%; FYI takes nothing. A check = the average of its lines. Quality = the average line score; pass 98%. The admin changes types and weights in Error list; audits already done keep their score.",
   "**The download.** Audit › Checks › Download Excel (check-wise), and CSV, have for each submitted audit **Score Achieved**, **Score Deducted** (100% less the score), **Error Type** (Fatal, Major, Non-fatal), **Auditor Comments** and the auditor. They stay empty until the audit is submitted.",
   "**Who audits.** The posting supervisor of the client; a posting team lead of the client (not an SME) and the admin too; and, since 2.227.0, the auditor picked for Payment posting on the client card (Edit profile › step 6 Quality & Audit › Select the auditor; it cannot be someone who posts for that client, and must be an SME or above). Nobody audits their own posting: a check where every line is yours is refused ('You cannot audit your own posting'), and Submit is refused when an error line is yours, so another supervisor audits it. Your clean lines on a check do not stop you.",
   "**Rework and rebuttals.** Each error line goes to its poster (a bell with the check number only). The poster fixes the ledger and clicks Fixed it; fixing does not take the error off. A rebuttal, within 48 working hours, comes straight to you as the auditor: **Agree** (with why) takes the error off; **Disagree** (with why) keeps the error and the rework. You cannot judge your own rebuttal.",
   "**Dashboard and Third Eye.** Audit › Dashboard (it was called Where it stands until page 2.248.0): team quality, checks audited against the sample, errors, rework pending, rebuttals waiting, ledger rows not adding up, one row a poster, and **Set target** for a client with no Payment posting target. Trends, repeat errors and category charts are in Sasha's Third Eye, which gives a posting lead Quality only, for their own work."
  ],
  remember:"Type the true check amount. Every line Yes / No / FYI; words on every Yes. Line = 100% minus weights, fatal = 0%, FYI = 0 off; check = average; pass 98%. Never your own posting. Rebuttal to you: Agree or Disagree, with why.",
  source:S("docs/rules/07 (The posting audit, check-wise; Drishti and Sasha's Third Eye) and 04 (Posting audit, check-wise), worker.js (PQA_CATS, pqa.save, pqa.verdict)")},
 {id:"bra-ps-reports",title:"Team status & Stack Rank, Feedback, targets by day and SLA",upd:DN,
  keywords:["stack not available","what missed means","team status & stack rank","team status","manage team targets","usual target","target for the day","inflow split","target comment","compare with","$ target","$ posted","attainment","poster's own target","set target","client target","posting stack","poster stack","team lead stack","out of 35","out of 50","pkt","team player","quality fallback","lock","unlock","team compare","day summary","monday digest","sla","escalations kpi","threshold 0","heads up","dipping","may go to observation","may go to pip","give heads up","feedback","daily feedback","weekly review","stage times","counts by category","weekly review email","not available","month so far","send says why","my stack","so far not final","stack on the feedback window"],
  line:"Reports › People - Stack Rank holds the posting Team status & Stack Rank (one page since page 2.243.0; under Reports since page 2.248.0): one filter bar and one row a poster: rank, Stack and total, then the work for the dates picked ($ target, $ posted, lines, attainment, desk work, quality, floor time, attendance, escalations, your comment), then the month's points and the cells you type. CSV, Download Excel and suggestions for 1:1s.",
  body:[
   "**Targets (2.218.0).** The client's Payment posting target is $ posted a day, each person. While it is missing, the client card and Audit › Dashboard show **Set target**; the desk's supervisor on the client, a team lead of the client, or the admin types it, and changing it later needs a comment. A poster's own target is set on **Manage › Team › Targets** (the change link on People - Stack Rank opens it): a usual $ a day from a picked day, and a target for one day (or each working day up to an Until date) when the inflow changes. Type the inflow, tick who works it and press Split to share it by their usual targets. A client box on top of Targets (page 2.258.0) shows only the people on that client; a target is still for the person's whole day. Empty goes back to the usual target; 0 means nothing is expected that day. A comment is a must, every change is kept in History, nobody sets their own, and a month whose stack is locked is refused. Brahmastra never makes up a target.",
   "**Posting Stack (poster).** On Team status & Stack Rank, Which stack: Poster stack. The stack is always the whole month the dates end in; picking a Month sets the dates. Out of 35. Productivity 10 (Paid on ledger rows with the poster's Emp ID against Expected: the sum of the poster's days' targets on the days present, a half day counting half; with none set on Manage › Team, the poster's own or the client's $ target), Quality 10 (the posting audit's average line score), Attendance 10, Others 5 (late login 1, breaks over 1, Team player 1, PKT 2). Time on floor is scored but not added. Stack 5 at 95.51% and above, 4 at 90.51%, 3 at 85.51%, 2 at 80.51%, 1 at 75.51%, else 0.",
   "**Heads up (2.222.0).** A Heads up box sits on top of People - Stack Rank, for your own people only; posters do not see it. A low week is a full week, Monday to Sunday, with work under 95% of the target or quality under 95% (a week with nothing recorded is skipped, never 0%). **Dipping**: 1 low week. **May go to Observation**: 2 or more in a row. **May go to PIP**: still short on Observation, or after it. **On Observation**, **On PIP**, **Training** and **OJT** show what to decide. The policy's steps: feedback within 2 working days, 3 working days of watching, a one-on-one, 5 working days of Observation, then a 2-week PIP (1 more week if extended). **Give heads up** sends your message to the person's bell and keeps it on their coaching card; then One-on-one done, Start Observation, Start PIP or Back to production. Joined under 6 months: never PIP. On the week's first working day from 10:00 IST your bell names who needs a look.",
   "**Reports › Feedback (2.230.0).** Right after People - Stack Rank, for your posters too. **Daily**: everyone on Observation, PIP, OJT or Training, for the last working day, due the next working day by 6 PM IST. **Weekly**: everyone, Monday to Sunday, due the second working day after it by 6 PM IST: what went well, what to improve, the goal for next week. The numbers fill in by themselves; Write and send emails the person (team lead and manager in CC) and they press I have read this. Marks: 95% work and quality (OJT 80% and 90%), 8 hours on the floor, breaks 60 minutes. **The stack is on the window:** Daily, Weekly and One-on-one show that person's own stack, with the titles of People - Stack Rank: a line for the week and one for the month so far. Click a line to see how each point was worked out. Nothing is typed there, and nobody else's row shows, so you can share the window on a call. **Missed** means you did not send it by its due time: the supervisor's miss, not the poster's; every Feedback tab says so in words. A missed one emails you with the clients' Consulted and Informed in CC and shows red on your To do. Everyone with a supervisor is on the list; a team lead or SME with nobody under them in Shastra is reviewed by their manager, and where no work is counted the row says **Stack not available** (2.237.0, 2.238.0). Stage times: Training 5 weeks (1 for an experienced hire), OJT 2 weeks (or 1), Observation 5 working days, PIP 2 weeks; OJT, Observation and PIP can be extended once by a week with a reason; Training cannot. When a team lead is on leave, what they still have to send goes to the backup on the client card, else their manager.",
   "**The weekly email with the stack (2.244.0) and Send (page 2.290.0).** A poster's weekly review email is laid out like the stack Excel: Productivity, Quality, Attendance (working and present days, AL, LWP), Others (late logins, breaks, Team player, PKT) and TOS, each for this week, the month so far and its score, then the total of 35, the % and the Stack. The month so far runs up to that week's Sunday; a week over two months counts in the month of its Thursday. What is not typed says **Not available** and counts 0, PKT too, so type PKT and Team player in time. **Send** can always be pressed: pressed too early, it says in red under each box what is still needed (at least 2 words and 8 letters) and goes to that box.",
   "**Counts by Category (2.229.0).** Under each poster's productivity on Team status: claims worked in the ledger, AR posting and Regular posting. They give no points.",
   "**What you type.** PKT, Team player and the quality fallback (only when none of that poster's lines was audited in the month), for the people who report to you. An empty PKT counts 0. A posting manager (or the admin) locks the month; only the admin unlocks. **What a poster sees:** their own stack while the month runs, marked **So far, not final**, with work up to yesterday: the My posting stack card on the desk page and My performance › My stack (This week, This month, each week, custom dates up to 92 days, and Feedback from my supervisor). Never a rank or another person. A value you type can take 10 minutes to show there.",
   "**Team lead stack.** Which stack: Team lead stack. Out of 50, the AR team lead formula, from the posters' rows. A team lead sees their own row once it is locked and never ticks their own.",
   "**Compare and emails.** Team · compare is no longer on the Payment posting tab (page 2.243.0). On People - Stack Rank, **Compare with** gives Last week, Last month, Pick month or Custom dates: each poster's stack and desk work (done, within TAT, past TAT now, back to AR) on one row; the desk columns count every client. The Day summary email has a Payment posting table. The Monday digest adds a line under Needs your attention when posting quality is under 98%.",
   "**Every scope the same (page 2.248.0).** Your people sit under their team lead: click a team lead's row, or Expand all and Collapse all. PKT is a yellow cell you type. Someone whose people work in more than one scope gets a scope switch on Stack Rank, Live and Audit, and the choices depend on the page: Stack Rank has All my people, AR & EV, Payment posting and Submission; Live has All my people, AR, Eligibility Verification, Payment posting and Submission; Audit has AR, Eligibility Verification, Payment posting and Submission, with no All my people. A lead of one scope never sees it. Reports also has Sasha's Third Eye, RACI and the Client 360 report, which opens for your own clients.",
   "**SLA.** The SLA tab is the Drishti scorecard of your clients. Escalations count on the Escalations KPI by department (Payment Posting too): green at 0, red at 1 or more."
  ],
  remember:"Reports › Feedback: daily (Observation, PIP, OJT, Training) by 6 PM IST the next working day, weekly for everyone by the second working day; the weekly email shows the stack month so far, Not available counts 0; Send says what is missing. Reports › People - Stack Rank: Team status & Stack Rank on one page, Heads up on top (Dipping, May go to Observation, May go to PIP). Set target while missing; a poster's usual and day's targets on Manage › Team with a comment (empty = usual, 0 = nothing that day). Expected = the sum of the days' targets. Compare with: Last week, Last month, Pick month, Custom. Poster stack /35 (95.51% = 5), team lead /50. A poster sees their own stack so far, not final. You type PKT, Team player, quality fallback; the posting manager locks, the admin unlocks. Escalations KPI: 0 is green.",
  source:S("docs/rules/02 (Payment posting stack, Same in every scope, Targets by day, SLA), 03 (daily targets), 04 (One dashboard: Team status & Stack Rank, Team · compare) and 05 (Escalation tracker SLA)")}
]},
{id:"bra-ps-e",short:"Brahmastra Posting lead setup",title:"Tasks, escalations, client setup and your limits",blurb:"Team tasks, the Escalation tracker, Files, Note templates, the client card, RACI, the team list and what a posting lead cannot do.",lessons:[
 {id:"bra-ps-team",title:"Team tasks, escalations, Files and Note templates",upd:DN,
  keywords:["team tasks","add task","era batch","scope payment posting","task count","shares","remind","escalation tracker","24-hour reason","expected close date","root cause","corrective action","preventive action","error y/n","files","production file","source brahmastra manual","note templates","for posters","insert a template"],
  line:"Work › Needs attention › Team tasks › + Add task gives work that is not a claim (an ERA batch, a client list) to your posters, with a TAT and a count.",
  body:[
   "**Team tasks.** + Add task: the client, received from (Client, Manager or Internal), the scope (Payment posting), the task and a description, the TAT (24 or 72 working hours, other hours, or a date), the count and who does it (split evenly; each share can change, but the shares must add up to the count), and files. Cards: Open, Due in the next 4 hours, Past TAT, Done · 7 days. On a task: Remind, Can't close yet, Edit or reassign, Close the task. People Update with the count done, the status and a comment.",
   "**Team tasks are on Needs attention (page 2.248.0).** For every team lead, team tasks are a tab of Work › Needs attention, as AR's are.",
   "**Escalation tracker.** Work › Escalation tracker: one register per client. Every field is needed to log one (type, department, client, location, received date, raised by, reported to, responding person, channels, the email subject or a short title, the description, a comment). Open over 24 hours, the row turns red and the team lead gives the reason and the expected close date. To close: Error (Y/N), review date, rework completed, root cause, corrective and preventive action and the close date. Save stays off until everything is there. It counts on the SLA Escalations KPI.",
   "**Files.** Manage › Files (moved from Work, page 2.248.0): a folder per client per month with Inventory and Production (one file per team: AR, Posting, Submission, Rejections), each row with Source: Brahmastra or Manual. The client card's Files table has the Posting ledger, Posting QA and EOB folder lines, each with Open, Sync now or Copy path; Edit (the admin or the client's team lead) to create a new ledger or select one from the cloud. Everyone but the admin can link only what is inside the client's own shared folder: picked, typed or pasted. Anything kept somewhere else is refused, so ask the admin. What is linked already keeps working.",
   "**The file sign-in ends with yours (page 2.293.0).** When you press Edit on a Files line and pick a file from the client's folder, Brahmastra asks for the file sign-in. It is forgotten in that browser when you press Sign out, when Brahmastra signs you out after 30 minutes without use, or when the server ends your session. The next person at that computer does the file sign-in with their own account. Closing the tab without Sign out does not forget it, so on a shared computer always press Sign out.",
   "**Files removed from a claim (2.247.0).** A poster can remove a file they attached within 24 hours; after that a team lead can, but not once Posting has closed the claim. Each removal is a line in the Audit trail: Removed a claim file, with who, when and Claim and its number, never the file's name. The admin and the Vice President read it with the filter Claim files removed.",
   "**Note templates.** Manage › Note templates, For: AR billers / Posters / Submission. A posting team lead writes and changes only their own desk's (For: Posters). Posters use Insert a template under the desk comment box."
  ],
  remember:"Team task: client, scope Payment posting, TAT, count split that adds up, people. Escalation: every field; over 24 hours the team lead gives reason and date; close with Error (Y/N), root cause, corrective and preventive. Files: month folders; link only from the client's own shared folder. Sign out ends the file sign-in; closing the tab does not. A removed claim file is a line in the Audit trail. Templates For: Posters.",
  source:S("docs/rules/05 (Team tasks, Escalation tracker), 02 (Same in every scope), 04 (Files, Note templates for posters), 06 (Downloads and removed files, the file sign-in ends at sign-out) and 07 (Files table on the client card)")},
 {id:"bra-ps-setup",title:"The client card, RACI, your team and your limits",upd:DN,
  keywords:["client card","posting person","backups","payment posting tat","daily target","this month's ledger","first month","1st of the month","eob folder","raci","accountable","responsible","back to shastra","missed tasks","manage team","sync from purview shastra","taken off a client","limits","turn live","return to biller","exclude","unlock stack","own posting","standard workflow","workflow line","ask a change","changes asked waiting","mark done"],
  line:"Manage › Clients & locations: each client card holds the Payment posting person and up to two backups, the Payment posting TAT in working hours, the $ target, and the Files table with the Posting ledger and the EOB folder.",
  body:[
   "**A posting client is ready when** the posting person and backups are set and active, somebody is **Responsible** for the work, the TAT is set (24 working hours to start), the $ target is set, this month's Posting ledger is made, its mode is right, and the EOB folder line is there. Brahmastra makes the first month's ledger by itself when the client is created with Payment posting in its scope, or when Payment posting is ticked later and the card is saved; an hourly job makes one still missing. **Make this month's ledgers** on the client card (the admin or the client's team lead) makes it at once. Each month after that is made on the 1st, in the same mode.",
   "**Edit profile (page 2.260.0).** 9 steps: 1 Details, 2 Scope of work, 3 Locations, 4 Target and TAT, 5 RACI (tabs All, Responsible, Accountable, Consulted up to 5, Informed; C and I the same for every desk), 6 Quality & Audit (an auditor for each scope, Payment posting too, and the quality target), 7 Files (the Posting ledger and EOB folder lines), 8 Sharing, 9 Emails. Steps 1, 2, 4 and 5 are a must.",
   "**RACI.** RACI (Reports › RACI since page 2.248.0, for information) has one line per desk. For Payment posting, A is the desk team lead on the profile with up to two backups; R is filled from Purview Shastra (the people of that desk who report to A); **Edit** to change it, **Back to Shastra** to fill it again. Missed tasks for posting = hand-offs past their 24-hour TAT, still open or finished late in the last 30 days. The open posting claims AR sent that nobody has go to the R team by themselves, shared equally. Giving one out by hand offers the R team first, then the team lead and backups, then others of that desk on the client.",
   "**Your team.** Manage › Team opens on Targets (your posters' $ targets by day); the accounts are on Accounts & sign-in, and **⟳ Sync from Purview Shastra** (at most once every 2 minutes) sits on top. Someone set on a client gets it at once; taking someone off a client takes away their access unless they have it another way.",
   "**What you cannot do.** Turn a ledger Live or back to Test mode, import, reset or remove past ledgers, or run Names to Emp IDs (the admin). Return to biller, exclude, reprioritise or reopen claims from Claims (AR team leads and up). Inventory & allocation and AR's own pages (From ledger, repeat denials, TFL / AFL, SAAG reference) are AR's. Audit your own posting or judge your own rebuttal. Lock the Posting Stack (a posting manager) or unlock it (the admin). Type decisions in the sheet. Add a note to a Posting-closed claim. Give a hand-off to someone outside the desk or the client. Post a reversal (the practice system). A claim that needs another team's decision, such as a duplicate claim to exclude, goes to AR with Need assistance from AR and a clear comment.",
   "**Workflow (a side tab since page 2.247.0).** The Workflow tab sits on the right edge of every page, just above Feedback, not on the bar. A click opens a panel with a small button for each client you are set on and shows only your part of the work: green is your own step, white someone else's, grey the end; a click opens that page. It follows the client card: change the person, a backup or the scope there and the chart changes.",
   "**The standard workflow on the client card (2.234.0, page 2.270.0).** Every client follows one standard workflow, the same chart as the Workflow tab with only the work the client has. Add client needs who does the work for each scope, then **1. Report columns** (a yes for each report file) and **2. Workflow** (Standard workflow, or Changes needed with a few words): nothing is picked to start with, and Create client stays off until it is all done. The client card has a **Workflow** line above People and desks, with a badge: **Standard workflow**, **Changes asked · waiting** or **Standard + changes done**. Inside: every change asked (who, when, done by), **Open the workflow**, **Ask a change** (a team lead who may edit the client) and **Mark done** or **Open it again** (only the people set to get Feedback, and the admin). A change asked goes by email to the people set to get Feedback, with the client, its work, who asked and the change (no claim or patient data), and into their Feedback inbox as Workflow change for a client; done there is done on the card too."
  ],
  remember:"Ready client: person + backups, who is Responsible, TAT, $ target, this month's ledger (made by itself), mode, EOB folder. RACI: A + 2 backups, R from Shastra. Sync from Purview Shastra on Manage › Team. Limits: no Turn Live, no Return to biller or exclude, no own audit, no stack lock. Workflow line on the card: Ask a change goes by email to the people set to get Feedback; only they or the admin mark it done.",
  source:S("docs/rules/03 (RACI, daily targets, backups), 04 (Ledgers), 05 (Straight from Purview Shastra), 01 and 09, docs/brahmastra-feature-checklist.csv (ROST-13, ROST-14), worker.js (clients.wfAsk, clients.wfDone)")}
]}
]};
const at=BRAHMASTRA_TRACKS.findIndex(t=>t.soon);
if(at<0) BRAHMASTRA_TRACKS.push(TRACK); else BRAHMASTRA_TRACKS.splice(at,0,TRACK);

/* the questions: [step (index in BRAHMASTRA_STEPS.postsup), skill (the n of POSTSUP-AREA-n), question, right answer,
   3 wrong answers, why each wrong one is wrong, explanation]. Real workflow scenarios; made-up amounts and dates. */
const ST=BRAHMASTRA_STEPS.postsup;
const PC=n=>{ const k=BRAHMASTRA_COMPETENCIES.find(c=>c.track==="postsup"&&c.id.endsWith("-"+String(n).padStart(2,"0"))); return k?k.id:"POSTSUP-"+n; };
const add=(t,l,list)=>list.forEach(a=>BRAHMASTRA_QUIZ.push({c:"postsup",t:t,l:l,s:ST[a[0]],comp:PC(a[1]),q:a[2],correct:a[3],wrongs:a[4],whyNot:a[5],ex:a[6]}));
const M1="Brahmastra Posting lead desk", M2="Brahmastra Posting lead hand-offs", M3="Brahmastra Posting lead ledger", M4="Brahmastra Posting lead quality", M5="Brahmastra Posting lead setup";

add(M1,"bra-ps-day",[
 [0,41,"A poster asks you about a claim from last month. It is not on the desk list now. Where can you read it, and what can you do there?",
  "Work › Claims: find and open it to read its details and history. You cannot exclude, reopen or Return to biller there",["Claims: open it and press Reopen","Needs attention › Sent back by Posting","Nowhere: a claim off the desk list is gone"],
  ["Reopen is for AR team leads and up, never a desk lead.","Sent back by Posting is an AR team lead's list; your Needs attention shows your own desk's urgent claims.","Claims lists the claims ever sent to your desk, and every claim of a client you are responsible for."],
  "A claim the AR team lead gave to an AR person is hidden until it comes to the desk again."],
 [0,41,"It is your first day as a posting team lead. Where do you find the claims AR sent to your desk?",
  "Payment posting, the first tab on your bar (its Desk board)",["Work › Claims","Live","My day"],
  ["Claims is AR's list of claims; you act on hand-offs on the desk.","Live shows who is working now, not the claims AR sent to the desk.","My day is the AR biller's list."],
  "A posting lead's bar: Payment posting, Work (Needs attention, Claims, Escalation tracker), Audit, Live, SLA, Reports, To do, Ask a doubt, Manage. Claims went inside Work on page 2.250.0."],
 [0,41,"You want to audit a check a poster posted yesterday. Where do you go?",
  "Audit on your bar: for a posting lead it opens the Posting audit",["Audit, with AR picked on the scope switch","Claims › Entries","Sasha's Third Eye"],
  ["AR shows on Audit only for someone picked as an AR QA person, and it audits AR work, not posting.","Entries lists AR work entries, not ledger checks.","Third Eye shows quality reports; you do not audit there."],
  "The Posting audit has Checks, Dashboard, Rebuttals, Rework and Error list."],
 [0,41,"A client sends a new list of 60 lines to post this week. Where on your bar do you give it to posters?",
  "Work › Needs attention › Team tasks › + Add task",["Work › Escalation tracker","Manage › Note templates","Reports › RACI"],
  ["The Escalation tracker is for client complaints, not work to do.","Note templates are comment texts for posters.","RACI says who owns a desk; it does not hand out work."],
  "Since page 2.248.0 team tasks are a tab of Needs attention, for every team lead."],
 [0,1,"The 08:30 IST email says 9 posting hand-offs are past TAT for client A. You know 3 of them wait for the client's answer. What do you do first?",
  "Open Payment posting, pick client A and tick Hide claims waiting on the client, so Past TAT shows the 6 real late ones, then chase those",["Mark all 9 Pending so the red goes away","Count all 9 as poster delays in the 1:1","Put all 9 on Can't close yet for 45 days"],
  ["Pending keeps the TAT running; it hides nothing and fixes nothing.","The 3 waiting on the client are not poster delays.","A hold needs a real reason and can be at most 30 days."],
  "Hide claims waiting on the client takes those out of Open and of the Past TAT count."],
 [0,1,"You pick client B in the client box on top and Sent to the desk = This week. What do the cards now show?",
  "The counts of client B's hand-offs sent this week: the cards follow the client box and the filters",["Every client's counts, as before","Only the 500 rows on page 1","Nothing changes until you press Download CSV"],
  ["The client box moves the cards too.","The counts always count every row, not only one page.","The filters change the cards at once."],
  "The sent date is the day the AR biller saved the entry that sent the claim."],
 [0,1,"Client C has 1,240 open hand-offs and the list shows 500 a page. The client wants every past-TAT one in an Excel for today's call. What do you do?",
  "Pick client C in the client box, click Past TAT, then Download CSV: it has every row the filters show, every page, not only the first 500",["Copy page 1, press Next, copy page 2 and so on","Send only the first 500 rows: the rest are not counted","Ask the admin to raise the page size"],
  ["Download CSV already takes every page of the filtered list.","The counts and the CSV count every row; 500 is only the page size.","No setting is needed: the CSV is not limited to one page."],
  "The list comes 500 rows a page with Prev and Next, and the counts on top always count every row."],
 [0,1,"A hand-off you put on hold with Can't close yet is past its TAT. Is it counted in Past TAT?",
  "No: a row on hold goes after the rest and is not counted or shown red as past the TAT until its expected date",["Yes, in red at the top","Yes, but only in the CSV","No, because it closed"],
  ["On-hold rows leave the red count.","The CSV is not where the count lives.","A hold does not close the claim."],
  "When the expected date passes, it is back, marked as past the expected date."],
 [0,2,"A poster says a hand-off sent on Friday evening is late on Monday morning because two days passed. What do you tell them?",
  "The TAT is in working hours: Saturday and Sunday are not counted. Read the TAT tag on the row",["It is late: the TAT is 24 clock hours","It is late: every desk has 48 hours","It does not matter: posting has no TAT"],
  ["The TAT counts working hours, not clock hours.","The client sets the Payment posting TAT; 24 working hours to start.","Every posting hand-off has a TAT."],
  "The TAT tag turns red once past."],
 [0,2,"Your manager asks how many claims a day each poster must close. What is true?",
  "Posting has no claim-count target: hand-offs work to the TAT, and each poster works to a $ posted a day target",["40 claims a day, like AR","The same count as Submission","Whatever the bell shows"],
  ["Only AR has a claim-count target.","Submission's target is its own; it does not set posting's.","The bell is not a target."],
  "The client card holds the Payment posting $ target."],
 [0,3,"The AR team lead asks what their billers sent your desk on Monday. How do you answer?",
  "Payment posting › Desk: Sent to the desk = Custom, Monday, then Download CSV (it has Sent by (AR) and Sent at (IST))",["Read the bell from Monday","Ask each poster","Open Claims and filter by date worked"],
  ["The bell is not a full list.","The desk list already has it.","Date worked is not the day the claim was sent to the desk."],
  "The sent date is the day the AR biller saved the entry, so it answers 'what AR sent on Monday'."],
 [0,3,"You want the hand-offs past TAT held by one poster with a balance over $500. What do you do?",
  "Click Past TAT, set Assigned to = that poster, and More filters › Balance from 500",["Download all rows and sort them in Excel only","Ask the poster to list them","Use the Ledger board"],
  ["The server filters do it, and the CSV follows them.","The list shows it now.","The ledger shows ledger rows, not desk hand-offs."],
  "Filters run on the server, so the counts, pages and CSV follow them."],
 [0,42,"At 10:00 IST an email lists your open team tasks and the claims AR sent to your desk (open, past TAT, due in the next 4 hours, on hold). What do you do with it?",
  "Open Payment posting and Needs attention › Team tasks and act on Past TAT first, then what is due in the next 4 hours",["Forward it to every poster","Nothing: it is only for managers","Reply to it to close the tasks"],
  ["It shows counts only; act in Brahmastra.","It goes to the supervisor, with managers in CC.","Replying does not change anything in Brahmastra."],
  "The 08:30 IST past-TAT email and the 10:00 IST reminder start a posting lead's day."]
]);
add(M1,"bra-ps-floor",[
 [1,27,"Your manager asks how many hand-offs your desk got this month, how many were posted, and what share was within the TAT. Where do you look?",
  "The Team numbers box over the desk list: pick this month's dates for Received, Posted and Within TAT; By day, person, client opens the rest",["Live","Counting the desk list by hand","Sasha's Third Eye"],
  ["Live shows each poster right now, not the month.","The Team numbers box already counts them.","Third Eye shows quality, not what came in and went out."],
  "Since page 2.250.0 the desk list and its dashboard are one page. By day, person, client also shows why claims needed AR's help and from which biller."],
 [1,44,"On Work › Needs attention › Claims, which hand-offs are listed under Needs you now?",
  "Past the TAT, with only a few hours left, the client not answered in 3 working days, or returned many times",["Every open hand-off","Only hand-offs nobody has been given","Only rows in Supervisor review"],
  ["Only the urgent ones are listed.","Given or not, an urgent hand-off is listed.","Supervisor review rows are on the Ledger board."],
  "Answer the past-TAT ones first; the rest are on the desk list."],
 [1,27,"A poster is absent today with 12 open desk claims on two clients. What do you do?",
  "Live: mark them Out today with a reason, then Share out: the claims go evenly to each client's posters who are in, oldest due first",["Leave the claims until they are back","Give all 12 by hand to one poster","Ask the AR team lead to allocate them"],
  ["The claims would breach the TAT.","Share out splits them evenly and keeps the oldest due first.","AR allocation does not hand out desk claims."],
  "Each claim's history and each receiver get a line."],
 [1,27,"At 11 AM you want to see which posters are working, idle, out or not started. Where do you look?",
  "Live, its own tab on your bar",["SLA","Reports › RACI","The Team numbers box"],
  ["SLA is the client scorecard.","RACI says who owns each desk.","Team numbers counts the dates you pick, not who is working now."],
  "Live also shows each poster's open desk claims and past due. It was Dashboard › Floor now until page 2.243.0."],
 [1,27,"A poster's $ posted dropped for two weeks. You want facts and notes for a 1:1. What do you open?",
  "The Coaching card (from the name on Live, or on Reports › People - Stack Rank): last 30 days, and your 1:1 notes",["My performance","The poster's Settings","Sasha's Third Eye › Production"],
  ["My performance is the poster's own page.","Settings holds no performance data.","A posting lead gets Quality only in Third Eye."],
  "The Coaching card is never shown to the poster."],
 [1,4,"You try to give a hand-off to an experienced poster who works another client. The list does not show them. What do you do?",
  "Only Payment posting people who work that client can get it: give it to someone on the client, or have them added to the client first",["Ask the AR team lead to allocate it to them","Tell them to post it from the sheet outside Brahmastra","Ask the admin to force it"],
  ["AR allocation does not cover desk hand-offs.","Work outside Brahmastra is not tracked or checked.","The server refuses anyone who does not work the client."],
  "The person given a hand-off can open its claim and close it, so the list offers only the client's posting people."],
 [1,4,"You tick 20 hand-offs from clients A and B and open Assign all to. A poster who works only client A is missing. Why?",
  "Assign all to offers only the people every ticked claim can go to",["The poster is on leave","The poster has too many claims","Bulk assign is for the admin only"],
  ["Leave does not take them off the list.","There is no claim limit here.","Leads and backups can bulk assign."],
  "Tick only client A's hand-offs to give them to that poster."],
 [1,4,"You give a hand-off to a poster and Brahmastra says someone else was just given it. What happened, and what do you do?",
  "Another lead or backup gave it at the same time; see who has it now and change it only if needed",["It is a bug: press again until it works","The claim was deleted","The poster refused it"],
  ["Pressing again does not undo the other person's choice.","Nothing was deleted.","Posters do not accept or refuse hand-offs."],
  "Two people giving the same hand-off at once are not both told yes."],
 [1,8,"A past-TAT hand-off waits for the client's deposit details, which come in about 10 days. What do you do?",
  "Can't close yet: why and the expected close date (10 days, at most 30); Clear hold if the details come sooner",["Pending with a comment","Need assistance from AR","Let it stay red"],
  ["Pending keeps the TAT and the reminders running.","AR cannot get the client's deposit details faster.","A known wait is what the hold is for."],
  "No reminders until that date; then it is back, marked past the expected date."],
 [1,8,"A past-TAT hand-off waits for a payer's reprocessing, which the client says will take about 6 weeks. You open Can't close yet. What do you do?",
  "Write why and pick an expected close date at most 30 days ahead; on that date it is back, marked past the expected date, and you look at it again",["Pick a date 6 weeks ahead","Mark it Pending so it stops being red","Ask the poster to hold it"],
  ["The expected close date can be at most 30 days ahead.","Pending keeps the TAT and the reminders running.","A poster cannot hold a claim; a lead with edit access to the client can."],
  "No reminders until the expected date. Clear hold takes the hold off sooner."],
 [1,9,"You are backup 1 on client D. The posting person is on leave. Two posters are Responsible for client D's posting and both are in today. AR sends a new claim to the desk. What happens and what can you do?",
  "Within about a minute Brahmastra gives it to one of the two posters; you see the whole queue and can still assign, close and open its claims",["It waits for the person to return","It goes to the AR team lead","Only the admin can give it out"],
  ["Claims nobody has go to the Responsible posters by themselves.","It stays on the posting desk.","Backups have the lead's access on the client."],
  "A backup has the same access as the desk lead on that client."],
 [1,9,"You are on leave next week and want two people to cover client E's posting. On the client card the Backup 2 box is not there. Why, and what do you do?",
  "Backup 2 needs a backup 1: pick backup 1 first, then the Backup 2 box shows",["Only the admin can add a backup 2","A client can have only one backup","Put the second person in RACI instead"],
  ["A team lead who may edit the client sets the backups.","Each desk has a person and up to two backups.","RACI's Responsible list is who posts the claims, not who covers for the lead."],
  "The person and both backups see the client's whole queue and may assign, close and open its claims."],
 [1,9,"A poster who is backup 2 on client E asks to decide the client's Supervisor review rows while you are away. What is true?",
  "They cannot: a backup with a poster's role has the queue powers, but ledger decisions need a posting supervisor, a team lead or the admin",["They can: backups have the lead's access","They can, if backup 1 agrees","They can, if the ledger is in Test mode"],
  ["Backup access covers the desk queue, not ledger decisions.","Agreement does not change who may decide.","Test mode refuses decisions for everyone."],
  "Plan cover with another posting supervisor or a team lead of the client."]
]);
add(M2,"bra-ps-handoffs",[
 [2,7,"A poster's Completed form: Allowed $120.00, Paid $90.00, Deductible $20.00, Co-pay $5.00. They sent it to you. What do you do?",
  "Open the 'Supervisor review: amounts' hand-off and check the EOB: $5.00 is missing (for example co-insurance). Tick I checked the amounts, comment, and complete with the right amounts, or send for assistance if the EOB is unclear",["Add the adjustment to make it match","Complete it as it is without a tick","Send it to the AR team lead"],
  ["The adjustment is not part of Allowed = Paid + Patient resp.","You must tick I checked the amounts and comment.","The amounts are a posting question; check the EOB first."],
  "Allowed must equal Paid + Patient responsibility to the cent: 90 + 25 = 115, not 120."],
 [2,7,"The EOB truly shows Allowed $300.00, Paid $240.00, Patient resp $40.00 (a payer cut). The poster wrote why and sent it to you. What do you do?",
  "Tick I checked the amounts against the EOB, write why, and mark it Completed (the balance-left rule still applies)",["Change the Paid to $260.00 so it adds up","Send it back to the poster to try again","Close it with No action needed"],
  ["Never force the numbers away from the EOB.","The poster already checked; it is your call now.","No action needed is only for Claim already posted."],
  "The posting keeps who approved the amounts."],
 [2,7,"A poster says Brahmastra blocked a posting because the amounts do not add up. What is true?",
  "It is not blocked: they press Send to supervisor review with why; it stays open with you as 'Supervisor review: amounts', not posted",["It is blocked until the admin unlocks it","It goes to AR at once","It is posted and flagged later"],
  ["No admin step is needed.","It stays on the posting desk.","It is not posted until you decide."],
  "You check the EOB, tick I checked the amounts, comment, then complete or send for assistance."],
 [2,6,"A desk posting leaves a $40.00 balance. The poster wants No action needed because 'it is just patient balance'. What do you tell them?",
  "No action needed is only for Claim already posted, with the tick. Pick the true reason (for example Partial payment received) and a next action; it goes to the AR team lead with the balance left",["Pick Claim already posted so it closes","Pick Other with no comment","Leave the balance and press Completed"],
  ["That would be a false reason.","Other needs a comment.","A balance left needs a reason and a next action."],
  "Any answer but No action needed sends the claim to the client's AR team lead (Needs attention › Sent back)."],
 [2,6,"A posting is refused: the same claim with the same Check / EFT number. What do you check?",
  "Is it a true second payment on the same check? If yes, tick Post it again. If it is a duplicate, do not post it",["Change the check number so it goes through","Always tick Post it again","Send it to AR as a duplicate claim"],
  ["Changing the number hides a duplicate.","Ticking by habit can post a payment twice.","First find out if it is a true second payment."],
  "Duplicate / Previous Payment is a fatal posting audit error."],
 [2,6,"A payer took money back and the poster wants to enter a negative payment on the desk. What do you tell them?",
  "Brahmastra refuses a negative payment or write-off: reversals are done in the practice system; on the ledger a charge back is Payment type Charge back on a Posted - balance left row",["Enter it as a positive adjustment","Enter it on a Posted - closed row","Ask the admin to allow negatives"],
  ["That forces a false balance.","A charge back on Posted - closed is told to pick Posted - balance left.","No setting allows it."],
  "Posted - balance left then goes through Supervisor review."],
 [2,6,"The EOB pays $60.00 more than the claim's balance. What must the poster do to post it?",
  "Tick This is a credit / overpayment and write a comment; it goes to the AR team lead for review",["Post only the balance and drop the rest","It cannot be posted at all","Enter the extra as a write-off"],
  ["The true paid amount must be posted.","It can, with the credit tick.","A write-off is not a credit."],
  "More than the balance is refused unless the credit tick is on."],
 [2,5,"A hand-off needs the practice's deposit details. Which desk choice fits, and what happens to the TAT?",
  "Need assistance from client: it stays on the desk under Waiting on client and the TAT keeps running; Client answered puts it back in Open",["Need assistance from AR: the TAT stops","Pending: the TAT stops","Completed with a comment"],
  ["AR cannot give the deposit details, and no choice stops the TAT.","Pending keeps the TAT running too.","It is not posted yet."],
  "Every choice but Completed keeps the TAT running."],
 [2,5,"A poster wants to mark 25 posting hand-offs Completed at once from the bulk bar. What is true?",
  "Payment posting Completed is one claim at a time, each with its own amounts; bulk offers the other choices",["Bulk Completed works with one shared amount","Only the admin can bulk complete","Bulk Completed works if all are one client"],
  ["Each claim needs its own amounts.","It is not an admin setting.","One client does not change it."],
  "Tick claims for In process, Pending, Need assistance from AR, client or EV, Other, or Assign all to."],
 [2,5,"A claim comes back to the desk and the poster sends it back with Need assistance from AR for the third time. What happens?",
  "It goes first on the biller's list again, and the third return tells the biller's team lead",["It is closed","It is excluded","Nothing more than the first time"],
  ["Sending back does not close it.","Desks cannot exclude claims.","The third return escalates to the biller's team lead."],
  "Write exactly what AR must fix each time."],
 [2,5,"A poster needs to know if the patient had active coverage on the DOS before posting. What do they pick?",
  "More › Need assistance from EV with what to check: it waits With EV (TAT running) and comes back as EV answered",["Need assistance from client","Pending with no comment","Wrong department under Need assistance from AR"],
  ["The client's EV person checks coverage.","Pending needs a comment and asks nobody.","EV is the right team here."],
  "A claim can go to EV once."],
 [2,37,"A hand-off disappeared from your desk overnight with the reason 'Sent without what the desk needs: EOB missing'. What do you do?",
  "Nothing on the desk: the hourly rule sent it back to AR (held for the AR team lead). AR must attach the EOB and send it again",["Raise it as a bug","Post it from an EOB the client emailed","Ask the admin to bring it back"],
  ["It is a rule, not a bug.","The EOB must be on the claim.","AR fixes it and sends it again."],
  "A posting hand-off with no AR notes or no EOB on the claim goes back to AR every hour."],
 [2,37,"A claim your poster sent back to AR is gone from your Claims list and search. What happened?",
  "The AR team lead gave it to an AR person, so the desks no longer see it until it is sent to the desk again",["It was deleted","It closed as posted","You lost access to the client"],
  ["Nothing is deleted.","It is with AR, not closed.","Only that claim is hidden."],
  "Ask the AR team lead for its status if you need it."],
 [2,38,"An AR team lead returned a Posting-closed claim with Where is the error? = Payment posting. It is back on your desk. What do you do?",
  "Treat it as an open hand-off with the client's TAT and the note: see which poster got it (or give it to one), have the posting fixed and the claim completed",["Send it back to AR as 'already posted'","Ignore it: it closes by itself","Press Return to biller to send it on"],
  ["The error was found in posting; fix it.","It stays open until worked.","Return to biller is for AR team leads and up."],
  "The claim's timeline says 'Returned to Payment Posting'."],
 [2,38,"On a claim returned to Payment Posting, the older notes are locked. Can your poster still post it?",
  "Yes: the new hand-off is worked as usual; only the entries and files from before stay locked",["No: the whole claim is read only","Only after the admin unlocks it","Only if AR reopens it again"],
  ["The return opened a new posting step.","No unlock is needed.","It is already open on your desk."],
  "The hourly auto return leaves it alone, and no AR QA score changes."]
]);
add(M3,"bra-ps-ledger",[
 [3,10,"You need client F's December Posting ledger. Where do you find it?",
  "Payment posting › Ledger board: open client F from your client list (the Ledger box picks the month; the Posting page lists only Posting ledgers)",["Manage › Team","Claims › Entries","Manage › Files › Inventory"],
  ["Team lists people.","Entries are AR work entries.","Inventory holds AR inventory files."],
  "The client card's Files table also has the Posting ledger line with Open and Sync now."],
 [3,10,"Your manager asks how much client F posted this month and how much came back as charge backs. Where do you read it?",
  "The cards on client F's ledger: Payments posted and Charge backs; Breakdown has the months and top carriers",["Compare with on the stack","The bell","SLA scorecard"],
  ["Compare with compares people, not the ledger money.","The bell holds notices.","SLA is not the posting total."],
  "A card is a filter, and its count follows the other filters. The console is gone since page 2.246.0."],
 [3,10,"You want to see everything that happened to one ledger line: decisions, rows given to fix, returns and audits. What do you open?",
  "History under the row number on the Ledger board (Earlier work, Operations, Audit and All columns)",["The claim page in AR only","The sheet's own version history in the cloud","Manage › Team"],
  ["A line may have no AR claim; History works anyway.","The sheet history does not show Brahmastra's steps.","Team lists people."],
  "Operations: reads, decisions, given to fix, done, came back, returned, sent to AR. Audit: audits, fixes, rebuttals. All columns: every column of the sheet's row."],
 [3,11,"You open the Ledger board and no tick boxes show. A line explains why. What is one real reason?",
  "No row is still to work, Kept open, To check, On hold or in review, or the ledger is in Test mode",["Tick boxes show only for the admin","Your session timed out","The sheet is sorted"],
  ["Supervisors get tick boxes on rows they can act on.","A timeout would sign you out.","Sorting is safe: rows are known by Row ID."],
  "Tick boxes show only on rows you can assign or decide."],
 [3,11,"You want to see only the rows waiting for your decision. What do you click?",
  "The Supervisor review card on the Ledger board",["The Closed card","The Sent to AR card","Download CSV"],
  ["Closed rows are done.","Those rows are already sent.","The CSV is a copy, not your work list."],
  "Cards: All rows, Payments posted, Charge backs, My claims to work, Late to work, AR posting, Regular posting, Supervisor review, Sent to AR, Sent to client, Closed, Needs fixing. A card is a filter. Supervisor decision › Not decided yet also lists Kept open, To check and On hold rows."],
 [3,12,"A Posted - closed row was Kept open: 'Check / EFT # missing'. A second Posted - closed row has only 'Balance left is $40.00, not $0.00: pick Posted - balance left, or fix the amounts' and sits in Supervisor review. Why the difference?",
  "A row whose only problems are the sums goes to Supervisor review; a row with any other failed check is Kept open",["Kept open rows are older","Supervisor review rows are in Test mode","It is random"],
  ["Age does not decide it.","Test mode is the whole ledger, not one row.","The checks decide it."],
  "For a sums-only row, check the EOB: if it is right, As the poster said posts it with your comment."],
 [3,12,"A Posted - closed row shows Posted date = next Monday. What happens and what do you do?",
  "It fails a closing check and is Kept open with the problem in the row; give the row to the poster to fix the date",["It posts and waits for Monday","Brahmastra fixes the date","You type the date in the purple column"],
  ["A date in the future fails the check.","Brahmastra never edits the team's columns.","Nobody types in the purple columns."],
  "Dates must be filled and not in the future."],
 [3,12,"A poster typed a charge back (Paid below 0) on a Posted - closed row. What does Brahmastra say?",
  "A charge back leaves a balance: pick Posted - balance left",["Posted and closed","Recorded only","Already closed (posted)"],
  ["It does not pass Posted - closed.","Recorded only is for a paid row whose claim is not in Brahmastra.","That is for a second posted row on a closed claim, not a charge back."],
  "Posted - balance left then waits in Supervisor review."],
 [3,13,"A Posted - closed row passes every check. The claim is in AR. What happens to the AR claim?",
  "It closes as posted: balance $0, off every list, open for audit only",["It waits for the AR biller to review and close it","Nothing happens in AR","It goes to Submission"],
  ["Since 2.260.0 a passing row closes the claim; nobody in AR has to close it.","The AR claim closes too.","Posting rows do not go to Submission."],
  "The row says 'Posted and closed'. The claim's open hand-off on the desk ends too."],
 [3,13,"A poster closed a claim with a passing ledger row last week. The client's new inventory file still lists that claim. A poster asks if it will come back on the lists. What do you tell them?",
  "No: a claim Posting closed stays closed when a later file lists it. Only a person opens it, such as the AR team lead with Return to biller",["Yes: every upload opens the claims it lists","Yes, but only on the Payment posting desk","No: nobody can ever open it again"],
  ["The upload keeps it closed and says how many claims stayed closed.","It does not come back to the desk by an upload.","Return to biller opens it, and so does your Send to AR on a ledger row, for example for a charge back."],
  "This is new since 2.260.0. Before, a later file could open such a claim again."],
 [3,13,"A claim closed from a Posted - closed row. Later a poster types a second Posted - closed row for it, with another check number, and it passes the checks. What happens?",
  "The second row says 'Already closed (posted)' and does nothing",["The claim closes twice","The second row cancels the first","It is a fatal error at once"],
  ["Nothing closes twice.","Rows do not cancel each other.","Only an audit marks an error."],
  "If money really came later or was taken back, the claim must first be opened again by a person."],
 [3,14,"A Denial row shows a red EOB missing tag, and your Send to AR skipped it. What do you do?",
  "Have the poster save the denial EOB in the client's EOB folder with the Claim # in the file name, press Sync now, then act",["Upload the EOB into the claim in Brahmastra","Close the row to clear the tag","Act again until it goes through"],
  ["Nothing is uploaded into Brahmastra: the folder is read.","Closing hides the denial from AR.","It is skipped until the file is found."],
  "With the file, the note to AR carries the EOB link."],
 [3,14,"The poster saved the EOB as 'denial eob december.pdf' in the EOB folder. The row still says EOB missing after a sync. Why?",
  "The file name must have the row's Claim #: rename it with the Claim #, then Sync now",["The folder is read once a month","Only PDF from the bank count","Brahmastra reads only the newest file"],
  ["It is read on every sync.","Any file works; the name must hold the Claim #.","Any matching file counts."],
  "Folders inside the EOB folder are read too."],
 [3,16,"Every row of new client G's Posting ledger shows what Brahmastra would do, and your Send to AR is refused. What is going on?",
  "The ledger is in Test mode: nothing changes in AR until the admin turns it Live",["The claims already went to AR","The rows must be typed again","Your role is wrong"],
  ["Test mode only shows what it would do.","The rows are fine.","Your role is fine; the mode refuses everyone."],
  "The refusal says: This ledger is in Test mode: nothing changes in AR until the admin turns it Live."],
 [3,16,"The team checked client G's Test mode results and they look right. What is your next step?",
  "Ask the admin to turn the ledger Live (with a note); then each sync acts on up to 150 rows",["Turn it Live from the ⋯ menu yourself","Make a new ledger in Live","Wait: it turns Live after a week"],
  ["Only the admin can turn it Live.","The month's ledger is the one to turn Live.","It stays in Test mode until the admin acts."],
  "Next month's ledger is made on the 1st in the same mode."],
 [3,15,"A poster typed their name in Posted by. What do you tell them?",
  "Pick your own Emp ID from the dropdown: people are named only by Emp ID",["Names are fine","Type the name in the purple column","Type it in Comment"],
  ["Rows with no Emp ID do not count for anyone.","Nobody types in the purple columns.","Comment is not who posted."],
  "$ posted, the audit and the Posting Stack count rows by Emp ID."],
 [3,15,"A senior poster typed 'Send to AR' in the Supervisor decision column of the sheet. What happens?",
  "Nothing: the Supervisor columns are locked and not read; the decision is made only on the Ledger board",["The row goes to AR","The row closes","It counts once you sync"],
  ["The sheet decision is not read.","Nothing closes from that column.","Sync does not read it."],
  "Brahmastra writes the decision, comment and your Emp ID into the row itself."],
 [3,15,"A poster fixed 5 Kept open rows and asks you to check them now. You press Sync now and are told a sync is busy. What do you do?",
  "Wait a moment and look again: a sync of that ledger is already running (one at a time), and it reads the fixed rows too",["Press Sync now again and again until it goes","Ask the admin to reset the ledger","Decide the rows in the sheet while you wait"],
  ["One sync runs at a time, and Sync now works at most every 20 seconds.","Busy is normal; nothing needs a reset.","You decide only on the Ledger board, never in the sheet."],
  "Brahmastra also reads every 2 minutes by itself."]
]);
add(M3,"bra-ps-review",[
 [4,17,"A row says Need AR assistance: 'payer says claim not on file'. The EOB and notes look right. What do you do?",
  "Keep As the poster said (already set in its Supervisor decision box) or pick Send to AR, and write a comment; it goes to the AR team lead, or first on the biller's list, with the posting details, the poster's note and your comment",["Leave the comment empty and send","Email AR instead","Close: no help needed"],
  ["A comment is always needed.","Decide on the board so it is tracked.","The claim needs AR's help."],
  "It lands in Needs attention › Sent back to AR › By Payment posting, From ledger."],
 [4,17,"You pick Send to AR on 6 rows but write no comment. What happens?",
  "They are skipped or refused: a comment of a few words is always needed",["They go with a blank note","They go with the poster's note only","They close"],
  ["Blank is not allowed.","Your comment is needed too.","Nothing closes."],
  "Read the skipped list after every action."],
 [4,17,"30 Supervisor review rows all need Send to AR with the same reason. How do you do it fast?",
  "Tick the rows and use one button for all, with one comment",["Do each row one by one only","Type it in the sheet","Ask the admin to bulk send"],
  ["Ticking rows is allowed.","Sheet decisions are not read.","You can do it yourself."],
  "Or pick each row's Supervisor decision and press Do each row's action."],
 [4,17,"After Do each row's action, 3 rows are in the skipped list as 'not waiting for the supervisor'. What does it mean?",
  "Those rows are not in a state you can decide (already decided, or no longer waiting); check them on the board",["They were sent anyway","The ledger is broken","You must sync 3 times"],
  ["Skipped rows are not sent.","It is a normal answer.","Syncing does not change it."],
  "Other skip reasons: no action picked, no comment, EOB missing, the claim not in Brahmastra."],
 [4,17,"A Posted - balance left row: $60.00 left, reason Partial payment received. What do you do?",
  "Decide it in Supervisor review (Send to AR or As the poster said) with a comment; AR sees it tagged Posted · balance left · pending AR review",["Close: no help needed, because it was posted","Leave it: the claim closes by itself","Give it to the poster to change to Posted - closed"],
  ["Close would close the claim as posted and hide the $60.00.","Only a Posted - closed row that passes its checks closes a claim. This one waits for you.","Changing it would hide the balance."],
  "The note carries the posting details and your comment."],
 [4,17,"A Credit / overpayment row waits in Supervisor review. What do you do?",
  "Send it to AR with a comment; it shows as Credit / overpayment · pending AR review",["Close it: credits need nothing","Return it to the poster as an error","Delete the row"],
  ["A credit needs AR's review.","A true credit is not a posting error.","A deleted row undoes nothing."],
  "AR decides what to do with the credit."],
 [4,18,"A poster sent a row to AR for 'Payment pending', but the check on the ledger fully paid the claim. What do you pick?",
  "Close: no help needed, with a comment; the claim closes as posted, open for audit only",["Send to AR anyway","As the poster said","Return to poster as an error with no note"],
  ["No help is needed.","That would send it to AR.","Every return needs notes."],
  "The row then says 'Supervisor: posted and closed'. Use Close only when nothing is left to work."],
 [4,18,"A poster marked Need AR assistance, but what is missing is the practice's patient account details. What do you pick?",
  "Send to client, with a comment on what the client must give; the poster's reason and note stay",["As the poster said","Close: no help needed","Leave it in review"],
  ["That would route it to AR.","Help is needed.","It would wait with no owner."],
  "Send to client also goes through the AR team lead, who asks the client."],
 [4,18,"On a To check row the Supervisor decision box has no As the poster said. Why, and what do you pick?",
  "The poster did not send it on: pick Send to AR, Send to client or Close: no help needed, with a comment",["The box is broken: refresh until it shows","Type As the poster said in the sheet","Wait: it shows once the ledger is Live"],
  ["As the poster said is offered only on rows in Supervisor review.","You decide only on the Ledger board, never in the sheet.","It is about the row, not the mode."],
  "On a Supervisor review row As the poster said is set already. Supervisor decision › Not decided yet lists To check rows too."],
 [4,18,"A Supervisor review row (the poster sent it to AR) is for a claim not in Brahmastra. The check paid it in full, so you pick Close: no help needed with a comment. What happens?",
  "It is recorded only: nothing goes to AR",["The claim is added to AR","It goes to the client","It is skipped"],
  ["Close does not add claims.","Close sends nothing.","On a review row it is recorded; Close is skipped only on a Kept open, To check or On hold row whose claim is not in Brahmastra."],
  "Send to AR, by contrast, adds a claim not in AR for the team lead."],
 [4,18,"You Send to AR a row whose claim Posting already closed on the desk. What happens to the claim?",
  "It opens again for the AR team lead ('Reopened by the Payment Posting supervisor'); its older entries and files stay locked",["It stays closed","It is excluded","It goes to Submission"],
  ["The supervisor's ledger decision can reopen it.","Nobody excludes it here.","It goes to AR."],
  "Only the supervisor's ledger decision reopens it this way; a person's desk send does not."],
 [4,18,"An AR team lead asks what they will see after you Send to AR a Denial row. What do you tell them?",
  "A note with the posting details, the poster's reason and note, your comment and the EOB link, tagged Denial · pending biller review",["Only the claim number","Only your comment","The whole ledger sheet"],
  ["The note carries the details.","The poster's reason and note stay too.","Only that claim's details."],
  "It lands in Needs attention › Sent back to AR › By Payment posting, From ledger."]
]);
add(M3,"bra-ps-rows",[
 [5,19,"Eight rows are in Needs fixing from three posters (a bad posted date, a missing check number). What do you do?",
  "Tick them › Give rows to someone › each to who worked it (the row's Emp ID), with a note and a fix-by time",["Fix them yourself in the sheet","Give them with no fix-by time","Send them to AR"],
  ["The posters learn nothing, and it is not tracked.","With no fix-by, nothing tells you they are late.","AR cannot fix ledger typing."],
  "Each person gets a bell with the claim numbers only."],
 [5,19,"Two of the rows you gave out were skipped: 'no Emp ID on the row'. What do you do?",
  "Get the Emp ID fixed on the row, or give the rows to one person",["Ignore them","Type a name in the row","Ask the admin to delete them"],
  ["They stay broken.","Names are not read; Emp IDs are.","A deleted row undoes nothing."],
  "An Emp ID not in Brahmastra is skipped too."],
 [5,19,"A poster marked a row Done, but the problem is still in the sheet. What happens?",
  "After the next read the row comes back to them, with a bell (up to 3 times)",["It stays Done","It goes to AR","It is deleted"],
  ["Brahmastra checks again after Done.","It stays with the poster.","Nothing is deleted."],
  "You and the backups are told when a row is marked Done."],
 [5,19,"A row you gave with a fix-by of 4 PM is not done at 4 PM. What happens?",
  "You and the backups are told once; follow up with the poster",["Nothing","It goes to another poster by itself","It is counted as an audit error"],
  ["Late rows tell you.","It does not move by itself.","Late is not an audit error."],
  "More filters › Assigned to › Late to fix shows them."],
 [5,20,"A poster's ledger line applied a payment to the wrong patient. You want it fixed and counted in quality. What do you do?",
  "Posted by column › Return to poster › Error: pick Payment Application with a note, a why, a to do and a fix-by",["Return to poster › No error","Return to biller","Fix it yourself and tell nobody"],
  ["No error has no score change.","Return to biller is for AR team leads and up.","The error must be recorded and reworked."],
  "It is saved as a posting audit error line (fatal: the line scores 0%) and needs rework or a rebuttal."],
 [5,20,"The client sent a corrected EOB after a line was posted. The poster did nothing wrong. What do you do?",
  "Return to poster › No error (a new update came), with why and what to do; no score change",["Return to poster › Error","Give it to AR","Leave the line as it is"],
  ["The poster made no error.","The poster must update the line.","The line is now wrong."],
  "It goes to the poster's Assigned to me with a bell and a fix-by."],
 [5,20,"You covered posting last week. Now you want to return one of your own lines as an Error. What happens?",
  "It is refused: you cannot return your own posting as an error",["It works like any line","It goes to your team lead","It is saved as No error"],
  ["Your own posting cannot be returned as an error.","It is refused, not moved.","It is refused, not changed."],
  "Another supervisor or a team lead of the client handles your lines."],
 [5,20,"A wrong ledger line shows no Return to poster link under Posted by. Why, and what do you do?",
  "It has no Emp ID, so there is no poster to return it to: get the poster's Emp ID onto the row (or give the row to one person), then return it",["Return it from the claim in AR","Ask the admin to return it","Fix the line yourself and record nothing"],
  ["Return to poster is on the Ledger board, under Posted by.","The admin has the same rule: no Emp ID, no poster.","The error must be recorded and reworked by its poster."],
  "Every row needs the poster's own Emp ID from the dropdown."],
 [5,20,"After you Return to poster with Error, where does the poster see it?",
  "On their Assigned to me with a bell, and on the claim's timeline when the claim is in AR; the line needs rework (Fixed it) or a rebuttal",["Only in an email","Nowhere until month end","On the AR biller's My day"],
  ["It is on their list and bell.","It shows at once.","It is a posting line, not AR work."],
  "The board shows every earlier return of the line."]
]);
add(M4,"bra-ps-audit",[
 [6,21,"Auditing a check: the EOB says $1,250.00; Audit › Checks shows $1,210.00 posted over 6 lines by two posters. One line missed $40.00. What do you do?",
  "Type the true check amount 1250 (the list shows Short $40), mark that line Yes on the right category with a note, the other lines No, and submit",["Leave the check amount blank","Mark every line on the check as an error","Mark Yes with no words"],
  ["Submit is refused without the true amount.","Only that line's poster is cut.","Every Yes needs words."],
  "When the poster fixes the line, the check adds up again by itself."],
 [6,21,"Your Submit audit button stays off. What is the usual reason?",
  "A category marked Yes has no 'what is wrong' words; use Go to row n to find it",["You must audit 10 checks first","The check is in the sample","Only the admin can submit"],
  ["There is no minimum.","Sample checks are audited the same way.","You can submit."],
  "Save draft works with the boxes empty."],
 [6,21,"You find a mistake in an audit you already submitted. How can it change?",
  "Only through a rebuttal: the poster rebuts and you Agree or Disagree with why",["Open it and edit it","Delete it and audit again","Ask the poster to press Fixed it"],
  ["A submitted audit is not edited.","It cannot be deleted.","Fixed it does not take the error off."],
  "A submitted check is already audited; a change goes through a rebuttal."],
 [6,22,"A line has a Documentation / Notes error (2%) and an Adjustment error (5%). Another line on the check has only an FYI. What are their scores?",
  "93% and 100%; the check score is the average of its lines",["93% and 98%","0% and 100%","100% and 100%"],
  ["FYI takes nothing off.","Neither error is fatal.","Yes errors take their weights off."],
  "Quality is the average line score; pass 98%."],
 [6,22,"A line has a Patient Responsibility error and a Documentation / Notes error. What is its score?",
  "0%: Patient Responsibility is fatal, and any fatal error makes the line 0%",["90%","98%","92%"],
  ["A fatal error is not a simple deduction.","Patient Responsibility is fatal.","Any fatal error = 0%."],
  "Fatal 8%: Payment Application, Payment Reversal, Patient Responsibility, Duplicate / Previous Payment."],
 [6,22,"A check has 4 audited lines scoring 100%, 100%, 93% and 0%. What is the check score, and does it pass?",
  "73.25%: the average of its lines; below the 98% pass",["0%: one line failed","93%: the lowest non-zero line","100%: most lines are clean"],
  ["The check is the average of lines.","It is the average, not one line.","Every line counts."],
  "The poster's quality is the average line score across audited lines."],
 [6,23,"A check in your Suggested list has a line you posted yourself while covering, with an error. What do you do?",
  "You cannot audit your own posting: another supervisor (or a team lead of the client, or the admin) audits it",["Mark your line No to get it through","Audit it and add a note","Skip only your line"],
  ["That hides an error.","Own posting is refused.","An error line of yours stops the submit."],
  "Submit is refused when an error line is your own posting. Your clean lines on a check do not stop you; your error line does."],
 [6,23,"A check in Suggested to audit is not a sample check. Why is it there?",
  "Its payer had a posting error on one of its posters in the last 30 days (at most 3 such checks a poster)",["It is the biggest check","The poster asked for it","It is random"],
  ["Size is not the reason.","Posters do not pick audits.","Each one says why."],
  "The sample is the poster's stage share, counted on checks; add your own with My audit set."],
 [6,23,"A check has lines from two posters. You find one error on poster X's line. Whose quality goes down?",
  "Only poster X's: an error belongs to that line's poster",["Both posters'","Yours as the auditor","Nobody's until month end"],
  ["The other poster made no error.","Auditors are not cut.","It counts when submitted."],
  "The poster of the error line gets a bell with the check number only."],
 [6,24,"A poster rebuts a Patient Responsibility error within 48 working hours, with a correct reading of the EOB. What do you do?",
  "Open Rebuttals and Agree, with why: the error comes off the line and the score is worked out again",["Wait for a team lead re-audit","Agree with no words","Ask the poster to press Fixed it"],
  ["There is no re-audit step: it comes straight to you.","A why is needed.","Fixing does not take the error off."],
  "Disagree, with why, keeps the error and the rework."],
 [6,24,"A poster rebuts, but your audit was right. What do you do?",
  "Disagree, with why: the error and the rework stay",["Ignore the rebuttal","Agree to keep the peace","Delete the audit"],
  ["It waits for your answer.","Agree takes a true error off.","Audits are not deleted."],
  "You cannot judge your own rebuttal; nor can the poster."],
 [6,24,"You want to see, for your team, rework pending and rebuttals waiting. Where do you look?",
  "Audit › Dashboard (the Posting audit)",["Compare with on the stack","SLA","My quality"],
  ["Compare with compares people's stack and desk work.","SLA is the client scorecard.","My quality is a poster's own page."],
  "Audit › Dashboard: team quality, checks against the sample, errors, rework pending, rebuttals waiting, ledger rows not adding up."],
 [6,24,"A poster pressed Fixed it on an error line. Does the error come off their quality?",
  "No: Fixed it closes the rework; only an agreed rebuttal takes the error off",["Yes, at once","Yes, at month end","Only if you press Fixed it too"],
  ["Fixing is rework, not a verdict.","Nothing changes at month end.","You do not press Fixed it."],
  "A rebuttal must come before Fixed it."],
 [6,31,"You want to see which posting error categories keep coming back over months for your team. Where do you look?",
  "Reports › Sasha's Third Eye (a posting lead gets Quality only, for their own work)",["Audit › Dashboard","Live","Reports › RACI"],
  ["Audit › Dashboard is kept simple on purpose.","Live is today's floor.","RACI says who owns a desk."],
  "Trends, repeat errors and category charts live in Third Eye."]
]);
add(M4,"bra-ps-reports",[
 [7,25,"Month end: a poster had no lines audited this month, and their Posting stack Quality is empty. What do you do?",
  "On Reports › People - Stack Rank (Poster stack), type the quality fallback for them, with PKT and Team player; the posting manager then locks the month",["Type quality over an audited value","Lock the month yourself","Leave PKT empty"],
  ["The fallback is only for no audited lines.","A posting manager or the admin locks.","An empty PKT counts as 0."],
  "Quality, when audited, is the posting audit's average line score."],
 [7,25,"In a 1:1 a poster with low Time on floor asks if that is why their stack total dropped. Their Productivity is 7 of 10. What do you tell them, and what do you work on?",
  "Time on floor is scored and shown but not added to the 35; the drop is Productivity ($ posted against Expected), so work on that",["Floor time is the biggest part of the 35","Floor time takes 5 points off","Quality is what fell, so audit them more"],
  ["Productivity 10 + Quality 10 + Attendance 10 + Others 5 = 35; floor time is not added.","Floor time takes nothing off the 35.","The row shows Productivity fell, not Quality."],
  "Expected = the sum of the poster's days' targets on the days present, a half day counting half."],
 [7,25,"Month end: poster X shows 33 of 35 (94.29%, Stack 4) and asks why they are not Stack 5. Their PKT is still empty on Stack Rank. What do you check and do?",
  "Type their PKT (worth 2 in Others; empty counts 0) on Reports › People - Stack Rank before the month is locked; at 34 of 35 (97.14%) they would be Stack 5",["Nothing: 33 of 35 is always Stack 4","Ask the admin to add 2 points","Type the PKT after the month is locked"],
  ["The PKT you type can change the total.","Nobody adds points by hand; PKT is typed by the team lead.","A locked month cannot be typed in; only the admin unlocks."],
  "Stack 5 at 95.51% and above, then 90.51%, 85.51%, 80.51%, 75.51%."],
 [7,25,"After the posting manager locked November, you see you typed a poster's PKT wrong. What do you do?",
  "Ask the admin to unlock November (only the admin unlocks), fix the PKT, and ask the posting manager to lock it again",["Unlock it yourself and fix it","Fix it in December's row instead","Leave it: a locked month can never change"],
  ["Team leads do not unlock.","Each month stands alone.","The admin can unlock it."],
  "A posting manager (or the admin) locks the month. Both are kept in the audit trail."],
 [7,25,"It is 3 December and November is not locked yet. You open your own team lead stack row (out of 50) to tick your own Team player. What happens?",
  "You cannot: you see your own row only once the month is locked, and you never tick your own; your manager types it",["You tick it like your posters' rows","You see it, and tick it after the lock","You ask a poster to tick it"],
  ["Nobody ticks their own row.","Even after the lock you do not tick your own.","Posters do not type stack values."],
  "The team lead stack uses the AR team lead formula, from your posters' rows."],
 [7,26,"A poster's stack Productivity is blank and says a client has no target. What do you do?",
  "Set the client's Payment posting $ target (client card or Audit › Dashboard › Set target); Brahmastra never makes a target up",["Type an Achieved value","Copy another client's number into the row","Leave it blank"],
  ["Achieved comes from the ledgers.","The target is set on the client.","It stays blank until set."],
  "The desk's supervisor on the client, a team lead of the client, or the admin types it."],
 [7,26,"A new poster should post $8,000 a day while the client's target is $12,000. What do you do?",
  "Manage › Team › Targets: set the poster's usual target to $8,000 from today, write the comment, Save targets",["Change the client's target","Tell the poster and type nothing","Set it with no comment"],
  ["That changes it for everyone.","Brahmastra must hold it to count it.","A comment is a must; Save targets stays off without it."],
  "The change link on Team status & Stack Rank opens Manage › Team. Every change is kept in History; the stack uses it."],
 [7,26,"Tomorrow only $20,000 of EOBs will come in for your 4 posters (usual $8,000 each). What do you do?",
  "Manage › Team: pick tomorrow, type $20,000 as the inflow, tick the 4, press Split, write the comment, Save targets",["Lower each poster's usual target","Change the client's target to $5,000","Do nothing: the stack ignores low days"],
  ["The usual target would stay low on the next days too.","That changes it for everyone and every day.","Without a day's target they are judged on $8,000 each."],
  "The day's target wins over the usual one for that day only; Split shares the inflow by the usual targets."],
 [7,26,"A poster's day's target for Friday was set to $2,000 by mistake. You want Friday back on the usual target. What do you do?",
  "Clear Friday's box (empty means the usual target), write the comment, Save targets",["Type 0 in Friday's box","Change the client's target","Ask the poster to change it"],
  ["0 means nothing is expected that day.","The client's target is for every poster.","Nobody sets their own target."],
  "Every change is kept in History, with the comment, who and when."],
 [7,27,"Your manager wants each poster's $ target, $ posted, attainment, desk work, quality and floor time for this week. What do you send?",
  "Reports › People - Stack Rank (Team status & Stack Rank), with the dates set, then CSV",["Payment posting › Desk","Audit › Dashboard","Reports › RACI"],
  ["The desk list has hand-offs only.","Audit › Dashboard is about quality.","RACI says who owns a desk."],
  "The same row also has escalations, your comment, the month's points and suggestions for 1:1s."],
 [7,28,"You want to compare your posters' done, within TAT and sent back to AR this week against last week. Where?",
  "Reports › People - Stack Rank › Compare with › Last week",["Payment posting › Team · compare","SLA","The Ledger board cards"],
  ["Since page 2.243.0 Team · compare is not on the Payment posting tab.","SLA is per client.","The cards count ledger rows and money."],
  "Compare with puts each poster's stack and desk work on one row; the desk columns count every client."],
 [7,28,"The Monday digest shows a line under Needs your attention for client H's posting. What is the likely cause?",
  "Posting quality for the client is under 98%",["A poster was late","The ledger is in Test mode","A target is missing"],
  ["Late logins are not that line.","Test mode is not in the digest line.","That shows as Set target."],
  "The Day summary email also has a Payment posting table."],
 [7,30,"The SLA scorecard shows the Payment Posting Escalations KPI red for client H. What does it mean?",
  "At least one Payment Posting escalation was logged in the period: the target is 0",["Quality is under 98%","A ledger failed to sync","Hand-offs are past TAT"],
  ["Quality is another measure.","Sync is not an SLA KPI.","TAT is not this KPI."],
  "Escalation tracker rows feed the KPI by department."]
]);
add(M5,"bra-ps-team",[
 [8,32,"The client sends an ERA batch of 300 lines to post by Friday, split between three posters. What do you do?",
  "Work › Needs attention › Team tasks › + Add task: client, received from Client, scope Payment posting, TAT as a date, count 300 split across the three, files",["Log it in the Escalation tracker","Give it as three desk hand-offs","Email the posters"],
  ["It is work, not a complaint.","A batch is not a claim hand-off.","Email is not tracked."],
  "Track updates, Remind, then close the task."],
 [8,32,"You split a 300-line task as 100, 100 and 90. What happens?",
  "It is not saved: the shares must add up to the count (300)",["The last 10 go to you","Brahmastra adds 10 to the first","It saves and shows 290"],
  ["Shares are not given to you.","Brahmastra does not guess.","The shares must match."],
  "Edit or reassign can change shares later, never below what someone did."],
 [8,33,"The practice emailed about a posting error. You need it recorded for the client's SLA. What do you do?",
  "Work › Escalation tracker: log it with every field, department Payment Posting",["Log it as a Team task","Write it in the ledger Comment","Tell the poster only"],
  ["Tasks are work, not complaints.","The ledger is not the register.","It must be recorded."],
  "It counts on the SLA Escalations KPI (target 0)."],
 [8,33,"An escalation you logged is still open after 24 hours and the row is red: reason needed. What do you do?",
  "As the team lead, give the reason and the expected close date; close it later with Error (Y/N), root cause, corrective and preventive action",["Close it with no root cause","Wait for the SME to answer","Delete it and log it again"],
  ["Save stays off until every field is there.","The team lead gives the reason.","It must stay on record."],
  "If the expected date passes, it turns red again for a new date."],
 [8,34,"The account manager asks for client I's Posting production rows for November. Where do you get them?",
  "Manage › Files › client I › November › Production: the Posting file (Source: Brahmastra or Manual)",["Claims › Entries","The bell","Manage › Team"],
  ["Entries are AR work.","The bell is notices.","Team lists people."],
  "Download the whole month gives one Excel with a tab per team."],
 [8,34,"A poster asks where to save denial EOBs for client I. Where do you point them?",
  "The EOB folder line in the client card's Files table (Open or Copy path), also on the Ledger board",["Upload into each claim","Email them to you","The Posting QA folder"],
  ["Nothing is uploaded into Brahmastra.","Email is not read.","QA is the audit file."],
  "The Claim # must be in the file name."],
 [8,36,"Posters keep writing different desk comments for balance-left cases. What do you do?",
  "Manage › Note templates › For: Posters: write a template; posters use Insert a template under the desk comment box",["Edit the AR biller templates","Send a message each morning","Add it to the ledger"],
  ["AR templates are not yours to change.","A template stays in the app.","The ledger is not for templates."],
  "A posting team lead writes and changes only their own desk's templates."]
]);
add(M5,"bra-ps-setup",[
 [8,43,"A new posting team lead asks how the work runs for one of their clients and who does each step. What do you show them?",
  "The Workflow side tab (right edge, above Feedback): pick the client; their own step is green, and a click on a box opens that page",["Reports › RACI, drawn by hand","The Ledger board cards","Sasha's Third Eye"],
  ["RACI names who owns each desk, not the flow.","The cards count ledger rows and money.","Third Eye is quality."],
  "Workflow follows the client card and shows team names only, no claims or patients."],
 [8,35,"A new poster joined last week but is not in Brahmastra's people list. What do you do?",
  "Manage › Team › Sync from Purview Shastra",["Add them by hand in RACI","Ask them to sign up","Give them a backup's login"],
  ["RACI does not add people.","People come from Shastra.","Never share a login."],
  "The sync works at most once every 2 minutes."],
 [8,35,"You take a poster off client J on the client card. What changes for them?",
  "They lose client J and its claims (unless they have it another way), and their bell says so",["Nothing until month end","They keep it read only","Only their ledger rows go"],
  ["It changes at once.","Access goes.","All access to the client goes."],
  "Someone set on a client gets it at once, too."],
 [8,29,"The Payment posting line on RACI lists a poster who moved to another team. What do you do?",
  "Edit the line's R list, or Back to Shastra to fill it from Shastra again",["Leave it","Ask the admin to delete the client","Change A to that poster"],
  ["R gets AR's posting claims by themselves, so a wrong name gets work.","The client stays.","A is the desk team lead."],
  "R is filled from Shastra: the people of that desk who report to A."],
 [8,29,"Your client's RACI row shows 5 missed tasks for posting. What does it count?",
  "Posting hand-offs past their 24-hour TAT, still open or finished late in the last 30 days",["Claims not posted this month","Rows in Needs fixing","Rebuttals waiting"],
  ["It is about the TAT.","Ledger rows are not counted.","Rebuttals are in the Posting audit."],
  "The claims are one click away."],
 [8,39,"A team lead from another desk asks you to exclude a duplicate claim from the inventory. What do you do?",
  "You cannot exclude claims: send it to AR (Need assistance from AR with a clear comment) so the AR team lead decides",["Mark it Completed to make it go","Close it as Claim already posted","Exclude it from Claims"],
  ["That posts a claim that was not paid.","That is a false reason.","Exclude is AR team lead work."],
  "Desk people and desk leads cannot exclude, reprioritise or reopen claims."],
 [8,39,"A poster asks you to Return to biller a claim Posting closed, because AR's work was wrong. What do you do?",
  "Ask the AR team lead: only AR team leads, account managers and up can Return to biller",["Press Return to biller yourself","Reopen it from Claims","Add a note to the claim"],
  ["Desk people cannot.","Posting-closed claims are not reopened from Claims.","Notes on a Posting-closed claim are locked."],
  "The AR team lead picks Where is the error? (AR, Payment posting or Submission)."],
 [8,39,"Your manager asks you to turn client K's ledger Live and unlock last month's Posting stack. What is true?",
  "Both are admin steps: ask the admin",["You can do both","You can turn Live, not unlock","A posting manager can do both"],
  ["Neither is a team lead step.","Turn Live is the admin's.","A posting manager locks, but does not unlock or turn Live."],
  "Imports, resets and Names to Emp IDs are admin steps too."],
 [8,40,"Client L starts posting next week. What must be on its client card before it is ready?",
  "The posting person and backups, who is Responsible, the Payment posting TAT, the $ target, this month's Posting ledger with its mode, and the EOB folder",["Only the client name","Only a target","Only the RACI R list"],
  ["A name is not enough.","The rest is needed too.","The card holds more."],
  "The Files table shows the ledger and the EOB folder lines."],
 [8,40,"Payment posting was ticked today in client L's scope of work and the card was saved. Who makes its first Posting ledger?",
  "Brahmastra, by itself, right after the save; later months are made on the 1st, in the same mode",["The first poster who opens the Ledger board","You, by copying another client's ledger","The AR biller who sends the first claim"],
  ["Posters type rows; they do not make ledgers.","Each client's ledger is made from the template, never copied.","AR does not make posting ledgers."],
  "If it is still missing, an hourly job makes it, or the admin or the client's team lead presses Make this month's ledgers. A new ledger starts in Test mode."]
]);
/* 2.226.0 to 2.232.0 (pages 2.259.0 to 2.268.0, 25 December 2026): assigning ledger rows, Category, Feedback, the To do tab, the 9-step profile */
add(M3,"bra-ps-rows",[
 [5,48,"Client B's Posting ledger has 40 rows nobody worked yet. Four posters work client B: three are in today and one is out in Shastra. You press Assign to… › Share evenly. What happens?",
  "The three posters in today get the rows, about the same number each, the longest waiting first; their Emp ID goes into Posted by (Emp ID)",["All four get 10 each, the one who is out too","You get a share too, as the team lead","Brahmastra picks the fastest poster for all 40"],
  ["Share evenly gives only to the people in today.","The team lead is never in the share.","It shares evenly; the odd one goes to who has the fewest to work."],
  "The box shows who gets how many before it is done. One claim's lines stay with one person. At most 300 rows at a time."],
 [5,48,"A row on the Posting ledger shows Waiting 4 in red and the Late to work card counts it. What does that mean?",
  "Nobody worked it yet and it came in 4 working days ago, past the client's Posting TAT: assign it first",["The poster typed it 4 times","It waited 4 hours for supervisor review","It is 4 days past its follow-up date in AR"],
  ["Waiting counts working days since the claim came in.","Waiting is in working days, for rows nobody worked.","It is a ledger row, not an AR follow-up."],
  "For a claim AR sent, Waiting counts from the day AR sent it; for other rows, from the day Brahmastra first read the row."],
 [3,48,"A row in client B's Posting ledger says Category: AR posting. Who fills that, and what does it mean?",
  "Brahmastra fills it, locked: AR sent this claim to the desk (every other row is Regular posting)",["The poster types it when AR calls","You pick it on the Ledger board","It means AR will post it"],
  ["Category is a locked column.","You see one kind with its card (AR posting, Regular posting); you do not set it.","The desk posts it like any other row."],
  "Every open claim AR sent has a row in this month's ledger. Under each poster's productivity on Team status: claims worked, AR and Regular, with no points."]
]);
add(M4,"bra-ps-reports",[
 [7,49,"A poster of yours is on PIP and worked on Thursday. By when must the daily feedback for Thursday be sent?",
  "By 6 PM IST on Friday, the next working day, from Reports › Feedback",["By Monday, with the weekly review","Never: PIP needs only the weekly review","Within 48 working hours"],
  ["Daily feedback is due the next working day.","Daily feedback is a must on Observation, PIP, OJT and Training.","The time is 6 PM IST the next working day."],
  "A missed one emails you with the clients' Consulted and Informed in CC, and shows red on your To do."],
 [7,49,"A poster's 5 weeks of Training end on Friday and they are not ready. Your manager asks you to give them one more week of Training on Reports › Feedback. What do you do?",
  "Tell them Training cannot be extended: press Close (or fix dates if the start date was wrong, with a reason) and agree the next stage",["Yes, once by a week with a reason","Yes, as often as needed","Only the poster can ask for it"],
  ["Only OJT, Observation and PIP can be extended once.","No stage is extended more than once.","The supervisor decides on Feedback."],
  "Stage times: Training 5 weeks (1 for an experienced hire), OJT 2 weeks (or 1), Observation 5 working days, PIP 2 weeks."]
]);
add(M1,"bra-ps-day",[
 [0,50,"Where do you see the weekly reviews you still have to send this week?",
  "On the To do tab (the bell, before Ask a doubt and Manage): they come by themselves, missed ones first in red",["Only in your email","On Live","You must keep your own list"],
  ["They are on the To do tab all day.","Live shows who is posting now.","Brahmastra lists them for you."],
  "The morning box at your first sign-in counts feedback to send and one-on-ones too."]
]);
add(M5,"bra-ps-setup",[
 [8,51,"A new client wants someone to audit its posting who is not its posting supervisor. Where is that person picked?",
  "On the client card: Edit profile › step 6 Quality & Audit › Select the auditor on the Payment posting line",["On Audit › Checks","On Reports › RACI","Manage › Team › Targets"],
  ["Audit › Checks is where audits are done, not who audits.","RACI on Reports is for information.","Targets are not about audits."],
  "Someone who posts for that client cannot be picked, and the auditor must be an SME or above. The auditor gets a bell line and the client view only."]
]);
/* pages 2.253.0 to 2.258.0 (24 December 2026): the client box on top of the desk page and Live */
add(M1,"bra-ps-floor",[
 [1,47,"You lead posters on clients A and B. On Live you pick client A in the client box. A poster shows $4,000 posted today with $1,500 on this client under it. What is true?",
  "$4,000 is the poster's whole day on every client; $1,500 of it was on client A",["$4,000 was all on client A","$1,500 is client A's target","The rest was posted by mistake"],
  ["Posted today stays the person's whole day.","The target is the person's, for the whole day.","The rest was work on client B."],
  "With a client picked, Live shows only the posters on it and their open claims of it."]
]);
add(M3,"bra-ps-ledger",[
 [3,47,"On the Payment posting page you open the Ledger board and press Open on client B in the client list. What else changes?",
  "The client box on top now says client B, so the desk cards and list follow it too",["Nothing: the ledger has its own client box","The desk goes back to All clients","Client B's rows are added to every client's ledger"],
  ["Since page 2.257.0 the Ledger board uses the client box on top of the page.","The box keeps client B until you change it.","Each client has its own ledger."],
  "Another client in the box starts the ledger filters clean."]
]);
/* pages 2.246.0 to 2.252.0 (23 December 2026): the same tabs for every team lead, Needs attention for the desk, Client 360 report */
add(M1,"bra-ps-day",[
 [0,44,"It is 09:30. You want one place that lists your desk's hand-offs that are past the TAT, almost due, or where the client has not answered in 3 working days. Where do you look?",
  "Work › Needs attention, its Claims tab",["Manage › Clients & locations","Reports › Client 360 report","Nowhere: Needs attention is only for AR team leads"],
  ["The client card holds setup, not today's urgent claims.","Client 360 report is the client's pack for the month.","Since page 2.248.0 every team lead has Needs attention, filled with their own desk's claims."],
  "Its cards: Past TAT, Almost due, Chase the client and Open now, then Needs you now. Team tasks is its other tab; there is no Day summary tab (page 2.273.0)."],
 [0,44,"Needs attention › Claims shows 4 under Chase the client. What does that card count?",
  "Your desk's hand-offs waiting on the client with no answer in 3 working days",["Claims the client asked AR to fix","Escalations the client logged","Hand-offs nobody has been given"],
  ["Client requests to AR are AR's list.","Escalations are in the Escalation tracker.","Who has a hand-off is not this card."],
  "Chase the client, then mark Client answered when the client replies: the claim goes back to Open."]
]);
add(M4,"bra-ps-reports",[
 [7,46,"On top of People - Stack Rank, Heads up shows a poster as May go to Observation. What does that mean, and what comes next?",
  "2 or more low weeks in a row (under 95% of the $ target or under 95% quality); give heads up (feedback within 2 working days), watch 3 working days, then a one-on-one and 5 working days of Observation",["Start Observation today without feedback","Start a 2-week PIP today","Nothing: Heads up is only for AR"],
  ["Feedback and 3 working days of watching come before Observation.","PIP comes only after Observation, with a tick that the steps are done.","Heads up is on top of People - Stack Rank in every scope, Payment posting too."],
  "Steps: feedback within 2 working days, 3 working days of watching, a one-on-one, 5 working days of Observation, then a 2-week PIP (1 more week if extended). Joined under 6 months: never PIP."],
 [7,46,"You press Give heads up for a dipping poster and send the message. Where does it go?",
  "To the poster's bell, and it is kept on their coaching card",["Only to your own notes","To the whole team's bell","To the client"],
  ["It reaches the person.","It goes to that one person only.","It is about your own team, never the client."],
  "Every step is dated and in the Audit trail. Posters never see the Heads up box itself."],
 [7,45,"Most people who report to you post payments, and two work Submission. On Reports › People - Stack Rank, how do you see them all ranked together?",
  "Pick All my people on the scope switch: everyone is ranked by percentage, as each stack has its own total",["Add their points together by hand","You cannot: Submission people never show for you","Ask the admin to move them to posting"],
  ["Each stack has its own total; the switch ranks by percentage for you.","Since page 2.248.0 your people show whatever scope they work in.","Nobody needs to move: the switch shows every scope you lead."],
  "The switch shows only for someone whose people work in more than one scope; it is on Stack Rank, Live and Audit."],
 [7,45,"The account manager asks for client K's month-end pack. You are the posting team lead of client K. Can you open it?",
  "Yes: Reports › Client 360 report opens for posting team leads too, for their own clients",["No: it is only for AR team leads","Only the admin can open it","Only from the client's SLA tab"],
  ["Since page 2.248.0 it opens for the desk and EV team leads too.","Team leads open it for their own clients.","It is its own report under Reports."],
  "Reports: People - Stack Rank, Feedback, Sasha's Third Eye, Client 360 report and RACI, the same for every team lead."]
]);
add(M1,"bra-ps-day",[
 [0,52,"A poster says they wrote today's plan in My note and asks you to check it before 11 AM. What do you do?",
  "Ask them to send or tell you the plan: you cannot open their My note, which only its own person sees (not a team lead, a manager or the admin)",["Yes, from Manage › Team","Yes, on Live, beside their row","Only after they press Save"],
  ["Manage › Team has targets and accounts, never a note.","Live shows the work, never a note.","There is no Save button, and nobody else can open it."],
  "My note is the tab under Feedback on the right edge (page 2.271.0). It saves by itself and is the same on any computer."]
]);
add(M5,"bra-ps-setup",[
 [8,53,"A client's posting needs a step the standard workflow does not have. You may edit the client. What do you do?",
  "On the client card open the Workflow line, press Ask a change and write it: it goes by email to the people set to get Feedback and into their Feedback inbox",["Draw a new chart in the Workflow tab","Tell the team on chat and change nothing","Change the client's scope of work"],
  ["There is one standard workflow; nobody draws their own chart.","Ask it on the card, so the feedback people get it and it is kept.","The scope says what Purview does, not how the work runs."],
  "The badge then says Changes asked · waiting until the feedback people (or the admin) mark it done."],
 [8,53,"The change you asked on a client's Workflow line was handled last week, but the badge still says Changes asked · waiting. Who can mark it done?",
  "The people set to get Feedback, or the admin: Mark done on the card, or done in their Feedback inbox",["You, as the team lead who asked it","Any team lead of the client","Nobody: it turns done by itself"],
  ["Unless you are one of the people set to get Feedback, you can ask a change but not mark it done.","A team lead can ask a change but marks it done only when also set to get Feedback.","Nothing turns done by itself."],
  "Done in the inbox is done on the card, and the other way round. The badge then says Standard + changes done."]
]);
/* 2.236.0 to 2.242.0 (page 2.273.0 to 2.282.0): Ask a doubt from your posters, To do Delete, what Missed means */
add(M1,"bra-ps-day",[
 [2,54,"A poster's doubt about an EOB waits on your To do in red. You are not sure of the answer. What do you do?",
  "Open it on Ask a doubt › From my team and press Send up to the person you report to; the answer comes back to you both",["Delete the line on To do","Tell the poster to ask your manager","Leave it: it closes by itself"],
  ["The lines Brahmastra adds have no Delete: they go when the work is done.","A poster can never ask a manager; you send it up.","It stays until it is answered or sent up."],
  "A doubt line turns red after 4 working hours. What you typed goes along as your note when you send it up."],
 [0,54,"Your manager asks to read, on their own page, a doubt a poster sent you that you have not answered. What do you tell them?",
  "They cannot read it: only the people a doubt is with can. If you need their help, press Send up to them, and the answer comes back to you both",["Ask the admin to show it to them","They can read it on your To do line","Forward the email Brahmastra sent about it"],
  ["Not even the admin can read a doubt.","The To do line shows who asked, never the doubt's words.","Ask a doubt sends no emails."],
  "Only the poster, you and anyone it was sent up to can read it."]
]);
add(M4,"bra-ps-reports",[
 [7,49,"Reports › Feedback shows Missed on a poster's weekly review. Whose miss is it?",
  "Yours, the supervisor's: the review was not sent by its due time",["The poster's: they did not read it","Nobody's: it means they were on leave","The poster's: their work was under 95%"],
  ["Missed is about sending, not reading.","A day on leave needs no daily feedback; it is not Missed.","Low work shows in red numbers, not as Missed."],
  "Every Feedback tab says what Missed means in words. A missed one emails you and shows red on your To do."]
]);
/* 2.243.0 to 2.244.0 (page 2.283.0 to 2.290.0, 28 December 2026): the Ledger board's five filters, the weekly email with the stack, Send says why */
add(M3,"bra-ps-ledger",[
 [3,10,"Client F's ledger has 600 rows. You want every row where the poster asked for AR's help and that you have not decided yet. What do you pick?",
  "Next step = Need AR assistance (its row count shows) and Supervisor decision = Not decided yet",["More filters › Has a problem","The Sent to AR card","More filters › Category = AR posting"],
  ["Has a problem is gone since page 2.289.0.","Sent to AR holds rows already sent on.","Category is not a filter now, and AR posting means AR sent the claim to the desk."],
  "Five filters always show: Search, Next step, Supervisor decision, Brahmastra result and Payer, each choice with its row count."],
 [3,10,"An AR team lead asks about a payment for one patient on client F's ledger. There is no Patient filter. How do you find the row?",
  "Type the patient's name in Search: it finds a patient too, and the claim #, payer and check #",["Download the CSV and search there only","Ask the poster to send the row number","You cannot: patients are not on the board"],
  ["Search on the board does it at once.","The board finds it without the poster.","The table has a Patient name column."],
  "Since page 2.289.0 the table and the CSV use the Excel's titles."],
 [3,15,"A poster deleted 3 rows in the Excel by mistake. Your manager asks which rows went. Where do you look?",
  "Ledger board › More filters › Show rows deleted in Excel: they show greyed. A deleted row undoes nothing in AR",["Nowhere: a deleted row is gone from Brahmastra","The Closed card","Ask the admin for a backup of the sheet"],
  ["Brahmastra keeps them; the box shows them.","Closed holds rows that closed, not deleted ones.","The board shows them; no backup is needed."],
  "Team leads hear of a deleted row. The box shows only when the ledger has such rows."]
]);
add(M3,"bra-ps-review",[
 [4,18,"A Posted - closed row waits in Supervisor review: amounts do not add up. The EOB shows a true payer penalty, and As the poster said is already set. You write a comment and press Do each row's action. What happens?",
  "It closes as posted with your OK of the amounts (Amounts approved by supervisor): balance $0, open for audit only",["It goes to AR as Need AR assistance","It is skipped: As the poster said needs a row sent to AR","It stays Kept open until the poster fixes the sums"],
  ["The poster asked to close it, not for AR's help.","On a row held only for its sums, As the poster said closes it.","Your OK of the amounts is what it waited for."],
  "The row says 'Supervisor: posted and closed'. Nobody in AR has to close it again."]
]);
add(M3,"bra-ps-rows",[
 [5,48,"You assign an AR posting row on client B's ledger to poster Y with Assign to…. The same claim is an open hand-off on the Payment posting desk. What happens to the hand-off, and what do you do?",
  "It is given to poster Y too; do not give it again on the desk",["Nothing: give the hand-off to poster Y on the desk as well","It closes as posted","It goes back to AR"],
  ["Assigning the AR posting row already gave its desk hand-off to poster Y.","Nothing is posted yet.","It stays on the posting desk."],
  "The claim's history says who got it. Poster Y's Emp ID goes into Posted by (Emp ID)."]
]);
/* Brahmastra 2.247.0 (page 2.293.0): downloads and removed claim files in the Audit trail, Sign out ends the file sign-in */
add(M1,"bra-ps-day",[
 [0,56,"A client asks who took a copy of the ledger rows last week. You are the posting team lead. What do you do?",
  "Ask the admin or the Vice President to open Manage › Audit trail with the filter Downloads: it shows who, when, the file's name, the rows and the client",["Open the Audit trail yourself from Manage","Look in line History on the Ledger board","Tell the client nobody can tell: downloads are not kept"],
  ["The Audit trail is for admins and the Vice President only.","History shows the work on one line, not downloads.","Every CSV or Excel download is a line in the Audit trail since 2.247.0."],
  "The line keeps the file's name, the rows and the client, never what is in the file."],
 [0,56,"A new poster asks you if it is fine to download the whole desk list every hour 'to be safe'. What do you tell them?",
  "Download only what the work needs: every CSV or Excel download is a line in the Audit trail with their name, the time, the file's name, the rows and the client",["Yes: a CSV is only a copy and nothing is kept about it","Yes, but only with Print / PDF, which you must allow first","No: Brahmastra blocks a second download on the same day"],
  ["Each download is kept as Downloaded a desk file, with rows and client.","Print / PDF is not kept in the Audit trail, and no download waits for anyone to allow it.","It blocks nobody; it only writes a line."],
  "The list on the screen is always the newest. A file on a computer is old the moment it is made."]
]);
add(M5,"bra-ps-team",[
 [8,57,"You linked a new Posting ledger from the client's folder on a shared computer and your shift is over. Another lead will use the same computer. What do you do?",
  "Press Sign out: it also ends the file sign-in in that browser, so the next person must do the file sign-in with their own account",["Close the tab: that ends both sign-ins","Leave it signed in so the next lead can use your file sign-in","Nothing: the file sign-in stays for a week whatever you do"],
  ["Closing the tab without Sign out does not forget the file sign-in.","Never share a sign-in; each person does their own.","It ends with Sign out, with the 30-minute sign-out and when the server ends the session."],
  "Since page 2.293.0 the file sign-in ends when Brahmastra's sign-in ends."],
 [8,57,"A biller says the EOB they attached to a claim on your desk is gone, and asks who removed it. The claim is still open. What do you do?",
  "Ask the admin or the Vice President to look in the Audit trail with the filter Claim files removed: the line says who, when and the claim number",["Open the Audit trail yourself and search the file's name","Tell them it cannot be known: a removed file leaves no line","Look for the file's name in the claim's Download CSV"],
  ["Only the admin and the Vice President open the Audit trail, and it never keeps a file's name.","Removed a claim file is a line since 2.247.0.","A CSV lists claims, not the files removed from them."],
  "Only the person who attached a file (within 24 hours) or a team lead can remove it. Ask the biller to attach the EOB again."]
]);
add(M4,"bra-ps-reports",[
 [7,55,"A poster's weekly review email shows PKT: Not available and Stack 3 for the month so far. They ask why. What do you tell them and do?",
  "Their PKT is not typed yet, so it counts 0; type it on Reports › People - Stack Rank, and the next email shows it",["The email is wrong: PKT is not part of the posting stack","Stack 3 is final for the month","Ask the admin to fill in PKT"],
  ["Others has PKT (2 points) in the posting stack.","It is the month so far, up to that week's Sunday, until the month is locked.","You type PKT for the people who report to you."],
  "The weekly email is laid out like the stack Excel: this week, the month so far and its score, then the total of 35, % and Stack."],
 [7,55,"A poster's weekly review for Monday 28 September to Sunday 4 October shows a month so far with no September days. They ask why. What do you tell them?",
  "A week over two months counts in the month of its Thursday (1 October), so it shows October's month so far",["It is a mistake: ask the admin to fix it","The email always shows last month","September was locked, so it is left out"],
  ["It follows the rule of the month of its Thursday.","It shows the month so far, up to that week's Sunday.","The lock does not decide which month the email shows."],
  "What is not there says Not available and counts 0."],
 [7,49,"You write a poster's weekly review, type ok in What went well, and press Send. What happens, and what do you do?",
  "It does not send: it says in red under that box what is still needed (at least 2 words and 8 letters); write a real line and press Send again",["It sends: one word is enough","Send stays grey until every box is full","It sends, and the poster is asked to write more"],
  ["Each must box needs at least 2 words and 8 letters.","Send can always be pressed (page 2.290.0); it says why it cannot send.","It cannot send with a box too short."],
  "The same on one-on-ones, comments, a stage's time and Heads up."]
]);
/* owner rule (29 December 2026): a posting backup must take both certificates, Posting user first, then this one */
add(M1,"bra-ps-floor",[
 [1,58,"You are a poster, and today you were made backup 1 on client D. You want to be ready to run D's posting queue when the person is out. Which certificates do you take?",
  "Posting user first, then the Posting supervisor certificate",["Only the Posting supervisor certificate","Only Posting user","AR user first, then Posting user"],
  ["You still post, so you need the poster's day too.","You also run the client's queue when the person is out.","AR is a different desk."],
  "Posting backups must take both: Posting user first, then Posting supervisor."],
 [1,58,"A new backup 2 on client E passed the Posting user certificate last week. The posting person goes on leave on Monday. What do you tell them to do next?",
  "Take the Posting supervisor certificate too: posting backups must have both",["Nothing more: Posting user is enough for a backup","Take the AR supervisor certificate","Wait until they are made backup 1"],
  ["Posting user covers the poster's day only.","That one is for the AR desk.","Backup 1 and backup 2 both take both certificates."],
  "Both backups take Posting user first, then Posting supervisor."]
]);
/* 2.249.0 to 2.274.0 (pages 2.296.0 to 2.320.0, 30 December 2026): claims given out by themselves, the new cards, Columns, the folder rule, the stack for posters and on Feedback, audit downloads */
add(M1,"bra-ps-day",[
 [0,1,"The desk cards show Total 60, Past TAT 5, Open 40 and Closed 20. How many claims are still to work, and where are the 5 late ones?",
  "40: Open is what is still to work, and the 5 past TAT are part of it",["45: Open and Past TAT added together","60: everything under Total","20: everything under Closed"],
  ["Past TAT is part of Open, so it is not added.","Total also has the 20 closed in the last 30 days.","Closed is finished: completed, rejected or sent back in the last 30 days."],
  "On hold and Waiting on client are part of Open too, and show as cards only when there is one. Within TAT is a line on the Closed card."]
]);
add(M1,"bra-ps-floor",[
 [1,59,"Client B has two Responsible posters. Both are in today and nobody was given a claim yet. At 11 AM AR sends 10 claims to Payment posting. What happens if you do nothing?",
  "Brahmastra gives them out by itself within about a minute, 5 to each poster",["They wait until you press Share out","Both posters see all 10 and pick what they like","All 10 go to the poster who works fastest"],
  ["Share out is for an absent poster's claims.","A poster does not see the claims nobody has.","They are shared equally: who was given the fewest today is next."],
  "Only the people in today share. The claim's history says Brahmastra gave it, and you can still give a claim to another poster."],
 [1,59,"Claims AR sent for client K have waited all morning with nobody, while client B's are given out by themselves. What do you check first?",
  "Who is Responsible for Payment posting on client K's card: with nobody there, the claims wait for you to give them",["If client K's ledger is in Test mode","If client K's claims are past the TAT","If somebody pressed Sync now on client K's ledger"],
  ["The mode is about ledger rows, not who gets a desk claim.","The TAT does not decide who gets a claim.","Sync now reads the ledger; it gives no claims out."],
  "Give the waiting claims out now, then have the Responsible posters set on the card."]
]);
add(M3,"bra-ps-ledger",[
 [3,60,"Client F wants a Batch no. column in its Posting ledger. You lead client F's Payment posting. What do you do?",
  "Open client F's ledger, press Columns and add it: it goes after the last column, and this month's file changes after the save",["Type a new heading in the middle of the sheet","Ask the admin: only the admin can change columns","Make a second ledger for client F with that column"],
  ["Columns are changed with the Columns button, and a new one goes after the last.","The lead of Payment posting on the client can do it too.","A client has one Posting ledger a month."],
  "A new column is never a must, and filling it changes nothing in AR. Older months stay as they are."],
 [3,60,"A month ago you removed a column from client F's ledger with Columns. Now the client wants it back, with what was typed in it. What do you do?",
  "Press Columns and tick it on again: removed only means hidden, so it is back with its data",["Tell the client the data is lost","Ask the posters to type it all again","Add a new column with the same name"],
  ["Nothing is deleted when a column is removed.","The data is still there.","The old column is only hidden; a new one would start empty."],
  "A column Brahmastra reads or fills is locked and cannot be removed; the reason is shown."]
]);
add(M4,"bra-ps-audit",[
 [6,22,"Your manager wants an Excel of this month's audited checks with each score, what was taken off and what the auditor wrote. What do you send?",
  "Audit › Checks › Download Excel (check-wise): it has Score Achieved, Score Deducted, Error Type and Auditor Comments",["A list you copy by hand from each check","The Ledger board's CSV","Files › Production: the Posting file"],
  ["The download already has the scores and the comments.","That has ledger rows, not audit scores.","That has the work done, not the audits."],
  "Score Deducted is 100% less the score. These columns are empty until the audit is submitted, so a draft shows no score."]
]);
add(M4,"bra-ps-reports",[
 [7,25,"It is the 15th. A poster asks where they can see how their own stack stands this month. What do you tell them?",
  "My performance › My stack, or the My posting stack card on the desk page: so far, not final, with work up to yesterday",["Nowhere: a poster sees a stack only once it is locked","Reports › People - Stack Rank","My quality"],
  ["Since page 2.300.0 a poster sees their own stack while the month runs.","That is the supervisor's page, with every poster on it.","The stack is not on My quality."],
  "They see only their own row, with no rank. A value you type, such as PKT, can take 10 minutes to show."],
 [7,49,"You are on a call with a poster about their weekly review and want to share your screen with their stack, and nobody else's. What do you open?",
  "Their weekly review on Reports › Feedback: its Stack part shows only that poster, a line for the week and one for the month so far",["Reports › People - Stack Rank","Live, with the client picked","Manage › Team › Targets"],
  ["It shows the other posters' rows too.","Live shows today's work, not the stack.","Targets holds the $ targets, not the stack."],
  "Click a line to see how each point was worked out. Nothing is typed there."]
]);
add(M5,"bra-ps-team",[
 [8,34,"Client M's team lead asks you why a link was refused. On the Files table the lead pasted the link of an EOB folder that is kept outside client M's own shared folder. What do you say?",
  "Only what is inside the client's own shared folder can be used, so ask the admin to add it",["Paste it again: any link you can open is fine","Paste it next month: it is refused only for this month","Wait: Brahmastra copies it into the client's folder"],
  ["Picked, typed or pasted, it must be inside the client's own shared folder.","The rule is about the place, not the month.","Brahmastra copies nothing; it refuses the link."],
  "What was linked before this rule keeps working."]
]);
})();

/* ══ Posting claim scenarios (made fresh, for the Posting certificates): see tools/brahmastra-notes.md ══ */
(function(){
if(typeof BRAHMASTRA_SCEN==="undefined") return;
function rng(seed){ if(seed==null) return Math.random; let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
const $=n=>"$"+n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,","), r2=n=>Math.round(n*100)/100;
const fd=d=>String(d.getUTCMonth()+1).padStart(2,"0")+"/"+String(d.getUTCDate()).padStart(2,"0")+"/"+d.getUTCFullYear();
const pick=(R,a)=>a[Math.floor(R()*a.length)];
/* an EOB: billed B = paid + adjustment + patient responsibility, so it balances to $0.00 */
function eob(R){ const ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const B=ri(24,360)*5, A=r2(B*ri(50,85)/100), PR=Math.min(ri(2,16)*5,Math.floor(A/3)), P=r2(A-PR), dos=new Date(Date.UTC(2026,ri(0,9),ri(1,28)));
  return {ri:ri,B:B,A:A,PR:PR,P:P,adj:r2(B-A),pr:pick(R,["co-insurance","deductible","co-pay"]),dos:fd(dos),chk:String(ri(100000,999999)),
    head:"Claim for DOS "+fd(dos)+", billed "+$(B)+". "}; }
const amt=e=>"allowed "+$(e.A)+", paid "+$(e.P)+", "+e.pr+" "+$(e.PR)+" and adjustment "+$(e.adj)+" (CO-45)";
const cid=(tr,n)=>{ const k=BRAHMASTRA_COMPETENCIES.find(c=>c.track===tr&&c.id.endsWith("-"+String(n).padStart(2,"0"))); return k?k.id:""; };
const Q=(v,s,l,n,q,correct,wrongs,whyNot,ex)=>({v:v,s:s,l:l,n:n,q:q,correct:correct,wrongs:wrongs,whyNot:whyNot,ex:ex});
const CS="Posting a hand-off", NO="Cannot post yet", LR="Ledger rows", SR="Sync and review", HC="bra-post-complete", HM="bra-post-choices", HL="bra-post-ledger";

/* the Completed form: the amounts check and what happens when you save */
const DONE=[
 R=>{ const e=eob(R); return Q("pass",CS,HC,14,e.head+"The patient already paid the "+$(e.PR)+" "+e.pr+", so the claim's balance is "+$(r2(e.P+e.adj))+". You open Completed on a With EOB hand-off. The EOB says "+amt(e)+". Do the amounts pass the check, and what do you do?",
  "They pass: Allowed = Paid + Patient responsibility. Nothing is left after posting, so fill the Posted date and the Check / EFT number, then save Completed",
  ["They fail: the adjustment must be added in, so send it to supervisor review","They fail: Paid must equal Billed, so pick Need assistance from AR","They pass only after you move the adjustment into Write-off"],
  ["The adjustment is not part of the check. Here "+$(e.A)+" = "+$(e.P)+" + "+$(e.PR)+".","Paid is never checked against Billed on the desk.","Nothing needs moving. The adjustment stays the adjustment, with its reason (CO-45)."],
  "The amounts check is Allowed = Paid + Patient responsibility (deductible + co-insurance + co-pay), to the cent. The adjustment is not part of it."); },
 R=>{ const e=eob(R), cut=Math.min(e.ri(2,8)*5,Math.floor(e.P/4)), P2=r2(e.P-cut); return Q("cut",CS,HC,15,e.head+"The EOB says allowed "+$(e.A)+", paid "+$(P2)+" and "+e.pr+" "+$(e.PR)+": the payer cut "+$(cut)+" as a late filing penalty. You recheck the EOB and it really says so. What do you do?",
  "Write why and press Send to supervisor review: the hand-off stays open with the posting supervisor, not posted",
  ["Type paid "+$(e.P)+" so it adds up, then save Completed","Add the "+$(cut)+" to the adjustment so it adds up","Pick Need assistance from AR with the reason Amount mismatch"],
  ["Post what the EOB says. A changed paid amount posts money that never came.","The adjustment is not part of the check, so it cannot make it add up.","AR did nothing wrong: the EOB itself shows these amounts. Amounts that do not add up go to supervisor review."],
  "When Allowed is not Paid + Patient responsibility and the EOB really says so, write why and press Send to supervisor review. It is not posted and not blocked."); },
 R=>{ const e=eob(R); return Q("zero",CS,HC,16,e.head+"The patient already paid the "+$(e.PR)+" "+e.pr+", so the claim's balance is "+$(r2(e.P+e.adj))+". You post the EOB: "+amt(e)+". The check passes and Balance after posting shows $0.00 ("+$(r2(e.P+e.adj))+" - "+$(e.P)+" - "+$(e.adj)+"). What happens when you save Completed?",
  "The claim closes as Payment posted (Posting Closed), and its notes lock for everyone",
  ["It goes to the AR team lead with a balance left","It waits in the posting supervisor's review","It waits for the AR biller to review and close it"],
  ["Nothing is left, so there is no balance to send.","Supervisor review is for amounts that do not add up. These add up.","Nothing waits for AR: a posting with nothing left closes the claim itself."],
  "Paid in full: Balance after posting $0, no reason or action. The claim closes as Payment posted and its notes lock."); },
 R=>{ const e=eob(R), L2=e.ri(8,40)*5; return Q("left",CS,HC,17,"Claim for DOS "+e.dos+", two lines, billed "+$(e.B+L2)+". The EOB pays line 1 ("+amt(e)+") and denies line 2 for a missing authorization, so Balance after posting shows "+$(r2(L2+e.PR))+": line 2 and the patient part, which stays on the balance. How do you finish it?",
  "Pick a Reason (Authorization issue) and a Next action (Need AR assistance), then save Completed: it is posted and goes to the client's AR team lead with the balance left",
  ["Pick No action needed, so the claim closes","Save Completed with no reason: it closes as Payment posted","Leave it In process until the payer pays line 2"],
  ["No action needed is only for Claim already posted, with the confirm tick.","A balance left needs a Reason and a Next action. It never closes as posted.","In process posts nothing and keeps the TAT running. Post the payment and send the balance on."],
  "A balance left: pick a Reason and a Next action. The payment is posted and the claim goes to the client's AR team lead with the balance left."); },
 R=>{ const e=eob(R), bal=r2(e.P*e.ri(40,85)/100); return Q("credit",CS,HC,19,e.head+"The balance on the claim is "+$(bal)+", but the EOB pays "+$(e.P)+". Completed is refused: paid is more than the balance. What do you do?",
  "Tick This is a credit / overpayment and write a comment: it goes to the AR team lead for review",
  ["Type paid "+$(bal)+" so it saves","Tick Post it again (this is a second payment)","Pick Need assistance from EV"],
  ["Post what the EOB says. The extra money must be seen, not hidden.","Post it again is for a second payment with the same Check / EFT number.","EV checks coverage and eligibility, not money."],
  "Paid more than the balance is refused unless you tick This is a credit / overpayment and write a comment. It goes to the AR team lead for review."); },
 R=>{ const e=eob(R); return Q("posted",CS,HC,18,e.head+"The EOB pays "+$(e.P)+" on check # "+e.chk+", but the practice system shows this payment was already posted from that check. What do you do?",
  "Pick the reason Claim already posted and No action needed, tick I confirm it was already posted (check # "+e.chk+"), and save: it closes as posted",
  ["Tick Post it again and post it a second time","Send it to supervisor review","Write the whole "+$(e.P)+" off on the form"],
  ["Post it again is for a true second payment. This money is already posted.","Supervisor review is for amounts that do not add up.","Nothing is written off: the payment is already in the books."],
  "No action needed is only for the reason Claim already posted, with the tick I confirm it was already posted. Then the claim closes as posted."); },
 R=>{ const e=eob(R), b=r2(e.ri(4,20)*5); return Q("again",CS,HC,20,e.head+"You posted "+$(e.P)+" for line 1 from EFT # "+e.chk+" last week. The same EFT now pays "+$(b)+" more for line 2, a true second payment. Completed is refused: same claim, same EFT number. What do you do?",
  "Tick Post it again (this is a second payment), then save Completed",
  ["Change one digit of the EFT number so it saves","Pick Claim already posted and No action needed","Tick This is a credit / overpayment"],
  ["Never change the Check / EFT number. It must match the EOB.","This money was not posted before. Claim already posted would leave it unposted.","It is not more than the balance. It is a second payment."],
  "The same claim with the same Check / EFT number is refused until you tick Post it again (this is a second payment)."); },
 R=>{ const e=eob(R); return Q("neg",CS,HC,20,e.head+"The payer took back "+$(e.P)+" it paid earlier. You type a negative paid amount (minus "+$(e.P)+") on Completed. What happens?",
  "It is refused: a negative payment is not posted here. Reversals are done in the practice system",
  ["It saves and lowers the posted total","It saves as a credit / overpayment","It goes to supervisor review"],
  ["A negative payment or write-off is refused on the form.","A credit is money paid over the balance, not money taken back.","Supervisor review is for amounts that do not add up. A negative amount is refused first."],
  "A negative payment or write-off is refused. Reversals are done in the practice system."); }
];
/* the ledger row: which Next step, and what Brahmastra does with it */
const LEDGER=[
 R=>{ const e=eob(R); return Q("lclosed",LR,HL,34,e.head+"You type a Posting ledger row from the EOB: "+amt(e)+", write-off $0.00, the Check / EFT # and dates filled. Which Next step do you pick?",
  "Posted - closed",["Posted - balance left","Poster to check","Credit / overpayment"],
  ["Billed - Paid - Adjustment - Write-off - Patient resp = $0.00. Nothing is left.","Poster to check is for a row the supervisor must look at. Nothing is unclear here.","Paid is not more than allowed. There is no credit."],
  "Posted - closed must balance: Billed - Paid - Adjustment - Write-off - Patient resp = $0.00, and Patient resp = Deductible + Co-insurance + Co-pay."); },
 R=>{ const e=eob(R); return Q("lsync",SR,HL,36,e.head+"Your Posted - closed row ("+amt(e)+") is read on a Live ledger and passes every closing check. What happens to the claim in AR?",
  "It closes as posted: balance $0, off every list, open for audit only",
  ["It waits for the AR biller to review and close it","It waits in Supervisor review","Nothing, until the next inventory file"],
  ["A passing row closes the claim. Only a balance left, a denial, a credit or help needed goes to AR.","A passing Posted - closed row does not need the supervisor.","It closes at the next read (every 2 minutes, or Sync now)."],
  "A passing Posted - closed row closes the AR claim as posted, the same as Completed with nothing left on the desk. The row says Posted and closed."); },
 R=>{ const e=eob(R); return Q("lopen",SR,HL,35,e.head+"You pick Posted - closed for a row ("+amt(e)+") but leave the Check / EFT date empty. What does Brahmastra do at the next read, and what do you do?",
  "It is Kept open with the problem in the row: fill the Check / EFT date in the sheet, then Sync now",
  ["It closes anyway, because the money balances","It waits in Supervisor review for the date","Type the date in the purple Brahmastra columns"],
  ["Check / EFT #, Check / EFT date and Posted date are closing checks. A missing one keeps the row open.","Only a row whose only problems are the sums goes to Supervisor review.","Never type in the purple Brahmastra columns."],
  "A failed closing check is Kept open with the problem in the row. Fix the sheet, then Sync now."); },
 R=>{ const e=eob(R); return Q("ldenial",LR,HL,31,e.head+"The EOB pays $0.00: the claim is denied with code CO-197 (no authorization). How do you put it on the ledger?",
  "Next step Denial with the Denial code, and save the EOB in the client's EOB folder with the Claim # in the file name",
  ["Posted - closed, because nothing was paid","Denial, and upload the EOB into Brahmastra on the claim","Denial, and keep the EOB on your own computer"],
  ["Posted - closed must balance to $0.00. A denial leaves the whole "+$(e.B)+".","Nothing is uploaded into Brahmastra. The EOB goes in the client's EOB folder.","Until the file is in the EOB folder the row says EOB missing, and the supervisor's action on it is skipped."],
  "A Denial row needs the Denial code, and its EOB in the client's EOB folder (Production › Payment posting › EOB) with the Claim # in the file name."); },
 R=>{ const e=eob(R); return Q("lback",LR,HL,38,"The payer takes back "+$(e.P)+" on a claim you posted last month (a charge back). You type the paid amount below 0 on a Posted - closed row. What does Brahmastra say?",
  "A charge back leaves a balance: pick Posted - balance left",
  ["Nothing: the row closes the claim again","It turns the row into Credit / overpayment","It deletes last month's row"],
  ["Paid must be 0 or more on Posted - closed. A charge back cannot close.","A credit is money paid over the balance, not money taken back.","Nothing deletes rows. Last month's row stays as it is."],
  "Paid below 0 on Posted - closed says: A charge back leaves a balance: pick Posted - balance left."); },
 R=>{ const e=eob(R), L2=e.ri(8,40)*5; return Q("lleft",SR,HL,37,"Claim for DOS "+e.dos+", billed "+$(e.B+L2)+". Line 1 is paid ("+amt(e)+"). Line 2 is still being processed, so "+$(L2)+" is left. Which Next step, and where does the row go?",
  "Posted - balance left with a Reason; once its checks pass it waits in Supervisor review",
  ["Posted - closed: AR will see the balance anyway","Posted - balance left: it goes straight to the AR biller","Poster to check: it goes to AR the same day"],
  ["Posted - closed must balance to $0.00. "+$(L2)+" is left.","Rows sent on do not go straight to AR. They wait in Supervisor review.","Poster to check goes to the desk's To check list. Nothing changes in AR."],
  "Posted - balance left needs a Reason. Need AR or client assistance, Denial, Posted - balance left and Credit / overpayment rows wait in Supervisor review once their checks pass."); }
];
/* More ▾: when you cannot post yet */
const MORE=[
 R=>{ const e=eob(R); return Q("wrongeob",NO,HM,24,e.head+"A With EOB hand-off has an EOB attached, but it is for another patient and another DOS. What do you pick?",
  "More ▾ › Need assistance from AR, reason Wrong EOB or wrong information from AR, with a comment saying exactly what AR must fix",
  ["Need assistance from client, reason Need EOB / ERA from the client","Pending, until the right EOB shows up","Completed, with the amounts from the attached EOB"],
  ["AR attached the wrong file, so AR fixes it. The claim goes back first on the biller's list today.","Pending posts nothing and nobody is asked to fix the file.","Never post from an EOB of another patient."],
  "Need assistance from AR takes a reason and a comment. The claim goes back first on the biller's list today, and to the AR team leads' Needs attention › Sent back by Posting."); },
 R=>{ const e=eob(R); return Q("deposit",NO,HM,26,e.head+"The ERA shows "+$(e.P)+" paid, but the deposit cannot be found. You need the deposit details from the client. What do you pick, and what happens?",
  "Need assistance from client, reason Need payment / deposit details: it waits under Waiting on client with the TAT running; press Client answered when they reply",
  ["Need assistance from client: the TAT stops until they answer","Can't close yet with a date, until the client answers","Need assistance from AR, reason Amount mismatch"],
  ["Waiting on client keeps the TAT running.","Only a supervisor can hold a hand-off with Can't close yet.","The amounts are fine. The client has the deposit details, not AR."],
  "Need assistance from client stays with you under Waiting on client. The TAT keeps running; when the client answers, Client answered puts it back in Open."); },
 R=>{ const e=eob(R); return Q("ev",NO,HM,27,e.head+"The EOB says the coverage was not active on the DOS, and you want that checked before you post. What do you pick?",
  "Need assistance from EV, with a comment on what to check: it stays on your desk as With EV and comes back as EV answered",
  ["Need assistance from EV: it leaves your desk until EV closes it","Wrong department, to move it to EV","Need assistance from client, reason Need patient or account details"],
  ["It stays on your desk as With EV, with the TAT running.","Wrong department is for a claim that needs another team, such as a resubmission. EV has its own choice.","Coverage on the DOS is what EV checks."],
  "Need assistance from EV: a comment on what to check. It stays on your desk as With EV, cannot go to EV twice, and comes back as EV answered."); },
 R=>{ const e=eob(R); return Q("dept",NO,HM,25,e.head+"AR sent it with Need to Post, but the EOB shows a denial for a wrong modifier: it needs a corrected claim, not a posting. What do you do?",
  "Need assistance from AR with the reason Wrong department, saying it needs a resubmission",
  ["Move it to the Submission desk yourself","Save Completed with $0.00 paid","Need assistance from client"],
  ["A poster cannot move a claim to Submission.","Completed posts it. Nothing here is to post.","The client is not who corrects and resubmits the claim."],
  "When the claim needs another team (a resubmission, not a posting), pick Wrong department and say where it should go. A poster cannot move it to Submission."); }
];
/* the posting lead: an amounts review and Supervisor review rows */
const LH="Hand-offs that need you", LB="Ledger board", LS="Supervisor review", PH="bra-ps-handoffs", PL="bra-ps-ledger", PV="bra-ps-review";
const LEAD=[
 R=>{ const e=eob(R), cut=Math.min(e.ri(2,8)*5,Math.floor(e.P/4)), P2=r2(e.P-cut); return Q("amtrev",LH,PH,7,e.head+"A poster sends you a hand-off: Supervisor review: amounts. Allowed "+$(e.A)+", paid "+$(P2)+", "+e.pr+" "+$(e.PR)+"; the comment says the payer cut "+$(cut)+" as a penalty. The EOB shows the same. What do you do?",
  "Tick I checked the amounts, write why, and mark it Completed (the balance-left rule still applies)",
  ["Type paid "+$(e.P)+" so it adds up, then complete it","Use Return to poster with Error","Leave it: it posts by itself after the TAT"],
  ["Post what the EOB says. A changed paid amount posts money that never came.","The poster was right to send it: the EOB really says so.","It stays open with you, not posted, until you act."],
  "Supervisor review: amounts stays open with you. Check the EOB, tick I checked the amounts, write a comment, then complete it or send it for assistance."); },
 R=>{ const e=eob(R), d=e.ri(1,9)*5; return Q("sums",LB,PL,12,e.head+"A Posted - closed row reads allowed "+$(e.A)+", paid "+$(e.P)+", "+e.pr+" "+$(e.PR)+" and adjustment "+$(r2(e.adj+d))+" (the poster typed the adjustment wrong): Billed - Paid - Adjustment - Write-off - Patient resp is not $0.00. Every other check passes. Where does the row go?",
  "To Supervisor review, because its only problem is the sums",
  ["Kept open with the problem in the row","Nowhere: it closes the claim as posted","Back to the poster: the sheet refuses the number"],
  ["Kept open is for other failed checks. A row whose only problems are the sums goes to Supervisor review.","A row that does not balance never passes as Posted - closed.","The sheet takes it. Brahmastra checks it at the next read."],
  "A failed closing check is Kept open with the problem in the row. A row whose only problems are the sums goes to Supervisor review instead."); },
 R=>{ const e=eob(R); return Q("denial",LS,PV,18,e.head+"A Denial row (paid $0.00, CO-197) says Supervisor review: denial, EOB in the folder. The biller must work the denial. Which action do you pick?",
  "Send to AR, with a comment: the claim goes to the AR team lead with the poster's reason and note and your comment",
  ["Send to client, with a comment","Close: no help needed","Type Send to AR in the Supervisor column of the sheet"],
  ["The biller works a denial, not the client. Send to client is for what only the practice can give.","Close would close the claim as posted. A denial needs work.","You decide only on the Ledger board, never in the sheet."],
  "Send to AR keeps the poster's reason and note and adds your comment. As the poster said does the same here, because the poster sent the Denial row to AR. The claim shows Denial · pending biller review until the biller acts."); },
 R=>{ const e=eob(R); return Q("poster",LS,PV,17,e.head+"A row has Next step Need AR assistance, reason Underpayment: the EOB pays "+$(e.P)+" and the contract pays more. You agree with the poster. What do you do?",
  "Pick As the poster said, write a comment, and press Do each row's action: it goes to the AR team lead with the poster's note and your comment",
  ["Pick As the poster said with no comment","Pick Close: no help needed","Ask the poster to change the Next step in the sheet to Send to AR"],
  ["A comment is always needed. A row with no comment is on the skipped list.","Close means no help is needed. An underpayment needs AR to work it.","Send to AR is your decision on the board, not a Next step in the sheet."],
  "Pick each row's Supervisor decision and write a comment, then Do each row's action (or tick rows and use one button). Read the skipped list after. Supervisor decision › Not decided yet lists every row still waiting for you."); },
 R=>{ const e=eob(R); return Q("missing",LB,PL,14,e.head+"A Denial row says EOB missing. You pick Send to AR and press Do each row's action. What happens, and what is the fix?",
  "It is skipped: EOB missing. The EOB goes in the client's EOB folder with the Claim # in the file name, then Sync now",
  ["It goes to AR without the EOB","It goes to AR, and AR uploads the EOB","The row is deleted"],
  ["Your action on an EOB missing row is skipped.","Nothing is uploaded into Brahmastra. The EOB goes in the client's EOB folder.","Nothing deletes a row."],
  "Until a file with the Claim # in its name is in the EOB folder, the row says EOB missing and your action on it is skipped."); },
 R=>{ const e=eob(R); return Q("test",LB,PL,16,e.head+"A new client's ledger shows a Posted - balance left row in Supervisor review. You pick Send to AR, but the board's badge says Test mode. What happens?",
  "It is refused: this ledger is in Test mode, so nothing changes in AR until the admin turns it Live",
  ["It goes to AR as usual","It waits and goes to AR when the ledger turns Live","You turn the ledger Live, then it goes"],
  ["In Test mode each row only shows what Brahmastra would do.","Your action is refused, not kept for later.","Only the admin turns a ledger Live, with a note."],
  "Test mode: each row shows what Brahmastra would do and nothing changes in AR. Your actions are refused until the admin turns it Live."); }
];
/* a posting lead also checks a poster's posting: the Completed questions, asked for the poster */
const KINDS={done:DONE,ledger:LEDGER,more:MORE,lead:LEAD};
/* postsup asks one poster's posting (skill POSTSUP-06) and five lead rows, so no skill is asked twice among the fresh ones */
const MIX={posting:["done","ledger","more","done","ledger","done"],postsup:["lead","done","lead","lead","lead","lead"]};
const MOD={posting:{"bra-post-complete":"Brahmastra Posting hand-offs","bra-post-choices":"Brahmastra Posting hand-offs","bra-post-ledger":"Brahmastra Posting ledger"},
 postsup:{"bra-ps-handoffs":"Brahmastra Posting lead hand-offs","bra-ps-ledger":"Brahmastra Posting lead ledger","bra-ps-review":"Brahmastra Posting lead ledger"}};
/* a poster's Completed question, asked of the posting lead: the poster acts, so "you" becomes "the poster" */
const POSTER_VOICE=[[/What do you do\?/g,"What should the poster do?"],[/what do you do\?/g,"what should the poster do?"],[/How do you finish it\?/g,"How should the poster finish it?"],
 [/when you save/g,"when the poster saves"],[/You open /g,"The poster opens "],[/You recheck /g,"The poster rechecks "],[/You post /g,"The poster posts "],
 [/You posted /g,"The poster posted "],[/You type /g,"The poster types "]];
const posterVoice=q=>POSTER_VOICE.reduce((t,r)=>t.replace(r[0],r[1]),q);
function makePost(track,n,seed){
  const R=rng(seed), out=[], seen={}, comps={}, mix=MIX[track], off=Math.floor(R()*mix.length);
  for(let i=off,tries=0;out.length<n&&tries<n*40;tries++){
    const kind=mix[i%mix.length], x=pick(R,KINDS[kind])(R);
    const lead=track==="postsup"&&kind==="done", comp=cid(track,lead?6:x.n);
    if(seen[x.v]||comps[comp]||new Set([x.correct].concat(x.wrongs).map(o=>o.toLowerCase())).size!==4) continue;
    seen[x.v]=1; comps[comp]=1; i++;
    out.push({c:track,scen:"post",kind:kind,s:lead?LH:x.s,l:lead?PH:x.l,t:MOD[track][lead?PH:x.l],comp:comp,
      q:lead?"A poster on your desk asks you to check their posting. "+posterVoice(x.q):x.q,correct:x.correct,wrongs:x.wrongs,whyNot:x.whyNot,ex:x.ex});
  }
  return out;
}
const base=BRAHMASTRA_SCEN.make;
BRAHMASTRA_SCEN.make=(track,n,seed)=>MIX[track]?makePost(track,n,seed):base(track,n,seed);
BRAHMASTRA_SCEN.share.posting=6; BRAHMASTRA_SCEN.share.postsup=6;
BRAHMASTRA_SCEN.post={done:DONE,ledger:LEDGER,more:MORE,lead:LEAD};
BRAHMASTRA_SCEN.what={posting:"EOB scenarios made fresh each time (the amounts check, Completed, a balance left, a credit, the ledger Next step and the More choices)",
 postsup:"EOB scenarios made fresh each time (an amounts review, a poster's posting, and Supervisor review rows)"};
})();

