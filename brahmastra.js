/* Purview Gurukul: the Brahmastra module (Purview's AR work tool).

   HOW TO UPDATE THIS FILE WHEN BRAHMASTRA CHANGES
   1. Every Brahmastra fact and every Brahmastra question lives in this file only.
      index.html only draws it. Do not copy facts into index.html.
   2. Change BRAHMASTRA_VERSION: the new server and page versions and the date of the docs you read.
      The module page shows it.
   3. Add one line at the TOP of BRAHMASTRA_UPDATES: date (YYYY-MM-DD), title, a short summary and
      the ids of the lessons you changed. Put the same date in the "upd" of each changed lesson.
   4. Change the lesson text, then the questions that test it. Every question names its lesson in
      "l" and its module in "t", and has 1 right answer, 3 wrong answers and a why-not for each.
   5. A track marked soon:true ("Coming soon") has lessons but no questions and no certificate.
      To open it: write at least 5 questions per module, then remove soon:true. Then add its id to
      CERT_KEY_RE in tools/gurukul-email.gs (bra:(?:ar|sup) today) and redeploy the script, or its
      certificates are not counted or emailed.
   6. Rules for this file (the repo is public): very simple English, no em dashes, no staff
      names, no email addresses, no web addresses or server names, no client contacts, no PHI.
   7. Run: node tests/run.js brahmastra content. Then bump VER in sw.js for the release. */
"use strict";
const BRAHMASTRA_VERSION={server:"2.175.0",page:"2.191.0",date:"2026-12-17",
  label:"Brahmastra 2.175.0 (page 2.191.0), docs and owner notes of 17 December 2026"};
const BRAHMASTRA_UPDATES=[
 {date:"2026-12-17",by:"Brahmastra docs",title:"Rebuttals go to the auditor, Return to biller, Claim Paid With or Without EOB (2.157.0 to 2.175.0)",
  summary:"A rebuttal now goes straight to the auditor who made the audit; there is no team lead re-audit. On My quality you Rebut or Accept and do the rework. Every audit with an error needs rework, with a Needs fixing list and a QA rework badge. A team lead can Return to biller with Error (QA score goes down) or No error. Every Claim Paid entry says With EOB or Without EOB; Without EOB lines go to the Posting ledger and are never applied to the patient's other claims. Claim history has Operations and Audit tabs and an Earlier work card.",
  lessons:["bra-myday","bra-entry","bra-routing","bra-audit-biller","bra-claim-actions","bra-audit-tl"]},
 {date:"2026-12-17",by:"Brahmastra docs",title:"Audit › Claims, Reports without Compare, one Inventory page (2.166.0 to 2.174.0)",
  summary:"To audit is gone: Audit › Claims lists every worked claim with a suggested sample (Target or Past error). Reports has People - Stack Rank, SLA and Third Eye; Compare is now Compare with inside Stack Rank. Inventory & allocation is one page: upload, then allocate; Undo is under Past uploads / undo a file. At Submission by mistake moved to Sent back to AR › By Submission. Ledger rows reach AR only after the posting supervisor's review.",
  lessons:["bra-roles","bra-stack","bra-mystack","bra-audit-tl","bra-upload","bra-allocate","bra-needs"]},
 {date:"2026-12-17",by:"Brahmastra docs",title:"AR backups, client card, desk targets and Sarthi (2.157.0 to 2.172.0)",
  summary:"An AR backup keeps team lead powers on a claim of their client too. Add client uses the same 12-step card; steps 1, 2, 4 and 6 carry a red Must tag. Payment posting and Submission have daily targets per person. The help bot is now Ask Sarthi. The Posting desk is now well documented (supervisor review, check-wise audit, Posting Stack); its assessment is still to come.",
  lessons:["bra-roles","bra-client-setup","bra-biller-role","bra-posting-soon","bra-submission-soon"]},
 {date:"2026-12-15",by:"Brahmastra docs",title:"Four more resubmission actions in SAAG (2.155.0)",
  summary:"Need to submit goes to Submission, like Need to Resubmit. Client to refile stays with you, bucket Client, like a paper claim. Sent to reprocess and Resubmission Completed by AR stay with you, bucket Payer, with a 15-day follow-up.",
  lessons:["bra-routing"]},
 {date:"2026-12-15",by:"Brahmastra docs",title:"Claims come back before the TFL or AFL ends (2.154.0)",
  summary:"Once a day, a worked claim whose TFL or AFL ends within 15 days gets today as its follow-up date, even a date the biller set. It is back in the pool now.",
  lessons:["bra-followup"]},
 {date:"2026-12-15",by:"Brahmastra docs",title:"New client needs only 4 things (2.153.0)",
  summary:"A new client needs only the name, the scope of work, a target (or TAT) per scope and RACI (who is responsible) per scope. Locations, EV folders and a second EV supervisor are optional.",
  lessons:["bra-client-setup"]},
 {date:"2026-12-15",by:"Brahmastra docs",title:"New top bar, Live and Reports (page 2.166.0, 2.152.0)",
  summary:"The top bar is Work, Claims, Audit, Live, Reports, Manage. RACI is under Manage. Live › Floor now shows TOF, idle and break.",
  lessons:["bra-roles","bra-live"]},
 {date:"2026-12-15",by:"Brahmastra docs",title:"One smart upload and no notes, no desk (2.151.0, 2.149.0)",
  summary:"One upload sorts each claim as Fresh or Worked. Every hour, a Submission hand-off with no AR notes, or a Posting hand-off with no AR notes or no EOB, goes back to AR.",
  lessons:["bra-upload","bra-routing"]},
 {date:"2026-12-14",by:"Brahmastra docs",title:"SAAG fix: only the action decides where a claim goes (2.143.0, 2.144.0)",
  summary:"Need to Resubmit goes to Submission. Need to Post and Posting Correction go to Payment posting. Need to Submit Paper Claim stays with the biller (bucket Client). Unable to Get Status takes only 3 actions.",
  lessons:["bra-routing","bra-entry"]}
];

const BRAHMASTRA_TRACKS=[];
const BRAHMASTRA_QUIZ=[];

(function(){
const V=" Brahmastra "+BRAHMASTRA_VERSION.server+" (page "+BRAHMASTRA_VERSION.page+"), 17 December 2026.";
const S=f=>"Brahmastra repo "+f+","+V;
const D=BRAHMASTRA_VERSION.date; /* lessons changed in this update */
const D0="2026-12-15"; /* lessons not changed since 15 December 2026 */

const TRACKS=[
/* ══════════════════════════════ AR users ══════════════════════════════ */
{id:"ar",name:"AR users",short:"AR user",who:"Billers and AR callers",cert:"Brahmastra: AR user",
 blurb:"For billers and AR callers. How to sign in, work your claims on My day, save an entry, send a claim to a desk, recheck, and see your quality and your Stack.",
 truth:"Brahmastra itself and its docs are the source of truth. If the screen and this page differ, follow the screen and send Feedback.",
 modules:[
{id:"bra-ar-a",short:"Brahmastra sign-in",title:"Getting in and what you can do",blurb:"Sign-in codes, passwords, sessions, and the screens a biller can and cannot open.",lessons:[
 {id:"bra-signin",title:"Signing in to Brahmastra",upd:D0,
  keywords:["brahmastra","brahmastra sign in","brahmastra login","brahmastra password","sign-in code","6 digit code","forgot password brahmastra","brahmastra session","session timeout","locked account brahmastra"],
  line:"Find your name on the sign-in screen. The first time, enter the 6-digit code sent to your official email (or a code from your team lead), then choose a password. A code works for 10 minutes. A session ends after 30 minutes without use, and 12 hours after sign-in in any case.",
  body:[
   "**Where accounts come from.** Every account comes from the Purview Shastra roster. There is no sign-up. If your name is not there, ask your team lead to check Shastra.",
   "**First time.** Find your name. A 6-digit code goes to your official email, or your team lead gives you one from Team › Sign-in code. Type it, then choose a password.",
   "**After that.** Sign in with your name and password, or with Email code, or with Email and password. Each password box has an eye button to show or hide what you typed.",
   "**Codes.** A code has 6 digits and works for 10 minutes. You can ask for one code every 45 seconds. Signing in uses up all your codes.",
   "**Wrong tries.** 5 wrong passwords lock the account for one hour. It clears by itself, or with Forgot it?, or the admin clears it. 5 wrong codes from one network in an hour block that network for that email for the hour.",
   "**Sessions.** A session ends after 30 minutes without use, and 12 hours after sign-in even if you keep working. It is kept for that browser tab only, so a new tab needs a new sign-in.",
   "**Change your password.** Use the menu. When you signed in with a code, you do not need the old password."
  ],
  compare:{title:"Sign-in limits",head:["What","Limit"],rows:[["Sign-in code","6 digits, works 10 minutes"],["New code","1 every 45 seconds; after 10 in an hour, 1 every 5 minutes"],["Wrong passwords","5 lock the account for 1 hour"],["Wrong codes","5 from one network in an hour block it for that email"],["No use","Session ends after 30 minutes"],["Longest session","12 hours after sign-in"]]},
  tips:["Never share your code or password. Brahmastra never tells anyone if an account exists.","Some older notes say a session lasts 24 hours. The current rule (2.135.0) is 30 minutes idle and 12 hours at most."],
  remember:"Name, then code (first time), then password. Code: 6 digits, 10 minutes. 5 wrong passwords = 1 hour lock. Idle 30 minutes or 12 hours = sign in again.",
  source:S("docs/rules/06-accounts-and-sign-in.md and 01-roles-and-roster.md")},
 {id:"bra-biller-role",title:"What a biller can and cannot do",upd:D,
  keywords:["brahmastra biller","ar caller","ar agent","biller screens","what can a biller do","brahmastra settings","bell","my clients","my allocations","brahmastra search","ctrl k","feedback tab","ask sarthi","sarthi","help bot","ask me anything"],
  line:"A biller works only their own allocated claims, on clients they are on. A biller cannot open RACI, the Escalation tracker, Change history, Live status, Needs attention, Allocate, Inventory upload or the Stack report.",
  body:[
   "**Who is a biller.** A Shastra 'Agent' on an AR project. Brahmastra calls this person the biller, the AR caller or the AR agent.",
   "**Your screens.** My day, My work (your history), My allocations (with Download CSV), Search (Ctrl+K) for claims on your list or claims you worked, My clients (client profiles, read only), Audit › My quality, the Feedback tab (up to 4 pictures or PDFs) and the help bot **Ask Sarthi** (it used to be called Ask me anything).",
   "**Ask Sarthi.** It answers plain questions, explains work words (What does X mean?), and has Where to click, Show me the way and Take me there guides that walk you to a screen.",
   "**Settings.** Theme (Light, Navy, Gold or Match my computer), text size, sign out other devices, your own roster profile, and the Monday digest off or on.",
   "**The bell.** Today's list, escalations your team lead answered, hand-offs sent back in the last 3 days, new-claims notices and urgent claims.",
   "**What you cannot do.** Edit another biller's entries. See another client's claims. Work a claim that is not yours (it is read only). Work claims of a client you no longer work, even if they are still on your list. Change a client profile. Share a client. Change your own production or QA target. Audit your own work.",
   "**When you get no claims.** Before your Shastra date of joining, and on a day you are marked Out today."
  ],
  compare:{title:"Biller: yes and no",head:["Can","Cannot"],rows:[["Work own claims on My day","Work another biller's claim"],["Edit own entries, any time","Edit another biller's entries"],["See My stack","Open the Stack report"],["See My clients (read only)","Change or share a client"],["Audit › My quality","Audit own work"]]},
  remember:"Your claims, your clients, your entries. Team lead screens (RACI, Live, Needs attention, Allocate, upload, Stack report) are not for billers.",
  source:S("docs/rules/01-roles-and-roster.md and 09-biller-day-claim-reports.md")}
]},
{id:"bra-ar-b",short:"Brahmastra My day",title:"My day and saving a work entry",blurb:"The order of your claims, the SAAG and the note, closing a claim and the follow-up date.",lessons:[
 {id:"bra-myday",title:"My day: your list for today",upd:D,
  keywords:["my day","work the next claim","row colours","row colors","green row","yellow row","white row","urgent claim","dow filter","one claim open","claim profile","suggested next steps","earlier work","before brahmastra","claim history","jump to latest","newest first","returned to biller","qa rework badge","operations tab","audit tab history"],
  line:"My day shows your claims in priority order, with urgent claims (red Urgent tag) on top. Press Work the next claim, or click a row. You can have only one claim open at a time.",
  body:[
   "**The list.** Your allocations plus what you worked today. Team tasks from your team lead show above the claims.",
   "**Row colours.** Green: closed by your entry. Yellow: worked today with another status. White: not worked yet.",
   "**Filters.** Claim number, patient, account, payer, provider, CPT, amount, SAAG status, bucket, state and DOW.",
   "**Work the next claim.** It opens the highest-priority claim, urgent claims first. Only one claim is open per biller at a time.",
   "**The claim profile.** An Earlier work (before Brahmastra) card first when the claim was worked before Brahmastra (old date worked, who, status, comment). Then file facts, service lines, 'why this order' (the priority reasons), the patient's other open claims, Suggested next steps from the Gurukul denial library, the Latest work table, the history, and any red Review feedback box.",
   "**Claim history (page 2.172.0).** Oldest at the top, but it opens at the newest. Use Jump to latest, or the Newest first switch. Each entry has a date and a time. Two tabs: **Operations** (work, notes, hand-offs, files, assignments) and **Audit** (QA audits, rework, rebuttals, verdicts).",
   "**Returned to you (2.158.0).** When a team lead returns a claim to you, it goes first on your list with a notice. Their note (why, and what you must do now) shows on top of the claim until you save an entry.",
   "**QA rework.** A claim with audit errors comes back first on your list with a **QA rework** badge and a Needs fixing list on top of the claim."
  ],
  compare:{title:"Row colours on My day",head:["Colour","Means"],rows:[["Green","Closed by the entry"],["Yellow","Worked today, other status"],["White","Not worked yet"]]},
  remember:"Urgent first, then priority. One claim open at a time. Green closed, yellow worked, white not worked. A returned claim is first, with the note on top until you save an entry.",
  source:S("docs/rules/09-biller-day-claim-reports.md")},
 {id:"bra-priority",title:"Why claims come in this order",upd:D0,
  keywords:["priority score","claim priority","brahmastra priority","why this order","rejected 100","denied 90","value tier","low tier","skip claim","timely filing 90 days","turning 90"],
  line:"Each claim gets a score when it is loaded and again when it is allocated. Status from the file, age since DOS, value and balance add points; escalation adds 10; each skip takes 5 away; a Low value claim has its total halved.",
  compare:[
   {title:"Status from the file",head:["Status","Points"],rows:[["Rejected","100"],["Denied","90"],["Partially paid","75"],["Awaiting secondary","65"],["Awaiting payer","50"],["Other or unknown","40"],["Patient responsibility","20"]]},
   {title:"Age since DOS",head:["Days","Points"],rows:[["75 to 90","45"],["91 to 120","35"],["121 to 360","30"],["361 and more","25"],["61 to 74","20"],["31 to 60","10"]]},
   {title:"Value and other points",head:["What","Points"],rows:[["High value (above the inventory average balance)","30"],["Medium ($100 up to the average)","15"],["Low (under $100)","0, and the total is halved"],["Balance","6 × log10(balance), up to 25"],["Follow-up due","15"],["Overdue by 15 days or more","25"],["Escalated","+10"],["Each skip","−5"]]}
  ],
  body:[
   "**Timely filing.** Brahmastra counts 90 days for timely filing. The appeal filing prompt starts at 360 days.",
   "**Turning 90 filter.** 'Turning 90 in 7 / 14 days' shows open claims 77 to 90 days old by DOS."
  ],
  remember:"Rejected 100, Denied 90. 75 to 90 days old scores most for age. Escalated +10, skip −5, Low value halves the total.",
  source:S("docs/rules/08-inventory-allocation-help.md and 10-limits-and-development.md")},
 {id:"bra-entry",title:"Saving a work entry: SAAG and the note",upd:D,
  keywords:["saag","saag status","sub-status","sub status","action","work entry","effective matrix","bucket","note format","dos clm denial source ref","pre call check","rca findings","closing entry","field limits","unable to get status","need to allow some time","note template","insert a template","suggested saag","saag suggestions","claim paid","with eob","without eob","remit line","service lines","no eob payer"],
  line:"Pick SAAG Status, then Sub-status, then Action (only valid combinations). The Effective Matrix sets the bucket. Then fill the note: DOS, CLM#, DENIAL, SOURCE, REF, PRE CALL CHECK and RCA/FINDINGS. A note under the SAAG tells you where the claim goes before you save.",
  flow:{steps:["Pick **SAAG Status**","Pick **Sub-status**","Pick **Action** (it decides where the claim goes)","Check the **bucket**: Payer, Client, Closed or Purview","Fill **DOS** (MM/DD/YYYY), **CLM#**, **DENIAL**, **SOURCE**, **REF**, **PRE CALL CHECK**, **RCA/FINDINGS**","**Save**"],to:"A follow-up date, a closed claim, or a desk"},
  body:[
   "**The bucket.** The Effective Matrix sets the bucket (Payer, Client, Closed or Purview). You may change it, except on workflow actions, where it is locked. Paper claims are locked to bucket Client.",
   "**REF.** If the source is a call, the call reference is a must.",
   "**Closing entry.** An entry closes the claim when the bucket is Closed, or the Effective status is Processing-Closed or Payment-Cash In Bank.",
   "**Unable to Get Status.** It takes only 3 actions: Need Client Assistance, Need Portal Access (Pending-Client Assistance), or Need Supervisor Assistance (Pending-Purview internal review).",
   "**Labels to know (2.143/2.144).** Need to allow some time is an action under the Claim In Process sub-statuses. Correction, Resubmission & Reprocessing is a sub-status, not an action.",
   "**Leaving without saving.** The claim goes back exactly as it was.",
   "**Note templates.** Team leads and up write them under Manage › Note templates. To use one, click **Insert a template** above the RCA/Findings box. It adds the template's text to RCA/Findings. It does not pick the SAAG.",
   "**Suggested SAAG.** On Work this claim, above the SAAG boxes, you see the 3 SAAG combinations your team used most for that payer in the last 90 days (for a new payer, for the client). One click fills status, sub-status, action and bucket.",
   "**Claim Paid: With EOB or Without EOB (2.163.0).** Every Claim Paid entry must say one of the two, or it is not saved. **With EOB**: the EOB is attached (a file added since the last entry). **Without EOB**: the payer gives no EOB. Pick the reason from the list and type one row per service line: DOS, CPT, billed, allowed, co-pay, deductible, co-insurance, paid, adjustment. When anything was paid, add the Check or EFT number and its date (not in the future), and Single or Bulk (Bulk needs the bulk amount).",
   "**Sums are checked.** Paid + patient responsibility is never more than allowed. Allowed is never more than billed. The note gets a REMIT line. Without EOB is not offered when the sub-status says the EOB is there.",
   "**Same patient.** You can apply an entry to the same patient's other open claims. An EOB attached to the first claim is attached to each. A Without EOB remittance is for one claim only: it is never applied to the patient's other claims.",
   "**Editing.** You can edit your own entries at any time. Each edit shows in the claim history. Editing the latest entry into a desk action sends the claim to that desk."
  ],
  compare:{title:"Field limits (longer text is refused, never cut)",head:["Field","Most characters"],rows:[["Claim note","4,000"],["DENIAL","200"],["REF","80"],["CLM#","80"],["SOURCE (typed)","40"],["PRE CALL CHECK, own words","300"]]},
  tips:["Do not mix up the two. Insert a template adds text a team lead wrote. A suggested SAAG fills the 4 SAAG boxes in one click."],
  remember:"Status › Sub-status › Action. Call = REF needed. Claim Paid = With EOB or Without EOB (typed lines). Closed bucket, Processing-Closed or Payment-Cash In Bank closes the claim. Too long is refused, not cut.",
  source:S("docs/rules/09-biller-day-claim-reports.md and 04-desks-posting-submission-rejections.md")},
 {id:"bra-followup",title:"The follow-up date",upd:D0,
  keywords:["follow up date","follow-up date","date worked plus 15","dow","dow+15","payer given date","next working day","shastra holiday","night shift","follow up rules","tfl","afl","timely filing","deadline","follow up moved"],
  line:"The follow-up date is the date worked + 15 days, for every client and every status, moved to the next working day if it lands on a weekend or a Shastra holiday. Only a date the payer gave may replace it. Brahmastra itself moves the follow-up to today when the TFL or AFL ends within 15 days.",
  body:[
   "**Automatic.** When you save an entry that does not close the claim and does not send it to a desk, Brahmastra sets the follow-up date. The claim comes back to the pool on that date.",
   "**Payer date.** If the payer gave a date, you may use it instead. You cannot pick any other date.",
   "**Past or too far.** A date in the past is replaced. A date more than a year ahead is refused.",
   "**Deadline coming (2.154.0).** TFL is the time limit to file the claim. AFL is the time limit to file an appeal. Once a day, a worked claim whose TFL or AFL ends within 15 days, and whose follow-up date is later, gets today as its follow-up date. This also replaces a date you or the payer set. The claim is back in the pool now, near the top. A line on the claim's timeline says why.",
   "**Left alone.** A deadline already past, a deadline more than 15 days away, a claim with an open hand-off, or an insurance with no saved TFL or AFL.",
   "**Night shift.** An entry after midnight (up to 1.5 hours after your shift ends, never before 05:00 IST) counts for the day the shift began.",
   "**India time.** Brahmastra uses India time (IST) everywhere. Money and dates show in US format."
  ],
  tips:["Older docs list 14 days for client assistance, 7 for Purview review and 30 for payer statuses. The current rule is date worked + 15 for every status."],
  remember:"Date worked + 15, next working day. Only the payer's own date can replace it. Past = replaced. Over a year = refused. TFL or AFL ends within 15 days = follow-up moved to today.",
  source:S("docs/rules/05-tasks-escalations-digest-wfm.md and 09-biller-day-claim-reports.md")}
]},
{id:"bra-ar-c",short:"Brahmastra hand-offs",title:"Desks, rechecks and posted claims",blurb:"Where a claim goes on save, the hourly no-notes rule, rechecks after resubmission and the ledger review card.",lessons:[
 {id:"bra-routing",title:"Where the claim goes when you save",upd:D,
  keywords:["need to resubmit","need to post","posting correction","need to submit paper claim","paper claim","need to submit","client to refile","sent to reprocess","resubmission completed by ar","submission desk","rejections desk","payment posting desk","hand off","handoff","eob must","with eob","without eob","no notes no desk","sent back to ar","bucket locked"],
  line:"Only the SAAG action decides where the claim goes. Need to submit (or the older Need to Resubmit) goes to Submission (Rejections first for a rejected claim). Need to Post or Posting Correction goes to Payment posting, with the EOB attached, or with the service lines typed as Without EOB. Need to Submit Paper Claim and Client to refile stay with you, bucket Client. Every other action stays with AR.",
  compare:{title:"Action and where it goes",head:["Action","Goes to","Status and bucket"],rows:[["Need to submit / Need to Resubmit","Submission desk (Rejections person first for a rejected claim, when the client has one)","Pending-Submission, bucket Purview"],["Need to Post / Posting Correction","Payment posting desk; EOB attached, or Without EOB lines typed","AR Closed-Pending Posting, bucket Closed"],["Need to Submit Paper Claim / Client to refile","No desk: the client sends or refiles the claim; stays with you","Pending-Client Assistance, bucket Client"],["Sent to reprocess / Resubmission Completed by AR","Stays with you, 15-day follow-up","Pending-Collectible Insurance, bucket Payer"],["Any other action","Stays with AR","Follow-up date set"]]},
  body:[
   "**Off your list.** A claim sent to a desk goes to the client's desk person (else backup 1, else backup 2). It shows In process for AR and leaves your list.",
   "**No notes, no desk.** Every hour, a Submission hand-off whose claim has no AR notes goes back to AR. A Posting hand-off with no AR notes, or with no EOB, goes back too. A Without EOB claim stays at Posting with no EOB file, because its typed lines are the remittance. AR notes means findings of 8 characters or more. The reason says what is missing.",
   "**Without EOB lines go to the ledger (2.164.0).** Each typed service line is written into the client's Posting ledger of the month, with a comment naming the biller who typed it. The Posting desk gets the amounts filled in from your entry.",
   "**Misrouted claims.** A claim sent to Submission by mistake comes back at once into the team lead's Needs attention › Sent back to AR › By Submission.",
   "**Bucket locked.** On workflow actions the bucket is locked. Paper claims are locked to bucket Client."
  ],
  tips:["Since 2.155.0 (15 December 2026) there are 4 more actions. Need to submit works like Need to Resubmit. Client to refile works like a paper claim.","For Need to Post, attach the EOB (With EOB) or type every service line (Without EOB), and write what to post. For Need to submit, write what to resubmit and why.","Some older docs send paper claims to Submission. Since 2.143.0 paper claims belong to the client: no desk, bucket Client."],
  remember:"Need to submit or Resubmit = Submission (Rejections first if rejected). Post = Posting + EOB, or Without EOB typed lines. Paper or Client to refile = stays with you, bucket Client. No notes (8+ characters) = back to AR within the hour.",
  source:S("docs/rules/04-desks-posting-submission-rejections.md, 08 and 09")},
 {id:"bra-recheck",title:"Rechecks, the ledger review card and closed claims",upd:D0,
  keywords:["recheck","resubmitted recheck","accepted final check done","rejected again","ledger review card","close claim all cpts paid","not all paid keep open","posted pending ar review","posting closed","notes locked","submission completed"],
  line:"After Submission completes, the claim comes back to you with a 15-day follow-up. Under 'Resubmitted · recheck' on My day you mark it Accepted or Rejected again, once the client's recheck time has passed.",
  body:[
   "**Submission Completed.** The claim comes back to you with a 15-day follow-up (Pending-Collectible Insurance, bucket Payer). The recheck opens after the client's recheck time: 48 working hours unless the client needs it sooner, never more than 48.",
   "**Recheck choices.** Accepted · final check done, or Rejected. Rejected goes to the Rejections person, else Submission.",
   "**Ledger review card.** A Posting ledger row 'Posted - closed' never closes your claim by itself. The claim shows 'Posted · pending AR review to close'. Check every CPT, then choose 'Close claim: all CPTs paid', or 'Not all paid: keep open' with a reason from the list and a follow-up date of today or later.",
   "**Posting closed it.** When the Posting desk marks Completed, the claim closes as Payment posted. Notes are then locked for everyone, and the claim is read only."
  ],
  remember:"Recheck after the client's recheck time (48 working hours at most): Accepted or Rejected again. Ledger 'Posted - closed' = you check the CPTs and close. Posting desk Completed = closed, notes locked.",
  source:S("docs/rules/04-desks-posting-submission-rejections.md and 09")}
]},
{id:"bra-ar-d",short:"Brahmastra quality",title:"Tasks, quality and My stack",blurb:"Team tasks, Audit › My quality, rebuttals and rework, and how your monthly Stack is worked out.",lessons:[
 {id:"bra-tasks-biller",title:"Team tasks from your team lead",upd:D0,
  keywords:["team tasks","my tasks","tasks from your team lead","task status","in progress","completed","need help from team lead","task comment","task files"],
  line:"Tasks from your team lead show on My day and in My tasks. Update the count done and the status: In progress, Completed, or Need help from team lead. Add a comment and files if needed.",
  body:[
   "**Comments.** Need help from team lead needs a comment. Completed with some count left also needs a comment.",
   "**Files.** Up to 6 files, 8 MB each.",
   "**Closing.** The task closes by itself when everyone on it completes.",
   "**Past the TAT.** It goes on the bell of everyone on the task and the team lead.",
   "**It counts.** Task items done count toward your attainment and your Stack productivity."
  ],
  remember:"Update count and status. Need help = comment. Completed with some left = comment. Task items count toward productivity.",
  source:S("docs/rules/05-tasks-escalations-digest-wfm.md")},
 {id:"bra-audit-biller",title:"Audit › My quality: scores, rebuttals and rework",upd:D,
  keywords:["my quality","qa score","audit","rebut","rebuttal","48 working hours","accept audit","accept and do the rework","rework","needs fixing","qa rework","supervisor return","fatal error","qa pass mark 98","qa target","outlier"],
  line:"Audit › My quality shows your QA score, audits, errors and QA notes. On an audit with an error you press Rebut (within 48 working hours) or Accept and do the rework. A rebuttal goes straight to the auditor. Every audit with an error needs rework.",
  body:[
   "**The score.** 20 errors: 11 fatal, 8 major and 1 non-fatal. Any fatal error makes the score 0%. Otherwise the score is 100% minus the weights of the errors found.",
   "**Pass mark.** 98%. Green at 98% or more, amber from 95%, red under 95%.",
   "**Two buttons (2.161.0).** Rebut (within 48 working hours: pick the errors and say why), or Accept and do the rework.",
   "**Rebuttal.** It goes straight to the auditor who made the audit (for a team lead's Error return, that team lead). There is no team lead re-audit step. A QA person on the client can also give the verdict. Agree takes the errors off and the score is revised at once. Disagree keeps the errors and the score, and you do the rework. A rebuttal still waiting is not counted as rework to do.",
   "**Rework.** Every audit with an error needs rework. The claim goes back first on your list (a completed or closed claim opens again, but never one Posting closed), with a **QA rework** badge on My day and a **Needs fixing** list on top of the claim. It is done when you save an entry after the audit.",
   "**Error return.** When a team lead returns a claim to you with Error, it is saved as a QA audit (category Supervisor return). Your QA score goes down and the claim comes back for rework. A No error return does not change your score.",
   "**How often you are audited.** It depends on your stage, for example PIP 100%, Production experienced 5 to 10%. Outlier is set by itself after 2 weeks in a row under 95%."
  ],
  remember:"Fatal = 0%. Pass 98%. Rebut within 48 working hours, straight to the auditor (no team lead re-audit), or Accept and do the rework. Rework = first on your list with a Needs fixing list, done when you save an entry.",
  source:S("docs/rules/07 (settings, cloud folders and QA) and 09-biller-day-claim-reports.md")},
 {id:"bra-mystack",title:"My stack: your monthly score",upd:D,
  keywords:["my stack","stack","stack rank","productivity points","quality points","attendance points","time on system","locked month","stack bands","pkt","team player"],
  line:"My stack on My day shows your last locked month (Stack, total and %), a trend of earlier locked months, and how it was worked out. The associate Stack is out of 40.",
  compare:[
   {title:"Associate Stack (out of 40)",head:["Part","Most points","How"],rows:[["Productivity","10","110.51% or more = 10; 99.51% = 8; 95.51% = 6; 90.51% = 4; 84.51% = 2"],["Quality","10","99% or more = 10; 94.51% = 8; 92.51% = 6; 89.51% = 4; 84.51% = 2"],["Attendance","10","LWP 0.5 day or more = 0; else AL+LWP 6 = 2, 5 = 4, 4 = 6, 3 = 8, under 3 = 10"],["Others","5","Late login, Breaks over, Team player, PKT"],["Time on system","5","7 h 59 min or more = 5; 7 h 30 min = 3"]]},
   {title:"Stack bands",head:["Stack %","Band"],rows:[["92% or more","5"],["85%","4"],["72%","3"],["70%","2"],["65%","1"],["Under 65%","0"]]}
  ],
  body:[
   "**Locked months only.** You see a month once your manager locks it (from 05:00 IST on the 1st, after the month is over).",
   "**Breaks over.** Break plus idle over 60 minutes in a day counts as breaks over (2.148.0).",
   "**Cut, not rounded.** Percentages are cut at 2 decimals, never rounded up.",
   "**Your week.** My day keeps your own week. The Compare tab of Reports is gone (2.166.0); team leads now compare inside People - Stack Rank."
  ],
  remember:"Stack /40: Productivity 10, Quality 10, Attendance 10, Others 5, Time on system 5. Only locked months show.",
  source:S("docs/rules/02-dashboard-and-sla.md")}
]}
]},
/* ══════════════════════ AR supervisors and account leaders ══════════════════════ */
{id:"sup",name:"AR supervisors and account leaders",short:"AR supervisor",who:"Team leads, SMEs, AR backups, managers and VPs",cert:"Brahmastra: AR supervisor and account leader",
 blurb:"For SMEs, team leads, AR backups, managers and VPs. Roles and limits, client setup and RACI, inventory upload and allocation, Live and Needs attention, tasks and escalations, and the Stack and SLA reports.",
 truth:"Brahmastra itself and its docs are the source of truth. If the screen and this page differ, follow the screen and send Feedback.",
 modules:[
{id:"bra-sup-a",short:"Brahmastra roles",title:"Roles, the top bar and your team",blurb:"Who is a team lead, what SMEs, AR backups, managers, VPs and admins can do, and the team list.",lessons:[
 {id:"bra-roles",title:"Supervisor roles and their limits",upd:D,
  keywords:["team lead","sme","sr team lead","ar backup","team lead view","assistant manager","manager","vice president","vp","admin","no access","who can unlock","audit trail","top bar","work claims audit live reports manage","backup has lead access","desk backup 2","reports sub tabs"],
  line:"Shastra SMEs, Team Leads and Sr Team Leads are team leads for their own projects (SMEs with limits). Managers see their projects and those of everyone below them. The VP sees every project. The admin can do everything a team lead can, plus roster, audit trail and admin-only fixes.",
  compare:{title:"Who can do what",head:["Role","Can","Cannot"],rows:[["SME","Team lead screens for own projects; read RACI; log and update escalations; give team tasks; audit where SMEs audit","Share clients; edit RACI; give the 24-hour escalation reason; use the Stack report or upload Extra production"],["Team lead","Clients, RACI rows, upload, allocate, Needs attention, tasks, escalations, team list, coaching, reports, audit","Make team leads; add or delete people; type Stack for another team lead's people; lock or unlock Stack; change own targets; audit own work"],["AR backup (biller)","Team lead view and powers on clients where they are AR person or backup, also on a claim of that client (open and work another biller's claim, edit entries); keeps My day","Team lead powers on another client's claim; keeps the view after being taken off"],["Manager (AM, Manager, Sr Manager)","All team lead work across their span; lock the Stack month; Monday digest of their span","Unlock a Stack month; open the Audit trail"],["VP (and AVP)","Every client; Audit trail; send this week's digest now","Be removed from RACI Informed; unlock Stack months"],["Admin","Roster, Audit trail, server errors, make team leads, start a client fresh, unlock Stack months, SAAG file labels","(Nobody else opens Drishti as Admin)"]]},
  body:[
   "**Top bar (page 2.166.0).** Work ▾ · Claims · Audit · Live · Reports · Manage ▾. RACI is under Manage. Live has Floor now and Inventory (with the inventory compare). Reports has three sub tabs: People - Stack Rank, SLA and Third Eye (the quality report). The Compare tab is gone (2.166.0): it is now Compare with inside People - Stack Rank.",
   "**AR backup.** A biller set on a client as AR person, AR backup or AR backup 2 sees 'Biller · AR backup (team lead view)'. They get team lead powers only for those clients, still get claims as a biller, and lose the view on their next click once taken off. Since 2.157.0 a backup has the same access as the lead on a claim of that client too: open and work another biller's claim, see its history, edit entries, answer Needs attention and the ledger review. On another client's claim they are still only a biller.",
   "**No access.** CEO, Director, HR, IT, Administration, QA, MIS and Tech Support departments, and anyone only on PCC, Credentialing or Reporting, cannot sign in.",
   "**Desk people.** Posting, Submission and Rejections people see only their desk. On a client's desk, the person, backup 1 and backup 2 all see the whole queue and its count, and may assign, close and open its claims. EV-only people see only Eligibility Verification, Settings and Feedback.",
   "**Posting stack.** The admin's Stack Rank page has an AR / Payment posting switch. AR people cannot open the Payment posting stack."
  ],
  remember:"SME = team lead with limits (no sharing, no RACI edits, no 24-hour reason, no Stack). AR backup = lead powers on that client's claims only. Reports = Stack Rank, SLA, Third Eye. Only admin makes team leads and unlocks Stack. Audit trail = admins and VP.",
  source:S("docs/rules/01-roles-and-roster.md and 02-dashboard-and-sla.md")},
 {id:"bra-team",title:"Your team list, targets and coaching",upd:D0,
  keywords:["team list","give sign-in code","reset password","sync from purview shastra","claims to assign a day","production target","qa target","coaching card","one to one notes","take biller off client","correct team member details"],
  line:"On Team you give a sign-in code, reset a password, Sync from Purview Shastra (at most once every 2 minutes) and set Claims to assign a day per person. You can change one biller's production target (1 to 999) or QA target (50 to 100) with a reason, never your own.",
  body:[
   "**Roster.** Shastra is the source. You can correct a team member's details only until the next roster load. Only the admin adds or deletes people.",
   "**Other teams.** You cannot give sign-in codes, resets or tasks to people who are only on a client shared with you ('on another team').",
   "**Take a biller off a client.** Use × on the client card. Only a team lead can do it.",
   "**Coaching.** The coaching card and 1:1 notes are never shown to billers. You can also write Team status notes (up to 500 characters).",
   "**Audit stage.** You can set a biller's audit stage (PIP, OJT, Observation) with a reason."
  ],
  remember:"Sync at most every 2 minutes. Production target 1 to 999, QA target 50 to 100, with a reason, never your own.",
  source:S("docs/rules/01, 06 and 07")}
]},
{id:"bra-sup-b",short:"Brahmastra clients",title:"Clients, RACI and sharing",blurb:"What a new client needs, the 12 profile steps, desk TAT and recheck time, RACI and sharing.",lessons:[
 {id:"bra-client-setup",title:"Adding a client and its profile",upd:D,
  keywords:["add client","new client","client profile","edit profile","12 steps","scope of work","target per scope","tat per scope","recheck time","posting tat","submission tat","locations optional","ev folders optional","start a client fresh","must tag","create client","posting daily target","submission daily target","set target"],
  line:"Since 2.153.0 a new client needs only 4 things: the name, the scope of work, a target (or TAT) per scope, and RACI (who is responsible) per scope. Locations, EV folders and a second EV supervisor are optional.",
  body:[
   "**Who becomes accountable.** The team lead who adds a client becomes its AR accountable person by default.",
   "**Edit profile, 12 steps.** Details, Scope, Locations, Target and TAT, cloud folders, Accountable team leads, Quality & Audit, Who works each desk & RACI, AR billers & sharing, Emails, EV folders, Ledgers & QA tracker.",
   "**Add client is the same card (page 2.178.0).** It shows steps 1 to 12 from the start. Steps 1, 2, 4 and 6 (Details, Scope, Target and TAT, Accountable team leads) carry a red **Must** tag. Each step shows a tick (done) or ! (still needed). Quality & Audit and AR billers can be filled before Create client. Steps 8, 10, 11 and 12 need the client to exist. After Create client the card stays open as Edit profile.",
   "**Folders made at once.** Every new client gets its QA folders (QA AR and QA EV), this month's Production files and the AR QA tracker.",
   "**Desk daily targets (2.172.0).** A client with Payment posting or Submission in scope has a daily target per person: $ posted a day for Posting, claims a day for Submission. It is not needed to save the client; Set target shows while it is missing. The desk's supervisor on the client, a team lead of the client, or the admin sets it.",
   "**Desk times.** Posting and Submission TAT are in working hours (24 to start). The Submission recheck time is 1 to 48 working hours; a number above 48 is saved as 48.",
   "**Responsible people.** Set them per scope (AR follow-up, Payment posting, Submission, Rejections, EV), each with up to 2 backups. Backup 2 needs backup 1. Being made responsible gives access at once, a bell line for two weeks and an email.",
   "**Admin only.** Start a client fresh (type the name to confirm; it cannot be undone)."
  ],
  tips:["Older docs say a new client needs everything, or at least one location. The 2.153.0 rule (15 December 2026) needs only name, scope, target or TAT, and RACI."],
  remember:"New client = name + scope + target/TAT per scope + RACI per scope (Must steps 1, 2, 4, 6). Recheck time 1 to 48 (over 48 saved as 48). Backup 2 needs backup 1.",
  source:S("docs/rules/03-client-profile-search-digest-raci.md and 11-eligibility-verification.md")},
 {id:"bra-raci",title:"RACI and sharing a client",upd:D0,
  keywords:["raci","responsible accountable consulted informed","raci informed","vp fixed first","back to shastra","share client","view only","can edit","take back share","change history"],
  line:"RACI has one line per desk. A is the desk team lead plus up to 2 backups. R is the people of that desk who report to A (from Shastra; you can edit it or go Back to Shastra). C is the manager. I is the VP (fixed first) plus at most one more.",
  body:[
   "**Missed tasks on RACI rows.** AR: claims allocated before today and not yet worked. Posting and Submission: hand-offs past TAT.",
   "**Sharing.** Share a client with one person as View only or Can edit. SMEs cannot share. A view-only share cannot be passed on and never puts claims on anyone's list.",
   "**Taking it back.** Taking back or downgrading a share returns that person's claims of the client to the pool.",
   "**Change history.** It shows to supervisors on the client, not to billers."
  ],
  remember:"A = desk lead + 2 backups. Informed: VP fixed first, max 2. View only never gets claims. Taking a share back returns the claims to the pool.",
  source:S("docs/rules/03-client-profile-search-digest-raci.md")}
]},
{id:"bra-sup-c",short:"Brahmastra allocation",title:"Inventory upload and allocation",blurb:"One smart upload, Assign To Emp ID, the daily limit, the 5 PM run, urgent claims and what you may close or reopen.",lessons:[
 {id:"bra-upload",title:"Uploading inventory: one smart upload",upd:D,
  keywords:["upload inventory","inventory upload","inventory and allocation","upload fresh inventory here","upload worked claims here","upload everything here","past uploads","undo a file","patient details missing","smart upload","fresh claim","worked claim","un touch","assign to emp id","undo upload","credit balance","zero balance","chunks of 250","inventory snapshot","from the file tl takes care"],
  line:"Inventory & allocation is one page (2.174.0): 1 Upload your claims, 2 Allocate. Pick the client, then Upload fresh inventory here, Upload worked claims here, or Upload everything here. Each claim is still sorted Fresh or Worked by itself. Fresh claims go to the pool. Worked claims get a follow-up date.",
  body:[
   "**Step 1, Upload your claims.** Three boxes: fresh inventory, worked claims, or everything in one file (two sheets, or one mixed sheet). Files come from the pinned inventory folder in the cloud, or from the computer (.xlsx, .xls, .csv). A Patient details missing box opens the patient details report.",
   "**Step 2, Allocate.** On the same page: Ready today, Waiting for follow-up, and the next return day.",
   "**Worked claim follow-up.** Date worked + 15 days, or the file's own follow-up date.",
   "**Fresh.** No Date worked, no follow-up, an empty or '-' comment, or an 'Un touch' status. Every other claim is Worked.",
   "**Rows that close or are left out.** Status paid or closed, or zero balance, closes the claim. Credit balances and unbilled rows are excluded.",
   "**Claim identity.** The claim number, else patient + DOS + payer + provider. A missing number gets a BR-... number.",
   "**Assign To / Assign To Emp ID.** The claim goes to that biller if they are on the team, not Out today, joined, and have room. Otherwise it waits for them and is not in the pool for anyone else. A worked claim keeps the name until its follow-up date.",
   "**File labels.** The client's status words map to SAAG. Write-off approval, bill-patient approval and portal access go to Needs attention › From the file: TL takes care.",
   "**Other rules.** Loads in chunks of 250 claims. Dates read month first unless the column shows day first. A switched-off client or location takes no rows. Undo works once: it removes untouched claims and restores overwritten details. Past uploads and Undo open from the link Past uploads / undo a file in step 1."
  ],
  remember:"Fresh = no date worked, no follow-up, empty or '-' comment, or Un touch. Paid or zero balance closes. Credit balance excluded. Named claims wait for their biller. Undo once, from Past uploads / undo a file.",
  source:S("docs/rules/08-inventory-allocation-help.md")},
 {id:"bra-allocate",title:"Allocating claims and the daily limit",upd:D,
  keywords:["allocate","allocation","daily limit","target plus 10","target + 10","smart batching","payer batching","patient batching","round robin","balance the dollars","5 pm allocation","auto allocation","urgent allocation","pool","claims to assign a day"],
  line:"Allocate is part 2 of the Inventory & allocation page: pick the client (location optional), filter the pool, choose a strategy, preview, assign. Each biller can get at most their daily target + 10 a day; target 25 gives 35. The server checks it claim by claim.",
  body:[
   "**The pool.** Unassigned claims plus worked claims whose follow-up date has come (India date). It reads up to 20,000 open claims, highest priority first.",
   "**Strategies.** Smart batching, Payer batching, Patient batching, Straight priority round robin, Balance the dollars. One patient's or payer's claims are kept together inside a share.",
   "**The target.** The client AR target, else the person's Claims per day. Your 'Claims to assign a day' for that person wins.",
   "**Who is skipped.** People marked Out today, not yet joined, leavers, team leads, desk people and admins. Switched-off clients are skipped.",
   "**5 PM run.** Monday to Friday at 17:00, 17:10 and 17:20 IST, never on a Shastra holiday. It only tops up, uses the smart strategy and does not touch urgent claims.",
   "**Urgent.** Find claims by search, file or pasted claim numbers, type each biller's number or Split evenly. Urgent claims sit on top, are not counted in target + 10, and keep the Urgent tag when moved.",
   "**Never early.** A worked claim is never given before its follow-up date. After Submission completes, a claim comes back to the pool 15 days later."
  ],
  remember:"Limit = target + 10 (25 gives 35). Urgent not counted. 5 PM run Mon to Fri, 17:00/17:10/17:20 IST, top-up only. Never before the follow-up date.",
  source:S("docs/rules/08-inventory-allocation-help.md and 05")},
 {id:"bra-claim-actions",title:"Reassign, close, exclude and reopen",upd:D,
  keywords:["reassign","return to pool","close claim","exclude claim","reopen claim","posting closed claim","desk has claim","give for review","return to biller","team lead actions","error return","no error return","bulk return to biller","supervisor return"],
  line:"A team lead can reassign, return unworked claims to the pool, close, exclude or reopen a claim, but not while a desk still has it, and never a claim Posting closed. Return to biller works any time except on a Posting-closed claim; a claim at a desk waits there and comes to the biller when the desk finishes.",
  body:[
   "**Return to biller (2.158.0).** A team lead or account manager (and up) opens the claim profile, Team lead actions › Return to biller, any number of times. Two notes are needed: why, and what the biller must do now. The claim goes first on the biller's list (reopened if closed, completed or excluded) with a notice. The note shows on top of the claim until the biller saves an entry. Billers and desk people cannot do it.",
   "**Error or No error (2.161.0).** **Error**: pick the errors from the QA error list, each with a note. It is saved as a QA audit (category Supervisor return), the biller's QA score goes down, and the claim goes back for rework with a Needs fixing list. **No error**: a new update came (a new EOB, a client answer); the claim goes back with the note and no score change.",
   "**In bulk.** On Claims, tick many claims and press Return to biller. Each goes to the biller who last worked it. Claims that cannot be returned are listed with the reason.",
   "**At a desk.** A claim still with Posting, Submission or Rejections stays there and comes to the biller when the desk finishes.",
   "**Posting closed.** Nobody reopens, excludes, re-closes or returns it. It reopens only by a later inventory file that lists it as open, or when the posting supervisor sends its ledger row to AR (2.171.0): then it reopens for the AR team lead as 'Reopened by the Payment Posting supervisor', and older entries stay locked.",
   "**Reassign counts as reviewed.** A sent-back claim given out with Reassign or Urgent counts as reviewed.",
   "**Biller edits.** A biller's edit never undoes a team lead's Close or Exclude."
  ],
  remember:"Reassign, close, exclude, reopen: not while a desk has it. Never a Posting-closed claim. Return to biller: two notes, Error (score down, rework) or No error (no score change); at a desk it waits for the desk.",
  source:S("docs/rules/04, 08 and 09-biller-day-claim-reports.md")}
]},
{id:"bra-sup-d",short:"Brahmastra floor",title:"Live, Needs attention, tasks and escalations",blurb:"Floor now, absence and Reallocate equally, the Needs attention lists, team tasks and the Escalation tracker.",lessons:[
 {id:"bra-live",title:"Live › Floor now and absence",upd:D0,
  keywords:["live","floor now","idle","tof","break","not logged in","out today","half day","rebalance","reallocate equally","amber","late login"],
  line:"Live › Floor now refreshes every 30 seconds and shows who is working or idle, Shastra status, TOF, idle and break. Idle means 30 minutes without an entry in the shift.",
  body:[
   "**Amber.** A break over 60 minutes, or idle of 30 minutes or more.",
   "**Shastra attendance.** Read every 2 minutes. The day rolls at 05:00 IST. Late means 10 minutes past shift start.",
   "**Not logged in.** An hour after the shift began with no punch, a pop-up offers: Reallocate equally, Mark out only, Remind me in 30 min, or They told me · dismiss.",
   "**Out today.** Mark it with a reason. Half day counts 4 hours. Rebalance shares their claims.",
   "**Reallocate equally.** Untouched claims are split equally (extra to the lightest desk), highest priority first, among team members logged in to Shastra and not marked out."
  ],
  remember:"Refresh 30 s. Idle = 30 minutes with no entry. Not logged in alert after 1 hour. Half day = 4 hours.",
  source:S("docs/rules/02-dashboard-and-sla.md")},
 {id:"bra-needs",title:"Needs attention and claims sent back to AR",upd:D,
  keywords:["needs attention","sent back","sent back by posting","sent back by submission","review four notes","give for review","client requests","chase the client","named biller can't take it","tfl under 10 days","3+ follow-ups","from ledger","sent back to ar","by payment posting","by submission","supervisor review","at submission by mistake","can't close yet","past tat","18:30 email"],
  line:"Needs attention lists what you must act on: escalations, client requests, claims Sent back to AR (By Payment posting, By Submission, From ledger), From the file, Named biller can't take it, Team tasks and more. Review a claim with four notes, then send it to a biller or back to the department.",
  body:[
   "**Review.** Four notes go to the timeline: why it came, what was reviewed, findings, next action. Send it to the sending biller, another biller (first on their list), or back to the department. Or use Give for review in bulk.",
   "**Sent back.** Turns red after 48 working hours. It leaves the list once a biller saves an entry. The count shows only claims still to review. A claim returned to AR 3 times escalates to the AR team lead.",
   "**Client requests.** Send to the client and mark Sent (email, portal, call or fax). Unsent requests turn red after 48 working hours. No answer 3 working days after sending brings the claim back as 'Chase the client'.",
   "**Named biller can't take it.** TFL (DOS + payer TFL days) under 10 days. A pop-up repeats every hour; a bell at 18:00 IST. Use Give or Give all as suggested.",
   "**From ledger (2.164.0).** A Posting ledger row the poster sends to AR (such as Need AR assistance or Posted - balance left) waits in the posting supervisor's Supervisor review. Only when the supervisor picks Send to AR does it reach you, in Sent back to AR › By Payment posting and From ledger, or on top of the biller's list. (Submission ledger rows sent to AR come in By Submission, with no supervisor review.) Red when waiting over 2 days.",
   "**Sent to Submission by mistake (2.171.0).** The old At Submission by mistake list is gone. Those claims move at once into Sent back to AR › By Submission.",
   "**Past TAT.** Can't close yet takes a reason and an expected date up to 30 days. The AR past-TAT email goes at 18:30 IST, Monday to Friday (desks get theirs at 08:30 IST)."
  ],
  remember:"Review = 4 notes. Sent back red after 48 working hours. 3 returns = escalated. TFL under 10 days = Named biller can't take it. Can't close yet up to 30 days.",
  source:S("docs/rules/03, 04, 05 and 08")},
 {id:"bra-tasks-tl",title:"Giving team tasks",upd:D0,
  keywords:["add task","team task","task tat","24 or 72 working hours","task files","task reminder","10:00 ist","remind","close the task","task name 160"],
  line:"Needs attention › Team tasks › + Add task: client (or none), received from (Client, Manager or Internal), scope, task, description, TAT, the count split among people, and files.",
  body:[
   "**TAT.** 24 or 72 working hours, custom hours, or a date (end of day).",
   "**Files.** Up to 6 files, 8 MB each. Task name up to 160 characters.",
   "**Reminders.** The daily task reminder goes at 10:00 IST, Monday to Friday, to supervisors (not EV supervisors), retried until 13:00. Past TAT goes on the bell of everyone on the task and the team lead, and into the 18:30 email.",
   "**Your buttons.** Remind, Can't close yet, Edit or reassign, Close the task. The task closes by itself when everyone completes."
  ],
  remember:"TAT 24 or 72 working hours, custom, or a date. 6 files of 8 MB. Reminder 10:00 IST Mon to Fri.",
  source:S("docs/rules/05-tasks-escalations-digest-wfm.md")},
 {id:"bra-escalations",title:"The Escalation tracker",upd:D0,
  keywords:["escalation tracker","log escalation","sr number","sr1","24 hour reason","expected close date","close escalation","root cause","corrective action","preventive action","escalations kpi"],
  line:"Work › Escalation tracker: log an escalation with every field. SR No is given by itself per client (SR1, SR2...). Open over 24 hours, the row turns red 'reason needed' and the team lead gives the reason and an expected close date.",
  body:[
   "**Log fields.** Type, department, client, location (or All), received date, raised by, reported to, responding person, channels (Email, Teams, Call), email subject or title, description, comment.",
   "**Close fields.** Error (Y/N) (who and DOW if ours), Review date, Rework completed, root cause, corrective and preventive actions, and a close date between the received date and today.",
   "**Who.** SMEs log and update. Only the team lead (not the SME) gives the over-24-hour reason. Billers cannot open the tracker.",
   "**Alerts.** A new escalation sends a bell and an email to the project's team leads (client, SR, type, department and dates only).",
   "**Limits and KPI.** Description, comment, root cause and actions up to 2,000 characters each. The SLA Escalations KPI target is 0: green at 0, red at 1 or more."
  ],
  remember:"SR number automatic per client. Over 24 hours = team lead gives reason + expected date. Close date between received date and today. KPI target 0.",
  source:S("docs/rules/05-tasks-escalations-digest-wfm.md")}
]},
{id:"bra-sup-e",short:"Brahmastra reports",title:"Stack, SLA, digests and audits",blurb:"The Stack report and its lock, SLA bands, the Monday digest, and running audits.",lessons:[
 {id:"bra-stack",title:"Reports › People - Stack Rank",upd:D,
  keywords:["stack report","stack rank","lock stack month","unlock stack","pkt","team player","team handling","client forefront","extra production","team lead stack","stack bands","cut at 2 decimals","compare with","what changed","copy for 1:1s","last month","pick month","custom dates","payment posting stack"],
  line:"The Stack report gives a monthly Stack per associate and team lead. Team leads type PKT %, Team player and fallback values for their own people. Managers tick Team handling and Client forefront, and lock the month from 05:00 IST on the 1st. Only the admin unlocks.",
  body:[
   "**Own people only.** A team lead cannot type Stack values for another team lead's people, even on the same project. The server refuses it. SMEs cannot use the Stack report.",
   "**Managers.** See the teams of their span, tick Team handling and Client forefront (never their own), and type attrition Brahmastra cannot tell.",
   "**Numbers.** Associate Stack is out of 40, team lead Stack out of 50. Percentages are cut at 2 decimals, never rounded up.",
   "**Extra production.** Upload up to 10 MB and 50,000 rows a file (team leads and above).",
   "**Compare with (2.166.0).** The old Reports › Compare tab is gone. Inside People - Stack Rank, Compare with gives Off, Last month, Pick month or Custom dates (up to 92 days). It shows rank and stack moves, What changed (Do today, This week, Keep going), Copy for 1:1s and Excel. Desks keep Team compare on their own pages.",
   "**Payment posting stack.** The admin sees an AR / Payment posting switch. AR people cannot open the Payment posting stack."
  ],
  compare:{title:"Stack bands",head:["Associate Stack %","Band","Team lead Stack %","Band"],rows:[["92 or more","5","96 or more","5"],["85","4","91","4"],["72","3","86","3"],["70","2","81","2"],["65","1","76","1"]]},
  remember:"Team leads type for their own people only. Managers lock from 05:00 IST on the 1st. Only admin unlocks. Cut at 2 decimals. Compare with lives inside Stack Rank.",
  source:S("docs/rules/02-dashboard-and-sla.md")},
 {id:"bra-sla",title:"SLA, Monday digest and day summary",upd:D0,
  keywords:["sla","sla bands","drishti","sla scorecard","over 90 target","15 percent","monday digest","day summary","client 360","team status","below the mark","email recipients"],
  line:"SLA bands: green 90 and above, amber 80 to 89, red under 80. The over-90-days target is 15%. The Monday digest goes from about 08:30 IST on Mondays: one email per client, To the Accountable desk team lead.",
  body:[
   "**Team status.** Production people under 90% attainment are 'below the mark'. Training or OJT people are due in production 6 weeks from start. Floor time needed: 8 hours a working day, 4 for a half day.",
   "**Recipients (2.137.0).** To the Accountable desk team lead. CC the backups and RACI Consulted and Informed. Nobody twice.",
   "**Digest content.** SLA report card, AR, over 90 vs 15%, collected, entries, escalations vs target 0, FTE and needs attention. No patient names, claim or account numbers.",
   "**Day summary.** One email per client each working day by 11 PM US Eastern: production and QA vs target per biller. QA target default 98%.",
   "**Opt out.** Anyone can turn the digest off in Settings › Email."
  ],
  tips:["Older docs say each person gets one digest email for their span. Since 2.137.0 (14 December 2026) the digest goes one email per client, To the Accountable desk team lead."],
  remember:"Green 90+, amber 80 to 89, red under 80. Over-90 target 15%. Under 90% attainment = below the mark.",
  source:S("docs/rules/02, 03 and 05")},
 {id:"bra-audit-tl",title:"Running audits on the Audit tab",upd:D,
  keywords:["audit tab","audit claims","suggested sample","past error","my audit set","stage target only","to audit","data audit","call audit","voip","sampling","pip","ojt","observation","outlier","fresher","rebuttal verdict","rework","needs fixing","client quality target","error list"],
  line:"Team leads and SMEs audit claims on their own clients (on by default), along with the client's QA people. Open Audit › Claims, pick a claim (the suggested sample or any other), choose Data Audit or Call Audit (VOIP# needed), and mark each error Yes or No (Yes needs a note).",
  compare:{title:"Sampling by stage",head:["Stage","Share of work audited"],rows:[["PIP / QIP","100%"],["OJT fresher","80 to 100%"],["OJT experienced","60 to 80%"],["Production fresher","40 to 50%"],["Observation","30 to 40%"],["Outlier","20 to 30%"],["Production experienced","5 to 10%"]]},
  body:[
   "**Errors.** 20 errors: 11 fatal, 8 major, 1 non-fatal. Any fatal error = 0%.",
   "**Fresher and Outlier.** A fresher joined under 6 months ago. Outlier is set by itself after 2 weeks in a row under 95%.",
   "**Sub tabs (2.169.0).** Claims, Dashboard, Rebuttals, Rework, Error list. The old To audit and Reports sub tabs are gone.",
   "**Audit › Claims.** Every claim the billers worked (default: the last 7 days and today). Brahmastra suggests a sample and says why: **Target** (the biller's stage share) or **Past error** (same SAAG or payer as an error on that biller's work in the last 30 days, up to 3 a biller a day). Plans: All claims, Suggested sample, Stage target only. Tick claims into **My audit set** and download it as Excel.",
   "**One status per claim.** Not audited, Audit draft, No error, Error rework to do, Error rework done, Rebuttal waiting.",
   "**Rework.** Every audit with an error needs rework (no checkbox). The claim goes back first on the biller's list with a Needs fixing list.",
   "**Rebuttals (2.161.0).** A rebuttal goes straight to the auditor who made the audit; there is no team lead re-audit step. A QA person on the client can also give the verdict. Agree takes the errors off and revises the score at once. Disagree keeps errors and score, and the biller does the rework.",
   "**Targets.** Client quality target 98% by default, settable 50 to 100%. Never audit your own work."
  ],
  remember:"Audit › Claims, suggested sample (Target or Past error). PIP 100%, Production experienced 5 to 10%. Outlier after 2 weeks under 95%. Fatal = 0%. Rebuttal goes to the auditor. Never audit your own work.",
  source:S("docs/rules/07 (settings, cloud folders and QA)")}
]}
]},
/* ══════════════════════════════ Coming soon ══════════════════════════════ */
{id:"posting",name:"Posting users",short:"Posting user",who:"Payment posting people and desk leads",soon:true,cert:"Brahmastra: Posting user",
 blurb:"Coming soon. The Payment posting desk, its ledger review, its audit and its Stack are now built in Brahmastra. This training and its certificate are being written. Below is what is known today.",
 truth:"Coming soon: this section states only what the Brahmastra docs say today. It has no assessment yet.",
 modules:[
{id:"bra-post-a",short:"Brahmastra Posting",title:"Posting desk: what is known",blurb:"Coming soon. Hand-offs from AR, desk choices, the amounts check, the Posting ledger and its Supervisor review, the posting audit and the Posting Stack.",lessons:[
 {id:"bra-posting-soon",title:"Coming soon: the Payment posting desk",upd:D,
  keywords:["posting desk","payment posting brahmastra","posting ledger","would do","allowed paid patient responsibility","desk choices","posting tat","send to supervisor review","supervisor review","without eob posting","posting audit","check-wise audit","posting stack","posting daily target","bulk choices"],
  line:"Coming soon. A Posting person sees only their desk: hand-offs from AR (Need to Post or Posting Correction), with a TAT in working hours set per client (24 to start) and a daily target of $ posted per person. Completing a hand-off closes the AR claim as Payment posted.",
  body:[
   "**Desk choices.** Completed, In process, Pending, Need assistance from AR, Need assistance from client, Other. You can tick many claims and use the same choices in bulk, or Assign all to. Completed stays one claim at a time. Filters: payer, provider, patient, claim #, assigned to, location, AR status, AR action, sent by, balance; the CSV follows the filters.",
   "**Amounts check.** Allowed = Paid + Patient responsibility (deductible + co-insurance + co-pay), to the cent. The adjustment is not added. Since 2.168.0 amounts that do not add up are not blocked: the poster writes why and presses Send to supervisor review. The posting supervisor ticks I checked the amounts, comments and completes, or sends it for assistance.",
   "**With EOB or Without EOB.** From 2.163.0 a Claim Paid entry from AR is With EOB (file attached) or Without EOB (the biller typed every service line). A Without EOB claim stays at Posting with no EOB file, and Completed opens with the amounts filled from the AR entry. A hand-off with no AR notes, or With EOB but no EOB, goes back to AR every hour.",
   "**Ledger and Supervisor review.** A new Posting ledger starts in 'Would do' mode until the admin turns it Live. Without EOB lines are written into it by themselves. Rows the poster sends to AR (Need AR assistance, Need client assistance, Denial, Posted - balance left, Credit) wait in Supervisor review. The posting supervisor picks As the poster said, Send to AR, Send to client, or Close: no help needed, with a comment. The Supervisor columns and Balance left are locked in the sheet; the supervisor decides only in Brahmastra. A ledger 'Posted - closed' row never closes an AR claim; AR closes it after review.",
   "**Posting audit (2.169.0 to 2.172.0).** Check-wise: a whole check or EFT at a time, by the client's posting supervisor (a team lead or admin can too, never your own work). Each line is marked on 20 categories, Yes, No or FYI (FYI cuts no score). Quality = clean lines / audited lines, pass 98%. Rework: fix the ledger and click Fixed it. Rebuttal within 48 working hours, straight to the auditor.",
   "**Posting Stack.** A poster's Stack is out of 35 (Productivity 10, Quality 10, Attendance 10, Others 5). A posting team lead's Stack is out of 50. The posting manager locks the month; only the admin unlocks. A poster sees only their own row (My posting stack)."
  ],
  remember:"Coming soon. Amounts that do not add up = Send to supervisor review. Without EOB claims stay at Posting. Supervisor review has 4 choices. Posting audit by check, pass 98%. Poster Stack /35. No assessment yet.",
  source:S("docs/rules/04-desks-posting-submission-rejections.md, 02 and 07")}
]}
]},
{id:"submission",name:"Submission users",short:"Submission user",who:"Submission and Rejections people and desk leads",soon:true,cert:"Brahmastra: Submission user",
 blurb:"Coming soon. The Submission and Rejections desks are built in Brahmastra, but Submission has no QA audit or Stack yet, so this training and its certificate are not ready. Below is only what is known today.",
 truth:"Coming soon: this section states only what the Brahmastra docs say today. It has no assessment yet.",
 modules:[
{id:"bra-sub-a",short:"Brahmastra Submission",title:"Submission and Rejections desks: what is known",blurb:"Coming soon. Need to submit hand-offs, Completed and the recheck, and claims that go back to AR.",lessons:[
 {id:"bra-submission-soon",title:"Coming soon: the Submission and Rejections desks",upd:D,
  keywords:["submission desk","rejections desk","resubmission","submission ledger","submission tat","submission daily target","claims a day","rejections person","misrouted claims","bulk choices"],
  line:"Coming soon. The Submission desk gets Need to submit (and Need to Resubmit) hand-offs. A rejected claim goes to the Rejections person first. Completed sends the claim back to the biller with a 15-day follow-up and a recheck within the client's recheck time (48 working hours at most).",
  body:[
   "**Back to AR.** Claims with no AR notes go back every hour. Claims sent by mistake (any action other than Need to submit or Need to Resubmit) move at once to the AR team lead's Sent back to AR › By Submission.",
   "**Desk list.** Tick claims (or all shown) and use the same choices each claim has, or Assign all to. Filters by payer, provider, patient, claim #, assigned to, location, AR status, AR action, sent by and balance.",
   "**Paper claims.** They belong to the client, not to Submission (since 2.143.0).",
   "**TAT.** Rejections and the recheck use the Submission TAT. Submission TAT % counts submissions, resubmissions and Rejections tasks, not rechecks.",
   "**Daily target (2.172.0).** Each Submission person has a target of claims a day, set on the client. Submitters see their production against it on My quality.",
   "**Not built yet.** Submission has no QA audit and no Stack yet.",
   "**Ledger.** A new Submission ledger starts in 'Would do' mode until the admin turns it Live."
  ],
  remember:"Coming soon. Resubmit only. Rejections first for rejected claims. Completed = back to the biller, 15-day follow-up, recheck. Daily target in claims a day. No assessment yet.",
  source:S("docs/rules/04-desks-posting-submission-rejections.md and 08")}
]}
]}
];

/* ── questions: c = track, t = module short name, l = lesson id ── */
const Q=[];
const add=(c,t,l,list)=>list.forEach(x=>Q.push(Object.assign({c:c,t:t,l:l},x)));

/* AR users */
add("ar","Brahmastra sign-in","bra-signin",[
 {q:"You open Brahmastra for the first time. How do you get in?",correct:"Find your name, type the 6-digit code sent to your official email, then choose a password",wrongs:["Sign up with your own email address and a new password","Ask the admin to type a password for you","Use your Purview Shastra password with no code"],whyNot:["There is no sign-up. Accounts come only from the Shastra roster.","Nobody types a password for you. You get a code and choose your own.","The first sign-in needs the 6-digit code, then your own password."],ex:"First time: find your name, enter the emailed code (or one from your team lead), then choose a password."},
 {q:"A sign-in code reached you 12 minutes ago. Can you still use it?",correct:"No. A code works for 10 minutes only",wrongs:["Yes. A code works for 24 hours","Yes, until you close the browser","Yes, if your team lead approves it"],whyNot:["A code works for 10 minutes, not 24 hours.","Closing the browser has nothing to do with it. The limit is 10 minutes.","Nobody can extend a code. Ask for a new one."],ex:"Codes have 6 digits and work for 10 minutes."},
 {q:"You typed a wrong password 5 times. What happens?",correct:"The account locks for one hour. It clears by itself, or with Forgot it?, or the admin clears it",wrongs:["The account is deleted and made again","Nothing happens; you can keep trying","Your team lead must give you a new account"],whyNot:["Accounts are not deleted for wrong passwords. The lock lasts one hour.","5 wrong passwords lock the account for an hour.","The account is only locked, not lost."],ex:"5 wrong passwords lock the account for an hour."},
 {q:"You left Brahmastra open and came back 40 minutes later. What happens?",correct:"You sign in again: a session ends after 30 minutes without use",wrongs:["You carry on; a session lasts 24 hours","Only your last entry is lost","Your open claim goes to another biller"],whyNot:["The 24-hour rule is old. Since 2.135.0 it is 30 minutes idle.","Your saved entries stay. You just sign in again.","Your claims stay yours. You only need to sign in again."],ex:"Session: 30 minutes without use, or 12 hours after sign-in."},
 {q:"You work without a break all day. When does your session end anyway?",correct:"12 hours after you signed in",wrongs:["8 hours after you signed in","At midnight IST","It never ends while you keep working"],whyNot:["The cap is 12 hours, not 8.","The cap counts from sign-in, not from midnight.","There is a 12-hour cap even if you keep working."],ex:"SESSION_MAX_HOURS: 12 hours after sign-in in any case."},
 {q:"You signed in with an email code and want to set a new password. Do you need the old one?",correct:"No. When signed in with a code, no old password is needed",wrongs:["Yes. The old password is always needed","Yes, and the admin must approve it","You cannot change a password yourself"],whyNot:["Not when you signed in with a code.","No approval is needed. Use the menu.","You can change or set it from the menu."],ex:"Change or set password from the menu; no old password when signed in with a code."}
]);
add("ar","Brahmastra sign-in","bra-biller-role",[
 {q:"As a biller, which of these screens can you open?",correct:"Audit › My quality, to see your own QA score",wrongs:["RACI","The Escalation tracker","Allocate"],whyNot:["RACI is for supervisors.","Billers cannot open the Escalation tracker.","Allocate is a team lead screen."],ex:"Billers see My day, My work, My allocations, Search, My clients, Audit › My quality, Feedback and the help bot."},
 {q:"Another biller's entry on a claim has a typing mistake. What can you do?",correct:"Nothing yourself: you can edit only your own entries",wrongs:["Edit it, because the claim is on your list now","Delete it and write a new one","Edit it within 24 hours"],whyNot:["Even on your list, another biller's entry is not yours to edit.","You cannot delete another biller's entry.","There is no time window for editing someone else's entry."],ex:"Billers cannot edit another biller's entries."},
 {q:"You were moved off a client, but two of its claims are still on your list. You:",correct:"Cannot work them: claims of a client you no longer work are read only",wrongs:["Work them as usual until they close","Work them only if they are urgent","Work them and tell your team lead later"],whyNot:["You cannot work claims of a client you no longer work.","Urgent or not, you cannot work them.","Brahmastra does not let you work them."],ex:"Cannot work claims of a client they no longer work, even if left on their list."},
 {q:"Today you are marked Out today in Brahmastra. How many new claims will allocation give you?",correct:"None",wrongs:["Your daily target","Your target + 10","Only urgent claims"],whyNot:["People marked Out today are skipped.","People marked Out today are skipped.","Out today people get no claims."],ex:"No claims before the date of joining or while marked Out today."},
 {q:"Where do you ask Brahmastra a plain question, like what a work word means?",correct:"Ask Sarthi, the help bot",wrongs:["The Escalation tracker","Needs attention","Change history"],whyNot:["Billers cannot open the Escalation tracker, and it is for escalations.","Needs attention is a team lead screen.","Change history is for supervisors on a client."],ex:"The help bot is now called Ask Sarthi (it was Ask me anything). It has What does X mean?, Where to click, Show me the way and Take me there."}
]);
add("ar","Brahmastra My day","bra-myday",[
 {q:"On My day, a row is yellow. What does it mean?",correct:"You worked it today with a status that did not close it",wrongs:["It was closed by your entry","It is not worked yet","It is an urgent claim"],whyNot:["Closed by the entry is green.","Not worked is white.","Urgent claims have a red Urgent tag."],ex:"Green = closed, yellow = worked today other status, white = not worked."},
 {q:"You press Work the next claim. Which claim opens?",correct:"The highest-priority claim, with urgent claims first",wrongs:["The claim with the oldest DOS","The claim with the largest balance","The claim you opened last"],whyNot:["Age is only one part of the priority score.","Balance is only one part of the score.","It opens the next by priority, urgent first."],ex:"Work the next claim opens the highest-priority claim; urgent claims first."},
 {q:"You have one claim open. Can you open a second one at the same time?",correct:"No. Only one claim can be open per biller at a time",wrongs:["Yes, up to three at a time","Yes, if they are for the same patient","Yes, if one is urgent"],whyNot:["Only one claim at a time.","Same patient or not, one at a time. You can apply an entry to the patient's other claims.","Urgent claims are opened next, not at the same time."],ex:"Only one claim open per biller at a time."},
 {q:"Your team lead returned a claim to you with a note. Where is it, and how long does the note stay on top?",correct:"First on your list; the note stays on top of the claim until you save an entry",wrongs:["In the pool; the note goes after one day","Last on your list; the note stays for a week","In Needs attention; the note never shows to you"],whyNot:["A returned claim comes to you, not to the pool, and time does not remove the note.","It goes first, and the note stays until you save an entry.","Needs attention is a team lead screen. The note shows on top of the claim for you."],ex:"Return to biller (2.158.0): first on the biller's list with a notice; the note shows on top until the biller saves an entry."},
 {q:"You open the claim history. How is it shown now?",correct:"Oldest at the top, opened at the newest, with Jump to latest and a Newest first switch",wrongs:["Newest at the top with no dates","Only the last 5 entries","Oldest at the top, opened at the oldest, with no switch"],whyNot:["Each entry now has a date and a time, and the default order is oldest at the top.","The full history shows.","It opens at the newest, and there is a Newest first switch."],ex:"Page 2.172.0: oldest at the top, opens at the newest, Jump to latest, Newest first switch, date and time on each entry."},
 {q:"A claim was worked before Brahmastra. What do you see first on its profile?",correct:"An Earlier work (before Brahmastra) card with the old date worked, who, status and comment",wrongs:["Nothing; old work is lost","A red Review feedback box","The Suggested next steps box"],whyNot:["Old work is kept and shown in the Earlier work card.","Review feedback is for team lead reviews.","Suggested next steps come from the denial library, not old work."],ex:"2.159.0: the Earlier work (before Brahmastra) card shows first on the claim and on the timeline."},
 {q:"The claim history has two tabs. Which tab shows QA audits, rework and rebuttals?",correct:"Audit",wrongs:["Operations","Notes","Files"],whyNot:["Operations shows work, notes, hand-offs, files and assignments.","There is no Notes tab; notes are under Operations.","There is no Files tab; files are under Operations."],ex:"Claim history: Operations and Audit tabs. A team lead's Error return shows in both."}
]);
add("ar","Brahmastra My day","bra-priority",[
 {q:"Which status from the file gives a claim the most priority points?",correct:"Rejected (100)",wrongs:["Denied (90)","Partially paid (75)","Patient responsibility (20)"],whyNot:["Denied gives 90, less than Rejected.","Partially paid gives 75.","Patient responsibility gives only 20."],ex:"Rejected 100, Denied 90, Partially paid 75, Awaiting secondary 65, Awaiting payer 50."},
 {q:"A claim balance is $60, a Low value claim. What happens to its priority score?",correct:"Its total score is halved",wrongs:["It gets 30 extra points","It is taken off your list","It goes to the top of the list"],whyNot:["30 points is for High value claims.","Low value claims stay; they just score lower.","Low value claims go lower, not to the top."],ex:"Low tier (under $100) halves the total."},
 {q:"You skip a claim. What does each skip do to its score?",correct:"Takes 5 points away",wrongs:["Adds 5 points","Closes the claim","Sends it to the team lead"],whyNot:["A skip lowers the score.","A skip never closes a claim.","A skip only changes the score."],ex:"Each skip −5. Escalated +10."}
]);
add("ar","Brahmastra My day","bra-entry",[
 {q:"In what order do you pick the SAAG?",correct:"Status, then Sub-status, then Action",wrongs:["Action, then Status, then Sub-status","Bucket, then Status, then Action","Any order; all lists are open"],whyNot:["Status comes first; Action is last.","The bucket is set by the Effective Matrix after the SAAG.","Only valid combinations are offered, in order."],ex:"SAAG Status > Sub-status > Action (only valid combinations)."},
 {q:"Your SOURCE is a call to the payer. Which field becomes a must?",correct:"REF: the call reference",wrongs:["DENIAL","PRE CALL CHECK","CLM#"],whyNot:["DENIAL is filled when there is a denial, not because of a call.","The call reference goes in REF.","The claim number is not the call reference."],ex:"REF: a call needs its reference."},
 {q:"Your claim note is 4,200 characters long. What happens when you save?",correct:"It is refused: longer text is refused, never cut",wrongs:["It is cut to 4,000 characters","It is split into two notes","It saves with a warning"],whyNot:["Brahmastra never cuts text.","There is no split. Shorten the note.","It does not save. The limit is 4,000."],ex:"Claim note 4,000 characters; longer text is refused, never cut."},
 {q:"Which entry closes the claim?",correct:"Bucket Closed, or Effective Processing-Closed or Payment-Cash In Bank",wrongs:["Any entry with a payer call","Any entry with bucket Client","Any entry with a follow-up date"],whyNot:["A call alone does not close a claim.","Bucket Client keeps the claim open.","A follow-up date means the claim stays open."],ex:"Closing entry: bucket Closed, or Effective Processing-Closed or Payment-Cash In Bank."},
 {q:"You opened a claim, then left it without saving. What happens to the claim?",correct:"It goes back exactly as it was",wrongs:["It is closed","It goes to your team lead","It loses its follow-up date"],whyNot:["Leaving without saving changes nothing.","Nothing is sent anywhere.","The claim is put back exactly as it was."],ex:"Leaving a claim without saving puts it back exactly as it was."},
 {q:"The SAAG status is Unable to Get Status. Which action can you pick?",correct:"Need Portal Access",wrongs:["Need to Resubmit","Need to Post","Need to allow some time"],whyNot:["Unable to Get Status takes only 3 actions; Resubmit is not one.","Need to Post is not allowed here.","Need to allow some time is under Claim In Process."],ex:"Unable to Get Status: Need Client Assistance, Need Portal Access, or Need Supervisor Assistance."},
 {q:"You click Insert a template above the RCA/Findings box. What does it add?",correct:"Text a team lead wrote, into RCA/Findings",wrongs:["One of the 3 SAAG combinations used most for that payer","The last note you wrote on any claim","The payer's phone number and hours"],whyNot:["That is the suggested SAAG, a different button above the SAAG boxes.","It adds a template, not your last note.","It adds template text, not contact details."],ex:"Note templates are written by team leads and up under Manage › Note templates. Insert a template adds one to RCA/Findings."},
 {q:"On Work this claim you click one of the suggested SAAG combinations. What does it do?",correct:"It fills status, sub-status, action and bucket",wrongs:["It adds a team lead's text to RCA/Findings","It saves the entry for you","It sends the claim to a desk"],whyNot:["That is Insert a template.","You still check the note and save.","Only the action you save decides where the claim goes."],ex:"Suggested SAAG: the team's 3 most used combinations for that payer (or the client) in the last 90 days; one click fills the 4 SAAG boxes."},
 {q:"Your Claim Paid entry is With EOB and you apply it to the same patient's other open claims. What happens to the EOB on the first claim?",correct:"It is attached to each of those claims",wrongs:["It stays on the first claim only","It is removed from all claims","It goes to the Posting desk"],whyNot:["The EOB is attached to each claim the entry is applied to.","Nothing is removed.","Applying an entry does not send anything to Posting by itself."],ex:"An EOB attached to the first claim is attached to each."},
 {q:"You want to fix your own entry from last week. Can you?",correct:"Yes. You can edit your own entries at any time, and the edit shows in claim history",wrongs:["No. Entries lock after 24 hours","Only your team lead can edit it","Yes, but the edit is hidden from history"],whyNot:["There is no time limit on your own entries.","You can edit your own entries.","Every edit shows in the claim history."],ex:"Edit their own entries at any time (no time limit). Edits show in claim history."},
 {q:"You save a Claim Paid entry but do not pick With EOB or Without EOB. What happens?",correct:"It is not saved: every Claim Paid entry must say one of the two",wrongs:["It saves as With EOB","It saves as Without EOB","It saves and Posting asks later"],whyNot:["Brahmastra does not choose for you.","Brahmastra does not choose for you.","The choice is a must before saving."],ex:"2.163.0: every Claim Paid entry says With EOB or Without EOB. Not saved without it."},
 {q:"The payer paid but gives no EOB by call, portal or fax. Which Claim Paid choice fits?",correct:"Without EOB: pick the reason and type one row per service line",wrongs:["With EOB, and attach a blank file","With EOB, and leave the file out","Skip the Claim Paid status"],whyNot:["With EOB needs the real EOB attached.","With EOB needs the real EOB attached, or the entry is not saved.","Use the right status; Without EOB is made for this."],ex:"Without EOB: DOS, CPT, billed, allowed, co-pay, deductible, co-insurance, paid, adjustment per line, plus check or EFT number and date when anything was paid."},
 {q:"On a Without EOB line, you type allowed $80, paid $70 and deductible $20. What happens?",correct:"It is refused: paid + patient responsibility can never be more than allowed",wrongs:["It saves; Posting fixes it","It saves with the deductible cut to $10","It saves as With EOB"],whyNot:["The sums are checked when you save.","Brahmastra never changes your numbers for you.","The choice does not change by itself."],ex:"Sums: paid + patient responsibility never more than allowed; allowed never more than billed."},
 {q:"Your Claim Paid entry is Without EOB. You apply it to the same patient's other open claims. What happens to the typed remittance?",correct:"It stays on the first claim only: a Without EOB remittance is for one claim",wrongs:["It is copied to each claim","It is split across the claims","It goes to the Posting ledger for each claim"],whyNot:["A Without EOB remittance is never applied to the patient's other claims.","Nothing is split.","Only that claim's lines go to the ledger."],ex:"2.163.0: a Without EOB remittance is for one claim only."}
]);
add("ar","Brahmastra My day","bra-followup",[
 {q:"You save an entry that keeps the claim open. The payer gave no date. What is the follow-up date?",correct:"Date worked + 15 days, moved to the next working day if needed",wrongs:["Date worked + 7 days","Date worked + 30 days for payer statuses","Any date you choose"],whyNot:["7 days is an old rule. Now it is + 15.","30 days is an old rule. Now it is + 15 for every status.","You cannot pick a date unless the payer gave one."],ex:"Follow-up = date worked + 15 days for every client and status."},
 {q:"The payer said the claim will process in 45 days. Can you use that date?",correct:"Yes. Only a payer-given date may replace the + 15 day date",wrongs:["No. It is always + 15 days","Yes, and any other date too","Only if your team lead sets it"],whyNot:["A payer-given date may replace it.","Only a payer-given date, not any date.","You set it yourself when the payer gave it."],ex:"Only a payer-given date may replace it."},
 {q:"You type a follow-up date 14 months ahead. What happens?",correct:"It is refused: more than a year ahead is not allowed",wrongs:["It is saved","It is changed to + 15 days","It is cut to 12 months"],whyNot:["Over a year ahead is refused.","A past date is replaced; a date over a year ahead is refused.","Brahmastra refuses it; it does not change it for you."],ex:"A past date is replaced. More than a year ahead is refused."},
 {q:"Your follow-up date is 3 weeks away. The claim's TFL ends in 10 days. What does Brahmastra do?",correct:"It moves the follow-up to today, so the claim is back in the pool now",wrongs:["Nothing; your date stands","It closes the claim","It sends the claim to your team lead"],whyNot:["Since 2.154.0 a TFL or AFL within 15 days moves the follow-up to today, even a date you set.","Nothing is closed.","It goes back to the pool, not to a person."],ex:"2.154.0: once a day, a worked claim whose TFL or AFL ends within 15 days gets today as its follow-up date."},
 {q:"Date worked + 15 lands on a Sunday. The follow-up is:",correct:"The next working day",wrongs:["The Sunday","The Friday before","Left blank"],whyNot:["Weekends are not used.","It moves forward, not back.","A follow-up date is always set."],ex:"Moved to the next working day off weekends and Shastra holidays."},
 {q:"You work the night shift. You save an entry at 01:30 IST. Which day does it count for?",correct:"The day your shift began",wrongs:["The calendar day of the save","The next working day","It does not count"],whyNot:["After midnight it counts for the day the shift began.","It counts for the shift's own day.","It counts, up to 1.5 hours after the shift ends."],ex:"Night shift: an entry after midnight counts for the day the shift began."}
]);
add("ar","Brahmastra hand-offs","bra-routing",[
 {q:"A rejected claim needs to be resubmitted. The client has a Rejections person. Where does the claim go?",correct:"To the Rejections person first",wrongs:["To the Payment posting desk","It stays with you, bucket Client","To your team lead"],whyNot:["Posting is for Need to Post.","Staying with you is for paper claims.","The action sends it to the desk, not to the team lead."],ex:"Need to Resubmit: Submission desk (Rejections first for a rejected claim)."},
 {q:"You pick Need to Post on a Claim Paid entry marked With EOB. What must you attach?",correct:"The EOB",wrongs:["A screenshot of the claim","The patient's ID card","Nothing; Posting finds the EOB"],whyNot:["Posting needs the EOB.","Patient documents are not what Posting needs.","With EOB needs the EOB file added since the last entry; without it the entry is not saved."],ex:"With EOB: the EOB must be attached (a file added since the last entry). Without EOB is for payers that give no EOB."},
 {q:"You pick Need to Submit Paper Claim. Where does the claim go?",correct:"It stays with you, bucket Client, Pending-Client Assistance; the client sends paper claims",wrongs:["To the Submission desk","To the Payment posting desk","To the Rejections person"],whyNot:["Since 2.143.0 paper claims are not sent to Submission.","Posting is for posting.","Rejections is for rejected claims to resubmit."],ex:"Paper claims are the client's: no desk, bucket Client."},
 {q:"You sent a claim to Submission with only 'ok' in RCA/FINDINGS. What happens within the hour?",correct:"It goes back to AR, because AR notes need findings of 8 or more characters",wrongs:["Submission works it as usual","It is closed","It goes to the Posting desk"],whyNot:["Every hour, hand-offs with no AR notes go back to AR.","Nothing is closed.","It goes back to AR, not to another desk."],ex:"AR notes = findings of 8+ characters. No notes, no desk."},
 {q:"You picked a workflow action that sends the claim to a desk. Can you change the bucket?",correct:"No. The bucket is locked on workflow actions",wrongs:["Yes, to any bucket","Yes, but only to Purview","Yes, if you add a note"],whyNot:["Workflow actions lock the bucket.","The bucket is locked.","A note does not unlock it."],ex:"The biller may change the bucket except on workflow actions."},
 {q:"You pick Sent to reprocess. Where does the claim go?",correct:"It stays with AR, bucket Payer, with a 15-day follow-up",wrongs:["To the Submission desk","To the Payment posting desk","To the client, bucket Client"],whyNot:["Only Need to submit and Need to Resubmit go to Submission.","Only Need to Post and Posting Correction go to Posting.","Only paper claims and Client to refile belong to the client."],ex:"2.155.0: Sent to reprocess and Resubmission Completed by AR stay with AR (Pending-Collectible Insurance, bucket Payer)."},
 {q:"You pick Client to refile. Where does the claim go?",correct:"It stays with you, bucket Client: the client refiles it",wrongs:["To the Submission desk","To the Rejections person","To the Payment posting desk"],whyNot:["Purview does not refile for the client.","Rejections is for rejected claims Purview resubmits.","Posting is for posting."],ex:"2.155.0: Client to refile works like a paper claim: no desk, Pending-Client Assistance, bucket Client."},
 {q:"You pick Need to submit. Where does the claim go?",correct:"To the Submission desk, like Need to Resubmit",wrongs:["It stays with you, bucket Client","To the Payment posting desk","It closes"],whyNot:["That is for paper claims and Client to refile.","Posting is for Need to Post.","A hand-off does not close the claim."],ex:"2.155.0: Need to submit goes to Submission (Pending-Submission, bucket Purview), like Need to Resubmit."},
 {q:"You sent a claim to Posting as Without EOB, with good notes and every service line typed. What happens within the hour?",correct:"It stays at Posting: Without EOB lines take the place of the EOB file",wrongs:["It goes back to AR because there is no EOB file","It closes as paid","It goes to Submission"],whyNot:["Since 2.163.0 a Without EOB claim needs no EOB file at Posting.","Posting still has to post it.","Posting claims do not go to Submission."],ex:"No notes, no desk keeps Without EOB claims at Posting. Its lines are also written into the client's Posting ledger."}
]);
add("ar","Brahmastra hand-offs","bra-recheck",[
 {q:"A claim is under 'Resubmitted · recheck'. When can you recheck it?",correct:"Once the client's recheck time has passed",wrongs:["Right after Submission completes","Only after 30 days","Only when the payer calls"],whyNot:["The recheck opens after the client's recheck time.","The recheck time is 48 working hours at most.","You recheck it yourself on My day."],ex:"Recheck resubmitted claims once the client's recheck time has passed."},
 {q:"Your recheck shows the claim was rejected again. Where does it go?",correct:"To the Rejections person, else Submission",wrongs:["It closes","To Payment posting","It stays with you with no action"],whyNot:["A rejection does not close the claim.","Posting does not handle rejections.","Rejected again goes to Rejections."],ex:"Recheck: Accepted · final check done, or Rejected (to the Rejections person, else Submission)."},
 {q:"A claim shows 'Posted · pending AR review to close'. Not every CPT was paid. You:",correct:"Choose 'Not all paid: keep open', with a reason from the list and a follow-up date today or later",wrongs:["Choose 'Close claim: all CPTs paid' anyway","Leave it; the ledger closes it","Send it to Posting again"],whyNot:["Close only when all CPTs are paid.","A ledger row never closes an AR claim.","Keep it open with a reason and a date."],ex:"Ledger review card: close when all CPTs paid, or keep open with a reason and a follow-up date."},
 {q:"The Posting desk marked a claim Completed. Can you add a note to it?",correct:"No. The claim closed as Payment posted and notes are locked for everyone",wrongs:["Yes, any time","Yes, within 24 hours","Only your team lead can add one"],whyNot:["Notes are locked for everyone.","There is no time window.","Even team leads cannot add notes on a claim Posting closed."],ex:"Posting desk Completed closes the claim as Payment posted. Notes are then locked."},
 {q:"Submission marks your claim Completed. What happens to the claim?",correct:"It comes back to you with a 15-day follow-up, and a recheck opens later",wrongs:["It closes as paid","It stays with Submission","It goes to Payment posting"],whyNot:["Submission completing does not mean paid.","It comes back to the biller.","It comes back to AR, not to Posting."],ex:"Submission Completed: back to the biller with a 15-day follow-up (Pending-Collectible Insurance, Payer)."}
]);
add("ar","Brahmastra quality","bra-tasks-biller",[
 {q:"You set a task to Need help from team lead. What else is needed?",correct:"A comment",wrongs:["A file","Your team lead's approval first","Nothing else"],whyNot:["Files are optional.","You choose the status yourself.","Need help needs a comment."],ex:"Need help needs a comment."},
 {q:"You mark a task Completed, but 3 items are left. What is needed?",correct:"A comment",wrongs:["Nothing; Completed is enough","A new task","Your manager's approval"],whyNot:["Completed with some left needs a comment.","No new task is needed.","No approval is needed, only a comment."],ex:"Completed with some left needs a comment."},
 {q:"Do task items you finish count toward your productivity?",correct:"Yes. They count toward attainment and Stack productivity",wrongs:["No. Only claims count","Only if the task is urgent","Only for team leads"],whyNot:["Task items done count too.","All task items done count.","They count for the people who do them."],ex:"Task items done count toward attainment / Stack productivity."}
]);
add("ar","Brahmastra quality","bra-audit-biller",[
 {q:"You disagree with an audit. What can you do?",correct:"Rebut it within 48 working hours",wrongs:["Rebut it any time in the month","Delete the audit","Ask another biller to audit it again"],whyNot:["The window is 48 working hours.","Nobody deletes audits; the auditor gives the verdict.","Another biller cannot audit it. A rebuttal goes straight to the auditor who made the audit."],ex:"On My quality: Rebut within 48 working hours, or Accept and do the rework."},
 {q:"An audit found one fatal error on your claim. What is the score?",correct:"0%",wrongs:["90%","98%","100% minus that error's weight"],whyNot:["Any fatal error makes it 0%.","Any fatal error makes it 0%.","Weights are taken off only when there is no fatal error."],ex:"Score: 0% if any fatal error, else 100% minus the weights found."},
 {q:"What is the QA pass mark?",correct:"98%",wrongs:["80%","90%","95%"],whyNot:["80% is not the QA pass mark.","90% is not the QA pass mark.","95% is where amber starts; pass is 98%."],ex:"Pass 98%. Green 98% and up, amber from 95%, red under 95%."},
 {q:"QA sent a claim back for rework. When is the rework done?",correct:"When you save an entry on it after the audit",wrongs:["When you open it","When your team lead closes it","After 48 working hours"],whyNot:["Opening it is not enough.","You finish rework yourself.","Time alone does not finish rework."],ex:"Rework: the claim goes back first on the biller's list. Done when the biller saves an entry after the audit."},
 {q:"You rebut an audit. Who gives the verdict?",correct:"The auditor who made the audit, or a QA person on the client",wrongs:["Your team lead, after a re-audit","Another biller","The admin only"],whyNot:["Since 2.161.0 there is no team lead re-audit step. It goes straight to the auditor.","Billers never judge audits.","The admin is not the reviewer of rebuttals."],ex:"A rebuttal goes straight to the auditor (for a team lead's Error return, that team lead). A QA person on the client can also give the verdict."},
 {q:"You agree with an audit that found an error. What do you press on My quality?",correct:"Accept and do the rework",wrongs:["Rebut","Nothing; it closes by itself","Delete audit"],whyNot:["Rebut is for when you disagree.","Every audit with an error needs rework.","There is no delete."],ex:"My quality gives two buttons: Rebut (within 48 working hours) or Accept and do the rework."},
 {q:"The verdict on your rebuttal is Disagree. What happens?",correct:"The errors and the score stay, and you do the rework",wrongs:["The errors come off","Your team lead re-audits","The score is set to 100%"],whyNot:["Agree takes errors off; Disagree keeps them.","There is no team lead re-audit step.","The score stays as it was."],ex:"Agree: errors off, score revised at once. Disagree: errors and score stay, the biller does the rework."},
 {q:"Your team lead returns a claim to you as Error. What happens to your QA score?",correct:"It goes down: the return is saved as a QA audit (Supervisor return)",wrongs:["Nothing; returns never touch the score","It goes up for the extra work","It is reset to 0%"],whyNot:["A No error return leaves the score alone; an Error return does not.","Returns never add points.","Only a fatal error makes it 0%."],ex:"Return to biller with Error: saved as a QA audit, category Supervisor return; the score goes down and the claim goes back for rework."},
 {q:"An audit with an error was made on a claim you had already closed. What happens to the claim?",correct:"It opens again, first on your list, with a QA rework badge and a Needs fixing list",wrongs:["It stays closed; rework is only a note","It goes to the pool for anyone","It goes to the auditor"],whyNot:["Rework reopens a completed or closed claim (not one Posting closed).","Rework comes back to you.","You do the rework, not the auditor."],ex:"2.161.0: every audit with an error needs rework; a completed or closed claim opens again (never a Posting-closed one)."},
 {q:"Your rebuttal is still waiting for a verdict. Is that claim counted as rework to do?",correct:"No. A waiting rebuttal is not counted as rework to do",wrongs:["Yes, from the moment of the audit","Yes, and it turns red after 24 hours","Yes, until your team lead re-audits"],whyNot:["While the rebuttal waits, it is not counted.","There is no 24-hour rule for this.","There is no team lead re-audit step."],ex:"While a rebuttal waits, it is not counted as rework to do."}
]);
add("ar","Brahmastra quality","bra-mystack",[
 {q:"Your productivity for the month is 100%. How many productivity points do you get (out of 10)?",correct:"8",wrongs:["10","6","4"],whyNot:["10 needs 110.51% or more.","6 is for 95.51% up to 99.50%.","4 is for 90.51% up to 95.50%."],ex:"Productivity: 110.51% = 10, 99.51% = 8, 95.51% = 6."},
 {q:"What does My stack show?",correct:"Your last locked month: Stack, total and %, and a trend of earlier locked months",wrongs:["Every biller's Stack on your team","Your Stack for today, live","Only your QA score"],whyNot:["You see only your own Stack.","Only locked months show.","It shows the whole Stack, not only QA."],ex:"My stack: last locked month (Stack, total, %), a trend, and how it was worked out."},
 {q:"Your break plus idle time was 75 minutes on one day. In the Stack this counts as:",correct:"Breaks over",wrongs:["Late login","Nothing; only breaks count","Half day"],whyNot:["Late login is about the start time.","Since 2.148.0, break plus idle over 60 minutes counts.","It does not change attendance."],ex:"Breaks over (2.148.0): break + idle over 60 minutes a day."}
]);

/* AR supervisors and account leaders */
add("sup","Brahmastra roles","bra-roles",[
 {q:"An SME wants to share a client with another team lead. Can they?",correct:"No. SMEs cannot share clients",wrongs:["Yes, as View only","Yes, as Can edit","Yes, with the manager's approval"],whyNot:["SMEs cannot share at all.","SMEs cannot share at all.","There is no approval path; SMEs cannot share."],ex:"SME: cannot share clients."},
 {q:"An escalation has been open over 24 hours. Who gives the reason and the expected close date?",correct:"The team lead, not the SME",wrongs:["The SME who logged it","The biller on the claim","The admin"],whyNot:["SMEs log and update but do not give the 24-hour reason.","Billers cannot open the tracker.","It is the team lead's job."],ex:"The team lead (not the SME) gives the over-24-hour reason and expected close date."},
 {q:"A biller is AR backup on client A. What do they get on client B, where they are only a biller?",correct:"No team lead view: client B stays biller work",wrongs:["The team lead view on every client","The team lead view for one week","Manager powers on client B"],whyNot:["The view is only for clients where they are AR person or backup.","There is no time window; it is by client.","AR backups never get manager powers."],ex:"AR backup: team lead view only for the clients they were made AR person or backup on."},
 {q:"Who can unlock a locked Stack month?",correct:"The admin only",wrongs:["Any manager","The VP","The team lead of that team"],whyNot:["Managers lock; they cannot unlock.","The VP cannot unlock Stack months.","Team leads can neither lock nor unlock."],ex:"Unlock is admin only."},
 {q:"Who can open the Audit trail?",correct:"Admins and the VP",wrongs:["Every team lead","Managers","SMEs"],whyNot:["Team leads cannot see the Audit trail.","Managers cannot open it.","SMEs cannot open it."],ex:"Audit trail: admins and VP only."},
 {q:"Someone from the HR department tries to sign in to Brahmastra. What happens?",correct:"They cannot: HR has no access",wrongs:["They get the biller view","They get the team lead view","They get read-only access"],whyNot:["HR is switched off.","HR is switched off.","There is no read-only access for HR."],ex:"No access: CEO, Director, HR, IT, Administration, QA, MIS, Tech Support, and people only on PCC, Credentialing or Reporting."},
 {q:"Where is RACI on the top bar (page 2.166.0)?",correct:"Under Manage",wrongs:["First on the bar","Under Reports","Under Live"],whyNot:["The old bar put RACI first; now it is under Manage.","Reports has People - Stack Rank, SLA and Third Eye.","Live has Floor now and Inventory."],ex:"Work ▾ · Claims · Audit · Live · Reports · Manage ▾. RACI is under Manage."},
 {q:"A biller is AR backup on client A. Another biller's claim of client A needs work. What can the backup do?",correct:"Open and work it, see its history and edit entries, like the team lead",wrongs:["Only read it","Nothing; only the team lead can open it","Work it only after the admin agrees"],whyNot:["Since 2.157.0 the backup has the same access as the lead on that client's claims.","The backup has team lead powers on claims of their client.","No approval is needed."],ex:"2.157.0: a backup has the same access as the lead on a claim of their client. On another client's claim they are still a biller."},
 {q:"Which sub tabs does Reports have now?",correct:"People - Stack Rank, SLA and Third Eye",wrongs:["People - Stack Rank, SLA, Third Eye and Compare","Compare and SLA only","Floor now and Inventory"],whyNot:["The Compare tab was removed in 2.166.0; it is now Compare with inside Stack Rank.","Compare is gone and Stack Rank is there.","Floor now and Inventory are under Live."],ex:"2.166.0: Reports has People - Stack Rank, SLA and the quality report (Third Eye)."},
 {q:"On a client's Posting desk, who sees the whole queue and may assign, close and open its claims?",correct:"The desk person, backup 1 and backup 2",wrongs:["Only the desk person","The desk person and backup 1 only","Only the AR team lead"],whyNot:["The backups see it too.","Backup 2 sees it too.","The desk people work their own queue."],ex:"2.157.0: Posting, Submission and Rejections: the person, backup 1 and backup 2 all see the whole desk queue."}
]);
add("sup","Brahmastra roles","bra-team",[
 {q:"You pressed Sync from Purview Shastra one minute ago. Can you press it again now?",correct:"No. At most once every 2 minutes",wrongs:["Yes, any time","No. Once an hour","No. Once a day"],whyNot:["There is a limit of once every 2 minutes.","The limit is 2 minutes, not an hour.","The limit is 2 minutes."],ex:"Sync from Purview Shastra (at most once every 2 minutes)."},
 {q:"You want to change your own production target. Can you?",correct:"No. Never your own target",wrongs:["Yes, with a reason","Yes, between 1 and 999","Yes, once a month"],whyNot:["A reason is needed for others' targets; your own is never allowed.","That range is for a biller's target, not yours.","Never your own."],ex:"Change one biller's production target (1-999) or QA target (50-100) with a reason. Never their own."},
 {q:"You want to set a biller's QA target. Which value is allowed?",correct:"95, with a reason",wrongs:["40, with a reason","101, with a reason","95, with no reason"],whyNot:["The QA target range is 50 to 100.","The QA target range is 50 to 100.","A reason is needed."],ex:"QA target (50-100) with a reason."},
 {q:"Who can make someone a team lead?",correct:"The admin only",wrongs:["Any team lead","The manager","The SME"],whyNot:["Team leads cannot.","Only the admin makes team leads.","SMEs cannot."],ex:"Cannot make someone a team lead (admin only)."}
]);
add("sup","Brahmastra clients","bra-client-setup",[
 {q:"Since 2.153.0, what does a new client need?",correct:"Name, scope of work, a target (or TAT) per scope, and RACI per scope",wrongs:["All of that plus at least one location","All of that plus EV folders and a second EV supervisor","Only the client name"],whyNot:["Locations are optional since 2.153.0.","EV folders and a second EV supervisor are optional.","Scope, target or TAT, and RACI are also needed."],ex:"2.153.0: only name, scope of work, target (or TAT) per scope, and RACI per scope are required."},
 {q:"You add a new client. Who becomes its AR accountable person by default?",correct:"You, the team lead who added it",wrongs:["The VP","The admin","Nobody until RACI is filled"],whyNot:["The VP is fixed in Informed, not accountable.","The admin does not become accountable.","The team lead who adds it becomes accountable by default."],ex:"The team lead who adds a client becomes its AR accountable by default."},
 {q:"You type 60 as the Submission recheck time. What is saved?",correct:"48",wrongs:["60","24","Nothing; it is refused"],whyNot:["Above 48 is saved as 48.","24 is the starting TAT, not this case.","It is saved as 48, not refused."],ex:"Submission recheck time 1-48 working hours; above 48 is saved as 48."},
 {q:"You want to set backup 2 for Payment posting. What must be set first?",correct:"Backup 1",wrongs:["The VP","A location","The EV folder"],whyNot:["The VP is not a desk backup.","Locations are optional.","EV folders are optional."],ex:"Backup 2 needs backup 1."},
 {q:"A person is made responsible on a client. What do they get?",correct:"Access at once, a bell line for two weeks and an email",wrongs:["Access the next day","Access after the admin approves","Only an email"],whyNot:["Access is given at once.","No approval is needed.","They also get access and a bell line."],ex:"Being made responsible gives access at once, plus a bell line for two weeks and an email."},
 {q:"On the Add client card, which steps carry a red Must tag?",correct:"Steps 1, 2, 4 and 6: Details, Scope, Target and TAT, Accountable team leads",wrongs:["All 12 steps","Only step 1, Details","Steps 3, 5 and 11: Locations, cloud folders, EV folders"],whyNot:["Only 4 steps are a must.","Scope, Target and TAT, and Accountable team leads are a must too.","Locations and EV folders are optional."],ex:"Page 2.178.0: Add client is the same 12-step card as Edit profile; steps 1, 2, 4 and 6 carry a red Must tag."},
 {q:"Who may set a client's Payment posting daily target ($ posted a day per person)?",correct:"The posting supervisor on the client, a team lead of the client, or the admin",wrongs:["Only the poster","Only the VP","Nobody; it is fixed"],whyNot:["People never set their own target.","The VP is not named for this.","It is set per client."],ex:"2.172.0: set by the desk's supervisor on the client, a team lead of the client, or the admin. Not needed to save a client."}
]);
add("sup","Brahmastra clients","bra-raci",[
 {q:"In RACI Informed, who is always fixed first?",correct:"The VP",wrongs:["The admin","The client's manager","The desk team lead"],whyNot:["The admin is not fixed in Informed.","The manager is Consulted.","The desk team lead is Accountable."],ex:"I = VP fixed + at most one more."},
 {q:"You take back a Can edit share of your client from another team lead. What happens to their claims of that client?",correct:"They go back to the pool",wrongs:["They stay with that team lead's billers","They are closed","They go to the admin"],whyNot:["Taking back a share returns the claims.","Nothing is closed.","They go to the pool."],ex:"Taking back or downgrading a share returns that person's claims of the client to the pool."},
 {q:"A client is shared with someone as View only. What is true?",correct:"It never puts claims on anyone's list and cannot be passed on",wrongs:["Their billers get claims of the client","They can share it again as View only","They can edit the profile"],whyNot:["A view-only share never puts claims on a list.","View-only shares cannot be passed on.","View only means no edits."],ex:"View-only shares cannot be passed on. A view-only share never puts claims on anyone's list."},
 {q:"Who sees Change history on a client?",correct:"Supervisors on the client, not billers",wrongs:["Billers only","Everyone in Purview","Only the admin"],whyNot:["Billers do not see it.","Only supervisors on the client.","Supervisors on the client see it too."],ex:"Change history shows to supervisors on the client (not billers)."}
]);
add("sup","Brahmastra allocation","bra-upload",[
 {q:"In one smart upload, which claim is Fresh?",correct:"A claim with no Date worked, no follow-up, and an empty or '-' comment",wrongs:["A claim with a Date worked last week","A claim with a follow-up date next week","A claim with a long comment from the client's team"],whyNot:["A Date worked makes it Worked.","A follow-up date makes it Worked.","A real comment makes it Worked."],ex:"Fresh = no Date worked, no follow-up, empty or '-' comment, or 'Un touch' status."},
 {q:"An inventory row has a zero balance. What does the upload do?",correct:"Closes the claim",wrongs:["Puts it in the pool","Gives it to the named biller","Sends it to Needs attention"],whyNot:["Zero balance rows close the claim.","Nothing is left to work.","It closes; it is not flagged."],ex:"Rows with status paid/closed or zero balance close the claim."},
 {q:"An inventory row has a credit balance. What happens?",correct:"It is excluded",wrongs:["It is closed as paid","It goes to Payment posting","It goes to the top of the pool"],whyNot:["Credit balances are excluded, not closed.","Upload does not send rows to desks.","It is left out."],ex:"Credit balances and unbilled rows are excluded."},
 {q:"The Assign To Emp ID column names a biller who is Out today. What happens to the claim?",correct:"It waits for that biller and is not in the pool for anyone else",wrongs:["It goes to the pool for anyone","It goes to the team lead","It is closed"],whyNot:["A named claim waits for its biller.","It waits; it is not given to the team lead.","Nothing is closed."],ex:"Otherwise it waits and is not in the pool for anyone else."},
 {q:"You uploaded the wrong file. What can Undo do?",correct:"Once: it removes untouched claims and restores overwritten details",wrongs:["Undo every upload ever made","Undo only after the admin approves","Nothing; uploads cannot be undone"],whyNot:["Undo works once.","No approval is needed.","Undo once is allowed."],ex:"Past uploads / undo a file (in step 1 of Inventory & allocation): Undo once."},
 {q:"You need to undo a file you uploaded this morning. Where do you go?",correct:"Inventory & allocation, step 1, the link Past uploads / undo a file",wrongs:["Manage › Note templates","Needs attention › From the file","Reports › SLA"],whyNot:["Note templates are for notes.","From the file is for labels like write-off approval.","SLA shows the scorecard."],ex:"2.174.0: Past uploads and Undo open from Past uploads / undo a file in step 1."},
 {q:"A worked claim in the file has a Date worked but no follow-up date. When does it come back?",correct:"Date worked + 15 days",wrongs:["Today","Date worked + 30 days","Never; it is closed"],whyNot:["A worked claim waits for its follow-up date.","The rule is + 15.","Worked claims stay open."],ex:"A worked claim's follow-up is Date worked + 15 days, or the file's own follow-up date."}
]);
add("sup","Brahmastra allocation","bra-allocate",[
 {q:"A biller's daily target is 25. What is the most claims allocation can give them today?",correct:"35",wrongs:["25","50","No limit"],whyNot:["The limit is target + 10.","The limit is target + 10, not double.","The server enforces target + 10 claim by claim."],ex:"Daily limit = daily target + 10. Example: target 25 gives 35."},
 {q:"You give 5 urgent claims to a biller who already has 35 today (target 25). Do they count toward target + 10?",correct:"No. Urgent claims are not counted in target + 10",wrongs:["Yes, so they are refused","Yes, and the oldest 5 claims are removed","Only if they are over $1,000"],whyNot:["Urgent claims are not counted.","Nothing is removed.","Balance does not matter."],ex:"Urgent claims sit on top, are not counted in target + 10, and keep the Urgent tag when moved."},
 {q:"When does the automatic 5 PM allocation run?",correct:"Monday to Friday at 17:00, 17:10 and 17:20 IST, never on a Shastra holiday",wrongs:["Every day at 17:00 IST","Monday to Saturday at 17:00 IST","Only when a team lead presses Allocate"],whyNot:["Not on weekends.","Not on Saturdays.","It runs by itself."],ex:"5 PM run: Mon-Fri 17:00, 17:10, 17:20 IST, never on a Shastra holiday."},
 {q:"Who is skipped by allocation?",correct:"People marked Out today",wrongs:["Billers with a long list","Billers who joined last month","Billers on the night shift"],whyNot:["The daily limit handles long lists.","Only people not yet joined are skipped.","Shift is not a reason to skip."],ex:"Skipped: Out today, not yet joined, leavers, team leads, desk people, admin."},
 {q:"A worked claim's follow-up date is next week. Can allocation give it out today?",correct:"No. A worked claim is never given before its follow-up date",wrongs:["Yes, if it is high priority","Yes, in the 5 PM run","Yes, if a biller has room"],whyNot:["Priority does not override the follow-up date.","The 5 PM run follows the same rule.","Room does not matter."],ex:"A worked claim is never given before its follow-up date."},
 {q:"Which number wins for a biller's daily target?",correct:"Your 'Claims to assign a day' for that person",wrongs:["The client AR target, always","The person's Claims per day from Shastra, always","The highest of all three"],whyNot:["The client target is used only when you have not set one.","Claims per day is the last fallback.","It is not the highest; your number wins."],ex:"Client AR target, else person's Claims per day; the team lead's 'Claims to assign a day' wins."}
]);
add("sup","Brahmastra allocation","bra-claim-actions",[
 {q:"A claim is with the Posting desk right now. Can you close it?",correct:"No. Not while a desk still has it",wrongs:["Yes, any time","Yes, with a reason","Yes, if it is over 90 days old"],whyNot:["Not while a desk has the claim.","A reason does not help.","Age does not matter."],ex:"Reassign, return, close, exclude or reopen, but not while a desk still has them."},
 {q:"Posting closed a claim as Payment posted. How can it be reopened?",correct:"By a later inventory file that lists it as open, or when the posting supervisor sends its ledger row to AR",wrongs:["The team lead reopens it from Team lead actions","The biller reopens it with an entry","The team lead uses Return to biller"],whyNot:["Team leads can never reopen a claim Posting closed.","Notes are locked; billers cannot.","A claim Posting closed cannot be returned to a biller."],ex:"2.171.0: besides a later inventory file, the posting supervisor's Send to AR on a ledger row reopens it for the AR team lead, marked Reopened by the Payment Posting supervisor."},
 {q:"A biller edits their latest entry after you excluded the claim. Is the claim back?",correct:"No. An edit never undoes a team lead's Close or Exclude",wrongs:["Yes, the edit reopens it","Yes, if the edit changes the SAAG","Yes, after one hour"],whyNot:["Edits never undo a Close or Exclude.","Changing the SAAG does not undo it.","Time does not change it."],ex:"An edit never undoes a team lead's Close or Exclude."},
 {q:"You use Return to biller. Which notes are needed?",correct:"Two: why it is returned, and what the biller must do now",wrongs:["None","One short note","Four review notes"],whyNot:["Two notes are required.","Both notes are needed.","Four notes are for the Needs attention review."],ex:"2.158.0: Team lead actions › Return to biller, with two required notes."},
 {q:"A new EOB came for a claim. The biller did nothing wrong. How do you return it?",correct:"Return to biller with No error: no score change",wrongs:["Return to biller with Error","Close the claim","Reassign it to the pool"],whyNot:["Error lowers the biller's QA score; nothing was wrong.","There is still work to do.","The biller who worked it should act on the update."],ex:"No error: a new update came; the claim goes back with the note and no score change."},
 {q:"You Return to biller a claim that Submission still has. What happens?",correct:"It stays at the desk and comes to the biller when the desk finishes",wrongs:["It is pulled out of Submission at once","It is refused","It closes"],whyNot:["A claim at a desk stays there until the desk finishes.","It is accepted; it waits for the desk.","Nothing is closed."],ex:"A claim still with Posting, Submission or Rejections stays at the desk."},
 {q:"Who can use Return to biller?",correct:"A team lead or account manager, and up",wrongs:["Any biller on the client","The Posting desk person","The Submission desk person"],whyNot:["Billers cannot.","Desk people cannot.","Desk people cannot."],ex:"Only AR team leads, account managers and up can return a claim to a biller."}
]);
add("sup","Brahmastra floor","bra-live",[
 {q:"On Live › Floor now, when is a person idle?",correct:"30 minutes without an entry in the shift",wrongs:["10 minutes without an entry","60 minutes on break","When they are not logged in to Shastra"],whyNot:["10 minutes past shift start is late, not idle.","Break over 60 minutes is amber, not idle.","Not logged in is a separate alert."],ex:"Idle = 30 minutes without an entry in the shift."},
 {q:"When does the Not logged in pop-up come?",correct:"An hour after the shift began with no punch",wrongs:["10 minutes after the shift began","At 18:00 IST","At the end of the shift"],whyNot:["10 minutes is the late mark.","18:00 is the bell for named claims.","It comes an hour after the start."],ex:"Not logged in alert (an hour after the shift began with no punch)."},
 {q:"You mark a biller Out today for a half day. How many hours does it count?",correct:"4 hours",wrongs:["8 hours","2 hours","0 hours"],whyNot:["8 hours is a full day.","Half day counts 4 h.","Half day counts 4 h."],ex:"Mark Out today (Half day counts 4 h)."},
 {q:"You press Reallocate equally. Who gets the untouched claims?",correct:"Team members logged in to Shastra and not marked out",wrongs:["Every biller on the client","Only the fastest biller","The team lead"],whyNot:["Only those logged in and not marked out.","They are split equally.","Team leads do not get claims."],ex:"Untouched claims split equally, highest priority first, among team members logged in to Shastra and not marked out."},
 {q:"When does a row on Floor now turn amber?",correct:"A break over 60 minutes, or idle of 30 minutes or more",wrongs:["Any break at all","Late by 5 minutes","Worked under target by noon"],whyNot:["Only a break over 60 minutes.","Late is 10 minutes past shift start, and it is not the amber rule.","Amber is about break and idle."],ex:"Amber: break over 60 min, or idle of 30 min or more."}
]);
add("sup","Brahmastra floor","bra-needs",[
 {q:"You review a claim sent back by Submission. What goes on the timeline?",correct:"Four notes: why it came, what was reviewed, findings, next action",wrongs:["One short note","Only the next action","Nothing; you just reassign"],whyNot:["The review needs four notes.","All four notes are needed.","Review adds four notes."],ex:"Review: four notes (why it came, what was reviewed, findings, next action) go to the timeline."},
 {q:"When does a Sent back claim turn red?",correct:"After 48 working hours",wrongs:["After 24 hours","After 2 days","After 7 days"],whyNot:["It is 48 working hours.","2 days is the From ledger rule.","It turns red much sooner."],ex:"Sent back turns red after 48 working hours."},
 {q:"A claim comes back to AR for the third time. What happens?",correct:"It escalates to the AR team lead",wrongs:["It closes","It goes to the admin","Nothing special"],whyNot:["Nothing is closed.","It goes to the AR team lead.","The third return escalates."],ex:"A claim returned to AR 3 times escalates to the AR team lead."},
 {q:"A claim waits for a named biller who cannot take it, and its TFL is 8 days away. Where do you see it?",correct:"Needs attention › Named biller can't take it",wrongs:["Live › Floor now","Reports › SLA","The Escalation tracker"],whyNot:["Floor now shows people, not these claims.","SLA does not list these claims.","It is not an escalation."],ex:"Named biller can't take it: TFL (DOS + payer TFL days) under 10 days."},
 {q:"A client request was sent 3 working days ago with no answer. What happens?",correct:"The claim comes back to the desk as 'Chase the client'",wrongs:["It closes","It goes to the VP","Nothing; it waits"],whyNot:["Nothing is closed.","It comes back to the desk.","After 3 working days it comes back."],ex:"No answer 3 working days after sending brings the claim back to the desk as 'Chase the client'."},
 {q:"A past-TAT item cannot be closed yet. With Can't close yet, how far can the expected date be?",correct:"Up to 30 days",wrongs:["Up to 7 days","Up to 90 days","Any date"],whyNot:["The limit is 30 days.","The limit is 30 days.","There is a 30-day limit."],ex:"Past TAT holds: Can't close yet with a reason and an expected date up to 30 days."},
 {q:"When does the AR past-TAT reminder email go out?",correct:"18:30 IST, Monday to Friday",wrongs:["08:30 IST, Monday to Friday","10:00 IST every day","At midnight"],whyNot:["08:30 IST is the desk email.","10:00 IST is the task reminder.","It goes at 18:30 IST."],ex:"AR past-TAT reminder email at 18:30 IST, Mon-Fri. Desk emails at 08:30 IST."},
 {q:"A claim was sent to Submission with the wrong action. Where do you find it now?",correct:"Needs attention › Sent back to AR › By Submission",wrongs:["Needs attention › At Submission by mistake","Live › Floor now","It stays at Submission"],whyNot:["That list was removed in 2.171.0.","Floor now shows people.","Misrouted claims leave Submission at once."],ex:"2.171.0: At Submission by mistake is gone; those claims move at once into Sent back to AR › By Submission."},
 {q:"A poster marks a ledger row Need AR assistance. When does it reach you?",correct:"After the posting supervisor reviews it and picks Send to AR",wrongs:["At once, before any review","Never; ledger rows stay at Posting","After the biller closes it"],whyNot:["It waits in Supervisor review first.","Send to AR brings it to you.","The biller does not see it first."],ex:"2.164.0: rows sent to AR wait in Supervisor review; then Sent back to AR › By Payment posting (and From ledger)."}
]);
add("sup","Brahmastra floor","bra-tasks-tl",[
 {q:"Which TAT can you give a team task?",correct:"24 or 72 working hours, custom hours, or a date",wrongs:["Only 24 hours","Only a date","Only 1 week"],whyNot:["There are more choices.","There are more choices.","Not a fixed week."],ex:"TAT: 24 or 72 working hours, custom hours, or a date (end of day)."},
 {q:"How many files can a team task carry?",correct:"Up to 6, 8 MB each",wrongs:["Up to 4, 10 MB each","Up to 10, 5 MB each","One file only"],whyNot:["4 pictures is the Feedback tab limit.","The limit is 6 files of 8 MB.","Up to 6."],ex:"Files: up to 6, 8 MB each."},
 {q:"When does the daily task reminder go to supervisors?",correct:"10:00 IST, Monday to Friday",wrongs:["18:30 IST every day","08:30 IST, Monday to Friday","Only on Mondays"],whyNot:["18:30 IST is the AR past-TAT email.","08:30 IST is the desk email.","It goes every working day."],ex:"Daily task reminder 10:00 IST, Mon-Fri, to supervisors."}
]);
add("sup","Brahmastra floor","bra-escalations",[
 {q:"You log a new escalation. How is the SR number set?",correct:"Automatically, per client (SR1, SR2...)",wrongs:["You type any number","The admin gives it","It is the claim number"],whyNot:["It is set by Brahmastra.","It is automatic.","It is a separate SR number."],ex:"SR No is automatic per client (SR1, SR2...)."},
 {q:"You close an escalation. Which close date is allowed?",correct:"A date between the received date and today",wrongs:["Any future date","A date before the received date","Only today"],whyNot:["A future date is not allowed.","It cannot be before it was received.","Any date in that range works."],ex:"Close date between received date and today."},
 {q:"What is the target for the SLA Escalations KPI?",correct:"0",wrongs:["1","5","10%"],whyNot:["One escalation already turns it red.","The target is 0.","It is a count, target 0."],ex:"SLA Escalations KPI target 0: green at 0, red at 1+ per period."},
 {q:"How long can an escalation description be?",correct:"2,000 characters",wrongs:["500 characters","4,000 characters","No limit"],whyNot:["500 is the Team status comment limit.","4,000 is the claim note limit.","There is a 2,000 limit."],ex:"Field limits: description, comment, root cause, actions 2,000 chars each."}
]);
add("sup","Brahmastra reports","bra-stack",[
 {q:"Another team lead on your project asks you to type PKT % for their people. Can you?",correct:"No. You can type Stack values only for your own people",wrongs:["Yes, on the same project","Yes, with a reason","Yes, if the month is not locked"],whyNot:["Same project or not, the server refuses it.","A reason does not help.","Lock is not the issue."],ex:"Cannot type Stack values for another team lead's people, even on the same project."},
 {q:"When can a manager lock last month's Stack?",correct:"From 05:00 IST on the 1st, once the month is over",wrongs:["Any time during the month","Only on the 15th","Only the admin can lock"],whyNot:["The month must be over.","From the 1st, not the 15th.","Managers and up lock; only admin unlocks."],ex:"Lock from 05:00 IST on the 1st after month end."},
 {q:"A Stack percentage works out to 94.519%. What is shown?",correct:"94.51%",wrongs:["94.52%","95%","94.5%"],whyNot:["Percentages are cut, never rounded up.","Never rounded to whole numbers.","Cut at 2 decimals, not 1."],ex:"Percentages are cut at 2 decimals, never rounded up."},
 {q:"An associate's Stack is 86%. Which band?",correct:"4",wrongs:["5","3","2"],whyNot:["5 needs 92% or more.","3 is from 72%.","2 is from 70%."],ex:"Stack bands: ≥92% 5, 85 4, 72 3, 70 2, 65 1."},
 {q:"Who can use the Stack report and upload Extra production?",correct:"Team leads and above, not SMEs",wrongs:["Everyone, including billers","SMEs only","The admin only"],whyNot:["Billers see only My stack.","SMEs cannot.","Team leads and managers can too."],ex:"SME cannot use the Stack report or upload Extra production."},
 {q:"You want to compare this month with last month for your team. Where do you go?",correct:"People - Stack Rank, Compare with, Last month",wrongs:["Reports › Compare","Live › Floor now","Audit › Dashboard"],whyNot:["The Compare tab was removed in 2.166.0.","Floor now is live status, not month compare.","The audit dashboard does not compare Stack."],ex:"Compare with: Off, Last month, Pick month, Custom dates (up to 92 days); What changed, Copy for 1:1s and Excel."},
 {q:"With Compare with set to Custom dates, how long can the range be?",correct:"Up to 92 days",wrongs:["Up to 7 days","Up to 30 days","Any length"],whyNot:["The limit is 92 days.","The limit is 92 days.","There is a 92-day limit."],ex:"Compare with: Custom dates up to 92 days."}
]);
add("sup","Brahmastra reports","bra-sla",[
 {q:"A client's SLA is 85%. Which colour?",correct:"Amber",wrongs:["Green","Red","Blue"],whyNot:["Green is 90 and above.","Red is under 80.","There is no blue band."],ex:"SLA bands: green 90 and above, amber 80-89, red under 80."},
 {q:"What is the target for claims over 90 days?",correct:"15%",wrongs:["5%","25%","90%"],whyNot:["The target is 15%.","The target is 15%.","90 is the age, not the target."],ex:"Client health and digest: over-90 target 15%."},
 {q:"A production biller is at 85% attainment. On Team status they are:",correct:"Below the mark",wrongs:["On track","Ramp-up","Keep going"],whyNot:["Under 90% is below the mark.","Ramp-up is for Training/OJT people.","Keep going is for 100% or more."],ex:"Production people under 90% attainment are 'below the mark'."},
 {q:"Who is on the To line of the Monday digest and client emails (2.137.0)?",correct:"The Accountable desk team lead",wrongs:["Every biller on the client","The VP only","The admin"],whyNot:["Billers are not on these emails.","The VP is in CC as Informed.","The admin is not the To."],ex:"To the Accountable desk team lead. CC backups + RACI Consulted + Informed."}
]);
add("sup","Brahmastra reports","bra-audit-tl",[
 {q:"A biller is on PIP. How much of their work is sampled for audit?",correct:"100%",wrongs:["40 to 50%","5 to 10%","20 to 30%"],whyNot:["That is Production fresher.","That is Production experienced.","That is Outlier."],ex:"Sampling: PIP/QIP 100%."},
 {q:"When is a biller set to Outlier by itself?",correct:"After 2 weeks in a row under 95%",wrongs:["After one audit under 98%","After 1 month under 90%","Only when the team lead sets it"],whyNot:["One audit is not enough.","It is 2 weeks under 95%.","It is set automatically."],ex:"Outlier is set automatically after 2 weeks in a row under 95%."},
 {q:"You want a Call Audit. What do you need?",correct:"The VOIP#",wrongs:["The patient's phone number","The payer's fax number","Nothing extra"],whyNot:["No patient details are needed.","Fax is not used.","A Call Audit needs the VOIP#."],ex:"Data Audit or Call Audit (VOIP# needed)."},
 {q:"How many errors are on the audit list?",correct:"20: 11 fatal, 8 major, 1 non-fatal",wrongs:["10: 5 fatal, 5 major","20, all fatal","15: 5 fatal, 10 major"],whyNot:["There are 20 errors.","Only 11 are fatal.","There are 20 errors."],ex:"20 errors: 11 fatal, 8 major, 1 non-fatal; weights add to 100%."},
 {q:"Where do you pick claims to audit now?",correct:"Audit › Claims, with the suggested sample",wrongs:["Audit › To audit","Audit › Reports","Reports › Third Eye"],whyNot:["To audit was removed in 2.169.0.","The Reports sub tab of Audit is gone.","Third Eye is the quality report."],ex:"Audit sub tabs: Claims, Dashboard, Rebuttals, Rework, Error list."},
 {q:"Audit › Claims suggests a claim with the reason Past error. What does it mean?",correct:"An auditor found an error on the same SAAG or payer in that biller's work in the last 30 days",wrongs:["The claim was audited before","The biller is on PIP","The claim is over 90 days old"],whyNot:["It is about a past error pattern, not an earlier audit of this claim.","Stage share is the Target reason.","Age is not the reason."],ex:"Past error picks: up to 3 a biller a day; the rest show it as a hint."},
 {q:"A biller rebuts your audit. Who decides?",correct:"You, the auditor (or a QA person on the client)",wrongs:["The biller's team lead, after a re-audit","The biller","Nobody; it closes after 48 hours"],whyNot:["There is no team lead re-audit step since 2.161.0.","Billers never judge their own rebuttal.","Someone must give Agree or Disagree."],ex:"A rebuttal goes straight to the auditor who made the audit; a QA person on the client can also give the verdict."},
 {q:"You find an error on a claim. Do you tick a box to ask for rework?",correct:"No. Every audit with an error needs rework; there is no checkbox",wrongs:["Yes, Rework needed must be ticked","Yes, and also send Return to biller","Only for fatal errors"],whyNot:["Rework is automatic for every audit with an error.","Auditors have no separate Return to biller.","Any error, not only fatal, needs rework."],ex:"2.161.0: every audit with an error needs rework; the claim goes back with a Needs fixing list."}
]);

TRACKS.forEach(x=>BRAHMASTRA_TRACKS.push(x));
Q.forEach(x=>BRAHMASTRA_QUIZ.push(x));
})();
