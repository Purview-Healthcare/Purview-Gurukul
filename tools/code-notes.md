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

# joining.js

## Joining assessments

Purview Gurukul: joining assessments.
The "Joining assessment" box at the top of the Certification tab. Everyone who joins takes one:
- a fresher is trained first, then takes the first assessment. Pass: the next stage of training.
  Fail: refresher training, then the second assessment.
- an experienced joiner takes the first assessment on joining. Pass: project training starts.
  Fail: refresher training, then the second assessment.
Open to anyone, with no OTP and no sign-in. The result is emailed to the trainer only when a trainer email ID is typed.
The end of this file holds small parts of other screens: removing the data on this device and the extra Dashboard blocks.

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
