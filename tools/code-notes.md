# Code notes for the maintainer

These notes were comments in the files a learner downloads. They live here so those files stay small
(tests/speed.test.js has size limits).

## After any change to an inline script in index.html

Run `node tools/csp-hash.js`. The page policy lists a hash of each inline script. With a wrong hash the browser
refuses the script and the whole page stays blank. `node tests/csp.test.js` fails until the hashes are right.

# index.html

## Plain-question helpers (course search)

Plain-question helpers. New joiners ask "what is health insurance" or "who pays the doctor":
the course search keeps words like insurance, claim and payer (the denial search drops them
as noise), strips the question scaffolding, and matches aliases by phrase or by word set.

## SCRIPT_URL

the Gurukul email script 
SCRIPT_URL is the web app URL (it ends in /exec) of the Google Apps Script in
tools/gurukul-email.gs. It does the two jobs that need email: it sends feedback
straight to the maintainers, and it sends and checks the one-time password that
opens the Certification page for approved email IDs. While SCRIPT_URL is empty,
feedback falls back to the user's own mail app and Certification stays locked.

## Feedback

feedback by email 
"Send feedback" posts the message to the email script, which mails it to the
maintainers and stores nothing. While SCRIPT_URL is empty, or if a send fails,
the form falls back to a pre-filled email in the user's own mail app, or to
copying the text. The Feedback button stays hidden while FEEDBACK_TO is empty.

## RCM Basics course

RCM BASICS COURSE  
Content lives in basics.js (BASICS_MODULES, BASICS_QUIZ). The course is a
nested outline: Day → module → lesson, every level a <details> dropdown, so a
lesson opens in place and closing it brings the list straight back. Each day
ends with a randomised quiz drawn from that day's modules. Search filters the
tree; the cycle map and the Ask tab open lessons in place.

## Printable results

printable results 
No backend: the browser's print dialog (or Save as PDF) is the record. Every
quiz ends with the same row: a name box, Print results, Copy as text.

## Specialties

Specialties: the course engine, third instance (specialties.js, spec-vision.js, ...) 
Tracks → modules → topics in #specTree, progress in its own storage key, an assessment
after each module and a practice round per track; the certificate is in Certification.

## Brahmastra tab

Brahmastra: the course engine, fourth instance (brahmastra.js) 
Role tracks → modules → topics in #braTree, progress in its own storage key, an
assessment after each module and a practice round per track. A track marked soon
("Coming soon") has topics only: no quiz and no certificate.

## Certification

Certification 
One certificate per area, each with its own assessment and printout:
  1 RCM Basics         20 questions across every module of the course, 4 of them payment scenarios
  2 Denial management  20 questions: library theory across every category, call vignettes, one payer call
  3 Process training   one per client playbook (picked from a drop-down), questions spread over its modules
  4 QA certification   one per process: at least 5 audited claims at an overall 95% or more, after that process's training
Pass mark 80%. No backend: records live in this browser ("gk_cert") and the signed printout is the record.

## pvLogo: the logo for printouts

The Purview Healthcare logo for printouts, as one SVG: the top bar's mark, with its gradient
renamed because the top bar is hidden while printing, and the wordmark as SVG text with a
gradient fill (CSS gradient text can show hairline edges in PDFs). Units are the mark's
(16 per top-bar pixel); the text widths are Poppins's own, held fixed so a stand-in font
keeps the same layout.

## Certification lock

Certification lock: approved email IDs only, opened by a one-time password 
The page asks for an email ID. The email script sends a 6-digit OTP if that ID
is on its approved list (kept only in the script's settings, not in this public
code) and checks it when it is typed in. Then Certification stays open on this
device for the hours the script allows (4), or until "Lock now". The access record
never holds signature pictures.

## An assessment in progress (gk_cert_run)

an assessment in progress with an approval by OTP is kept on this device (gk_cert_run): its questions, the
answers so far, the approval it belongs to (its token), the name and when it began. After a reload or a closed
tab the same sign-in can resume it: the same attempt goes on, so one approval still gives one assessment.
gk_cert_run_tab says which tab has it open; that tab marks it every few seconds (and lets go when the page is
closed or reloaded), so another tab can tell it is still open there and leaves it alone: Start and Get a new OTP
in a second tab do not end the sign-in that the first tab is using. Lock now and the idle lock still clear every
tab and remove the saved attempt: on a shared computer, a lock wins. The Dashboard's Sign out is a separate
sign-in and leaves the assessment alone.

## certLog

a certificate was issued on this device: record it with the email script, using the Certification
approval's token (never the Dashboard's). The script answers with the Trainer and Manager signature
pictures for this certificate; they are kept with this certificate's own record (`id`), so printing,
the PDF and the email show them later. Best effort: it never blocks, and the returned promise always
resolves (a failure leaves the certificate without signature pictures).

## Quiz questions made from DATA

QUIZ  
Questions are generated from DATA, so the quiz can never drift out of sync
with the reference content. The hard part is guaranteeing exactly one right
answer: any line or code that belongs to more than one scenario is excluded
from being either the answer or a distractor. Lines are compared by meaning
(gist), so "When did you receive the claim?" and "When did you receive this
claim?" count as the same line. Wrong options come only from denials far
from the one asked about (see farFrom), never from a near-twin whose lines
could also be right.

## Related denials

Related denials never supply each other's wrong options or "false" lines, because a line from one
can be right for the other: denials in the same family (every coordination-of-benefits denial
needs the primary insurance details), close cousins (two denials that share a call line or step
that at most two others also use), and the half of the library nearest in topic.

## Wrong options

A wrong option must also be plainly about something else. It has to carry a word from its own
denial's name or keywords that is specific to that denial and appears nowhere in the denial being
asked about ("hospice", "modifier", "WC"). A general step that fits many denials ("calculate the
appeal deadline", "send it to the coding team") is never used as a wrong option: it may be right.

## Housekeeping lines

Housekeeping lines (documenting the call, follow-up dates, the appeal deadline, asking for the reference number)
belong on the list but do not resolve a denial, so they are never the answer to "which step resolves it". They also
fit every denial, so they are never offered as a wrong option either. A line is housekeeping when that is its main
instruction, after any "If ..., " clause: "request reprocessing and set follow-up" still resolves the denial.

## Installable app wiring

installable app wiring 
Registers the offline service worker when served over https (or localhost),
so the site works offline; installing is left to the browser's own menu.
Opening the file directly from disk skips all of this harmlessly.

## Shorter comments (v93)

These comments were shortened in index.html in v93 to make room. Each is here in full, under the code line it stood above.

### saagHtml

SAAG helper: suggests Status / Sub Status for the denial, then gives the Bucket for the chosen Action.
Combinations come from the "Finalized SAAG" sheet. SAAG_MAP (denial -> sub status) is the only hand-made part.

### FB_PHI_RE

patient details must not go to the feedback mail: a numeric date with a 4 digit year, a DOB, MRN, SSN,
member ID or subscriber ID label followed by a value (4 or more characters with a digit in it), an SSN pattern, or a run of 9 or more digits.
A CPT code (92015), a denial code (CO-16), a written-out date (10 November 2026) or a ZIP code still go.
The same test runs in the Apps Script (looksLikePhi_)

### bOwnAlias

on the RCM Basics tab (ownFirst), a plain-language phrase written for a topic (BASICS_ALIASES) asks for that topic:
it comes first, then the rest by score; the Ask tab keeps the plain score order

### mountQuiz

opts.noStop: no Close quiz button while the quiz runs (a certification assessment: one approval is one assessment);
opts.quiet: no right or wrong and no running score until the end, and the pick can be changed until Next (joining assessments);
opts.result(picks,score,n): HTML that replaces the standard result; opts.wire(area,picks,score,n): wires that HTML

### mountQuiz: opts.resume, onPick, owns

opts.resume: the picks of an attempt saved earlier (same questions), to go on from the next question;
opts.onPick(picks): called after each answer; opts.owns(): false once another tab has taken this attempt over

### missRowHTML

one missed question in the review after a quiz: the question, the right answer, the trainee's answer, why the
right one is right and why the picked one is wrong, and (for a Brahmastra question) a button to open its topic.
It is drawn after the result is saved, so it changes nothing in the score, the lock or the approval.

### openAny

Purview SOP playbooks: the course engine, second instance 
Clients to modules to topics in #sopTree, progress in its own storage key, a
short assessment after each module and a practice round per client.

### UPD_NEW_DAYS

Client updates: each playbook can carry updates:[{date:"YYYY-MM-DD",by,title,summary,lessons:[ids]}]; a topic it
touches carries upd:"YYYY-MM-DD". Shown as a "What changed" panel, an Updated badge for 30 days, and a banner in the topic.

### certPrintBy

the Trainer and Manager lines of a printout. Names: the ones saved with the certificate, else the supervisor
signed in now. Signature pictures come only from the certificate's own record: the email script hands them
out once, when the certificate is issued (cert-log), and they are kept with that certificate only.

### braPaneNotes

a Brahmastra pane: the certificate to take first (a reminder only, never a gate; AR, Posting and Submission backups
must take both, as BRAHMASTRA_CERT_GUIDE says, so the line names them) and a note when Brahmastra
has changed since the certificate was issued

### certStart: by, started

the supervisor whose sign-in opened Certification, and the day this attempt began: taken again for every
new set of questions, because "New set of questions" starts an attempt without coming back here

### certStart: a certificate kept aside

kept aside only until the next lock (Lock now, the idle lock, Get a new OTP): certDropOthers then removes it.
The certificate was counted on the Dashboard (cert-log above), but it cannot be printed or emailed here

### certPlain

the certificate as a PDF file: drawn on a canvas to the same plan as the printout (A4 landscape,
150 dots per inch), then wrapped as a one-page PDF. No library and nothing leaves the device.

### certMail

email the certificate to the supervisor whose sign-in opened Certification (the script sends only to that email ID).
`auto`: sent by itself when a certificate is issued; with no sign-in or no script it then stays quiet.
`from`: the approval that started the assessment; its token is used while someone is still signed in.

### certMail: certMailBusy

a send under way belongs to the sign-in that began it (p.certMailBusy holds its token): for that sign-in a
newly issued certificate goes right after it; another sign-in is not held up by it

### certSwitchPerson

one computer, several team members: the certificate records on this device are kept per person. When an
approval names someone else, the previous person's records are put aside and this person's own come back.
Records put aside last only until the next lock (see certDropOthers).

### CERT_RUN_LOST

this tab may go on with the attempt: the saved attempt is still this one, this tab was the last to take it, and no
other tab has it open. Once a tab has lost an attempt it never owns it again (a page back from the back/forward
cache, or a tab that was frozen), unless it takes it again with Resume assessment.

### certRun

the saved attempt of the sign-in open now, with .mine (on screen in this tab) and .elsewhere (open in another
tab); null when there is none. One left by a sign-in that has ended, and not open anywhere, is removed.

### certDropOthers

a shared computer keeps only the certificate records of the person who was signed in last (so theirs come back
when they are approved again): records kept aside for anyone else (an earlier person, or a quiz that finished
after someone else was approved) are deleted at every lock, and do not come back

### DASH

Dashboard: material status, owners and scope per project and track, and certificate counts.
Nothing here is stored in this public page: the rows and counts live in the Gurukul email
script (Script Properties), reached with the access token issued at OTP time.

### DASH_ACCESS_KEY

the Dashboard's own sign-in: a supervisor's email ID and an OTP sent to that email ID (purpose "self").
It is kept apart from Certification: a team member's one-assessment approval never opens the Dashboard.

### IDLE_LOCK_MS

shared computers: after IDLE_LOCK_MS with no activity, Certification locks and the Dashboard signs out.
The last-active time is kept in localStorage, so activity in any tab counts, and a reload after a long
break locks before anything is shown. Nothing happens while nobody is signed in.

### idleCheck

lock if someone is (or was, in another tab) signed in and the last activity is too old; true when it locked.
When nobody is signed in any more but someone was at the last check, before their sign-in would have ended
(Lock now or Sign out in another tab), this tab is cleared too, without a message, so nothing of that person
stays on screen. A sign-in that simply ended leaves an assessment on screen to be finished.

### topicOf

How a "why not" names what a borrowed line is about: the anchor plus the neighbouring words of the other denial's
name ("liability carrier", "place of service"), else the keyword of that denial that shares most with the line
("three year rule E/M" reads better than "three").

### The QA sign-in (v93)

QA scores and the Quality certificate need the supervisor on this device: a Dashboard sign-in (kind "sup"), or the
QA sign-in (kind "qa", about 2 hours, good only for cert-log and cert-mail of qa: keys). QA_ACCESS is kept in the page's
memory only and counts only while the Certification sign-in it was opened under is still there. Lock now, the idle lock,
Get a new OTP and Remove my data clear it and sign it out at the script. A team member's one-assessment approval alone
cannot add, change or remove QA rows or issue the certificate. A script older than 93.1 answers no-name to purpose "qa":
the page then asks for the Dashboard sign-in, as before.
The old code for a Quality certificate that could not be counted (nolog) is unchanged: the next print, download or email tries again.

# joining.js

## Joining assessments

Purview Gurukul: joining assessments.
The "Joining assessment" box at the top of the Certification tab. Everyone who joins takes one:
- a fresher is trained first, then takes the first assessment. Pass: the next stage of training.
  Fail: refresher training, then the second assessment.
- an experienced joiner takes the first assessment on joining. Pass: project training starts.
  Fail: refresher training, then the second assessment.
An attempt starts with an OTP from the trainer (since v93): the candidate types a full name and the trainer's email ID, the
trainer gets the OTP by email, and one OTP starts one attempt. The approval that comes back can only send that one result
(script 93.1). The result then goes to that trainer by itself. A script older than 93.1 sends its ordinary assessment OTP:
the page only starts the attempt with it, ends it at the script (sign-out) and drops it, so it can never open a certificate.
Script 88.1 has no sign-out: there a copied approval stays good for 4 hours, until the owner puts in the new script.
Resume asks for the same full name, so the next person at the computer cannot go on with someone else's attempt. No new OTP is needed.
An attempt in progress also keeps the trainer's email ID ("trainer"), so that its result goes there. One begun long ago may have
none: then nothing is sent. The score comes from the candidate's browser and is not verified.
gk_join_log keeps the newest 10 finished results, so a fail before a pass stays visible; two results never have the same time.
A new joining.js with an old copy of the page has no otpCall: it asks to reload in a few minutes.
A lock or a sign-out (joinLock) clears the typed name, the trainer, a waiting OTP and an open result, never an attempt in progress.
The lock is in the page. The questions are in this public file, so a determined person can still read them.
The request that waits for its OTP is in sessionStorage gk_join_otp (this tab only). An attempt in progress (gk_join_run) keeps the
approval in "ap" until it ends. An attempt begun before v93 has no "ap" and can still be finished.
Another person's name and score are never shown: only that there was an attempt under another name, and when.
RULE: no top-level const or let in index.html may have the name of one in the last released joining.js. For some minutes
after a release a browser can hold one new and one old file, and a clash would stop the whole page (tests/appr-v93.test.js).
The end of this file draws the extra Dashboard blocks. Their actions and "Remove my data" are in index.html.

Rules for this file (the repository is public):
- Very simple English. No long dashes: use "to", a comma or a colon.
- Made-up amounts only. No staff names, no email or web addresses, no patient, claim or provider data.
- The six papers are fixed: every question of the paper except the ones waiting for the trainer,
  in the order of the trainer's paper.
- The options keep the order of the paper (A to D) and are NOT shuffled, unlike the certificates.
  Some options say "Both A and B" or "All of the above", and the trainer talks through the paper by letter.
- Left out until the trainer confirms them (two same options, or an answer mark that looks wrong):
  second attempt, up to 1 year: questions 3, 4 and 6 of the sheet. Second attempt, more than 1 year: questions 3 and 4.

Shape: JOINING.papers[] = {id, kind, attempt, title, sections:[{name, qs:[[question, [A,B,C,D], right index]]}]}.
A paper with no topics has one section with the name "". A question is plain text; "\n" is a line break.
This file loads before the main script, so at load it only defines things.

# brahmastra.js

## BRAHMASTRA_COMPETENCIES

What a certified user can do in Brahmastra, skill by skill. The AR user certificate is built so that passing it means
the person can use Brahmastra in full: every skill below is taught in its lessons (l) and asked by questions that name it
in "comp". critical:true = a must-know skill: it has at least 2 questions, and a test prefers it. The result page lists
the skills of the questions a person missed (BRAHMASTRA_SKILLS_HTML). The supervisor certificate works the same way: its
skills (SUP-...) cover the team lead's, account leader's and AR backup's day, and every supervisor question names one.
