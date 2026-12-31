/* Purview Gurukul: email script (Google Apps Script web app)
   ----------------------------------------------------------
   The Gurukul site is static, so it cannot send email by itself. This one small
   web app does the jobs that need email, and keeps the small records behind
   the Dashboard:

     1. Feedback. Each message from the Feedback button, with up to three
        screenshots, is emailed straight to the maintainers in FEEDBACK_TO.
        Nothing is stored: no sheet and no copy. Recipients are fixed here,
        so the web app cannot be used to email anyone else, and only PNG or JPG
        images (checked by their first bytes, up to 2 MB each) go through as
        attachments. The subject names only a kind of feedback the page offers;
        any other text is mailed as "Feedback". A message that looks like it
        holds patient details is refused; a "where" or "page" text that does is
        left out and the message still goes. Feedback is open to anyone, so it is
        the first mail to stop: none goes out once fewer than 62 of the day's
        emails are left (60 are kept for the other mail). The mail says that the sender's
        name, email ID and text are not checked.

     2. Certification approval. A team member types their full name and their
        supervisor's email ID. If that email ID is on the approved list, this script
        emails the supervisor a 6-digit one-time password (OTP) that names the team
        member, and checks the OTP when it is typed in. Each OTP lets that person
        take one assessment. An OTP works once, for 10 minutes, with 5 tries. Many
        team members can ask the same supervisor at the same time: each request has
        its own OTP. Only a fingerprint of each OTP is kept, in Google's short-term
        cache (with the typed name; an OTP that is never used stays there up to
        6 hours, but it stops working after 10 minutes). The OTP gives the team member's browser a token for that one
        assessment only (kind "one", 4 hours): it can record one certificate at or
        above the pass mark (which is when the Trainer and Manager signature pictures
        are handed out, for that certificate only), and email it a few times. It never
        opens the Dashboard, and it cannot record or email a Quality (QA) certificate:
        QA scores need the supervisor's own sign-in (point 3).
        An email ID that is not on the list gets the same answer as one that is, but
        no mail goes out, and its OTP can never be right: nobody can use this page to
        find out who is approved. Every accepted request counts toward the same limits
        and answers after the same short wait, mail or no mail. The OTP is only in the body of the email, never in
        the subject. The subject shows at most 40 characters and 4 digits of the name. The name the person typed is shown in the mail as plain text
        that cannot become a link (a dot gets a space after it), and the mail says
        the name is not checked. The approval itself keeps the name as typed.
        Limits: one supervisor gets at most 60 assessment OTPs an hour and at most
        80 in any 6 hours (a bigger batch can ask a second approved supervisor).
        Everyone together gets at most 300 requests in any 10 minutes: that number
        is only a safety stop. The limits and the wrong tries are counted under a
        lock, so requests sent at the same moment cannot slip past. When very many
        people press Send OTP in the same second, a few may be told the service
        did not answer: nothing is counted for them and a second try works.
        The OTP for a joining assessment (point 5) has the same limits and shares
        these counts: a stranger gets no extra mails by asking for both kinds.
        Assessment OTPs stop while 10 or fewer of the day's emails are left: that
        share is kept for the supervisors' own Dashboard sign-in.

     3. Dashboard. The Dashboard page (same approved email IDs, with their own
        sign-in: the supervisor asks for an OTP for themselves and types it in; these
        requests have limits of their own, 6 an hour for one email ID and 100 in any
        10 minutes for everyone, which assessment requests cannot use up) shows,
        for every project and specialty track, whether its training material is
        up to date, with the reason when it is not, who manages it and leads it,
        and its scope of work; and how many certificates have been issued, by
        step and by project. That data lives in this script's Script Properties,
        not in the public Gurukul code: project rows under DASH_PROJECTS, the
        certificate counts under CERTS_<key> (a count and a fingerprint of each
        certified email ID, never the name), and the last 60 certificates under
        CERT_RECENT (name, step, score, date, and "by": the first 12 characters,
        before the @, of the email ID of the supervisor it came through, so a
        wrong entry can be traced). A signed access token issued at
        that sign-in (kind "sup", 12 hours) is required for every dashboard call.
        QA sign-in. To add Quality (QA) scores on a team member's computer, the
        supervisor uses a smaller sign-in of its own (kind "qa", 2 hours). It can
        record and email QA certificates and nothing else: the Dashboard, its rows
        and the certificate check refuse it. Its OTP email says so. It shares the
        6 an hour and the 100 in 10 minutes of the Dashboard sign-in.
        How long the list is kept: an entry of CERT_RECENT older than 1 year is not
        shown, and is removed at the next certificate or joining result, or at the
        next Dashboard sign-in or Dashboard load. The counts and fingerprints under
        CERTS_ stay, so the totals do not fall. An entry with a missing or odd date
        is never removed for its age.
        A supervisor's own sign-in (Dashboard or QA) records Quality (QA) certificates
        only, at most 30 an hour together, and the Dashboard sign-in saves or removes at most 60 project rows an hour
        (past that the page says the script is busy; the count starts again
        within the hour). At most 40 different project rows are kept. Text that
        is too long is refused, not cut: a reason over 600 characters, a manager
        or team lead name over 80, more than 12 scope items, or a scope item over
        60 characters, or a row of more than 1400 bytes in all (a letter in
        English is 1 byte, in Hindi 3). All rows share about 9 KB of storage,
        so the real limit is about 6 rows of the largest size, and all 40 only
        when the rows are short, as real rows are. When it is full a save is
        refused, and the page says to shorten the text.
        A supervisor can remove a row (action "dash-delete").
        A save with text that looks like patient details (a date in numbers with
        a 4-digit year, a DOB, an ID label with a value, or 9 or more digits in
        a row) is refused with the answer "phi". Write dates in words.
        The email with a supervisor's own sign-in code says in its subject and
        above the code that it must not be shared.
        Sign out, Lock now, the lock after 10 minutes with no activity, Get a
        new OTP, and "Remove my Gurukul data from this device" all tell the
        script, and the script refuses that sign-in from then on. The script keeps a fingerprint of each signed-out
        token (never the token) under TOKEN_DENY until the token would have
        ended anyway: at most 200 at one time; when it is full the one closest
        to its end is dropped.
        Every other certificate is recorded by the one-assessment approval of the
        person who passed. At most 200 different certificate keys are kept: 80
        for Quality (QA) keys and 120 for all the others, so made-up QA keys can
        never take the room of the other certificates. If the log shows
        "gurukul event: cert-log too-large", open Script Properties and delete
        the CERTS_ properties that belong to no real project or track.

     4. Certificates by email. When a certificate is issued, the page sends it as
        a PDF and this script emails it to the person who is signed in (the
        address is taken from the access token, so it cannot go to anyone else).
        A one-assessment approval mails only the certificate of the person it
        names. A PDF that can run something, has another file inside, opens a web
        address or sends a form is refused, as far as that can be read in the file (a part
        that is compressed is not read). Nothing is stored. Each one uses one of the day's emails, so the
        script stops sending certificates while 30 or fewer emails are left for
        the day (counted under the same lock as the other mail): OTP sign-in
        always keeps working.

     5. Joining assessments. A joining assessment starts with an OTP from the
        trainer. The candidate types their name and the trainer's email ID, and the
        trainer gets an email that says who wants to start which assessment. The OTP
        gives the candidate's browser an approval that can send one result: for that
        name, that assessment and that trainer, for 4 hours. It cannot record or
        email a certificate and does not open the Dashboard.
        The lock is in the page. The questions are in the public code, so a
        determined person can still read them or start without an OTP. A result that
        comes without an approval is still taken, because older pages send none, and
        so is one whose approval has ended; the mail says so.
        When the assessment is finished, the page sends the name, the assessment, the
        score and the times, and this script emails them to the trainer, but
        ONLY if that email ID is on the approved list (CERT_EMAILS, the same
        list as the supervisors). An email ID that is not on the list gets the
        same answer after the same short wait and counts toward the same
        limits, but no mail goes out and nothing is stored.
        The score is reported by the candidate's browser and is not verified:
        the script cannot see the answers. Anyone who knows an approved trainer
        email ID can send a made-up result. The mail says so and asks the
        trainer to see the result screen. The script works out Passed or Not
        passed itself (pass mark 80%) from the score and the number of
        questions, and refuses an assessment it does not know or a score that
        does not fit it.
        The mail subject is always "Gurukul joining assessment result": the
        name and the score are only in the body. The name is cut to 60
        characters and 4 digits.
        Limits: one trainer email ID gets at most 40 joining results an hour and
        at most 80 in any 6 hours. Everyone together gets at most 300 in any 10
        minutes (a safety stop). Feedback stops first of all mail, then joining
        results: no joining mail goes out while 40 or fewer of the day's emails
        are left, so certificates and OTPs keep their share.
        When no mail can go out (the day's emails are short, or Google refuses
        the mail), the page still gets the same answer as always, because a
        different answer would tell a stranger which email IDs are approved.
        The candidate then sees "Result sent" though no mail went. The result
        is still listed on the Dashboard, and the log shows
        "gurukul event: join-result no-mail". The page tells every candidate to
        show the result screen to the trainer as well.
        The last 40 results for approved trainers are kept under JOIN_RECENT
        for the Dashboard (name as typed, assessment, score, time, and the first
        12 characters of the trainer email ID), marked there as self-reported:
        at most 20 for one trainer. The oldest is dropped when a new one comes
        in. A result older than 90 days is not shown, and is removed at the same
        times as the old entries of CERT_RECENT (point 3).
        What a stranger can still do, if they know an approved trainer email
        ID: send made-up results to it. 40 of them in an hour fill that
        trainer's limit, so the trainer gets 40 mails, misses real results by
        mail for up to an hour (up to 6 hours after 80), and that trainer's real
        rows drop off the Dashboard list. Other trainers are not touched. This
        is why the trainer should always see the result screen.

        A second count holds the mails that really went out to one approved
        email ID (Script Property MAIL_COUNT): the same 60 an hour and 80 in 6
        hours for assessment and joining OTPs together, 6 an hour for the Dashboard
        and QA sign-ins together, and 40 and 80 for joining results. A stranger who floods the script can push the
        other counts out of Google's short-term memory, but not this one. Past it
        no mail goes out and the page still gets the usual answer, so nothing
        tells who is approved. The log then shows "gurukul event: otp-send
        no-mail". In normal use this count is never reached first.
        A small risk that is known and accepted: on a day when few emails are
        left, "quota" can be answered after many requests for one approved email
        ID, and not for one that is not approved, because only the first uses real
        mail. It takes dozens of requests, which that supervisor sees as mails.

     6. Certificate check code. When a certificate is recorded (not a QA one),
        the script gives back a short check code, such as 4K7QD-9M2XA. It is
        made with a secret key of its own (GK_CERT_SECRET) from the name, the
        certificate, the score and the date. The page prints it on the
        certificate. On the Dashboard a supervisor can type those details and
        the code, and the script says if the code is genuine. At most 60 checks
        an hour for one supervisor.
        What it shows: this script recorded a certificate with that name,
        certificate, score and date under an approval. That catches a
        certificate that was made up in a browser without the script.
        What it does NOT show: that the score is true. The score is still sent
        by the person's browser and is not verified by the script. A person
        with a valid approval who changes the page can still send a pass.
        Certificates from before this version have no code and print as before.

     7. Who did what. Only you, the owner, can see these two lists. They are not on
        the Dashboard. Open the script project, then Project Settings (the gear
        icon) and look under "Script Properties":
          ACTIVITY_RECENT  the last 100 Dashboard sign-ins, saves and deletes, and
                           QA sign-ins ("qa-sign-in"), newest first: the time (UTC), the first 12 characters
                           of the supervisor's email ID, the action and the
                           project id. Fewer when the lines are long.
          DASH_OLD_ROWS    the last few Dashboard rows (up to 20) as they were
                           before someone changed or deleted them: when, who, and
                           the old row. "by" and "at" inside the row are the
                           person and the time of the older save.
        When a list is full, repeated entries go first: lines for the same
        person, action and project that came again later, and rows a person
        changed after saving them themselves. So one person saving many times does
        not push out the work of others.
        If writing to one of them fails, the save or sign-in still works.
        If a row with patient details was removed from the Dashboard, delete
        DASH_OLD_ROWS as well.
        APPROVAL_USED is a third list the script keeps for itself: the approvals
        that have already recorded their certificate or sent their joining result, at most 200, each until
        the approval ends. MAIL_COUNT (end of point 5) is a fourth: how many mails
        went to each approved email ID, under a fingerprint of the email ID.
        Leave both alone.

   Back up and restore. Everything this script remembers is in its Script
   Properties. If the Google account or the script project is lost, they are lost.
     To back up, about once a month and after every change to the approved list:
       1. Open Project Settings and look under "Script Properties".
       2. Copy the name and the value of each property into a file. The page may not
          show all of them when there are many: check that the ones below are there.
       3. Keep only the newest backup. An old backup still holds entries that were
          removed for their age. If you restore one, they are removed again at the next
          Dashboard sign-in.
       4. Keep the file in a private place that only you and one trusted person can
          open. Never put it in the Gurukul code, a chat or an email: it holds email
          IDs, names, signatures and the two secret keys.
     What matters most: CERT_EMAILS (the approved list), STAFF_ROSTER and the SIGN_
     properties (names and signatures), GK_CERT_SECRET (without it no printed check
     code can be checked again), DASH_PROJECTS (the Dashboard rows), and CERTS_...
     with CERT_RECENT (the certificate counts). There is no need to copy TOKEN_DENY,
     APPROVAL_USED, MAIL_COUNT or ACTIVITY_RECENT.
     To restore: make a new script project with the setup steps below. Before you
     deploy, add each property again with the same name and the same value. If the web
     app URL is new, put it in SCRIPT_URL in index.html.
     To put back one Dashboard row, open DASH_OLD_ROWS, find the old row, and type its
     text into the Dashboard form again.
     The two keys: GK_SECRET signs the sign-ins, GK_CERT_SECRET makes the certificate
     check codes. If you think GK_SECRET has leaked, first check that GK_CERT_SECRET is
     in the list, then delete GK_SECRET. The script makes a new one by itself,
     everyone signs in again, and old check codes stay good. If GK_CERT_SECRET is not in the
     list yet, sign in to the Dashboard once and look again. Never delete or change
     GK_CERT_SECRET: check codes printed before that would no longer be found genuine.

   The approved list is NOT in this file, because the Gurukul code is public. It
   lives in this project's Script Properties, where only you can see it.

   One-time setup, by the owner of the Google account that should send the mail
   (about five minutes):
     1. Open https://script.google.com/home and click "New project".
        Name it "Gurukul email script".
     2. Delete the sample code, paste this whole file, and click Save.
     3. Click Project Settings (the gear icon on the left). Under "Script
        Properties" click "Add script property":
          Property:  CERT_EMAILS
          Value:     the approved email IDs, separated by commas
        Click "Save script properties". Edit this value any time to add or
        remove people; it takes effect straight away, with no new deployment.
     4. Click Deploy > New deployment. Under "Select type" choose "Web app".
          Description:     Gurukul email
          Execute as:      Me
          Who has access:  Anyone
        Click Deploy, then "Authorize access" and allow sending email as you.
     5. Copy the "Web app" URL. It ends in /exec. Put it in SCRIPT_URL in
        index.html, or send it to whoever maintains Gurukul.
   Check: opening the URL in a browser shows {"ok":true,"service":"gurukul",...}.
   It never says who or how many are approved.
   The same line shows "version": the SCRIPT_VERSION of the code that is live.

   The log. The script writes a line to the Apps Script log (the Executions page
   of the project) when something goes wrong inside it, and one short line when
   a limit is hit, an OTP is cancelled after too many wrong tries, or a sign-in
   is refused. A line holds only the action and the answer, such as
   "gurukul event: otp-verify too-many" or "gurukul event: join-result limit".
   "gurukul event: join-result no-mail" means a joining result for an approved
   trainer got no mail (the day's emails were short, or the mail failed).
   It never holds an email ID, a name, an OTP, a token, a score or any text a
   person typed.

   Mail goes out from the account that deployed the script, named "Purview Gurukul".
   A free Google account can send to about 100 recipients a day, a paid Google Workspace
   account to about 1,500. A feedback message goes to two people and an OTP to one. Both
   kinds of account work: on a free one at most 20 feedback messages a day go out, because
   60 emails are kept for the other mail; on a paid one that share is hardly noticed.
   If you edit this file later, use Deploy > Manage deployments > Edit > New version,
   so the URL stays the same.
   Every time this file changes, raise SCRIPT_VERSION below. After you deploy, open
   the web app URL in a browser and check that "version" shows the new number. If it
   shows the old number, or no version at all, the old code is still live: deploy again
   as a new version.
   Version 93.1, what changed in this script:
     1. QA sign-in: a new purpose, "qa" (point 3 above). A supervisor no longer needs
        the full Dashboard sign-in on a team member's computer.
     2. Joining OTP: a new purpose, "join" (point 5 above). The result email has a new
        line that says if the person started with an OTP from the trainer.
     3. Old entries go: joining results after 90 days, entries of the recent
        certificates list after 1 year (points 3 and 5 above). Certificate counts stay.
        If Google cannot read the storage for a moment, nothing is written over it.
   No new permission and no new Script Property. Nobody is signed out. The two keys and
   the form of the access tokens stay as they were.
   How to put it live: deploy this script first, then release page version 93 on the same
   day. Pages of version 90 to 92 work with it. Until this script is live, the deletion
   dates in the privacy note of the page are not true. The first Dashboard sign-in after
   that removes what is already too old. Tell the supervisors that there are two new
   emails: the QA sign-in code (never share it) and the joining OTP (give it to the
   candidate only if you know them).
   Version 92.1, what changed in this script:
     1. A stranger who sends very many requests can no longer push a waiting OTP, the
        counts for everyone or the "used" mark of an approval out of the script's
        short-term memory. The counts for one supervisor (an hour, 6 hours, and the
        Dashboard sign-in) can still be pushed out that way, so the mails that really
        go out to one approved email ID are counted again in MAIL_COUNT (end of point 5 above).
     2. Feedback stops earlier (60 emails are kept for the other mail, before: 30).
     3. A certificate PDF that can run something, has a file inside, opens a web address
        or sends a form is refused.
     4. Two lists for the owner: ACTIVITY_RECENT and DASH_OLD_ROWS (point 7 above).
     5. The subject of an OTP email shows at most 40 characters and 4 digits of
        the name. The body shows all of it.
     6. A very long made-up name in the Feedback form can no longer keep the script busy.
     7. Feedback: "where" and "page" are checked for patient details too, and so are
        short dates such as 3/14/62.
     8. A Dashboard save with text that looks like patient details is refused.
     9. The email with a supervisor's own Dashboard code says: do NOT share.
    10. Certificate check codes have a key of their own, GK_CERT_SECRET. It starts as a
        copy of GK_SECRET, so codes already printed stay good.
   The script makes the new properties by itself: ACTIVITY_RECENT, DASH_OLD_ROWS,
   APPROVAL_USED, MAIL_COUNT and GK_CERT_SECRET.
   How to put it live: release the page (version 92) first, then paste and deploy this
   script soon after, on the same day. In between, the Dashboard says that the email script
   is not the latest version; everything still works. Then ask the supervisors to reload the
   Gurukul page once: a page opened before the release blames the script when a Dashboard
   text is refused for a date in numbers. After you deploy, sign in to the Dashboard once and
   check that GK_CERT_SECRET is in the list. Tell the supervisors once that the
   Dashboard code email has a new subject and must never be passed on.
   Version 90.1, what changed in this script:
     1. Joining results by email (point 5 above). New action "join-result".
        Mail goes only to an approved trainer email ID. The score is reported
        by the candidate's browser and is not verified.
     2. Sign out, Lock now, the lock after 10 minutes with no activity, Get a
        new OTP, and "Remove my Gurukul data from this device" are told to the
        script, which refuses that sign-in from then on (TOKEN_DENY, point 3
        above). New action "sign-out".
     3. Dashboard rows: at most 40, over-long text is refused (also a row
        over 1400 bytes in all), and a supervisor can remove a row. New
        action "dash-delete".
     4. Certificate check code (point 6 above). New action "cert-check", and
        "cert-log" now answers with the code. The code shows that the script
        recorded the certificate. The score itself is still sent by the browser
        and is not verified.
     5. The Feedback box in the page now asks for a tick that no patient
        details are included. Nothing changed in the script for it: the
        script's own test for patient details stays.
   Nobody is signed out by this update and no new permission is asked for.
   Access tokens have the same form as in version 88 ("v2", with a kind: "one"
   for one assessment, "sup" for a supervisor's own Dashboard sign-in). This
   update does not change them or the secret that signs them, and it needs no
   new Script Property set by hand: JOIN_RECENT and TOKEN_DENY are made by the
   script itself. You can delete either of them at any time: deleting
   JOIN_RECENT empties the joining list on the Dashboard, and deleting
   TOKEN_DENY lets signed-out sign-ins work again until they end. */

const SCRIPT_VERSION = "93.1";   // which version of this file is live: the Gurukul version it goes with, a dot, and a count of script updates since. Raise it with every change to this file. The web app URL and the Dashboard reply show it
const FEEDBACK_TO = ["shreya.k@purview-healthcare.com", "sweety.t@purviewservices.com"];
const MAX_MESSAGE = 4000;      // characters
const BURST_LIMIT = 20;        // feedback messages from everyone together...
const BURST_WINDOW = 600;      // ...in any 10 minutes (seconds)
const FEEDBACK_RESERVE = 60;   // of the day's mail allowance, this much is kept back: anyone can send feedback, so it stops first of all mail, before joining results (40), certificates (30) and OTPs (10)
const MAX_FILES = 3;           // screenshots per message
const MAX_FILE_BYTES = 2 * 1024 * 1024;   // one screenshot. The page never sends more than about 1.65 MB
const MAX_TOTAL_BYTES = 6 * 1024 * 1024;
const FEEDBACK_TYPES = ["Content correction", "Something is confusing", "Missing topic or denial", "Bug or display problem", "Suggestion", "Feedback"];   // the kinds of feedback the page offers (its chips, and "Feedback" when none is picked). Any other text is mailed as "Feedback"
const WHERE_SUBJECT = 80;      // characters of "where" shown in the subject; the body keeps all of it

const OTP_MINUTES = 10;        // an OTP works this long
const OTP_TRIES = 5;           // wrong guesses before it is cancelled
const OTP_GAP = 60;            // seconds before the same person can ask the same supervisor again
const OTP_PER_HOUR = 6;        // per hour: Dashboard sign-in OTPs to one email ID, and assessment OTPs for one team member to one supervisor
const OTP_PER_SUPERVISOR = 60; // assessment OTPs to one supervisor per hour, all team members together (a training batch asks at once)
const OTP_PER_SUPERVISOR_LONG = 80;   // ...and in any 6 hours, so one email ID cannot be sent mail hour after hour
const OTP_LONG_WINDOW = 21600; // seconds: 6 hours, the longest the cache keeps an entry
const OTP_BURST = 300;         // assessment OTP requests for everyone together in any 10 minutes (listed or not, so "busy" never tells who is approved). A high safety stop only: real mail is held by the per email counts and the shares kept back, and a low number would let a stranger with made-up email IDs switch OTPs off for everyone
const OTP_BURST_SELF = 100;    // Dashboard sign-in OTP requests for everyone together in any 10 minutes, counted apart (listed or not), so assessment requests can never fill it. Also a high safety stop only
const OTP_SELF_RESERVE = 10;   // of the day's mail allowance, this much is kept back for Dashboard sign-in OTPs: assessment OTPs stop first (feedback, joining results and certificates stop earlier still)
/* Google's cache holds at most 1,000 entries. Past that it keeps only the 900 that are furthest from their end, so
   a stranger who makes many entries pushes out the ones that end soonest. So two kinds of entry are always written
   with the longest life there is (CACHE_LONG), and every other entry with a shorter one (CACHE_REST at most):
     - the counters for everyone together, and the marks of mails about to go out;
     - every OTP record, for a listed email ID or not.
   At most about 850 entries of these kinds can be made in the 10 minutes an OTP lives (300 + 100 requests in any one
   window, two windows can meet), fewer than the 900 that are kept, so a live OTP record is never pushed out. The time an
   OTP or a count really ends is written inside the entry, so the longer life changes nothing else. It is done the same
   way for every email ID, so nothing about it can tell who is approved */
const CACHE_LONG = 21600;      // seconds: 6 hours, the longest the cache allows
const CACHE_REST = 20400;      // 20 minutes less, so that an entry of any other kind goes first
const CACHE_SHARED = ["burst", "otpburst", "otpburst-self", "joinburst", "certmailburst"];   // the counters for everyone together
const MAIL_IDS_MAX = 140;      // email IDs and kinds of mail with a count in MAIL_COUNT at one time (about 55 bytes each, under 9 KB)
const USED_MAX = 200;          // approvals whose "used" mark is kept in Script Properties at one time (about 36 bytes each, well under 9 KB)
const ACTIVITY_MAX = 100;      // lines in the list of Dashboard sign-ins, saves and deletes
const OLD_ROWS_MAX = 20;       // Dashboard rows kept from before they were changed or deleted
const SUBJECT_NAME_MAX = 40;   // characters of the typed name in the subject of an OTP mail (the body shows all of it)
const SUBJECT_NAME_DIGITS = 4; // ...and digits: enough for "Asha 2", too few for a phone number
const PENDING_SECONDS = 120;   // a mail that was let in but never sent (the script stopped half way) is forgotten after this long
const LOCK_WAIT_MS = 10000;    // how long a request waits for the lock before it answers "send failed" (the page says: try again)
const LOCK_AFTER_MS = 2000;    // ...and how long for the tidy-up after a mail has gone: that one is not needed, the mark ends by itself
const OTP_REPLY_MS = 2500;     // every accepted OTP request answers after at least this long (plus a little at random), mail or no mail
const OTP_REPLY_JITTER = 500;  // ...up to this much more, at random
const ACCESS_HOURS = 12;       // how long a supervisor's own Dashboard sign-in lasts
const ASSESS_HOURS = 4;        // how long a team member's one-assessment approval lasts
const QA_HOURS = 2;            // how long a QA sign-in lasts: it records and mails Quality (QA) certificates and nothing else
const ONE_MAILS = 3;           // certificate emails for one approval (the automatic one and two resends)
const CERT_PASS = 80;          // percent: the pass mark of an assessment (the page uses the same)

const SIGN_RE = /^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/;   // a signature picture: PNG only
const SIGN_MAX = 9000;         // characters
const CERT_KEY_RE = /^(rcm|denials|final|proc:[a-z0-9-]+|qa:[a-z0-9-]+|spec:[a-z0-9-]+|bra:(?:ar|sup|posting|postsup|submission|subsup|ev|evsup))$/;   // bra: a Brahmastra role track with an assessment (AR user, AR supervisor, Posting user and supervisor, Submission user and supervisor, EV user and supervisor). Any other bra: key is refused. A new track: add its id here and redeploy
const CERT_PDF_MAX = 3 * 1024 * 1024;   // bytes: one certificate PDF
const CERT_MAIL_PER_HOUR = 30; // certificate emails to one email ID per hour
const CERT_MAIL_BURST = 40;    // ...and for everyone together in any 10 minutes
const CERT_MAIL_RESERVE = 30;  // of the day's mail allowance, this much is kept back for OTPs
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const RECENT_MAX = 60;         // certificates kept in the "recent" list
const RECENT_BYTES = 8 * 1024; // ...and never more than this, safely under the 9 KB a Script Property holds
const DASH_IDS = /^[a-z0-9-]{1,40}$/;
const CERT_LOG_SUP_PER_HOUR = 30;   // Quality certificates one supervisor's own sign-in can record per hour (each one needs at least 5 audited claims typed in, so real use stays far below)
const DASH_SAVE_PER_HOUR = 60;      // project rows one supervisor can save per hour (the Dashboard has about 20 rows)
const CERT_KEYS_MAX = 200;          // different certificate keys that can have a count (the page has about 30). Made-up keys can never fill the Script Properties
const CERT_KEYS_QA_MAX = 80;        // ...of these, Quality (QA) keys, which a supervisor's sign-in makes. They have a share of their own, so they can never take the room of the other keys
const BY_MAX = 12;                  // characters of the supervisor's email ID, before the @, kept with a recent certificate
const DASH_ROWS_MAX = 40;           // different project rows that can be saved (the page has about 20)
const DASH_ROW_BYTES = 1400;        // one project row as it is stored. All rows share one Script Property of about 9 KB, so at least 6 rows of the largest size fit, and far more of normal size
const DENY_MAX = 200;               // signed-out tokens remembered at one time (about 33 bytes each, well under 9 KB)
const CODE_ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";   // the 32 characters of a certificate check code: no I, L, O or U
const CERT_CHECK_PER_HOUR = 60;     // certificate checks by one supervisor per hour
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;   // a date as year-month-day
/* the joining assessments. Paper id: [number of questions, title]. Must match joining.js (a test checks it) */
const JOIN_PAPERS = {
  "fresher-first":  [40, "Fresher: first assessment"],
  "fresher-second": [39, "Fresher: second assessment (after refresher training)"],
  "exp1-first":     [20, "Experienced, up to 1 year: first assessment"],
  "exp1p-first":    [20, "Experienced, more than 1 year: first assessment"],
  "exp1-second":    [17, "Experienced, up to 1 year: second assessment (after refresher training)"],
  "exp1p-second":   [20, "Experienced, more than 1 year: second assessment (after refresher training)"]
};
const JOIN_PER_TRAINER = 40;        // joining results to one trainer email ID per hour (a batch finishes together)
const JOIN_PER_TRAINER_LONG = 80;   // ...and in any 6 hours (OTP_LONG_WINDOW)
const JOIN_BURST = 300;             // for everyone together in any 10 minutes, listed or not. A high safety stop only, like OTP_BURST: a low number would let a stranger with made-up email IDs switch joining results off for everyone
const JOIN_MAIL_RESERVE = 40;       // this much of the day's mail is kept for certificates and OTPs
const JOIN_RECENT_MAX = 40;         // joining results kept for the Dashboard
const JOIN_BY_MAX = 20;             // ...of these, for one trainer: many made-up results sent to one trainer cannot push out the results of the others
const JOIN_NAME_MAX = 60;           // characters of the name in a joining result
const JOIN_NAME_DIGITS = 4;         // digits kept in that name, so a name cannot read like a score
const DAY_MS = 86400000;
const APPROVAL_MAX = 1200;          // characters of a joining approval. A real one is shorter; a longer text is not read
const JOIN_KEEP_DAYS = 90;          // a joining result older than this is not shown and is removed
const CERT_KEEP_DAYS = 365;         // ...and an entry of the recent certificates list. The counts and fingerprints (CERTS_) stay
const KEEP_FROM = Date.UTC(2026, 0, 1);   // Gurukul is younger than this: an entry with an earlier date has a wrong date, and is never removed for its age
/* answers that are written to the log as one line: the action and the answer, never anything a person typed */
const LOG_EVENTS = ["too-many", "limit", "limit-person", "busy", "quota", "no-access", "used", "too-large", "bad-action"];

function doGet() {
  return json_({ ok: true, service: "gurukul", feedback: true, otp: true, dash: true, version: SCRIPT_VERSION });   // never how many are approved
}

function doPost(e) {
  let d;
  try { d = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }
  catch (err) { return json_({ ok: false, error: "bad request" }); }
  if (!d || typeof d !== "object") return json_({ ok: false, error: "bad request" });
  /* `act` is always one of the fixed words below, never the text that was sent: it is what goes in the log */
  let act = "other", r;
  try {
    if (d.action === "otp-send") { act = "otp-send"; r = otpSend_(d); }
    else if (d.action === "otp-verify") { act = "otp-verify"; r = otpVerify_(d); }
    else if (d.action === "dash-get") { act = "dash-get"; r = dashGet_(d); }
    else if (d.action === "dash-save") { act = "dash-save"; r = dashSave_(d); }
    else if (d.action === "cert-log") { act = "cert-log"; r = certLog_(d); }
    else if (d.action === "cert-mail") { act = "cert-mail"; r = certMail_(d); }
    else if (d.action === "join-result") { act = "join-result"; r = joinResult_(d); }
    else if (d.action === "sign-out") { act = "sign-out"; r = signOut_(d); }
    else if (d.action === "dash-delete") { act = "dash-delete"; r = dashDelete_(d); }
    else if (d.action === "cert-check") { act = "cert-check"; r = certCheck_(d); }
    else if (d.action !== undefined && d.action !== "" && d.action !== "feedback") r = { ok: false, error: "bad-action" };   // a misspelled action is refused, never mailed as feedback
    else { act = "feedback"; r = feedback_(d); }
  } catch (err) {
    /* something went wrong inside the script (the lock was busy, a Google service failed, a bug). The log
       gets the action and where it happened, so the owner can see it on the Executions page */
    try { console.error("gurukul error: " + act + " " + String(err && err.stack || err)); } catch (e2) {}
    return json_({ ok: false, error: "send failed" });
  }
  logEvent_(act, r);
  return json_(r);
}
/* one log line for an answer that matters for security: a limit was hit, an OTP was cancelled after too many
   wrong tries, a sign-in was refused, the storage is full. Only the action and the answer, both fixed words of
   this script. The same line is written whether an email ID is on the approved list or not */
function logEvent_(act, r) {
  if (!r || r.ok !== false || LOG_EVENTS.indexOf(r.error) < 0) return;
  try { console.log("gurukul event: " + act + " " + r.error); } catch (err) {}
}

/* ── 1. feedback ───────────────────────────────────────────────────────────── */
function feedback_(d) {
  if (d.website) return { ok: true };                      // hidden trap field: only bots fill it
  const message = text_(d.message, MAX_MESSAGE);
  if (message.length < 3) return { ok: false, error: "empty" };
  /* the name is tested as it will be mailed, cut to 80 characters: testing a very long text takes minutes */
  if (feedbackPhi_(message) || feedbackPhi_(line_(d.name, 80))) return { ok: false, error: "phi" };   // patient details never go to the mail

  /* checked and counted together under the lock, before sending, so messages sent side by side cannot all pass.
     The lock is let go before the mail goes out */
  const cache = CacheService.getScriptCache();
  let mark = 0;   // the time on this run's "about to be sent" marks
  const refused = locked_(function () {
    const burst = window_(cache, "burst", BURST_WINDOW);
    if (burst.n >= BURST_LIMIT) return { ok: false, error: "busy" };
    let left = 100;
    try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
    if (left - pending_(cache) < FEEDBACK_RESERVE + FEEDBACK_TO.length) return { ok: false, error: "busy" };   // never spend the OTPs' share
    windowAdd_(cache, "burst", BURST_WINDOW, burst);
    mark = pendingAdd_(cache, FEEDBACK_TO.length);
    return null;
  });
  if (refused) return refused;
  try {
    feedbackMail_(d, message);
  } catch (err) {
    /* the mail did not go: give the count back */
    locked_(function () { windowSub_(cache, "burst", BURST_WINDOW); pendingAdd_(cache, -FEEDBACK_TO.length, mark); });
    return { ok: false, error: "send failed" };
  }
  try { locked_(function () { pendingAdd_(cache, -FEEDBACK_TO.length, mark); }, LOCK_AFTER_MS); } catch (err) {}   // the mail has gone; the mark ends by itself if the lock is busy
  return { ok: true };

  /* builds the mail from the fields of the request and sends it */
  function feedbackMail_(d, message) {
    /* only a kind of feedback the page offers is named: any other text would let a stranger write the subject */
    const type = FEEDBACK_TYPES.indexOf(line_(d.type, 60)) >= 0 ? line_(d.type, 60) : "Feedback";
    const clean = function (x) { return feedbackPhi_(x) ? "" : x; };   // "where" and "page" are filled in by the page: if they look like patient details they are left out, and the message still goes
    const where = clean(line_(d.where, 200));
    const name = line_(d.name, 80);
    const email = line_(d.email, 121);
    const page = clean(line_(d.page, 300));
    const replyTo = email.length <= 120 && EMAIL_RE.test(email) ? email : "";   // an over-long address is dropped, never cut into a different one
    const files = screenshots_(d.attachments);

    const body =
      "Type: " + type + "\n" +
      "Where: " + (where || "-") + "\n" +
      "From: " + (name || "(not given)") + (replyTo ? " <" + replyTo + ">" : "") + "\n" +
      "Page: " + (page || "-") + "\n" +
      (files.length ? "Screenshots: " + files.length + " attached\n" : "") + "\n" +
      message + "\n\n" +
      "Sent from the Feedback button in Purview Gurukul." + (replyTo ? " Reply to this email to answer the sender." : "") + "\n" +
      "The form is open to anyone: the name, the email ID and the text above are not checked. Do not act on a request for a password, a sign-in or a payment.\n";

    const mail = {
      to: FEEDBACK_TO.join(","),
      subject: "Gurukul feedback: " + type + (where ? " — " + where.slice(0, WHERE_SUBJECT).trim() : ""),
      body: body,
      name: "Purview Gurukul"
    };
    if (replyTo) mail.replyTo = replyTo;
    if (files.length) mail.attachments = files;
    MailApp.sendEmail(mail);
  }
}

/* patient details: a numeric date with a 4 digit year, a DOB, MRN, SSN, member ID or subscriber ID label
   followed by a value (4 or more characters with a digit in it), an SSN pattern, or a run of 9 or more digits. A CPT code (92015), a denial code (CO-16),
   a written-out date (10 November 2026) or a ZIP code still go. The page runs the same test (fbLooksLikePhi) */
const PHI_RE = [
  /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}\b/,
  /\b\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}\b/,
  /\b(?:dob|d\.o\.b\.?|date of birth|birth ?date|mrn|medical record (?:number|no\.?|#)|ssn|social security (?:number|no\.?|#)|member ?id|subscriber ?id)(?:\s*(?:is|was|of|number|no\.?|ending(?: in| with)?|ends (?:in|with)|starting(?: with)?|starts with|#|:|=|-))*\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d|(?=[a-z\/.-]*\d)[a-z0-9][a-z0-9\/.-]{3,})/i,
  /\b\d{3}-\d{2}-\d{4}\b/,
  /\d{9,}/
];
function looksLikePhi_(s) {
  const t = String(s == null ? "" : s);
  return PHI_RE.some(function (r) { return r.test(t); });
}
/* in feedback only: also a short date written month/day/year with slashes, such as 3/14/62. It is not in PHI_RE,
   because the page uses that same list for audit reference numbers */
const PHI_SHORT_DATE = /\b(?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])\/\d{2}\b(?!\/)/;
function feedbackPhi_(s) {
  return looksLikePhi_(s) || PHI_SHORT_DATE.test(String(s == null ? "" : s));
}

/* up to MAX_FILES PNG or JPG images, within the size limits. Each is checked by its first bytes: the whole
   8 byte PNG signature, or the JPG start (FF D8) followed by a real first block (FF and a block code).
   The name and the type of the attachment are set here, never taken from the request */
function screenshots_(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  let total = 0;
  list.slice(0, MAX_FILES).forEach(function (f) {
    if (!f || typeof f.data !== "string") return;
    let bytes;
    try { bytes = Utilities.base64Decode(f.data.replace(/^data:[^,]*,/, "")); } catch (err) { return; }
    if (!bytes || !bytes.length || bytes.length > MAX_FILE_BYTES || total + bytes.length > MAX_TOTAL_BYTES) return;
    const u = function (k) { return (bytes[k] + 256) % 256; };
    const png = bytes.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(function (b, k) { return u(k) === b; });
    const jpg = bytes.length > 4 && u(0) === 0xff && u(1) === 0xd8 && u(2) === 0xff && u(3) >= 0xc0 && u(3) <= 0xfe;
    if (!png && !jpg) return;
    total += bytes.length;
    // numbered by position, never the name the page sent: an original file name can hold patient details
    out.push(Utilities.newBlob(bytes, png ? "image/png" : "image/jpeg", "screenshot-" + (out.length + 1) + (png ? ".png" : ".jpg")));
  });
  return out;
}

/* ── 2. certification lock: one-time password by email ─────────────────────── */
function approved_() {
  const raw = PropertiesService.getScriptProperties().getProperty("CERT_EMAILS") || "";
  return raw.split(/[\s,;]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return EMAIL_RE.test(s); });
}

function otpSend_(d) {
  const email = line_(d.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "bad-email" };
  const list = approved_();
  if (!list.length) return { ok: false, error: "no-list" };
  /* an email ID that is not on the list is answered exactly like one that is (same checks, same reply),
     but no mail goes out and its OTP can never be right: the reply never tells who is approved */
  const listed = list.indexOf(email) >= 0;

  /* "assess" (the default): a team member asks for one assessment. "self": the supervisor signs in to the Dashboard.
     "qa": the supervisor signs in for QA certificates only. It has the same limits and counts as "self".
     "join": a candidate asks for one joining assessment. It has the same limits and counts as "assess" */
  const purpose = ["self", "qa", "join"].indexOf(d.purpose) >= 0 ? d.purpose : "assess";
  const self = purpose === "self" || purpose === "qa";
  /* every assessment request names the team member it is for: the supervisor sees who asks, and the approval is for that person */
  const name = self ? "" : cleanName_(d.name);
  if (!self && (!name || purpose === "join" && !joinName_(name))) return { ok: false, error: "no-name" };
  const paper = purpose === "join" && typeof d.paper === "string" ? line_(d.paper, 40) : "";
  if (purpose === "join" && !Object.prototype.hasOwnProperty.call(JOIN_PAPERS, paper)) return { ok: false, error: "bad-paper" };
  /* the wait between two requests is per person asking, so team members can ask the same supervisor side by side.
     A sign-in for oneself has key names of its own ("otpgap-self:", "otpcount-self:"): the text a person types
     comes only after the ":" of a key name, so no made-up email ID or name can reach the Dashboard sign-in's keys */
  const gapKey = self ? "otpgap-self:" + email : "otpgap:" + email + "|" + name.toLowerCase();
  /* the hourly count for the Dashboard sign-in is kept apart from assessment requests: assessment requests
     from other people (or made-up names) can never use up a supervisor's Dashboard sign-in count */
  const countKey = (self ? "otpcount-self:" : "otpcount:") + email;
  /* one team member can ask one supervisor only OTP_PER_HOUR times an hour, so one person cannot use up the supervisor's count */
  const personKey = self ? "" : "otpperson:" + email + "|" + name.toLowerCase();
  /* a second, longer count for assessment OTPs to one supervisor (6 hours), so one email ID cannot be sent
     mail hour after hour. Counted the same for an email ID that is not on the list */
  const longKey = self ? "" : "otpday:" + email;
  /* the 10 minute count for everyone is also kept apart: made-up assessment requests can never stop Dashboard sign-in */
  const burstKey = self ? "otpburst-self" : "otpburst";
  /* an assessment OTP never uses the last of the day's mail: that share is kept for Dashboard sign-in */
  const need = self ? 1 : 1 + OTP_SELF_RESERVE;
  const cache = CacheService.getScriptCache();
  /* all limits are checked and counted together under the lock, before the mail, so requests sent side by
     side cannot all pass. Listed or not, every request is checked and counted the same way. The lock is
     let go before the mail goes out and before the padding wait */
  let mark = 0, room = true;   // mark: the time on this run's "about to be sent" mark. room: this email ID may still get a mail
  const mailKind = self ? "self" : "assess";
  const keys = [gapKey, countKey, burstKey, "mailpending"].concat(self ? [] : [personKey, longKey]);
  const refused = locked_(function () {
    const got = cache.getAll(keys) || {};   // one read for all the counts: the lock is held as short as possible
    if (got[gapKey]) return { ok: false, error: "wait", seconds: OTP_GAP };
    const count = windowOf_(got[countKey], 3600);
    if (count.n >= (self ? OTP_PER_HOUR : OTP_PER_SUPERVISOR)) return { ok: false, error: "limit" };
    const six = self ? null : windowOf_(got[longKey], OTP_LONG_WINDOW);
    if (six && six.n >= OTP_PER_SUPERVISOR_LONG) return { ok: false, error: "limit" };
    const person = self ? null : windowOf_(got[personKey], 3600);
    if (person && person.n >= OTP_PER_HOUR) return { ok: false, error: "limit-person" };
    const burst = windowOf_(got[burstKey], 600);
    if (burst.n >= (self ? OTP_BURST_SELF : OTP_BURST)) return { ok: false, error: "busy" };
    let left = Infinity;   // if the allowance cannot be read, the request is let in, as before
    try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
    if (left - pendingList_(got["mailpending"]).length < need) return { ok: false, error: "quota" };
    cache.put(gapKey, "1", OTP_GAP);
    windowAdd_(cache, countKey, 3600, count);
    if (six) windowAdd_(cache, longKey, OTP_LONG_WINDOW, six);
    if (person) windowAdd_(cache, personKey, 3600, person);
    windowAdd_(cache, burstKey, 600, burst);   // every accepted request counts, listed or not: "busy" never tells who is approved
    mark = pendingAdd_(cache, 1);
    room = mailRoom_(mailKind, email, listed, count, self ? OTP_PER_HOUR : OTP_PER_SUPERVISOR, six, OTP_PER_SUPERVISOR_LONG);
    return null;
  });
  if (refused) return refused;

  const started = Date.now();
  if (!room) console.log("gurukul event: otp-send no-mail");   // for the owner only
  /* the name as it is shown in the mail: plain text that a mail app cannot turn into a link. The approval
     itself keeps the name as typed */
  const shown = mailText_(name);
  const code = otpCode_(), salt = Utilities.getUuid(), until = Date.now() + OTP_MINUTES * 60000;
  const rid = Utilities.getUuid().replace(/-/g, "").slice(0, 16);   // this request's own OTP
  try {
    /* the OTP is only in the body: a subject shows on a lock screen and in mail lists */
    if (!listed || !room) { /* no mail */ }
    else if (purpose === "qa") MailApp.sendEmail({
      to: email,
      subject: "Do NOT share: your own Gurukul QA sign-in code",
      body: "DO NOT SHARE THIS CODE. It is only for you, the supervisor. Type it yourself.\n\n" +
        "Someone asked to open QA sign-in in Purview Gurukul with this email ID. " +
        "If it was you, type this one-time password (OTP) on the Certification page, on the team member's computer:\n\n" + code +
        "\n\nWhat it allows: for " + QA_HOURS + " hours, on that computer, to record Quality (QA) certificates and to email them to you. It does not open the Dashboard or any staff records. " +
        "Press Lock now when the scores are in.\n\n" +
        "The code works once, for " + OTP_MINUTES + " minutes. If it was not you, do not give it to anyone.\n",
      name: "Purview Gurukul"
    });
    else if (purpose === "join") MailApp.sendEmail({
      to: email,
      subject: "Purview Gurukul joining OTP for " + subjectName_(shown),
      body: "A person who typed the name \"" + shown + "\" asks to start this joining assessment in Purview Gurukul:\n" + JOIN_PAPERS[paper][1] + "\n\n" +
        "If you know this person and approve, give them this one-time password (OTP):\n\n" + code +
        "\n\nIt works once, for " + OTP_MINUTES + " minutes, for one attempt at this assessment. It does not open certificates or the Dashboard. " +
        "When they finish, the page sends you the result by email. Always look at the result screen as well. If you do not approve, do not share it.\n\n" +
        "The name was typed by the person who asks and is not checked. Gurukul never asks you to sign in anywhere or to open a link.\n",
      name: "Purview Gurukul"
    });
    else if (self) MailApp.sendEmail({
      to: email,
      /* a supervisor often passes on OTPs to team members, so this mail must not look like one of those */
      subject: "Do NOT share: your own Gurukul Dashboard sign-in code",
      body: "DO NOT SHARE THIS CODE. It is your own Dashboard sign-in code.\n" +
        "This is not a team member's OTP. If a team member asked you for a code, do not send this one: it opens all staff records.\n\n" +
        "Someone asked to sign in to the Purview Gurukul Dashboard with this email ID. " +
        "If it was you, type this one-time password (OTP) on the page yourself:\n\n" + code +
        "\n\nIt works once, for " + OTP_MINUTES + " minutes. If it was not you, do not enter it and do not give it to anyone.\n",
      htmlBody: '<p style="border:2px solid #b00020;padding:10px;color:#b00020"><b>Do NOT share this code. It is your own Dashboard sign-in code.</b><br>' +
        'This is not a team member&#39;s OTP. If a team member asked you for a code, do not send this one: it opens all staff records.</p>' +
        '<p>Someone asked to sign in to the Purview Gurukul Dashboard with this email ID. ' +
        'If it was you, type this one-time password (OTP) on the page yourself:</p>' +
        '<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:12px 0">' + code + '</p>' +
        '<p>It works once, for ' + OTP_MINUTES + ' minutes. If it was not you, do not enter it and do not give it to anyone.</p>',
      name: "Purview Gurukul"
    });
    else MailApp.sendEmail({
      to: email,
      subject: "Purview Gurukul OTP for " + subjectName_(shown),
      body: "A person who typed the name \"" + shown + "\" asks to take one assessment on the Purview Gurukul Certification page.\n\n" +
        "If you know this person and approve, give them this one-time password (OTP):\n\n" + code +
        "\n\nIt works once, for " + OTP_MINUTES + " minutes, for one assessment. If you do not approve, do not share it.\n\n" +
        "The name was typed by the person who asks and is not checked. Gurukul never asks you to sign in anywhere or to open a link.\n",
      htmlBody: '<p>A person who typed the name <b>' + html_(shown) + '</b> asks to take one assessment on the Purview Gurukul Certification page.</p>' +
        '<p>If you know this person and approve, give them this one-time password (OTP):</p>' +
        '<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:12px 0">' + code + '</p>' +
        '<p>It works once, for ' + OTP_MINUTES + ' minutes, for one assessment. If you do not approve, do not share it.</p>' +
        '<p>The name was typed by the person who asks and is not checked. Gurukul never asks you to sign in anywhere or to open a link.</p>',
      name: "Purview Gurukul"
    });
  } catch (err) {
    /* the mail did not go: give the wait and the counts back, so the person can try again at once */
    locked_(function () {
      cache.remove(gapKey);
      windowSub_(cache, countKey, 3600);
      if (longKey) windowSub_(cache, longKey, OTP_LONG_WINDOW);
      if (personKey) windowSub_(cache, personKey, 3600);
      windowSub_(cache, burstKey, 600);
      pendingAdd_(cache, -1, mark);
      mailBack_(mailKind, email);
    });
    return { ok: false, error: "send failed" };
  }
  /* not on the list: a fingerprint of a code nobody was sent, so every try is "wrong", as for a mistyped code */
  const h = listed ? digest_(salt + code) : digest_(Utilities.getUuid() + Utilities.getUuid());
  cache.put("otp:" + email + ":" + rid, JSON.stringify(Object.assign({ s: salt, h: h, t: 0, x: until, n: name, p: purpose }, paper ? { k: paper } : {})), CACHE_LONG);   // it ends at "x", after OTP_MINUTES; the long life only keeps it from being pushed out
  try { locked_(function () { pendingAdd_(cache, -1, mark); }, LOCK_AFTER_MS); } catch (err) {}   // the mail has gone; the mark ends by itself if the lock is busy
  /* the same wait with or without a mail: how long the answer takes never tells who is approved */
  const pad = OTP_REPLY_MS + Math.floor(Math.random() * OTP_REPLY_JITTER) - (Date.now() - started);
  if (pad > 0) Utilities.sleep(pad);
  return { ok: true, minutes: OTP_MINUTES, rid: rid };
}

function otpVerify_(d) {
  const email = line_(d.email, 120).toLowerCase();
  const code = String(d.code == null ? "" : d.code).replace(/\D/g, "").slice(0, 6);
  /* no "not on the list" answer here: an email ID that is not approved has an OTP that is never right (see otpSend_),
     so it gets the same "wrong" or "expired" answers as anyone who mistypes a code */
  /* each request has its own OTP: the request id comes back with the code */
  const cache = CacheService.getScriptCache(), rid = String(d.rid || "").replace(/[^a-f0-9]/g, "").slice(0, 16);
  if (rid.length !== 16) return { ok: false, error: "expired" };
  const key = "otp:" + email + ":" + rid;
  const done = function () { cache.remove(key); };
  let rec = null;
  /* the record is read, the try is counted and the record is written back under the lock, so guesses sent
     side by side are judged one after another and each one costs a try */
  const refused = locked_(function () {
    const raw = cache.get(key);
    if (!raw) return { ok: false, error: "expired" };
    try { rec = JSON.parse(raw); } catch (err) { rec = null; }
    if (!rec || typeof rec !== "object" || (rec.p !== "self" && rec.p !== "qa" && !rec.n) || (rec.p === "join" && !Object.prototype.hasOwnProperty.call(JOIN_PAPERS, String(rec.k)))) { done(); return { ok: false, error: "expired" }; }
    const left = Math.floor((rec.x - Date.now()) / 1000);
    if (left <= 0) { done(); return { ok: false, error: "expired" }; }
    if (code.length === 6 && digest_(rec.s + code) === rec.h) {
      done();   // an OTP works once
      /* only a right OTP gets here, and only an approved email ID is ever sent one, so the extra writes tell a
         stranger nothing. None of them can stop the sign-in */
      certSecretKeep_();
      if ((rec.p === "self" || rec.p === "qa") && approved_().indexOf(email) >= 0) activity_(email, rec.p === "qa" ? "qa-sign-in" : "sign-in", "");
      if (rec.p === "self") purge_();
      return null;
    }
    rec.t = (rec.t || 0) + 1;
    if (rec.t >= OTP_TRIES) { done(); return { ok: false, error: "too-many" }; }
    cache.put(key, JSON.stringify(rec), CACHE_LONG);
    return { ok: false, error: "wrong", left: OTP_TRIES - rec.t };
  });
  if (refused) return refused;
  const self = rec.p === "self";
  if (approved_().indexOf(email) < 0) return { ok: false, error: "expired" };   // taken off the list after the OTP was sent
  const who = roster_(email);
  /* no signature pictures here: they are handed out by cert-log, only for a certificate that is issued */
  if (self) {
    const until = Date.now() + ACCESS_HOURS * 3600000;
    return { ok: true, kind: "sup", email: email, hours: ACCESS_HOURS, token: token_(email, until, "sup", "", ""), name: who.name };
  }
  if (rec.p === "qa") {
    const until = Date.now() + QA_HOURS * 3600000;
    return { ok: true, kind: "qa", email: email, hours: QA_HOURS, token: token_(email, until, "qa", "", ""), name: who.name };
  }
  /* a joining approval comes back as "approval", not "token": no page can take it for a sign-in */
  if (rec.p === "join") {
    const until = Date.now() + ASSESS_HOURS * 3600000, trainee = cleanName_(rec.n);
    return { ok: true, kind: "join", email: email, hours: ASSESS_HOURS, approval: token_(email, until, "join:" + rec.k, rid, trainee), trainee: trainee };
  }
  const trainee = cleanName_(rec.n), until = Date.now() + ASSESS_HOURS * 3600000;
  return { ok: true, kind: "one", email: email, hours: ASSESS_HOURS, token: token_(email, until, "one", rid, trainee), name: who.name, manager: who.manager, trainee: trainee };
}

/* the name of the person behind an approved email ID, and of that person's manager, for the Trainer and
   Manager lines of a certificate. They live in the Script Property STAFF_ROSTER (never in this public
   file), as JSON: {"<email ID>": {"name": "...", "manager": "..."}, ...}. No entry gives two empty names. */
function roster_(email) {
  const out = { name: "", manager: "" };
  let all = null;
  try { all = JSON.parse(PropertiesService.getScriptProperties().getProperty("STAFF_ROSTER") || "{}"); } catch (err) { all = null; }
  if (!all || typeof all !== "object" || Array.isArray(all)) return out;
  Object.keys(all).forEach(function (k) {
    const r = all[k];
    if (String(k).trim().toLowerCase() !== email || !r || typeof r !== "object") return;
    out.name = typeof r.name === "string" ? line_(r.name, 80) : "";
    out.manager = typeof r.manager === "string" ? line_(r.manager, 80) : "";
  });
  return out;
}

/* six random digits from a random UUID (48 bits, so every code is equally likely in practice) */
function otpCode_() {
  const hex = Utilities.getUuid().replace(/-/g, "");
  return ("000000" + (parseInt(hex.slice(0, 12), 16) % 1000000)).slice(-6);
}
function digest_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}
/* a person's signature picture for the certificate, or "". It lives in a Script Property of its own (never
   in this public file) named SIGN_ plus the person's name as in STAFF_ROSTER, in small letters with _ for
   every space: "Asha Rao" is SIGN_asha_rao. The value is a small PNG with a clear background, as a data URI, under 9 KB. */
function signature_(name) {
  const slug = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (!slug) return "";
  const v = String(PropertiesService.getScriptProperties().getProperty("SIGN_" + slug) || "").trim();
  return v.length <= SIGN_MAX && SIGN_RE.test(v) ? v : "";
}

/* ── access tokens: v2|email|until|kind|rid|trainee, signed with a secret that lives only in Script Properties.
   kind "one": one assessment for the team member named in it (from that request's OTP, whose id is rid).
   kind "sup": the supervisor signed in for themselves (Dashboard).
   kind "qa": the supervisor signed in for Quality (QA) certificates only: cert-log and cert-mail with a qa: key.
   kind "join:<paper id>": one joining result, for the person and the assessment named in it, sent to that trainer.
   Every action checks the kind, so a token is refused everywhere else. Tokens without "v2" are from an older
   version and are refused. ── */
function secret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty("GK_SECRET");
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("GK_SECRET", s); }
  return s;
}
/* the key of the certificate check codes, in the Script Property GK_CERT_SECRET. It starts as a copy of GK_SECRET, so
   the codes already printed stay good. From then on GK_SECRET can be changed without spoiling a single code.
   certSecretKeep_ makes the copy when it is missing. It is called under the lock, and a write that fails stops
   nothing: until the copy is there GK_SECRET is used, which is the same text */
function certSecretKeep_() {
  try {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty("GK_CERT_SECRET")) props.setProperty("GK_CERT_SECRET", secret_());
  } catch (err) {}
}
function certSecret_() {
  return PropertiesService.getScriptProperties().getProperty("GK_CERT_SECRET") || secret_();
}
function sign_(body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_(), Utilities.Charset.UTF_8));
}
function token_(email, until, kind, rid, trainee) {
  const body = Utilities.base64EncodeWebSafe(["v2", email, until, kind, rid || "", trainee || ""].join("|"), Utilities.Charset.UTF_8);
  return body + "." + sign_(body);
}
/* what a valid token holds: {email, kind, rid, trainee, until}, or null (a bad signature, a token that was
   signed out, an older version, an expired token, or an email ID no longer on the approved list) */
function tokenInfo_(d) {
  const t = String(d && d.token || ""), i = t.indexOf(".");
  if (i < 1) return null;
  const body = t.slice(0, i), sig = t.slice(i + 1);
  if (sign_(body) !== sig) return null;
  if (denied_(t)) return null;   // signed out: refused from then on, on every action
  let dec;
  try { dec = Utilities.newBlob(Utilities.base64DecodeWebSafe(body)).getDataAsString(); } catch (err) { return null; }
  const f = dec.split("|");
  if (f.length !== 6 || f[0] !== "v2") return null;
  const email = f[1].toLowerCase(), until = Number(f[2]), kind = f[3], rid = f[4], trainee = f[5];
  if (!EMAIL_RE.test(email) || !(until > Date.now())) return null;
  const paper = kind.indexOf("join:") === 0 ? kind.slice(5) : "", named = kind === "one" || !!paper;
  if (paper ? !Object.prototype.hasOwnProperty.call(JOIN_PAPERS, paper) : ["one", "sup", "qa"].indexOf(kind) < 0) return null;
  if (named && (!/^[a-f0-9]{16}$/.test(rid) || !trainee)) return null;
  if (approved_().indexOf(email) < 0) return null;
  const out = { email: email, kind: paper ? "join" : kind, rid: named ? rid : "", trainee: named ? trainee : "", until: until };
  if (paper) out.paper = paper;
  return out;
}
/* ── sign out. The page tells the script when a person signs out or locks, and the script refuses that token
   from then on. What is kept is a fingerprint of the token (never the token) and the time the token would
   have ended anyway, in the Script Property TOKEN_DENY: {"<fingerprint>": <until, ms>, ...}. A Script
   Property and not the cache, because the cache keeps an entry 6 hours at most (a Dashboard sign-in lasts
   12) and drops entries when strangers fill it. Only a valid token can add an entry, one for each token. ── */
function denyKey_(t) {
  return digest_("deny|" + t).slice(0, 16);
}
function denyMap_() {
  let m = null;
  try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty("TOKEN_DENY") || "{}"); } catch (err) { m = null; }
  return m && typeof m === "object" && !Array.isArray(m) ? m : {};
}
function denied_(t) {
  const m = denyMap_(), fp = denyKey_(t);
  return Object.prototype.hasOwnProperty.call(m, fp) && Number(m[fp]) > Date.now();
}
/* the answer is always {ok:true}: it tells nothing about the token. A token that is not valid (bad, ended,
   off the list, signed out before) takes no lock and stores nothing */
function signOut_(d) {
  const info = tokenInfo_(d);
  if (!info) return { ok: true };
  const fp = denyKey_(String(d.token));
  locked_(function () {
    const old = denyMap_(), now = Date.now(), m = {};
    Object.keys(old).forEach(function (k) { const u = Number(old[k]); if (/^[A-Za-z0-9+\/]{16}$/.test(k) && u > now) m[k] = u; });   // entries past their end go
    const keys = Object.keys(m).sort(function (a, b) { return m[a] - m[b]; });
    while (keys.length >= DENY_MAX) delete m[keys.shift()];   // full: the one closest to its end goes
    m[fp] = info.until;
    PropertiesService.getScriptProperties().setProperty("TOKEN_DENY", JSON.stringify(m));
  });
  return { ok: true };
}
/* a name compared as the same person whatever the capitals or spacing */
function sameName_(a, b) {
  const f = function (s) { return String(s || "").toLowerCase().replace(/\s+/g, " ").trim(); };
  return !!f(a) && f(a) === f(b);
}
/* ── used approvals. An approval records one certificate and mails it ONE_MAILS times at most. The cache alone is not
   safe for that mark: a stranger can push entries out of it. So the mark is also kept in the Script Property
   APPROVAL_USED: {"<request id>": [end time in seconds, 1 if a certificate was recorded, certificate mails sent]}.
   A joining approval has a line here too: the 1 then means that its result was sent.
   Only a valid approval can write here, so a stranger cannot fill it. Entries past their end go; when it is full the
   one closest to its end goes. A write that fails stops nothing: the mark in the cache is still there.
   Read and written under the lock ── */
function usedMap_() {
  let m = null;
  try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty("APPROVAL_USED") || "{}"); } catch (err) { m = null; }
  return m && typeof m === "object" && !Array.isArray(m) ? m : {};
}
function usedOf_(info) {
  const m = usedMap_(), e = Object.prototype.hasOwnProperty.call(m, info.rid) ? m[info.rid] : null;
  return Array.isArray(e) ? { logged: e[1] === 1, mails: Number(e[2]) || 0 } : { logged: false, mails: 0 };
}
function usedSet_(info, use) {
  try {
    const old = usedMap_(), now = Date.now() / 1000, m = {};
    Object.keys(old).forEach(function (k) { if (/^[a-f0-9]{16}$/.test(k) && k !== info.rid && Array.isArray(old[k]) && old[k][0] > now) m[k] = old[k]; });
    const keys = Object.keys(m).sort(function (a, b) { return m[a][0] - m[b][0]; });
    while (keys.length >= USED_MAX) delete m[keys.shift()];
    m[info.rid] = [Math.ceil(info.until / 1000), use.logged ? 1 : 0, use.mails];
    PropertiesService.getScriptProperties().setProperty("APPROVAL_USED", JSON.stringify(m));
  } catch (err) {}
}
/* seconds a cache entry should last to cover the rest of a token's life (the cache keeps at most 6 hours) */
function tokenLeft_(info) {
  return Math.max(1, Math.min(CACHE_REST, Math.ceil((info.until - Date.now()) / 1000)));
}

/* ── dashboard ─────────────────────────────────────────────────────────────── */
function projects_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("DASH_PROJECTS") || "{}") || {}; } catch (err) { return {}; }
}
/* the counts and the two lists are made from the text that was read (`raw`). The read itself is done by the caller and is
   never hidden: a read that fails stops the write after it, so an empty list can never take the place of a good one */
function certsFor_(raw) {
  let c = null;
  try { c = JSON.parse(raw || "null"); } catch (err) { c = null; }
  return c || { n: 0, people: {} };
}
function recentAll_(raw) {
  let a = null;
  try { a = JSON.parse(raw || "[]"); } catch (err) { a = null; }
  return Array.isArray(a) ? a : [];
}
function recent_(raw) { return fresh_(recentAll_(raw), CERT_KEEP_DAYS); }
/* ── how long things are kept. fresh_ leaves out the entries older than `days`. Only a date written exactly as this
   script writes it, not before KEEP_FROM, counts: an entry with a missing, odd or future date is always kept. So what
   is read is never too old, and purge_ takes the old entries out of storage. Every new entry does the same, because
   it is added to the list that recent_ or joins_ gives back ── */
function fresh_(list, days) {
  const end = Date.now() - days * DAY_MS;
  return list.filter(function (x) {
    const t = x && typeof x.t === "string" ? x.t : "", at = Date.parse(t);
    return isNaN(at) || new Date(at).toISOString() !== t || at < KEEP_FROM || at >= end;
  });
}
/* is there anything too old in the two texts? */
function hasOld_(certs, joins) {
  return recentAll_(certs).length > recent_(certs).length || joinsAll_(joins).list.length > joins_(joins).list.length;
}
/* called under the lock. Each list is read once, and only that same copy, made shorter, is written back. A read or a
   write that fails removes nothing and stops nothing: the next time tries again */
function purge_() {
  try {
    const props = PropertiesService.getScriptProperties(), raw = props.getProperty("CERT_RECENT"), list = recent_(raw);
    if (list.length < recentAll_(raw).length) props.setProperty("CERT_RECENT", JSON.stringify(list));
  } catch (err) {}
  try {
    const props = PropertiesService.getScriptProperties(), raw = props.getProperty("JOIN_RECENT"), o = joins_(raw);
    if (o.list.length < joinsAll_(raw).list.length) props.setProperty("JOIN_RECENT", JSON.stringify(o));
  } catch (err) {}
}
function dashGet_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind !== "sup") return { ok: false, error: "no-access" };   // a one-assessment approval never opens the Dashboard
  const email = info.email;
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), counts = {};
  /* a read takes the lock only when there is something too old in storage. A busy lock: the next read does it */
  if (hasOld_(all.CERT_RECENT, all.JOIN_RECENT)) { try { locked_(purge_, LOCK_AFTER_MS); } catch (err) {} }
  /* distinct people: the union of fingerprints over all keys, and over each step's keys, so a person
     holding several certificates counts once */
  const groups = ["all", "rcm", "denials", "final", "proc", "qa", "spec", "bra"], seen = {};
  groups.forEach(function (g) { seen[g] = {}; });
  Object.keys(all).forEach(function (k) {
    if (k.indexOf("CERTS_") !== 0) return;
    try {
      const c = JSON.parse(all[k]), fps = Object.keys(c.people || {}), g = k.slice(6).split(":")[0];
      counts[k.slice(6)] = { n: Number(c.n) || 0, people: fps.length };
      fps.forEach(function (f) { seen.all[f] = 1; if (g !== "all" && groups.indexOf(g) >= 0) seen[g][f] = 1; });
    } catch (err) {}
  });
  const holders = {};
  groups.forEach(function (g) { holders[g] = Object.keys(seen[g]).length; });
  return { ok: true, email: email, projects: projects_(), counts: counts, holders: holders, recent: recent_(all.CERT_RECENT), joins: joins_(all.JOIN_RECENT), version: SCRIPT_VERSION };
}
/* what happened on the Dashboard, for the owner only: the last ACTIVITY_MAX sign-ins, saves and deletes, newest first,
   in the Script Property ACTIVITY_RECENT. Each line has the time, the first BY_MAX characters of the supervisor's email
   ID (before the @), the action and the project id. Never sent to the page. Called under the lock. Whatever goes
   wrong here is ignored: it never stops the person */
function activity_(email, act, id) {
  try {
    const props = PropertiesService.getScriptProperties();
    let a = null;
    try { a = JSON.parse(props.getProperty("ACTIVITY_RECENT") || "[]"); } catch (err) { a = null; }
    if (!Array.isArray(a)) a = [];
    a.unshift([new Date().toISOString().slice(0, 19).replace("T", " ") + " UTC", email.split("@")[0].slice(0, BY_MAX), act].concat(id ? [id] : []).join(", "));
    /* full: first the oldest line that came again later (same person, action and project), then the oldest that is
       not a delete, then the oldest. So nobody can hide a delete by saving many times */
    const what = function (x) { return String(x).split(", ").slice(1).join(", "); };
    trim_(a, ACTIVITY_MAX, function () {
      const seen = {}; let again = -1, other = -1;
      a.forEach(function (x, i) { const w = "k" + what(x); if (seen[w]) again = i; seen[w] = 1; if (!/, delete, /.test(x)) other = i; });
      return again >= 0 ? again : other;
    });
    props.setProperty("ACTIVITY_RECENT", JSON.stringify(a));
  } catch (err) {}
}
/* the last few Dashboard rows as they were before a save or a delete, newest first, in the Script Property
   DASH_OLD_ROWS, so the owner can put one back. Never sent to the page. Called under the lock; a failure is ignored */
function oldRow_(email, act, id, row) {
  try {
    const props = PropertiesService.getScriptProperties();
    let a = null;
    try { a = JSON.parse(props.getProperty("DASH_OLD_ROWS") || "[]"); } catch (err) { a = null; }
    if (!Array.isArray(a)) a = [];
    a.unshift({ t: new Date().toISOString(), who: email.split("@")[0].slice(0, BY_MAX), did: act, id: id, row: row });
    /* full: first the oldest row that the same person had saved themselves, then the oldest. So nobody can push out
       the rows of others by saving many times */
    trim_(a, OLD_ROWS_MAX, function () {
      let own = -1;
      a.forEach(function (x, i) { if (x && x.row && String(x.row.by || "").split("@")[0].slice(0, BY_MAX) === x.who) own = i; });
      return own;
    });
    props.setProperty("DASH_OLD_ROWS", JSON.stringify(a));
  } catch (err) {}
}
/* makes a list shorter until it has at most `max` entries and fits one property. `pick` names the entry that goes
   first (its place in the list), or -1 for the oldest, which is the last one */
function trim_(a, max, pick) {
  while (a.length > 1 && (a.length > max || utf8Bytes_(JSON.stringify(a)) > RECENT_BYTES)) { const i = pick(); a.splice(i < 0 ? a.length - 1 : i, 1); }
}
function dashSave_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind !== "sup") return { ok: false, error: "no-access" };
  const email = info.email;
  const id = line_(d.id, 41).toLowerCase();   // an over-long id is refused, never cut into another id
  if (!DASH_IDS.test(id)) return { ok: false, error: "bad-id" };
  if (["yes", "no", "other"].indexOf(d.status) < 0) return { ok: false, error: "bad-status" };
  const status = d.status;
  /* text that is too long is refused, not cut: what is stored is what the supervisor typed */
  const rawScope = Array.isArray(d.scope) ? d.scope : null;
  if (text_(d.reason, 601).length > 600 || line_(d.manager, 81).length > 80 || line_(d.tl, 81).length > 80) return { ok: false, error: "too-large" };
  if (rawScope ? rawScope.length > 50 : String(d.scope == null ? "" : d.scope).length > 1000) return { ok: false, error: "too-large" };
  const scopeAll = (rawScope || String(d.scope || "").split(",")).map(function (x) { return line_(x, 61); }).filter(Boolean);
  if (scopeAll.length > 12 || scopeAll.some(function (x) { return x.length > 60; })) return { ok: false, error: "too-large" };
  const reason = text_(d.reason, 600);
  if (status !== "yes" && !reason) return { ok: false, error: "reason-needed" };
  const row = {
    status: status, reason: status === "yes" ? "" : reason,
    manager: line_(d.manager, 80), tl: line_(d.tl, 80),
    scope: scopeAll,
    by: email, at: new Date().toISOString()
  };
  /* patient details are never stored. The page says so too, before it sends */
  if ([row.reason, row.manager, row.tl].concat(row.scope).some(looksLikePhi_)) return { ok: false, error: "phi" };
  if (utf8Bytes_(JSON.stringify(row)) > DASH_ROW_BYTES) return { ok: false, error: "too-large" };   // each text is inside its own limit, but together they are too much for one row
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    /* one supervisor saves only so many rows an hour, counted under the lock. The page shows "busy" as
       "try again in a minute" */
    const per = window_(cache, "dashsave:" + email, 3600);
    if (per.n >= DASH_SAVE_PER_HOUR) return { ok: false, error: "busy" };
    const all = projects_();
    if (!Object.prototype.hasOwnProperty.call(all, id) && Object.keys(all).length >= DASH_ROWS_MAX) return { ok: false, error: "too-large" };   // made-up ids cannot fill the storage
    const was = Object.prototype.hasOwnProperty.call(all, id) ? all[id] : null;
    all[id] = row;
    try { PropertiesService.getScriptProperties().setProperty("DASH_PROJECTS", JSON.stringify(all)); }
    catch (err) { return { ok: false, error: "too-large" }; }   // the Script Property is full (about 9 KB)
    windowAdd_(cache, "dashsave:" + email, 3600, per);   // only a save that was stored counts
    if (was) oldRow_(email, "save", id, was);
    activity_(email, "save", id);
  } finally { lock.releaseLock(); }
  return { ok: true, id: id, row: row };
}
/* a supervisor removes the saved details of one row. An id that is not stored answers ok and writes nothing.
   It shares the hourly count with dash-save */
function dashDelete_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind !== "sup") return { ok: false, error: "no-access" };
  const email = info.email;
  const id = line_(d.id, 41).toLowerCase();
  if (!DASH_IDS.test(id)) return { ok: false, error: "bad-id" };
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const per = window_(cache, "dashsave:" + email, 3600);
    if (per.n >= DASH_SAVE_PER_HOUR) return { ok: false, error: "busy" };
    const all = projects_();
    if (!Object.prototype.hasOwnProperty.call(all, id)) return { ok: true, id: id };
    const was = all[id];
    delete all[id];
    PropertiesService.getScriptProperties().setProperty("DASH_PROJECTS", JSON.stringify(all));
    windowAdd_(cache, "dashsave:" + email, 3600, per);
    oldRow_(email, "delete", id, was);
    activity_(email, "delete", id);
  } finally { lock.releaseLock(); }
  return { ok: true, id: id };
}
/* one certificate issued: count it under its key, remember who (a fingerprint, not the ID), and list it as recent.
   A one-assessment token records one certificate at or above the pass mark, for the person it names.
   A Quality (QA) certificate needs the supervisor's own sign-in (kind "sup" or "qa"): a trainee's approval cannot
   record QA scores. The supervisor's own sign-in records QA certificates only (that is all the page uses it
   for), and only so many an hour. Each recent entry keeps a short "by", so a wrong entry can be traced to the
   supervisor it came through. The reply carries the Trainer and Manager signature pictures, so they go out only for a
   certificate that is issued; a QA certificate is signed by hand and gets none.
   The reply also carries a check code for the certificate (see certCode_) and the date it was made for.
   The code says that this script recorded the certificate. It does not say the score is true: the score
   is sent by the person's browser and is not verified here. A QA certificate gets no code. */
function certLog_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind === "join") return { ok: false, error: "no-access" };   // a joining approval records nothing here
  const own = info.kind !== "one";   // the supervisor's own sign-in: "sup" (Dashboard) or "qa" (QA only)
  const email = info.email;
  const k = line_(d.k, 60);
  if (!CERT_KEY_RE.test(k)) return { ok: false, error: "bad-key" };
  const name = line_(d.name, 80), pct = Math.max(0, Math.min(100, Math.round(Number(d.pct) || 0)));
  if (info.kind === "one" && !sameName_(name, info.trainee)) return { ok: false, error: "no-access" };
  /* the date printed on the certificate is the day on the person's own clock. It is taken only if it is
     within a day and a half of now; otherwise the script's own day (UTC) is used */
  let day = line_(d.day, 10);
  if (!DAY_RE.test(day) || !(Math.abs(Date.parse(day + "T12:00:00Z") - Date.now()) <= 36 * 3600000)) day = new Date().toISOString().slice(0, 10);
  const qa = k.indexOf("qa:") === 0;
  if (qa && !own) return { ok: false, error: "no-access" };   // QA scores need the supervisor's own sign-in
  if (!qa && own) return { ok: false, error: "no-access" };  // ...and that sign-in records nothing else: every other certificate needs the approval of the person who passed
  if (info.kind === "one" && pct < CERT_PASS) return { ok: false, error: "low" };
  const cache = CacheService.getScriptCache(), usedKey = "certlogrid:" + info.rid;
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    /* checked and marked under the lock, so two calls side by side cannot both pass */
    const use = info.kind === "one" ? usedOf_(info) : null;
    if (use && (use.logged || cache.get(usedKey))) return { ok: false, error: "used" };
    /* one supervisor's own sign-in records only so many an hour. A team member's approval is not counted
       here: it records one certificate and no more */
    const per = own ? window_(cache, "certlogsup:" + email, 3600) : null;
    if (per && per.n >= CERT_LOG_SUP_PER_HOUR) return { ok: false, error: "limit" };
    const props = PropertiesService.getScriptProperties();
    /* a key with no count yet is taken only while there is room: made-up keys cannot fill the storage */
    const old = props.getProperty("CERTS_" + k), list = props.getProperty("CERT_RECENT");   // a read that fails ends the call here: nothing is written
    if (old === null) {
      /* QA keys (made by a supervisor's sign-in) and all other keys have a share each: neither can use up the other's */
      const have = Object.keys(props.getProperties()).filter(function (x) { return x.indexOf("CERTS_") === 0; });
      const haveQa = have.filter(function (x) { return x.indexOf("CERTS_qa:") === 0; }).length;
      if (qa ? haveQa >= CERT_KEYS_QA_MAX : have.length - haveQa >= CERT_KEYS_MAX - CERT_KEYS_QA_MAX) return { ok: false, error: "too-large" };
    }
    const c = certsFor_(old); c.n = (Number(c.n) || 0) + 1; c.people = c.people || {}; c.people[digest_(name ? email + "|" + name.toLowerCase().replace(/\s+/g, " ").trim() : email).slice(0, 16)] = new Date().toISOString().slice(0, 10);
    // past about 250 holders of one key the fingerprints no longer fit: the oldest are dropped, the count is kept
    const fps = Object.keys(c.people).sort(function (a, b) { return String(c.people[a]).localeCompare(String(c.people[b])); });
    while (fps.length > 1 && utf8Bytes_(JSON.stringify(c)) > RECENT_BYTES) delete c.people[fps.shift()];
    const r = recent_(list); r.unshift({ t: new Date().toISOString(), k: k, name: name, pct: pct, by: email.split("@")[0].slice(0, BY_MAX) }); r.length = Math.min(r.length, RECENT_MAX);
    while (r.length > 1 && utf8Bytes_(JSON.stringify(r)) > RECENT_BYTES) r.pop();   // drop the oldest until it fits
    // the count first, then the recent list; if the recent list is refused the count is put back, so a refused call changes nothing
    try { props.setProperty("CERTS_" + k, JSON.stringify(c)); }
    catch (err) { return { ok: false, error: "too-large" }; }
    try { props.setProperty("CERT_RECENT", JSON.stringify(r)); }
    catch (err) { if (old === null) props.deleteProperty("CERTS_" + k); else props.setProperty("CERTS_" + k, old); return { ok: false, error: "too-large" }; }
    if (use) { use.logged = true; usedSet_(info, use); cache.put(usedKey, "1", tokenLeft_(info)); }
    certSecretKeep_();
    purge_();
    if (per) windowAdd_(cache, "certlogsup:" + email, 3600, per);   // only a certificate that was recorded counts
  } finally { lock.releaseLock(); }
  if (qa) return { ok: true, sign: "", managerSign: "" };
  const who = roster_(email);
  return { ok: true, sign: signature_(who.name), managerSign: signature_(who.manager), code: certCode_(name, k, pct, day), day: day };
}
/* the check code of a certificate: ten characters, shown as XXXXX-XXXXX, made with a secret
   of its own (GK_CERT_SECRET) from the name (capitals and spacing do not matter), the certificate key, the score and the date.
   Nobody without the secret can make one. The text that is signed always holds "|", and the signed part of
   an access token never does, so a check code can never stand in for a token signature or the other way round */
function certCode_(name, k, pct, day) {
  const msg = ["cert1", String(name).toLowerCase().replace(/\s+/g, " ").trim(), k, pct, day].join("|");
  const b = Utilities.computeHmacSha256Signature(msg, certSecret_(), Utilities.Charset.UTF_8);
  let out = "";
  for (let i = 0; i < 10; i++) out += CODE_ABC.charAt(((b[i] + 256) % 256) % 32);
  return out.slice(0, 5) + "-" + out.slice(5);
}
/* a supervisor checks a certificate: the name, certificate, score, date and code as printed on it. The
   answer is genuine or not. "Genuine" means this script recorded that certificate; the score on it was
   sent by the person's browser and is not verified. Nothing is stored. Only so many checks an hour, so
   codes cannot be guessed */
function certCheck_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind !== "sup") return { ok: false, error: "no-access" };
  const k = line_(d.k, 60);
  if (!CERT_KEY_RE.test(k) || k.indexOf("qa:") === 0) return { ok: false, error: "bad-key" };
  const pct = d.pct;
  if (typeof pct !== "number" || !Number.isInteger(pct) || pct < 0 || pct > 100) return { ok: false, error: "bad-score" };
  const day = typeof d.day === "string" ? d.day : "";
  if (!DAY_RE.test(day)) return { ok: false, error: "bad-date" };
  const cache = CacheService.getScriptCache(), perKey = "certcheck:" + info.email;
  const refused = locked_(function () {
    const per = window_(cache, perKey, 3600);
    if (per.n >= CERT_CHECK_PER_HOUR) return { ok: false, error: "limit" };
    windowAdd_(cache, perKey, 3600, per);
    return null;
  });
  if (refused) return refused;
  /* the code as typed: capitals or not, with or without the dash, O read as 0 and I or L as 1 */
  const typed = String(d.code == null ? "" : d.code).slice(0, 40).toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "").slice(0, 12);
  const want = certCode_(line_(d.name, 80), k, pct, day).replace("-", "");
  return { ok: true, genuine: typed.length === 10 && typed === want };
}

/* a certificate as a PDF, emailed to the person who is signed in and to nobody else: the address comes from
   the access token, never from the request. Nothing is stored. */
function certMail_(d) {
  const info = tokenInfo_(d);
  if (!info || info.kind === "join") return { ok: false, error: "no-access" };   // a joining approval mails no certificate
  const email = info.email, ridKey = info.kind === "one" ? "certmailrid:" + info.rid : "";
  if (!CERT_KEY_RE.test(line_(d.k, 60))) return { ok: false, error: "bad-key" };
  const qa = line_(d.k, 60).indexOf("qa:") === 0;
  if (qa ? info.kind === "one" : info.kind === "qa") return { ok: false, error: "no-access" };   // a QA sign-in mails QA certificates only, and a QA certificate goes out under the supervisor's own sign-in
  /* a one-assessment approval mails only the certificate of the person it names, as cert-log does. The name is
     compared before it is cut, so a long name is never cut into a different one */
  if (info.kind === "one" && !sameName_(line_(d.name, 400), info.trainee)) return { ok: false, error: "no-access" };
  if (typeof d.pdf !== "string" || !d.pdf || d.pdf.length > CERT_PDF_MAX * 1.4) return { ok: false, error: "bad-file" };
  let bytes;
  try { bytes = Utilities.base64Decode(d.pdf); } catch (err) { return { ok: false, error: "bad-file" }; }
  const u = function (i) { return (bytes[i] + 256) % 256; };
  if (!bytes || bytes.length < 200 || bytes.length > CERT_PDF_MAX || u(0) !== 0x25 || u(1) !== 0x50 || u(2) !== 0x44 || u(3) !== 0x46 || u(4) !== 0x2d) return { ok: false, error: "bad-file" };
  if (pdfActive_(bytes)) return { ok: false, error: "bad-file" };

  /* checked and counted together under the lock, before sending, so requests sent side by side cannot all pass */
  const cache = CacheService.getScriptCache();
  let mark = 0;   // the time on this run's "about to be sent" mark
  const lock = LockService.getScriptLock(); lock.waitLock(LOCK_WAIT_MS);
  try {
    /* certificates never use the last of the day's mail allowance: OTP sign-in needs it. Mails that were let
       in but have not gone out yet count as used */
    let left = 1000;
    try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
    if (left - pending_(cache) <= CERT_MAIL_RESERVE) return { ok: false, error: "quota" };
    /* one approval sends its certificate a few times at most: the automatic email and two resends */
    const use = ridKey ? usedOf_(info) : null;
    if (use) use.mails = Math.max(use.mails, Number(cache.get(ridKey)) || 0);
    if (use && use.mails >= ONE_MAILS) return { ok: false, error: "used" };
    const per = window_(cache, "certmail:" + email, 3600);
    if (per.n >= CERT_MAIL_PER_HOUR) return { ok: false, error: "limit" };
    const burst = window_(cache, "certmailburst", 600);
    if (burst.n >= CERT_MAIL_BURST) return { ok: false, error: "busy" };
    windowAdd_(cache, "certmail:" + email, 3600, per);
    windowAdd_(cache, "certmailburst", 600, burst);
    if (use) { use.mails += 1; usedSet_(info, use); cache.put(ridKey, String(use.mails), tokenLeft_(info)); }
    mark = pendingAdd_(cache, 1);
  } finally { lock.releaseLock(); }

  /* the name of a one-assessment approval is the script's own (from the token). The name and the title are
     mailed as plain text that a mail app cannot turn into a link */
  const name = mailText_(info.kind === "one" ? info.trainee : line_(d.name, 80)), title = mailText_(line_(d.title, 120)).slice(0, 140).trim();
  const file = (line_(d.file, 90).replace(/\.pdf$/i, "").replace(/[^\p{L}\p{M}\p{N}_ .-]+/gu, " ").replace(/\s+/g, " ").trim() || "Gurukul certificate") + ".pdf";
  try {
    MailApp.sendEmail({
    to: email,
    subject: "Gurukul certificate: " + (name || "(no name)") + (title ? " - " + title : ""),
    body: "The certificate is attached as a PDF.\n\n" +
      "Name: " + (name || "-") + "\n" +
      "Certificate: " + (title || "-") + "\n\n" +
      "It was sent to you because Certification was open under your email ID in Purview Gurukul when it was issued or sent.\n",
    attachments: [Utilities.newBlob(bytes, "application/pdf", file)],
    name: "Purview Gurukul"
    });
  } catch (err) {
    /* the mail did not go: give the counts back */
    lock.waitLock(LOCK_WAIT_MS);
    try {
      pendingAdd_(cache, -1, mark);
      windowSub_(cache, "certmail:" + email, 3600); windowSub_(cache, "certmailburst", 600);
      if (ridKey) { const use = usedOf_(info), n = Math.max(use.mails, Number(cache.get(ridKey)) || 0) - 1; use.mails = Math.max(0, n); usedSet_(info, use); if (n > 0) cache.put(ridKey, String(n), tokenLeft_(info)); else cache.remove(ridKey); }
    } finally { lock.releaseLock(); }
    return { ok: false, error: "send failed" };
  }
  try { locked_(function () { pendingAdd_(cache, -1, mark); }, LOCK_AFTER_MS); } catch (err) {}   // the mail has gone; the mark ends by itself if the lock is busy
  return { ok: true, to: email };
}

/* a PDF that can run something, carries another file inside, opens a web address or sends a form: refused. The page's own certificate is one picture on one
   page and never holds any of these words. In a PDF a letter of such a word can also be written as "#" and two hex digits, so
   those are read first. A word hidden inside a compressed part of the file is not seen */
function pdfActive_(bytes) {
  const s = Utilities.newBlob(bytes).getDataAsString("ISO-8859-1").replace(/#([0-9a-fA-F]{2})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); });
  if (/\/(?:JavaScript|OpenAction|Launch|EmbeddedFile)/.test(s)) return true;
  /* these words are short enough to turn up by chance in the data of a picture, so they are looked for only outside
     "stream ... endstream" */
  const plain = s.split("endstream").map(function (x) { const i = x.indexOf("stream"); return i < 0 ? x : x.slice(0, i); }).join(" ");
  return /\/(?:URI|SubmitForm|ImportData|GoToR|GoToE|RichMedia|XFA|AA)(?![A-Za-z0-9])/.test(plain);
}

/* ── 5. joining assessment results ─────────────────────────────────────────── */
/* A joining assessment starts with an OTP from the trainer, and its result comes with the approval from that OTP.
   A result without one is still taken (older pages send none), so this action is open to anyone; the mail says if there
   was an approval. It mails the result to the trainer that was typed, but only if that email ID is on the approved list. An email ID that is not on the
   list is checked, counted and answered exactly like one that is (same reply, same wait), but no mail goes
   out and nothing is stored: the reply never tells who is approved.
   The score comes from the candidate's browser and is not verified: the script cannot see the answers.
   The mail says so. Pass or not is worked out here from the score and the number of questions. */
function joinResult_(d) {
  const trainer = typeof d.trainer === "string" ? line_(d.trainer, 121).toLowerCase() : "";
  if (trainer.length > 120 || !EMAIL_RE.test(trainer)) return { ok: false, error: "bad-email" };   // an over-long address is refused, never cut into a different one
  const name = typeof d.name === "string" ? joinName_(d.name) : "";
  if (!name) return { ok: false, error: "no-name" };
  const paper = typeof d.paper === "string" ? line_(d.paper, 40) : "";
  if (!Object.prototype.hasOwnProperty.call(JOIN_PAPERS, paper)) return { ok: false, error: "bad-paper" };
  const n = JOIN_PAPERS[paper][0], score = d.score;
  if (d.n !== n) return { ok: false, error: "bad-score" };   // the number of questions is the script's own
  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > n) return { ok: false, error: "bad-score" };
  /* the times and the attempt number are never a reason to refuse: an odd value is left out */
  const sa = d.startedAt, fa = d.at;
  const timed = typeof sa === "number" && typeof fa === "number" && isFinite(sa) && isFinite(fa) && fa - sa > 0 && fa - sa <= DAY_MS && Math.abs(fa - Date.now()) <= DAY_MS;
  const when = function (ms) { return timed ? new Date(ms).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "not given"; };
  const tries = typeof d.tries === "number" && Number.isInteger(d.tries) && d.tries >= 1 && d.tries <= 99 ? d.tries : 1;
  const list = approved_();
  if (!list.length) return { ok: false, error: "no-list" };
  const listed = list.indexOf(trainer) >= 0;
  /* the approval that came from the trainer's OTP. It is good for one result: this trainer, this name and this
     assessment. A request with none (an older page, an attempt begun before the update), or with one that has ended,
     is taken as before, so no honest result is lost; the mail then says that there was no OTP approval */
  const tok = typeof d.approval === "string" && d.approval && d.approval.length <= APPROVAL_MAX ? tokenInfo_({ token: d.approval }) : null;
  const ap = tok && tok.kind === "join" ? tok : null;
  if (ap && (ap.email !== trainer || ap.paper !== paper || !sameName_(joinName_(ap.trainee), name))) return { ok: false, error: "no-access" };
  const usedKey = ap ? "joinrid:" + ap.rid : "";

  /* text a person typed comes only after the ":" of a key name */
  const perKey = "joinper:" + trainer, longKey = "joinday:" + trainer, burstKey = "joinburst";
  const cache = CacheService.getScriptCache();
  /* all limits are checked and counted together under the lock, before the mail, the same for a listed and
     an unlisted email ID. The lock is let go before the mail goes out and before the padding wait.
     The day's mail allowance never changes the answer: only a listed email ID uses real mail, so an answer
     that followed the allowance would tell who is listed. When the allowance is short the request is
     counted and answered as always, and no mail goes out */
  let mark = 0, room = false;
  const refused = locked_(function () {
    const use = ap ? usedOf_(ap) : null;
    if (use && (use.logged || cache.get(usedKey))) return { ok: false, error: "used" };
    const got = cache.getAll([perKey, longKey, burstKey, "mailpending"]) || {};
    const per = windowOf_(got[perKey], 3600);
    if (per.n >= JOIN_PER_TRAINER) return { ok: false, error: "limit" };
    const six = windowOf_(got[longKey], OTP_LONG_WINDOW);
    if (six.n >= JOIN_PER_TRAINER_LONG) return { ok: false, error: "limit" };
    const burst = windowOf_(got[burstKey], 600);
    if (burst.n >= JOIN_BURST) return { ok: false, error: "busy" };
    /* joining mail never uses the share of the day's mail kept for certificates and OTPs */
    let left = 1000;
    try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
    room = left - pendingList_(got["mailpending"]).length > JOIN_MAIL_RESERVE;
    const own = mailRoom_("join", trainer, listed && room, per, JOIN_PER_TRAINER, six, JOIN_PER_TRAINER_LONG);
    room = room && own;
    windowAdd_(cache, perKey, 3600, per);
    windowAdd_(cache, longKey, OTP_LONG_WINDOW, six);
    windowAdd_(cache, burstKey, 600, burst);
    if (room) mark = pendingAdd_(cache, 1);
    if (use) { use.logged = true; usedSet_(ap, use); cache.put(usedKey, "1", tokenLeft_(ap)); }
    return null;
  });
  if (refused) return refused;

  const started = Date.now();
  const title = JOIN_PAPERS[paper][1];
  const passed = score * 100 >= CERT_PASS * n;
  let mailed = false;
  try {
    /* the subject is always the same text: the name, the score and the result are only in the body. A subject
       shows on a lock screen and in mail lists, and a typed name must never read there like a result */
    if (listed && room) {
      MailApp.sendEmail({
        to: trainer,
        subject: "Gurukul joining assessment result",
        body: "A joining assessment was finished in Purview Gurukul. The person gave your email ID as their trainer.\n\n" +
          "Name (as typed): " + mailText_(name) + "\n" +
          "Assessment: " + title + "\n" +
          "Score: " + score + " of " + n + " (" + Math.round(score / n * 100) + "%)\n" +
          "Result: " + (passed ? "Passed" : "Not passed") + "\n" +
          "Pass mark: " + CERT_PASS + "%\n" +
          "Started: " + when(sa) + "\n" +
          "Finished: " + when(fa) + "\n" +
          "Attempt on that device: " + tries + "\n" +
          "OTP approval: " + (ap ? "yes, this person started with an OTP from you" : "none came with this result. It can be from an older page, an attempt begun before the update or one that took very long, or it can be made up. Check with the person") + "\n\n" +
          "This score is reported by the candidate's browser. It is not verified by Gurukul. Ask the candidate to show you the result screen.\n" +
          "The name was typed by the candidate and is not checked. Gurukul never asks you to sign in anywhere or to open a link.\n",
        name: "Purview Gurukul"
      });
      mailed = true;
    }
  } catch (err) {}   // the mail did not go: the answer, the wait and the counts stay as for every other request
  /* a line for the owner only (the log is never shown to a caller): a result for an approved trainer got no mail */
  if (listed && !mailed) console.log("gurukul event: join-result no-mail");
  /* One short lock for both kinds of email ID: the mark is taken back, and a result for an approved trainer
     is kept for the Dashboard, mailed or not. If the lock is busy the mark ends by itself and the result is
     not listed */
  try {
    locked_(function () {
      if (mark) pendingAdd_(cache, -1, mark);
      if (listed) {
        const e = { t: new Date().toISOString(), p: paper, name: name, s: score, n: n, by: trainer.split("@")[0].slice(0, BY_MAX) };
        if (!mailed) e.m = 0;   // no mail went out for this one
        joinStore_(e);
        purge_();
      }
    }, LOCK_AFTER_MS);
  } catch (err) {}
  /* the same wait with or without a mail: how long the answer takes never tells who is approved */
  const pad = OTP_REPLY_MS + Math.floor(Math.random() * OTP_REPLY_JITTER) - (Date.now() - started);
  if (pad > 0) Utilities.sleep(pad);
  return { ok: true };
}
/* the name in a joining result. Anyone can send one, so it is kept shorter than a certificate name: at most
   JOIN_NAME_MAX characters and JOIN_NAME_DIGITS digits (more digits are dropped), and a text with no
   letters, or with far more accent marks than letters, is no name */
function joinName_(s) {
  let k = 0;
  const t = cleanName_(s).replace(/\p{N}/gu, function (c) { return ++k > JOIN_NAME_DIGITS ? "" : c; }).replace(/\s+/g, " ").trim();
  const cut = Array.from(t).slice(0, JOIN_NAME_MAX).join("").trim();
  const letters = (cut.match(/\p{L}/gu) || []).length, marks = (cut.match(/\p{M}/gu) || []).length;
  return letters && marks <= letters * 2 ? cut : "";
}
/* the joining results kept for the Dashboard, in the Script Property JOIN_RECENT: {"n": how many were ever
   kept, "list": [newest first]}. Only results for an approved trainer get here, at most JOIN_RECENT_MAX of
   them, at most JOIN_BY_MAX for one trainer, and never more than RECENT_BYTES: the oldest are dropped.
   Called under the lock */
function joins_(raw) { const o = joinsAll_(raw); o.list = fresh_(o.list, JOIN_KEEP_DAYS); return o; }
function joinsAll_(raw) {
  let o = null;
  try { o = JSON.parse(raw || "null"); } catch (err) { o = null; }
  if (!o || typeof o !== "object" || Array.isArray(o)) return { n: 0, list: [] };
  return { n: Number(o.n) || 0, list: Array.isArray(o.list) ? o.list : [] };
}
function joinStore_(e) {
  const o = joins_(PropertiesService.getScriptProperties().getProperty("JOIN_RECENT"));   // a read that fails leaves the list as it is (joinResult_ goes on)
  o.n += 1;
  o.list.unshift(e);
  let k = 0;
  o.list = o.list.filter(function (x) { return !(x && x.by === e.by) || ++k <= JOIN_BY_MAX; });   // this trainer's oldest go first
  o.list.length = Math.min(o.list.length, JOIN_RECENT_MAX);
  while (o.list.length > 1 && utf8Bytes_(JSON.stringify(o)) > RECENT_BYTES) o.list.pop();   // drop the oldest until it fits
  try { PropertiesService.getScriptProperties().setProperty("JOIN_RECENT", JSON.stringify(o)); } catch (err) {}
}

/* ── helpers ───────────────────────────────────────────────────────────────── */
/* a fixed time window kept in the cache as {n, start}: the count goes back to 0 when the window that
   began with the first hit ends, however many hits came in between */
function window_(cache, key, seconds) {
  return windowOf_(cache.get(key), seconds);
}
/* the same, from the text that was read from the cache (or nothing) */
function windowOf_(raw, seconds) {
  let w = null;
  try { w = JSON.parse(raw || "null"); } catch (err) { w = null; }
  if (!w || typeof w !== "object" || !(Date.now() - Number(w.start) < seconds * 1000)) w = { n: 0, start: Date.now() };
  w.n = Number(w.n) || 0;
  return w;
}
function windowAdd_(cache, key, seconds, w) {
  w.n += 1;
  cache.put(key, JSON.stringify(w), windowLife_(key, seconds, w));
}
/* how long the cache keeps a counter: until its window ends, or CACHE_LONG for a counter for everyone together, so
   that it is never pushed out (see CACHE_LONG). The window itself always ends by the "start" written inside */
function windowLife_(key, seconds, w) {
  if (CACHE_SHARED.indexOf(key) >= 0) return CACHE_LONG;
  return Math.max(1, Math.min(CACHE_REST, Math.ceil((Number(w.start) + seconds * 1000 - Date.now()) / 1000)));
}
/* ── mails that really went out, for one approved email ID. A stranger can push the counts above out of the cache, and
   then one known email ID would be enough to use all of the day's mail. So these mails are also counted in the Script
   Property MAIL_COUNT: {"<fingerprint of kind and email ID>": [start of the hour, mails, start of the 6 hours, mails]}.
   Gives back false when that email ID has had its share: then no mail goes out, and the answer, the wait and
   the other counts stay as always, so nothing tells who is approved. The property is read and written for every
   email ID, listed or not, but only a mail that goes out (`real`) changes it.
   `hour` and `six` are the windows from the cache (six is null when there is none). A count here starts again only
   when the cache has begun a new window at least that much later, so without a flood it never stops a mail that
   the cache count lets through. If the property cannot be read or written, the mail goes, as before.
   Called under the lock ── */
function mailKey_(kind, email) { return digest_("mail|" + kind + "|" + email).slice(0, 12); }
function mailMap_() {
  let m = null;
  try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty("MAIL_COUNT") || "{}"); } catch (err) { m = null; }
  const out = {}, now = Date.now();
  if (m && typeof m === "object" && !Array.isArray(m)) Object.keys(m).forEach(function (k) {
    const e = m[k];
    if (/^[A-Za-z0-9+\/]{12}$/.test(k) && Array.isArray(e) && e.length === 4 && e.every(function (x) { return typeof x === "number"; }) && now - Math.max(e[0], e[2]) < 2 * OTP_LONG_WINDOW * 1000) out[k] = e;
  });
  return out;
}
function mailSave_(m) {
  const keys = Object.keys(m).sort(function (a, b) { return Math.max(m[a][0], m[a][2]) - Math.max(m[b][0], m[b][2]); });
  while (keys.length > MAIL_IDS_MAX) delete m[keys.shift()];   // full: the oldest goes
  PropertiesService.getScriptProperties().setProperty("MAIL_COUNT", JSON.stringify(m));
}
function mailRoom_(kind, email, real, hour, hourMax, six, sixMax) {
  let room = true;
  try {
    const m = mailMap_(), key = mailKey_(kind, email), e = m[key] || [0, 0, 0, 0];
    if (e[1] < 1 || hour.start - e[0] >= 3600000) { e[0] = hour.start; e[1] = 0; }
    if (six && (e[3] < 1 || six.start - e[2] >= CACHE_REST * 1000)) { e[2] = six.start; e[3] = 0; }
    room = e[1] < hourMax && (!six || e[3] < sixMax);
    if (real && room) { e[1] += 1; if (six) e[3] += 1; m[key] = e; }
    mailSave_(m);
  } catch (err) {}
  return room;
}
/* a mail that was counted did not go: take it back */
function mailBack_(kind, email) {
  try {
    const m = mailMap_(), e = m[mailKey_(kind, email)];
    if (!e) return;
    e[1] = Math.max(0, e[1] - 1); e[3] = Math.max(0, e[3] - 1);
    mailSave_(m);
  } catch (err) {}
}
/* runs fn while holding the script lock and gives back what fn gives back. Only short cache reads and
   writes go in here: never a mail and never a wait. If the lock cannot be had in time (10 seconds unless
   `ms` says less) this throws, and the request is answered "send failed", which the page shows as "try again" */
function locked_(fn, ms) {
  const lock = LockService.getScriptLock();
  lock.waitLock(ms || LOCK_WAIT_MS);
  try { return fn(); } finally { lock.releaseLock(); }
}
/* how many of the day's emails have been let in but have not gone out yet (requests running at this
   moment). They count as used, so requests side by side cannot spend a share kept for something else.
   Kept in the cache as a list of times, one for each such mail. Every mark ends PENDING_SECONDS after it
   was made, whatever else happens: a mark that was never taken back (the script stopped half way) cannot
   stay for longer, however busy the script is. Read and changed only under the lock */
function pendingList_(raw) {
  let a = null;
  try { a = JSON.parse(raw || "[]"); } catch (err) { a = null; }
  if (!Array.isArray(a)) return [];
  const from = Date.now() - PENDING_SECONDS * 1000;
  return a.filter(function (t) { return typeof t === "number" && t > from; });
}
function pending_(cache) {
  return pendingList_(cache.get("mailpending")).length;
}
/* n above 0: marks n mails as let in, and gives back the time written on the marks. n below 0: takes
   that many marks back; `at` is the time that was given back when they were made, so a run takes back its
   own marks and never those of another run */
function pendingAdd_(cache, n, at) {
  const a = pendingList_(cache.get("mailpending")), now = Date.now();
  if (n > 0) { for (let i = 0; i < n; i++) a.push(now); }
  else for (let i = 0; i < -n; i++) { const k = a.indexOf(at); if (k < 0) break; a.splice(k, 1); }
  if (a.length) cache.put("mailpending", JSON.stringify(a), CACHE_LONG); else cache.remove("mailpending");
  return now;
}
/* a person's name as it goes in the supervisor's email and on the certificate: letters (any script), digits,
   spaces and . ' - only, at most 80 characters */
function cleanName_(s) {
  const t = line_(s, 200).normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\u200c\u200d .'\u2019-]+/gu, " ").replace(/\s+/g, " ")
    .replace(/ ?[\u200c\u200d]+ ?/g, function (m) { return /^ | $/.test(m) ? " " : m; }).replace(/^[\u200c\u200d]+|[\u200c\u200d]+$/g, "").replace(/\s+/g, " ").trim();
  return Array.from(t).slice(0, 80).join("").trim();   // cut by whole characters, never half of one
}
/* text from a request as it is shown in an email: still readable, but nothing a mail app turns into a link.
   "://" and "@" become a space, and every dot gets a space after it: "www.example.com" reads
   "www. example. com", "R.Kumar" reads "R. Kumar", and "Dr. A. Rao" stays as it is */
function mailText_(s) {
  return String(s == null ? "" : s).replace(/:\/+/g, ": ").replace(/@/g, " ").replace(/\.(?=[^\s.])/g, ". ").replace(/\s+/g, " ").trim();
}
/* the typed name in the subject of an OTP mail: cut short and with few digits, so a stranger has no room for a
   phone number or a long message there. The body shows the name in full */
function subjectName_(shown) {
  let k = 0;
  const t = shown.replace(/\p{N}/gu, function (c) { return ++k > SUBJECT_NAME_DIGITS ? "" : c; }).replace(/\s+/g, " ").trim();
  return Array.from(t).slice(0, SUBJECT_NAME_MAX).join("").trim();
}
/* text made safe inside an HTML email */
function html_(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
/* take one hit back out of a window (a send that failed after it was counted) */
function windowSub_(cache, key, seconds) {
  const w = window_(cache, key, seconds);
  if (w.n < 1) return;
  w.n -= 1;
  if (w.n < 1) { cache.remove(key); return; }
  cache.put(key, JSON.stringify(w), windowLife_(key, seconds, w));
}
/* one line of plain text: no line breaks or control characters (C0, DEL, C1 such as U+0085, the Unicode
   line and paragraph separators, and the marks that change the reading direction of text, such as U+202E,
   which can make a mail subject read differently from what was sent), trimmed and capped */
function line_(s, max) {
  return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
/* the size of a text in UTF-8 bytes, as a Script Property counts it (JSON.stringify output has no lone surrogates) */
function utf8Bytes_(s) {
  return encodeURIComponent(s).replace(/%[0-9A-F]{2}/g, "x").length;
}
/* the message itself keeps its line breaks */
function text_(s, max) {
  return String(s == null ? "" : s).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
