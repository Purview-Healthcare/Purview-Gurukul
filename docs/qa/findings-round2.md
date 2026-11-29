# Findings: second QA round

Workflow run with 3 rounds (6 reviews of the first-round fixes, then 12 hunts in less-covered areas), at most 3 testers at a time. Each suspected bug was checked by 2 skeptics, plus a tiebreaker on a split vote. Triage decisions are in `docs/qa/REPORT.md`.

## Coverage

| Round | Tester | Test file | Checks | Passing at report time |
|---|---|---|---|---|
| 1 | review-search | `review-search.test.js` | 46 | 42 |
| 1 | review-storage | `review-storage.test.js` | 44 | 34 |
| 1 | review-qa | `review-qa.test.js` | 45 | 40 |
| 1 | review-dashboard | `review-dashboard.test.js` | 52 | 42 |
| 1 | review-script | `review-script.test.js` | 73 | 69 |
| 1 | review-offline | `review-offline.test.js` | 38 | 32 |
| 1 | hunt-quiz | `hunt-quiz.test.js` | 52 | 47 |
| 1 | hunt-ask | `hunt-ask.test.js` | 47 | 26 |
| 1 | hunt-content | `hunt-content.test.js` | 38 | 32 |
| 1 | hunt-cert | `hunt-cert.test.js` | 64 | 57 |
| 1 | hunt-ui | `hunt-ui.test.js` | 101 | 96 |
| 1 | hunt-contract | `hunt-contract.test.js` | 62 | 55 |
| 2 | hunt-concurrent | `hunt-concurrent.test.js` | 62 | 54 |
| 2 | hunt-dashedit | `hunt-dashedit.test.js` | 52 | 42 |
| 2 | hunt-feedback-files | `hunt-feedback-files.test.js` | 56 | 48 |
| 3 | hunt-assess-flow | `hunt-assess-flow.test.js` | 63 | 60 |
| 3 | hunt-access-script | `hunt-access-script.test.js` | 82 | 77 |
| 3 | hunt-sop-semantic | `hunt-sop-semantic.test.js` | 43 | 35 |

## Confirmed (38)

### R1-1. Part B deductible scenario marks a wrong amount correct when allowed is below the deductible left
- Severity: high; kind: bug
- Where: scenarios.js, Medicare & Medicaid generator (SCEN_GEN index 26, 2026 Part B deductible $283); used by Scenario, Quiz, Everything, RCM Basics and Final certificate papers
- Expected: If allowed is less than the deductible left, the patient owes the whole allowed amount and Medicare pays $0. The answer never exceeds the allowed amount and no explanation shows negative money.
- Actual: About 12 to 17 percent of draws are wrong. Allowed $185 with $283 left marks $263 correct and shows 'Remaining $185 - $283 = $-98 ... Medicare pays 80% = $-78'. The true answer $185 is not even an option, so a correct learner is marked wrong and taught wrong arithmetic.
- Root cause (verifier): scenarios.js:119-121. The generator draws A=rint(150,500,5) and D=pick([283,183,83,53]) independently and computes rem=A-D with no clamp. When A<D, rem is negative, so pt=D+rem*0.2 exceeds A and the explanation prints negative dollars. A fix is to draw A>=D or use pt=min(A,D+max(0,rem)*0.2).

### R1-2. Scenario options show filler text '(variant)' that duplicates the right answer
- Severity: medium; kind: bug
- Where: scenarios.js sOpts() padding (line 14); hit by the copay generator (index 3) and the EOB breakdown generator (index 6)
- Expected: Four different, sensible options with exactly one right answer and no filler text.
- Actual: sOpts removes the duplicate, then pads with the correct text plus ' (variant)'. The learner sees two options that say the same right thing, one carrying the word '(variant)'. A learner who picks it is marked wrong with no why-not. About 1 to 3 percent of draws.
- Root cause (verifier): scenarios.js:14, in sOpts(). When wrong options collide and fewer than 3 distinct wrongs remain, a string correct answer is padded with correct+' (variant)'. The numeric branch (correct+bump) is fine, but string-formatted answers from generators 3 and 6 get text that restates the right answer. The fix is to build distinct wrong strings in those generators, or to pad with a different, genuinely wrong value.

### R1-3. Timely filing category quiz promises 10 questions and 'these 1 denials' but gives 5
- Severity: low; kind: bug
- Where: index.html browseList quiz box (dq-head text, about line 2875) and buildRoundAR('Timely filing')
- Expected: The box states the real count (5) and reads 'this 1 denial', or the round fills to 10.
- Actual: The box says '10 random questions on these 1 denials'. Every round has exactly 5 questions and the same set each retry.
- Root cause (verifier): index.html:2875 hard-codes '10 random questions on these '+items.length+' denials'. buildRoundAR (index.html:3216) stops once every denial in the family hits its per-denial cap, so a family with one denial can't fill the round. That is Timely filing, with 1 denial and 1 hand-written scenario. Cap is max(2, ceil(12/1)) = 12, but there are only 4 generator kinds (wording, meaning, whichAsk, whichDo) and each can be used once, since duplicate q text is skipped. So you get 4 generated questions plus 1 scenario, which is 5. The set is the same each retry apart from order. The box is also ungrammatical ('these 1 denials'), although the line just above it already pluralises correctly.

### R1-5. Scenario button says 'Start a 10-question round' but Work & accident claims gives 4
- Severity: low; kind: bug
- Where: index.html #scenGo label (about line 1100) and buildScenarioRound(fam,10) for 'Work & accident claims'
- Expected: 10 questions, or a label that does not promise a number.
- Actual: Only 4 questions are dealt. All other filters give 10.
- Root cause (verifier): scenarios.js has only 4 generators with fam "Work & accident claims" (lines 146-152). Each is a fixed scenario with no random numbers. buildScenarioRound (scenarios.js:155-162) skips any question whose text it already has (`qs.some(y=>y.q===x.q)`), so it stops at 4. The label at index.html:1102 is hard-coded to 10 and does not adapt to the family.

### R1-6. Dashboard tab sits outside the new main landmark
- Severity: low; kind: incomplete-fix
- Where: index.html lines 1011 and 1165-1167 (role=main on .wrap; #dashPanel opens after .wrap closes)
- Expected: Every tab panel is inside the role=main area.
- Actual: Returns ["dashPanel"]. The other 7 panels are inside .wrap, so the Dashboard has no main landmark. Layout is unaffected.
- Root cause (verifier): index.html:1011 puts role="main" on the .wrap div, which closes before #dashPanel opens at index.html:1167. #dashPanel is a sibling of .wrap, so it sits outside the main landmark. I loaded the page in Playwright and ran the suggested query. It returned [ 'dashPanel' ]. The other panels are inside .wrap. This is an incomplete fix for known fix 12 (role=main). Layout is not affected, and screen-reader landmark navigation on the Dashboard tab is. Severity is low.

### R1-7. certLoad keeps QA scores outside 0 to 100 and odd values like true, [5] or a blank space
- Severity: medium; kind: incomplete-fix
- Where: index.html certLoad (QA rows filter)
- Expected: Rows must pass the same rule qaAdd enforces (number 0 to 100); others are dropped so a bad row can never make QA look cleared.
- Actual: All six odd rows are kept (Number(true)=1, Number([5])=5, Number(" ")=0). Scores 10,10,10,10,5000 average 1008 and certStatus().ok is true, so the QA certificate prints. 1e300 shows as 1e+300%.
- Root cause (verifier): index.html:2242 (certLoad QA rows filter) only checks isFinite(Number(score)) and does not apply the 0 to 100 rule that qaAdd enforces at line 2480. I seeded gk_cert and ran certLoad in Playwright. A row score of -50, 5000, 1e300, true, [5] or " " was kept as -50, 5000, 1e+300, 1, 5 or 0. With process training cleared and five rows scored 10,10,10,10,5000, certStatus returned ok:true and the text "Cleared · 1008.0% over 5 claims". The bad values can only get into storage by hand-editing or corrupt data, since qaAdd refuses them. The certificate lock is already known to be page-only, so this is a small incomplete fix of the normalization in fix #4, not an exploit. Fix: also drop rows unless typeof score is number or a numeric string, and the score is between 0 and 100.

### R1-9. Callers ignore the certSave result: a QA claim or failed attempt is lost with no warning
- Severity: medium; kind: incomplete-fix
- Where: index.html qaAdd (certSave(c) result ignored), the QA row remove handler, the reviewer name handler, certStart early name save and the certStart failing-attempt branch
- Expected: Like fix 6, the user is told it could not be saved, or the typed values are kept.
- Actual: certSave returns false but is ignored: the fields clear, the table redraws from storage with no new row, and the toast is a stale older message. A failing attempt only says 'Not cleared this time. Review and try again' and c.last is not saved, with no storage warning.
- Root cause (verifier): /home/user/Purview-Gurukul/index.html:2485 (qaAdd calls certSave(c) and then clears the fields and refreshes regardless of the result). Same ignored result at 2414, 2503, 2505 and 2507. The failing-attempt branch at 2421-2425 does not warn when saved is false.

### R1-11. OTP access is lost if storage accepts the write but cannot be read back
- Severity: low; kind: incomplete-fix
- Where: index.html clVerifyOtp / certAccess
- Expected: The in-memory fallback also applies when the stored record cannot be read.
- Actual: Memory fallback is used only when setItem throws, so the page toasts 'Certification is open' but certAccess() returns null and the lock stays. Exotic.
- Root cause (verifier): index.html:2575 sets CERT_ACCESS_MEM only when setItem throws. certAccess() at index.html:2522-2523 reads storage first and falls back to memory only if that read finds no valid record, but memory is null whenever the write did not throw. A fix would also store acc in CERT_ACCESS_MEM after a successful write, or read the record back to confirm it was saved.

### R1-12. QA average of exactly 95.0 is judged below 95 because of float error
- Severity: medium; kind: incomplete-fix
- Where: index.html certStatus (s.avg>=QA_MIN_SCORE), qaStats, qaPct, certRefresh third tick
- Expected: Cleared at 95.0%, Print shown, third tick ticked. At the least the message must not contradict itself.
- Actual: Status 'Overall 95.0%, below 95%', tile 'Below 95%', no Print button. The sum divides to 94.99999999999999; qaPct has a +1e-9 tolerance but the pass rule does not. The B4 symptom that fix 14 targeted still shows, and a person who meets the standard is refused.
- Root cause (verifier): /home/user/Purview-Gurukul/index.html:2353 (certStatus pass test s.avg>=QA_MIN_SCORE), :2354 (below test s.avg<QA_MIN_SCORE) and :2392 (third requirement tick) compare the raw float mean from qaStats (:2348). qaPct (:2252) uses +1e-9 tolerance, so display and rule disagree. qaAdd (:2478) accepts decimal scores via parseFloat. A fix is to compare avg+1e-9>=QA_MIN_SCORE, or compute qaStats with integer tenths.

### R1-20. Fonts branch of the service worker was left out of the r.ok fix
- Severity: low; kind: incomplete-fix
- Where: sw.js, Google Fonts fetch branch
- Expected: A 503 or 404 font answer is not stored, matching the other three branches.
- Actual: c.put(req, r.clone()) runs with no r.ok check, so the 503 is cached and replayed (hit || net). The put is not caught, so an uncacheable answer gives an unhandled rejection. A guard must still keep opaque answers (r.ok || r.type==='opaque').
- Root cause (verifier): sw.js line 68: the Google Fonts branch does `fetch(req).then(r => { c.put(req, r.clone()); return r; })` with no r.ok check (the other three branches at lines 33, 45 and 56 have `if (r.ok)`). A 503 or 404 font answer is cached and then served from `hit` on later loads. The c.put promise is not caught, so a put that fails (for example a partial response) gives an unhandled rejection. The fix should keep opaque answers (r.ok || r.type==='opaque'). I confirmed this by reading the code. I did not run a sandbox fetch.

### R1-22. Denial library says an initially rejected claim is proof of timely filing; lessons and call say it is not
- Severity: medium; kind: bug
- Where: index.html DATA[56] 'Timely filing expired' summary versus basics.js clearinghouse lesson, calls.js 'timely' call, spec-vision.js clearinghouse lesson
- Expected: One rule: a rejection never reached the payer, does not count toward timely filing, and is not proof.
- Actual: DATA[56].summary lists 'an initially rejected claim' as proof for an appeal. basics.js says a rejection does not count; the Cigna rep in calls.js says it is not proof; the Vision lesson says it never reached the payer.
- Root cause (verifier): index.html:1256 (DATA entry "Timely filing expired", summary field) names "an initially rejected claim" as proof of timely filing.

### R1-23. RCM Basics example diagnosis code S35.2 is not a complete billable code
- Severity: low; kind: bug
- Where: basics.js coding module, first lesson ('such as S35.2 or M54.50')
- Expected: Example codes are valid complete codes.
- Actual: S35.2 is a category (celiac or mesenteric artery injury) needing more characters, and an odd routine example. The CPT 54264 and HCPCS A6985 examples could not be confirmed offline; a coder should verify.
- Root cause (verifier): basics.js line 379, first coding lesson. The text says "a diagnosis code (Dx) from ICD-10-CM, such as S35.2 or M54.50". I confirmed that text with grep. S35.2 is a subcategory (injury of celiac or mesenteric artery and branches). It has child codes (S35.21-, S35.22-, and so on), and injury codes also need a seventh character. So it is not a complete billable code. The same module's ICD-10 lesson (lines 387-393) teaches coding to the highest specificity, so the first example works against it. M54.50 is a valid complete code. I could not check CPT 54264 or HCPCS A6985 offline, and I did not rely on them. The ICD-10 fact comes from my own knowledge of the code set, not from running anything. It is also an odd example for a first lesson, and a common complete code such as M54.50 or E11.9 would fit better.

### R1-24. Short queries with a number plus a word are read as denial codes ('18 identifiers', '13 steps')
- Severity: high; kind: bug
- Where: index.html ask(), codeQ (tokB(q).length<=2 branch)
- Expected: '18 identifiers' opens the PHI topic; '13 steps' opens 'What revenue cycle management is'. The code comment says '"13 steps" are not codes'.
- Actual: '18 identifiers' opens denial 'Duplicate claim'; '13 steps' opens 'Date of death precedes date of service'. Only 2 tokens remain so the number is treated as a code. The PHI lesson's own keyword is '18 identifiers'.
- Root cause (verifier): index.html:1589-1590 in ask(). codeQ treats a query as a denial code when the number matches the top denial's codes and tokB(q).length<=2. After stop-word removal, '18 identifiers' and '13 steps' leave two tokens, so the number counts as a code. codeQ then stops the basics or glossary answer (defQ and the b[0].s>=100 override at line 1594) from taking over, and the denial card is shown. The tokB<=2 rule does not check that the remaining token is a non-numeric word.

### R1-25. General questions are hijacked by a client playbook or an IOP-only specialty topic
- Severity: high; kind: bug
- Where: index.html ask() sStrong rule, clientNamed regex, sSearch
- Expected: General RCM Basics lessons (Patient collections or Cost sharing; Claim forms; Demographic entry and charge entry). bSearch scored 163, 441 and 156.
- Actual: 'Patient responsibility' opens Hagion 'Closing invoices and patient responsibility' (235 vs 163). UB-04 queries open Behavioral health 'The UB-04 for IOP...' (186 to 246 vs 381 to 441), even the Basics lesson's own title. 'Practice management system' opens a Vision topic (287 vs 156).
- Root cause (verifier): index.html:1584 sStrong takes (clientNamed && s[0].s>=40), and the clientNamed regex at line 1580 contains generic terms such as ub-?04, iop, php, revenue codes. That forces any specialty or SOP hit to win with no comparison against the Basics score b[0].s. For 'Patient responsibility' and 'Practice management system' the other path applies: sSearch (line 2779) marks the hit strong from a keyword or alias, and the hit only needs to clear 110 and be 1.2x the Basics score. Both lines of reasoning ignore that a general RCM question has a Basics lesson that fits better.

### R1-26. Adding the word 'denial' sends a question to the generic Denial management lesson or a wrong specialty topic
- Severity: medium; kind: bug
- Where: index.html search()/ask() (STOP_B keeps 'denial'; bSearch outscores the denial)
- Expected: The matching denial opens in both forms (Date of death precedes date of service; one of the three denials with the level of care keyword).
- Actual: 'patient deceased denial' opens Basics 'Denial management' (105 vs 69). 'level of care denial' opens Behavioral health words (145 vs 69). The last two also go to Basics.
- Root cause (verifier): index.html ask() around line 1594, the branch with b[0].s>=100&&b[0].s>=1.5*r[0].s. STOP_B (line 1306) keeps 'denial' as a search term, so lessons about denials score high in bScore (around line 1810). The generic Basics or Specialties card therefore beats the specific denial.

### R1-27. Same code or phrase gives different answers depending on hyphen or space
- Severity: medium; kind: bug
- Where: index.html queryCodes, score, aliasScore, bScore
- Expected: Variants of one code or phrase give the same topic; ma-04 is remark MA04.
- Actual: MA04 gives the Secondary payment denial; 'MA 04' gives Basics MSP lesson; 'ma-04' gives 'Procedure inconsistent with modifier' (wrong). 'co 16' gives 'Coverage terminated' while 'co-16' and 'CO16' give Nothing here matches. 'timely-filing' gives Basics AR follow-up. 'pre-auth' and 'preauth' give nothing; 'prior authorisation' gives 'Prior processing information incorrect'.
- Root cause (verifier): Reproduced with my own script (scratchpad/hunt/r127.js), calling ask() through openApp and reading the top card. Results: "MA04" gives Secondary payment cannot be considered without primary. "MA 04" gives the RCM Basics Medicare primary or secondary lesson. "ma-04" gives Procedure inconsistent with modifier (wrong). "co 16" gives Coverage terminated, "CO 16" gives Coverage terminated, but "co-16", "CO16" and "16" all give NONE. "timely filing" gives Timely filing expired, while "timely-filing" gives Accounts receivable follow-up. "prior auth" gives Authorization absent or missing, while "pre-auth" and "preauth" give NONE. "prior authorisation" gives Prior processing information incorrect, and "prior authorization" gives Managed care plans.

Causes in index.html:
- queryCodes (about line 1339): the regex allows a space or hyphen only before the digits when a CO/PR/OA prefix is present. It has no separator between the MA/M/N/B letter prefix and the digits. So "ma-04" and "MA 04" lose the MA and read "04" as CARC 4, which is the modifier denial. "MA 04" does not hit a denial and falls through to Basics.
- tok (about line 1308): the denial search keeps hyphens inside words, so "timely-filing" and "pre-auth" never match the tokens "timely", "filing" or "auth". There is also no alias for preauth or a British spelling.

Not a bug on its own: "co 16" and "CO16" returning nothing may be partly expected. No denial scenario seems to carry code 16, so "CO 16" returning Coverage terminated comes from a loose word match. The spelling and hyphen inconsistency is still real and user-visible. The strongest solid cases are ma-04 (a wrong answer), timely-filing and pre-auth. Severity is medium rather than high because the plain spellings (MA04, timely filing, prior auth) work.

### R1-28. Key terms listed in a lesson are answered by an unrelated denial, the wrong lesson, or 'Nothing here matches'
- Severity: medium; kind: bug
- Where: index.html ask() (bStrong threshold 40, defQ), bScore term matching (abbreviation 'ASC')
- Expected: Each opens the Basics lesson that lists the term.
- Actual: Anti-Kickback and ALJ give 'Nothing here matches' (basics 39, just under bStrong 40). Ambulatory Surgical Center gives denial 'Globally inclusive to surgery'. Inpatient gives 'Inpatient downgraded to observation' (101 vs 96). Amount in controversy gives 'Claim applied towards deductible'. 'ANSI ASC X12 5010' gives Types of providers (71 vs EDI 62) because ASC matches the abbreviation.
- Root cause (verifier): index.html:1314 coreOf(). The article group "(a|an|the|my|our|this|i|we|you)?" is followed by "\s*" (zero spaces allowed) with no word boundary. In "what is Inpatient" the optional group eats the "i", giving core "npatient". "what is Administrative Law Judge" gives "dministrative law judge", "what is Amount..." gives "mount in controversy", and "what is Anti-Kickback Statute" gives "nti-kickback statute". Any question that starts "what/who/which/how... is/are/does..." followed by a word starting with a, an, i, we, you, my, our, the or this loses its leading letters. The term match (exact 120, abbreviation 100) then fails and the lesson score drops to 29-39 or 96. 39 is just under bStrong 40, so the answer is "Nothing here matches" or a denial answer. The fix is "\s+" after the article group, or "(?:(a|an|the|...)\s+)?". The reporter's root cause (bStrong threshold, abbreviation 'ASC') is wrong, and two of its six cases do not reproduce.

### R1-30. Read tick is role=button with tabindex=0 but Enter or Space opens the topic instead of marking it read
- Severity: low; kind: bug
- Where: index.html tick span in buildTree, buildSopTree and the specialty tree (click handler only, no keydown)
- Expected: The topic is marked read or unread and does not open.
- Actual: The topic opens and nothing is saved. Keyboard users can only tick from inside the opened topic.
- Root cause (verifier): index.html:1927, 2154 and 2204 attach only a "click" listener to .tick. The spans are created with role="button" tabindex="0" at lines 1919, 2150 and 2200 but have no keydown handler for Enter or Space. A keypress on the focused tick falls through to the summary's native toggle, so the topic opens.

### R1-31. A long claim reference with no spaces pushes the QA record wider than a phone screen
- Severity: low; kind: bug
- Where: index.html .qatable (no word-break or table-layout rule)
- Expected: The table wraps or scrolls inside its card.
- Actual: scrollWidth 439 against clientWidth 390 (508 at 36 characters); 20 characters still fit.
- Root cause (verifier): index.html:659-662 (.qatable has no word-break, overflow-wrap or table-layout rule) and the claim reference input (class qaref, near line 2372) has no maxlength; the row is rendered at line 2394 with esc(r.ref) in a plain td. A long unbroken reference widens the table beyond the card.

### R1-33. Dashboard 'send failed' or other script errors are shown as 'the script needs its new version'
- Severity: medium; kind: bug
- Where: index.html dashLoad (else branch: j.error==="no-access"?"token":...:"old-script")
- Expected: A temporary failure says to try again or Refresh. Only an old deployment (unknown action answered "empty") gets the redeploy message.
- Actual: The lock screen tells the admin to paste the latest gurukul-email.gs and deploy a new version, and hides the Refresh button, though the script is correct.
- Root cause (verifier): index.html:2640 maps every unrecognised error code to "old-script". The code should map only "empty" to old-script and send other codes to a retry message.

### R1-35. A long but valid feedback email is cut to 120 characters and the cut address becomes the reply-to
- Severity: low; kind: bug
- Where: index.html #fbEmail (no maxlength); script feedback_ line_(d.email, 120)
- Expected: The page limits the box to 120, or the script refuses an over-long address instead of using a different one.
- Actual: The script cuts it to 120 characters, the cut string still matches EMAIL_RE, and mail.replyTo is a different address, so a reply goes to a wrong or non-existent address.
- Root cause (verifier): tools/gurukul-email.gs:115-116: email = line_(d.email, 120) cuts the address, and EMAIL_RE.test(email) then accepts the cut string, which is used as mail.replyTo (line 134). index.html:1217 #fbEmail has no maxlength, and the check at index.html:1692 has no length limit.

### R2-1. Pressing Enter twice in the OTP email box or code box sends two calls: a false 'sent less than a minute ago' error, and one wrong code uses two of five tries
- Severity: medium; kind: bug
- Where: index.html clSendOtp (~2536), clVerifyOtp (~2565), #clEmail keydown (~2587), #clCode keydown (~2674)
- Expected: One otp-send call and no error. One otp-verify call, so one wrong code leaves '4 tries left'.
- Actual: Two otp-send calls: the second reply writes 'An OTP was sent less than a minute ago...' on the code step although the OTP went out fine. Two otp-verify calls: one wrong code shows '3 tries left'. With a right code the second verify answers 'expired' (hidden, harmless).
- Root cause (verifier): index.html:2552 clSendOtp and index.html:2567 clVerifyOtp have no pending-call guard. The Enter handlers at 2585 (#clEmail) and 2771 (#clCode) call them directly, and disabling the button does not stop a keydown. A module-level in-flight flag, set before the call and cleared after, would fix it.

### R2-2. Deleting a QA claim from an out-of-date table in a second tab removes a different claim
- Severity: medium; kind: bug
- Where: index.html certBuild, .qatable click handler (~2503): q.rows.splice(+x.dataset.i,1) on a freshly loaded record
- Expected: R-B is removed and R-C stays.
- Actual: The handler reloads storage (R-B, R-C) and splices old index 1, so R-C is deleted and R-B stays. The audited claims behind the Quality certificate lose the wrong claim and the average changes.
- Root cause (verifier): index.html:2504-2505 (certBuild .qatable click handler). It reloads gk_cert with certLoad() and calls q.rows.splice(+x.dataset.i,1), using the row position (data-i) taken from the table drawn earlier. Nothing refreshes the table when another tab changes storage (no "storage" listener). A table that is out of date therefore deletes a different claim. Fix: remove by claim reference (plus date and score), not by position.

### R2-4. 'Mark as read' in a tab with an out-of-date view un-marks the topic instead
- Severity: low; kind: bug
- Where: index.html bToggleRead (~1797), sToggleRead (~2112), xToggleRead: toggle against the freshly read set
- Expected: The topic ends up read.
- Actual: Tab B toggles the stored state off, so the topic ends up not read. The click did the opposite of its label.
- Root cause (verifier): index.html:1797 (bToggleRead), 2111 (sToggleRead) and 2172 (xToggleRead). Each one re-reads the stored set and flips it with if(s.has(id)) s.delete(id); else s.add(id). It does not use the state the button was showing when clicked. The page also has no 'storage' event listener, so other tabs never refresh. The fix is to set or clear by the button's current state, or to refresh the view on storage events.

### R2-5. Text typed into the feedback box while a send is in progress is erased when the send finishes
- Severity: low; kind: bug
- Where: index.html fbSendDirect (~1722): $("#fbMsg").value="" after the answer
- Expected: Only what was sent is cleared, or the box is locked while sending.
- Actual: The extra text is wiped; after 'Send another' the box is empty.
- Root cause (verifier): index.html fbSendDirect (line ~1718) does $("#fbMsg").value="" unconditionally after the send succeeds. The textarea is not disabled during the send, so text typed meanwhile is wiped without ever being sent. The same applies to screenshots, because fbClearFiles() clears the whole list, including any added while sending.

### R2-6. Selecting text in the edit form and releasing the mouse over the dark backdrop closes the form and loses typing
- Severity: medium; kind: bug
- Where: index.html dashEdit(): $('#dashEdit .dmodal').addEventListener('click', ...)
- Expected: The form stays open and the typing is kept. Only a click that starts and ends on the backdrop closes it.
- Actual: The click lands on the backdrop (common ancestor), e.target is .dmodal, and the form closes and the typed text is lost with no warning.
- Root cause (verifier): index.html:2742, in dashEdit(). The click listener on .dmodal closes the form whenever e.target is .dmodal. It never checks that the mousedown also started on the backdrop (for example by tracking mousedown target).

### R2-7. Tab is not trapped in the edit form although it declares aria-modal
- Severity: medium; kind: bug
- Where: index.html dashEdit() (role=dialog aria-modal=true, no focus trap)
- Expected: Focus cycles through the form controls and stays inside.
- Actual: After the last control focus goes to the page behind the overlay (nav tabs, cards), so a keyboard user can act on hidden controls. Press 0 already left the form once focus started on the status radio.
- Root cause (verifier): index.html:2744 (dashEdit keydown handler only handles Escape). There is no Tab focus trap and no inert on the background, although line 2732 sets aria-modal="true". The same gap exists in the feedback dialog (lines 1188 and 1729).

### R2-8. Focus is not returned to the Edit button when the form closes
- Severity: low; kind: bug
- Where: index.html dashEdit() close handlers and dashSave()
- Expected: Focus returns to the Edit button that opened the form.
- Actual: Focus lands on the top nav tab, so a keyboard user restarts from the top. After Save the cards are redrawn so the opener no longer exists.
- Root cause (verifier): index.html dashEdit() (about lines 2729-2746) never records the opener, and its close paths (dcancel click, backdrop click, Escape keydown) and dashSave() (about line 2760) only clear #dashEdit.innerHTML. The focused element is removed, so focus is lost. dashSave also calls dashRender(), which rebuilds the cards, so the Edit button is replaced. The dialog has aria-modal and role=dialog, so returning focus to the opener is expected. I ran a Playwright script, /tmp/claude-0/-home-user-Purview-Gurukul/5a3a75a1-49ee-597f-860b-aa0f3eed6760/scratchpad/hunt/r28.js, with the app mocked via tests/cert-common. I focused the Edit button for "abw" and pressed Enter. Focus moved to an INPUT. After Escape, document.activeElement was BODY.nohero. After Cancel, it was also BODY.nohero. The reporter said focus lands on the top nav tab, but I saw BODY. The effect is the same: the keyboard user loses their place and starts again from the top of the page.

### R2-9. Escape does nothing after clicking a blank spot inside the edit form
- Severity: low; kind: bug
- Where: index.html dashEdit(): keydown listener is on the form only
- Expected: The form closes, as it does when a field has focus.
- Actual: Focus drops to BODY, the keydown never reaches the form, and the form stays open. Escape also does nothing in the 30 ms before first focus lands.
- Root cause (verifier): index.html:2744 attaches the Escape keydown listener only to the form element (f.addEventListener("keydown", ...)). The form is not focusable, so a click on non-field content drops focus to BODY and the key event never passes through the form. The same listener is also not active in the 30 ms before the setTimeout at line 2745 moves focus into the form. A document-level keydown listener, or focusing the dialog container, would fix it.

### R2-11. Two quick drops or pastes push the screenshot count past 3, and the page says it sent more screenshots than were mailed
- Severity: medium; kind: bug
- Where: index.html fbAddFiles (limit checked before an await, FB_FILES.push after it)
- Expected: At most 3 screenshots held; the done message names the number really attached.
- Actual: FB_FILES held 4 with 4 thumbnails, and the done message said '... with 4 screenshots' while the script mailed 3 (MAX_FILES) and the mail body said 'Screenshots: 3 attached'.
- Root cause (verifier): index.html fbAddFiles, around lines 1676-1678. The loop checks FB_FILES.length>=FB_MAX_FILES, then awaits fbShrink, then pushes. Two overlapping calls both pass the check, so FB_FILES can hold more than FB_MAX_FILES (3). fbSendDirect reads shots=FB_FILES.length for the done message. The script keeps only list.slice(0,MAX_FILES) in tools/gurukul-email.gs around line 146, so the page can say 4 screenshots when 3 were mailed. Fix: re-check the length after the await, or serialise the calls.

### R2-12. Removing a screenshot then adding another gives two attachments the same name (screenshot-2.png twice)
- Severity: low; kind: bug
- Where: index.html fbAddFiles / fbShrink (name uses FB_FILES.length+1)
- Expected: Distinct attachment names.
- Actual: Both are screenshot-2.png; some mail apps merge or overwrite same-named attachments.
- Root cause (verifier): index.html:1678 numbers the default name from FB_FILES.length+1, which is not a unique counter after a removal. The names are never checked for duplicates, and the server at tools/gurukul-email.gs:156 does not make them unique either.

### R2-13. Feedback page says 'The feedback service could not be reached' when the script answered with an error
- Severity: low; kind: bug
- Where: index.html fbSendDirect error branch (only 'busy' is told apart)
- Expected: A message that matches the cause (service answered but could not send).
- Actual: 'Not sent. The feedback service could not be reached. Nothing is lost: use Open in email or Copy instead below.' The fallback advice is right, the reason is misleading.
- Root cause (verifier): index.html:1722 fbSendDirect treats every non-"busy" error as "could not be reached". Only "network" and "http" from callScript (1620-1621) really mean unreachable.

### R2-14. Feedback Where line names an older Ask answer after a question that matched nothing
- Severity: low; kind: bug
- Where: index.html fbContext (first '#answers .card .hit h2' in the whole stack)
- Expected: Where: Ask (newest answer has no topic).
- Actual: Where: Ask, Cost sharing: copay, coinsurance, deductible, out-of-pocket maximum, from the earlier question. Maintainers would read it as feedback on that topic.
- Root cause (verifier): index.html:1633. fbContext() uses $("#answers .card .hit h2"), which takes the first match anywhere in the stack of answer cards. renderNone() (around line 1560) builds a card with no .hit, so the selector skips the newest card and picks the topic from an older one. The fix is to read only the first card, $("#answers .card:first-child .hit h2"), or the first card's .hit h2.

### R3-1. Lock now in the middle of an assessment leaves the half-finished paper on the page, so the next person who unlocks on the same device inherits it
- Severity: low; kind: bug
- Where: index.html certLockNow() and certStart() / mountQuiz()
- Expected: Locking discards any open paper, as a reload already does. Nothing should carry over to the next person.
- Actual: A's paper is still in .carea at the same question and score. If B finishes it, onDone uses the closure name (A's name) when #certName is empty, so A's name could be written on B's certificate record, with B's token on the cert-log call.
- Root cause (verifier): index.html:2583 certLockNow() does not discard open assessment papers (.carea contents, the hidden .cstart button, mountQuiz state). index.html:2418 certStart onDone falls back to the closure `name` (A's name) when #certName is empty.

### R3-3. cert-log stops working for good, and over-counts, once the recent-certificates list reaches the 9 KB property limit
- Severity: medium; kind: bug
- Where: tools/gurukul-email.gs certLog_ (CERTS_ setProperty runs before the CERT_RECENT setProperty; no too-large handling)
- Expected: Every certificate is logged, or the recent list is trimmed (oldest dropped) until it fits. A failed call must not change the count.
- Actual: The first 48 calls work. From the 49th, setProperty throws and doPost answers {ok:false,error:'send failed'}. CERTS_<key> was already incremented, so each failed retry still adds 1 (count 70, only 48 succeeded). Every later certificate fails the same way until CERT_RECENT is edited by hand. The page ignores the reply, so nothing is shown.
- Root cause (verifier): tools/gurukul-email.gs certLog_ lines 320-323. CERTS_<k> is written with the incremented count first. Then CERT_RECENT is rewritten with no size check and no try/catch. When the recent list passes the 9 KB property limit, setProperty throws. doPost (line 96-97) turns that into {ok:false,error:"send failed"}. The count is already saved, so each failed retry adds 1 more. The list is capped by number of entries (RECENT_MAX 60) and not by bytes. So once the list is full of long or non-Latin names it never shrinks, and every later cert-log fails. Dashboard code in the same file (line 305-306) already handles the same limit with a too-large answer, but certLog_ does not.

### R3-5. The next-line character U+0085 is not stripped from one-line fields (subject, reply-to)
- Severity: low; kind: bug
- Where: tools/gurukul-email.gs line_()
- Expected: line_() is documented as removing line breaks and control characters. U+0085 is a Unicode line break not matched by \s or \u0000-\u001f.
- Actual: The subject keeps the character, and the reply-to box accepts an address ending in U+0085. Real header injection was not shown (Google's mailer likely encodes non-ASCII), so this is hardening only.
- Root cause (verifier): tools/gurukul-email.gs line_() (about line 344-346) strips only U+0000-U+001F and U+007F, then collapses \s. U+0085 (NEL) and other C1 controls (U+0080-U+009F) match neither class, so they survive. I ran the same regex in Node. "Bug\u0085Bcc: evil@example.com" kept the U+0085 character. "a@b.com\u0085" also passed unchanged, and EMAIL_RE (line 76) also lets U+0085 through, so a reply-to address ending in U+0085 is accepted. Real header injection is not shown: Apps Script's MailApp sets subject and replyTo through its own encoder, and U+0085 is not CR or LF. This is only a gap against the comment "no line breaks or control characters". Fix: add \u0080-\u009f (and   ) to the strip class.

### R3-8. Behavioral health denial turnaround is stated two ways: 24 to 48 hours and 2 business days
- Severity: low; kind: bug
- Where: spec-bh.js:187 (bh-denials remember) and :182, :210 (turnaround standards, Kentucky IOP steps), quiz 'Behavioral denials should be worked within'
- Expected: One turnaround standard for working denials.
- Actual: The standards and the Kentucky IOP flow say 'within 2 business days'. The denials topic says 'Work in 24-48 hours' and the quiz marks '24 to 48 hours' as the only correct answer. A denial received Friday evening is due Sunday under one rule and Tuesday under the other.
- Root cause (verifier): spec-bh.js:182 (turnaround standards: "denials within 2 business days") contradicts spec-bh.js:176 and :187 ("24 to 48 hours") and the quiz answer at :336. Line 210 is not involved.

### R3-9. ABW rules grid text says timely-filing adjustment is allowed everywhere except One Oak and Space Coast, but the Upstate cell is blank ('Ask')
- Severity: low; kind: bug
- Where: sops-abw.js:148 (abw-rules-matrix) and the grid row 'Adjust: TFL exceeded, appeal upheld'
- Expected: The paragraph agrees with the grid, and a blank answer is not read as a yes (the lesson says 'A blank answer is not a yes. Park it and ask.').
- Actual: Text says adjustable everywhere except One Oak and Space Coast. Grid: Atwood Yes, One Oak No, Restora Yes, San Marcos Yes, Space Coast 'Yes; TIN-related needs management', Upstate 'Ask'. A learner would adjust at Upstate.
- Root cause (verifier): sops-abw.js:148 says timely filing with an upheld appeal is "adjustable everywhere except One Oak ... and Space Coast". The grid row at sops-abw.js:162 ("Adjust: TFL exceeded, appeal upheld") gives Upstate "Ask", which means the client left it blank. The paragraph at line 143's own "How to read the grid" text says most of Upstate's column is "ask". Nothing in the Upstate material gives a timely-filing rule. Line 181 repeats the problem by saying "Everyone shares the questionnaire items", although Upstate has no Hold questionnaire. A learner could read "everywhere" as including Upstate and adjust there, against the lesson's tip "A blank answer is not a yes". I confirmed this by reading the text and the row. I did not run it in the app. The impact is wording only, so severity is low. The fix is to name Upstate as ask or park in the paragraph.

## Owner decisions (11)

- **R1-4. 'A new set every time' is not true where the pool is as small as the quiz** (low). Several modules have exactly as many questions as the round, so every retry holds the same questions reordered.
- **R1-13. Dashboard count logs a rounded QA average while the certificate shows the cut average** (low). Certificate prints 97.9% but the cert-log sends 98 and Dashboard Recent shows 98%. 99.97 would print 99.9% but log 100. Whole-number rounding on the server may be by design.
- **R1-14. Process, QA and Specialty tiles can disagree with the per-project table when a removed client still has counts** (low). Tile shows 10, table shows 7. Overall total and holders also include the stray key.
- **R1-18. Window counts are written back from a stale read, so overlapping requests erase each other's count (feedback and OTP)** (medium). The outer call holds the {n:0,start} it read before the mail, so windowAdd_ writes n=1 and wipes the 20 counts the inner calls recorded. Fix 16 moved the count after the send, so the gap is now the whole MailApp call. Neither window_ nor windowAdd_ takes a lock. OTP has the same problem.
- **R1-21. Server errors (500, 404) while online replace the cached good copy for the learner** (medium). The bad response goes straight to the page: plain text 'error page 500' or a missing content script, and the app is broken while a good copy sits unused in the cache. Typical for a host hiccup or deploy gap.
- **R1-32. After a 'wait' answer the person has no way to type the OTP that was already emailed** (medium). Step 1 stays with 'An OTP was sent less than a minute ago. Check your inbox, or ask again in a minute.' and no code field. A lost first answer ends in the same dead end. The page ignores seconds:60 in the wait reply.
- **R1-34. An HTML answer from the script URL is shown on the Dashboard as a connection problem** (low). 'Could not reach the Gurukul email script. Check your connection and click Refresh.' The OTP, feedback and callScript cases are handled sensibly.
- **R2-3. A Dashboard edit form is filled from a stale copy and silently reverts another person's change to the same row** (medium). The script replaces the whole row with what B sent, so A's manager and reason are gone, with no warning to B.
- **R2-15. Feedback Where line keeps naming an RCM Basics topic after all topics are closed (B_CUR never cleared)** (low). Where still names the closed topic, for example 'Day 1 / The US in twenty points'.
- **R3-2. A Certification page left open past 12 hours stays unlocked, and a test can still be taken and a certificate printed** (medium). #certBody stays visible. The test is taken (20/20, 100%) and a Print certificate button shows. certLog() has no token so no script call is made and the certificate is never counted on the Dashboard. Switching tabs and back does re-lock. A Dashboard panel left open also keeps showing its data.
- **R3-7. VEC COB topic is listed under both 'What changed' entries but its source line cites only the April 2026 AR SOP** (low). vec-cob has upd '2026-11-08' and appears in both update lists, and now holds the EyeMed list rule, Davis Vision rule and VSP reprocessing, but its source is only 'VEC AR Work Flow SOP, version 1.0, drafted April 2026 (internal).'

## Not confirmed (11)

- **R1-8. Damaged training record (empty object) shows Cleared with 'undefined%' and would print it**. not-a-bug: I reproduced the output. I seeded gk_cert {v:2,train:{rcm:{}},last:{},qa:{}} in Playwright and called certStatus(certLoad(), CERT_BY['rcm']). It returned {"ok":true,"cls":"ok","t":{},"long":"Cleared · undefined% on undefined","short":"Cleared undefined%"}. certLoad at index.html:2240 only drops train/last entries that are not objects, as the comment at 2238 says. The app never writes a 
- **R1-10. In-memory OTP access loses to an older still-valid stored access record**. not-a-bug: The code ordering is as described, but the state can't be reached through the page. certAccess() (index.html:2521-2525) prefers a valid stored record over CERT_ACCESS_MEM. clVerifyOtp (2567-2579) is only reachable from the OTP form (#certLock). certLockRefresh (2526-2530) hides that form whenever certAccess() returns a valid record, and A's stored record is valid in the scenario. So B c
- **R1-15. holders values that are null, empty text or negative are accepted as counts**. real: Reproduced. dashClean (index.html:2626) keeps holders as any object, and dashHolders (index.html:2612) accepts any value where isFinite(Number(v)) is true. I ran that exact expression on holders {all:null, rcm:null, proc:"", final:-2} with a fallback of 9. It returned [0, 0, 0, -2], so null and empty text become 0 and the negative number is accepted. The dashboard would then show "0 people" 
- **R1-16. dashRow/dashClean still let objects and bad dates reach the screen**. not-a-bug: I did not run a browser script. I read index.html lines 2615-2629, and dashStr does stringify objects, so a reply with an object in scope or pct would show '[object Object]'. The same goes for an unparseable 'at', where toLocaleDateString returns 'Invalid Date' and never throws. The report is not a bug because the real script cannot send those values. In tools/gurukul-email.gs line 299,
- **R1-17. Script refusals on Dashboard save (bad-status, bad-id, send failed) are shown as a connection problem**. not-a-bug: I confirmed by reading the code that index.html line 2756 maps any error other than no-access, reason-needed and too-large to "Could not save. Check your connection and try again." I did not run a script. The wording is a catch-all that also covers real network failures from callScript. The other refusals are not reachable from the page. The status comes from radio buttons and is checke
- **R1-19. dash-save reports every setProperty failure as 'too-large'**. not-a-bug: The catch at tools/gurukul-email.gs:306 does return too-large for any setProperty exception, and the comment there says the property is full. The harm claimed is not shown. A quota error is a hypothetical case I could not trigger without editing the harness; the harness only throws a size error. The "cannot be saved at any length" claim is wrong. I filled the 9 KB DASH_PROJECTS property
- **R1-29. Denial's exact name 'Pre-existing condition' opens a Basics lesson but 'preexisting condition' opens the denial**. not-a-bug: I reproduced the behaviour with a Playwright script (hunt/r129.js). 'Pre-existing condition' and 'what is a pre-existing condition' give 'SHORT ANSWER, FROM RCM BASICS: Pre-existing condition: Condition present before...'. 'pre existing condition', 'preexisting condition' and 'pre-existing condition denial' give the denial's short answer ('The plan has a pre-existing condition waiting p
- **R2-10. A certificate counted after the Dashboard was already opened shows stale totals (race with cert-log)**. not-a-bug: I confirmed the mechanism by reading the code and did not run a browser repro. certLog() at index.html:2763 sets DASH.loaded=false only after the cert-log reply arrives, and nothing redraws. dashLoad(false) at 2635 reuses the cached data when loaded is true, and the panel opens through showPanel at 1762. So if the Dashboard is opened in the 1 to 3 second window before the reply, it show
- **R3-4. The status page counts a person twice when the same address is listed twice**. not-a-bug: The code does count the repeated address. approved_() at tools/gurukul-email.gs:163-166 splits, lowercases and filters but never removes duplicates, so doGet at line 81 returns 3 for 'a@example.com, A@example.com\nb@example.com'. I read the code and did not run it. The expectation is not backed by any rule, though. The README never says "distinct". The only rule is the setup comment at 
- **R3-6. VEC billing chart says an HMO patient with EyeMed or Davis Vision always gets an adjusted refraction, against the EyeMed topic from the same 8 November update**. not-a-bug: I read sops-vec.js and the quoted wording is there: the body at line 121 and the tip at line 126. The mismatch with the EyeMed topic is not a real contradiction, for three reasons. (1) The scenario 8 row in the same chart (line 111) already says "refraction adjusted (refraction-only to EyeMed under test)". So the chart does not say "always adjusted". (2) The body sentence states the usu
- **R3-10. Hagion Paid Claim List question drops the 'modified after 1 January 2026' condition**. not-a-bug: I reproduced the text. The question in sops-hagion.js (line 356) gives only the check date, 15 December 2025, and asks "Where else does it go?". It marks "On the Paid Claim List" correct. The lesson at line 192 and the 27 January 2026 tracker entry at line 272 do say the list takes only accounts modified after 1 January 2026. But the question tests the 31 January 2026 check-date rule fr

## Suggestions (26)

1. **Say when text after 500 characters is ignored in Ask**. bScore (line 1802) and sSearch (line 2780) use only the first 500 characters. A 567 character paste ending in 'what is a copay' gets the course answer 'Commercial payers and how to read their cards', while denial search uses the full text. Better than the old regex error, but the page should say only the start was used. Check: when a question is longer than 500 characters the answer says only the start was used.
2. **Show a count or note for the 4000 character feedback limit**. #fbMsg silently drops text past 4000 (value.length 4000 after pasting 5000) and no text in #fbForm mentions the limit. Server matches MAX_MESSAGE so nothing is lost there.
3. **Keep the Open in email link short**. fbMailto gives 4309 characters for 4000 plain letters, and accents, spaces or line breaks encode to about three times their length, so some mail apps may drop the body. Reachable now that the box allows 4000. Consider trimming the body in the link.
4. **Refresh the default QA 'Date audited' after midnight**. certRefresh only fills the date when empty (if(!dt.value) dt.value=localDay()), so a page open past midnight keeps the earlier day. The user can see and edit it.
5. **cert-log stops working near 287 distinct people under one key**. CERTS_<key> holds a 16 character fingerprint plus date per person in a 9 KB property. From about 287 people setProperty throws, doPost answers 'send failed', that key never counts again and the CERT_RECENT write is skipped. The new holders total depends on these maps and will undercount. Older than fixes 16 to 18. Consider storing per person keys or capping with a clear message.
6. **Keep the fonts cache across releases**. sw.js names the fonts cache VER + '-rt' and activate deletes every purview-gurukul- cache except VER and RT, so each release drops saved fonts and offline learners get fallback fonts until they go online again. Fonts do not change with releases. Check: the fonts cache keeps its name across releases.
7. **Give each wrong option its own why-not sentence**. Duplicate why-not text appears in 3 RCM, 38 SOP and 1 specialty questions (for example 'The SOP turnaround is 24 hours.' for 48 hours, 5 business days and 30 days) and in 59 to 288 of 3000 generated rounds. The text is true but restates the right answer rather than explaining the pick.
8. **Review the Hagion note that the Superior contract ends in November 2026**. sops-hagion.js ('Superior is time-sensitive' lesson and a compare table row) is still future tense on 29 November 2026. Confirm whether the contract ended or was extended, or add a review date.
9. **Label modifiers in the denial library codes list and replace em dashes**. DATA[17].codes ['18','76','77'] mixes CARC 18 with modifiers 76 and 77, so 'denial code 77' reaches Duplicate claim. Also 44 content strings use em dashes (for example DATA[34].name 'Non-covered ,  provider out of network'), against the plain English rule.
10. **Add why-not lines to scenario questions in certificate papers**. The 4 payment scenarios per RCM paper (800 of 4000 over 200 papers) and 3 per Final paper have only one explanation and no per-option why-not, while all 16 theory questions have three. May be a design choice since the explanation shows the full working.
11. **Support browser Back and per-tab links**. No history.pushState, hashchange or popstate in index.html, so Back leaves the app from any tab and tabs cannot be deep-linked.
12. **Style warning toasts differently and show them longer**. toast() always adds the green check icon (IC.check) and hides after 1900 ms, even for 'Progress not saved' or 'Not cleared this time', and long messages need more time.
13. **Do not show Updated or New for future-dated updates**. updIsNew returns true for a negative age. With the clock at 7 November 2026 the VEC update dated 8 November shows New and four topics show Updated. Matters only after a mistyped date or wrong device clock.
14. **Add maxlength to name and email boxes to match the script**. #fbName, #fbEmail and #certName have no maxlength while the script cuts to 80, 120 and 80. A long certificate name prints in full but is cut to 80 in the Dashboard recent list; feedback names are cut silently.
15. **Drop stored access when the script refuses an expired token**. The verify-again message is correct, but 'Go to Certification' leads to a page that still looks unlocked because the page only checks its own clock, so the person must find Lock now first. Dropping the stored access on no-access would land them on the OTP step.
16. **Bare 'Title 19' or 'Title XIX' always goes to the Hagion playbook**. clientNamed regex (title (19|xix), form 19) sends 'what is Title XIX Medicaid' to 'Medical-supply basics: rental or purchase, Title 19...'. The Basics Medicaid lesson never mentions Title XIX, so adding that content may be the real fix.
17. **Clearing the scope and saving makes the card and form show the default scope as if saved**. dashRender()/dashEdit() use scope=(r.scope&&r.scope.length?r.scope:it.scope). Saved scope [] shows the three defaults on the card and refills them in the form, so 'no scope' cannot be recorded. Show 'Not set' or a hint that the default is shown. Also, scope items past 12 or longer than 60 characters are cut silently by the script with no message.
18. **Recent list: missing date prints 'Invalid Date'; emoji first letter makes a broken initial**. dashWhen() does not catch new Date('') (no throw, so try/catch never fires) and dashInitials() uses w[0], which splits an emoji into a lone surrogate. Print a blank date and use a whole character. Only shows with odd data since the script always writes t.
19. **Phone 390: a recent-list name of 80 letters with no spaces makes the whole page scroll sideways**. index.html .drecent li at max-width 700px. scrollWidth 911 vs 390. Wrap or cut with an ellipsis (overflow-wrap:anywhere or min-width:0 with text-overflow). Needs an unbroken string such as an email-like name.
20. **No-script mailto link is 4307 characters for a 4000 character message and is never shortened**. fbMailto / fbMail handler. Outlook on Windows accepts about 2000 characters, so text may be cut or the app may not open, and the toast gives no warning. Shorten the body or tell the person to use Copy instead. Encoding of newlines, & < > and % is correct.
21. **Script silently drops screenshots it rejects and still answers ok**. tools/gurukul-email.gs feedback_ / screenshots_. A PNG over 4 MB, invalid bytes or a 4th file is dropped and the reply is {"ok":true}. Return the attached count (for example attached:0) so the page can warn the sender. Hard to reach through the normal page except via the double drop bug (R2-11).
22. **Final readiness area row can show 70% and still be coloured weak and named 'below 70%'**. index.html finalAreasHTML(): weak uses a.ok/a.n<0.7 while the shown percentage uses Math.round. With 16 of 23 right (69.57%) the row reads 'RCM Basics 16 / 23 · 70%' with the weak class. Use the same figure for both. Latent today: real papers have 20 questions per area, where 14 of 20 is exactly 70% and not weak. (hunt-assess-flow)
23. **A certificate whose Dashboard count is refused or fails is silently lost**. index.html certLog() ignores j.ok in .then(()=>{DASH.loaded=false;}). If the script's token has ended or the script fails ('send failed'), the certificate prints but the Dashboard never counts it and nobody is told. Show a small notice to the person or admin. (hunt-access-script)
24. **The last second of the 10 minute OTP window is lost to rounding**. tools/gurukul-email.gs otpVerify_ uses Math.floor((rec.x - Date.now())/1000) and treats left <= 0 as expired, so a correct code 1 ms before 10 minutes returns expired. Use a millisecond comparison. A check 1.5 s before the end passes. (hunt-access-script)
25. **A list pasted from Outlook as 'Name <address>; Name <address>' approves nobody, with no message**. tools/gurukul-email.gs approved_() (EMAIL_RE excludes < and >) gives approved 0 and otp-send answers no-list. Either read the angle-bracket addresses or warn about the format in the setup text. Only the status page's 0 hints at the cause. (hunt-access-script)
26. **Source links include non-official pages although sources.js says they are official government and standards-body pages**. hcpcs.codes (third party), en.wikipedia.org (tooth numbering) and www.bcbsri.com (one payer's policy PDF) are attached in sources.js (header line 2, hcpcsV, toothNumbering, bcbsriEyeExam), used by vis-materials, den-teeth, vis-cpt-exam. Labels are honest, so reword the header or swap the links. Owner policy choice. (hunt-sop-semantic)

## Questions (12)

1. **Should the Dashboard summary and print also show certificate holders?** Cards show distinct-people holders (fix 18), but the summary text and print list only totals by step. Dashboard checks otherwise pass (real reply keeps every field, tiles 9/6/4/1/3/4, fallbacks work). Recommended: Yes. Show holders in the summary and print so they match the cards.
2. **Should duplicate QA claim references ignore internal spaces and hyphens?** The fix 15 check trims and lowercases only. ' clm-1 ' is refused but 'CLM 1' and 'CLM-1' are accepted as separate claims. The same reference in another process is allowed, a removed reference can be re-added, and rows saved before the fix still load. Recommended: Yes, compare with spaces and hyphens stripped within the same process, and keep allowing the same reference in a different process.
3. **Should the editor's email ID appear in Dashboard print and summary?** The printout's Updated column reads '28 November 2026 by bala@example.com' (dashPrint and dashSummaryText use r.by). Related to the known item that by holds the editor's email ID. Recommended: No. Print the date only, or a short name, and keep the email on screen for admins.
4. **Is it intended that every payer-call turn uses the question 'What do you say?'** buildDenialCert/certCall/callTurns give 3 identical stems in 95 of 200 Denial management papers. Options are all distinct and a payer line precedes each, so no wrong behavior was found. Recommended: Yes, keep it, but confirm the payer's line shows above each turn in the quiz view.
5. **Should 'cochlear implants coverage' or 'breast implants' route through the dental 'implants?' rule?** clientNamed treats 'implants?' as a dental playbook question. 'cochlear implants coverage' opens denial 'Coverage terminated' and 'breast implants' opens 'Not covered by this payer / wrong contractor'. No dental topic ends up top, so only the not-sure wording is affected. Recommended: Narrow the rule to 'dental implants' so these fall to 'Nothing here matches' or a general coverage answer.
6. **Should the resend countdown use the script's seconds value and start at send time?** The script starts its 60 second gap when it mails; the page starts its 60 second countdown when the answer arrives, and ignores the seconds field. On a slow script the button enables a few seconds late, never early. Recommended: No change needed now. Use the script's seconds value when fixing the wait dead end (R1-32).
7. **Does anyone open the app from a saved file (file://) in daily use?** Chromium shares storage between file:// tabs late and unevenly: in about half of runs a write in one tab was not seen by the other, and a later write replaced it. Over http://127.0.0.1 four runs were all clean. The two-tab checks therefore serve the app on a local port. This is a test method note, not counted as an app defect, since real users open the site over https. If people do use file://, two tabs there can lose data. Recommended: No code change. Confirm users open the app over https only, and keep the two-tab tests on a local http server.
8. **If the script sent a feedback mail but the reply is lost (90 second timeout), should the page allow a re-send?** With screenshots the page waits 90 s. If the script already sent the mail but the answer is lost, callScript returns {ok:false,error:"network"} and the page shows 'Not sent' and offers Open in email. Owner decision: accept possible duplicate mails, or add a note that the message may have been delivered. Not tested in a browser (timing). Recommended: Accept the rare duplicate, and add one line to the 'Not sent' message saying it may already have arrived, so the sender checks before re-sending.
9. **Which score decides the pass: rounded or true percentage** TEST-PLAN says 'correct / total, rounded to a whole percent; pass mark 80%'. The code passes on the rounded figure, so 35 of 44 (79.55%) shows 80% and is recorded as a pass (certStart onDone: pct=Math.round(score/n*100); issue=pct>=CERT_PASS). Papers of 20 and 40 are exact, so this only matters if a size such as 44 or 46 is added. Recommended: Keep the rounded rule as the plan reads, state it explicitly in the plan, and add a note to use the true score if a non-20/40 paper size is ever added.
10. **Should an unknown email get the same reply as an approved one, and should the approved count be public** otpSend_ answers not-allowed vs ok vs wait, which tells a stranger who is on the list (and ok mails that person, up to 5 an hour per address). doGet shows the approved count publicly, as the README documents. No list or token is ever returned. OTP rate limits already cap abuse. Recommended: Accept as is for an internal tool, or switch to a neutral reply such as 'if approved, a code was sent' if the list is sensitive. Keep the count documented.
11. **Should earlier sign-in tokens be revoked, and does verify need a lock** An earlier token stays valid until its own 12 hours (a removed person is refused at once because the list is re-read each call). otp-verify has no lock around cache get and remove, so two truly simultaneous verifies of one code could in theory both pass. Not reproduced in the synchronous harness. Recommended: Accept for an internal tool. Optionally add a script lock around otp-verify later.
12. **Upstate patient AR: does the October 2026 rule (client through the CAR) or Upstate's own COM rule (collections) govern the $60 balance after three attempts** sops-abw.js:524 marks '$60: up to three attempts a day apart, then it may go to collections' correct, and :292 says 'Three attempts, one day apart, then collections'. Lines 572 and 464 (October 2026) say after three documented attempts the account goes to the client through the CAR, with exceptions only where a client's COM sets its own rule (One Oak named). Upstate is not named as an exception. Failing check in hunt-sop-semantic. Recommended: Confirm with the owner. If the October 2026 rule applies to Upstate, change the question and tip to say the account goes to the client through the CAR. If Upstate's COM still governs, name Upstate as an exception at :464 and :572.
