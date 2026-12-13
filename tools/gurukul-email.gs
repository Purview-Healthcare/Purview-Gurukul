/* Purview Gurukul: email script (Google Apps Script web app)
   ----------------------------------------------------------
   The Gurukul site is static, so it cannot send email by itself. This one small
   web app does the two jobs that need email:

     1. Feedback. Each message from the Feedback button, with up to three
        screenshots, is emailed straight to the maintainers in FEEDBACK_TO.
        Nothing is stored: no sheet, no log, no copy. Recipients are fixed here,
        so the web app cannot be used to email anyone else, and only real PNG or
        JPG images go through as attachments.

     2. Certification approval. A team member types their full name and their
        supervisor's email ID. If that email ID is on the approved list, this script
        emails the supervisor a 6-digit one-time password (OTP) that names the team
        member, and checks the OTP when it is typed in. Each OTP lets that person
        take one assessment. An OTP works once, for 10 minutes, with 5 tries. Many
        team members can ask the same supervisor at the same time: each request has
        its own OTP. Only a fingerprint of each OTP is kept, in Google's short-term
        cache.

     3. Dashboard. The Dashboard page (same approved email IDs, same OTP) shows,
        for every project and specialty track, whether its training material is
        up to date, with the reason when it is not, who manages it and leads it,
        and its scope of work; and how many certificates have been issued, by
        step and by project. That data lives in this script's Script Properties,
        not in the public Gurukul code: project rows under DASH_PROJECTS, the
        certificate counts under CERTS_<key> (a count and a fingerprint of each
        certified email ID, never the name), and the last 60 certificates under
        CERT_RECENT (name, step, score, date). A signed access token issued at
        OTP time is required for every dashboard call.

     4. Certificates by email. When a certificate is issued, the page sends it as
        a PDF and this script emails it to the person who is signed in (the
        address is taken from the access token, so it cannot go to anyone else).
        Nothing is stored. Each one uses one of the day's emails, so the
        script stops sending certificates while 30 or fewer emails are left for
        the day: OTP sign-in always keeps working.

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
   Check: opening the URL in a browser shows {"ok":true,"service":"gurukul",...}
   with "approved" equal to the number of email IDs on the list.

   Mail goes out from the account that deployed the script, named "Purview Gurukul".
   A free Google account can send to about 100 recipients a day; a feedback message
   goes to two people and an OTP to one.
   If you edit this file later, use Deploy > Manage deployments > Edit > New version,
   so the URL stays the same. The Dashboard needs this version or later: after
   updating, people open Certification and verify their email ID once more, so
   that they receive the access token the Dashboard calls carry. */

const FEEDBACK_TO = ["shreya.k@purview-healthcare.com", "sweety.t@purviewservices.com"];
const MAX_MESSAGE = 4000;      // characters
const BURST_LIMIT = 20;        // feedback messages from everyone together...
const BURST_WINDOW = 600;      // ...in any 10 minutes (seconds)
const FEEDBACK_RESERVE = 30;   // of the day's mail allowance, this much is kept back for OTPs: feedback stops first
const MAX_FILES = 3;           // screenshots per message
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 8 * 1024 * 1024;

const OTP_MINUTES = 10;        // an OTP works this long
const OTP_TRIES = 5;           // wrong guesses before it is cancelled
const OTP_GAP = 60;            // seconds before the same person can ask the same supervisor again
const OTP_PER_HOUR = 40;       // OTPs to one supervisor's email ID per hour
const OTP_BURST = 30;          // OTPs for everyone together in any 10 minutes
const ACCESS_HOURS = 12;       // how long the Certification page stays open on that device

const SIGN_RE = /^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/;   // a signature picture: PNG only
const SIGN_MAX = 9000;         // characters
const CERT_KEY_RE = /^(rcm|denials|final|proc:[a-z0-9-]+|qa:[a-z0-9-]+|spec:[a-z0-9-]+)$/;
const CERT_PDF_MAX = 3 * 1024 * 1024;   // bytes: one certificate PDF
const CERT_MAIL_PER_HOUR = 30; // certificate emails to one email ID per hour
const CERT_MAIL_BURST = 40;    // ...and for everyone together in any 10 minutes
const CERT_MAIL_RESERVE = 30;  // of the day's mail allowance, this much is kept back for OTP and feedback mail
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const RECENT_MAX = 60;         // certificates kept in the "recent" list
const RECENT_BYTES = 8 * 1024; // ...and never more than this, safely under the 9 KB a Script Property holds
const DASH_IDS = /^[a-z0-9-]{1,40}$/;

function doGet() {
  return json_({ ok: true, service: "gurukul", feedback: true, otp: true, dash: true, approved: approved_().length });
}

function doPost(e) {
  let d;
  try { d = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }
  catch (err) { return json_({ ok: false, error: "bad request" }); }
  if (!d || typeof d !== "object") return json_({ ok: false, error: "bad request" });
  try {
    if (d.action === "otp-send") return json_(otpSend_(d));
    if (d.action === "otp-verify") return json_(otpVerify_(d));
    if (d.action === "dash-get") return json_(dashGet_(d));
    if (d.action === "dash-save") return json_(dashSave_(d));
    if (d.action === "cert-log") return json_(certLog_(d));
    if (d.action === "cert-mail") return json_(certMail_(d));
    if (d.action !== undefined && d.action !== "" && d.action !== "feedback") return json_({ ok: false, error: "bad-action" });   // a misspelled action is refused, never mailed as feedback
    return json_(feedback_(d));
  } catch (err) {
    return json_({ ok: false, error: "send failed" });
  }
}

/* ── 1. feedback ───────────────────────────────────────────────────────────── */
function feedback_(d) {
  if (d.website) return { ok: true };                      // hidden trap field: only bots fill it
  const message = text_(d.message, MAX_MESSAGE);
  if (message.length < 3) return { ok: false, error: "empty" };

  const cache = CacheService.getScriptCache();
  const burst = window_(cache, "burst", BURST_WINDOW);
  if (burst.n >= BURST_LIMIT) return { ok: false, error: "busy" };
  let left = 100;
  try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
  if (left < FEEDBACK_RESERVE + FEEDBACK_TO.length) return { ok: false, error: "busy" };   // never spend the OTPs' share

  const type = line_(d.type, 60) || "Feedback";
  const where = line_(d.where, 200);
  const name = line_(d.name, 80);
  const email = line_(d.email, 121);
  const page = line_(d.page, 300);
  const replyTo = email.length <= 120 && EMAIL_RE.test(email) ? email : "";   // an over-long address is dropped, never cut into a different one
  const files = screenshots_(d.attachments);

  const body =
    "Type: " + type + "\n" +
    "Where: " + (where || "-") + "\n" +
    "From: " + (name || "(not given)") + (replyTo ? " <" + replyTo + ">" : "") + "\n" +
    "Page: " + (page || "-") + "\n" +
    (files.length ? "Screenshots: " + files.length + " attached\n" : "") + "\n" +
    message + "\n\n" +
    "Sent from the Feedback button in Purview Gurukul." + (replyTo ? " Reply to this email to answer the sender." : "") + "\n";

  const mail = {
    to: FEEDBACK_TO.join(","),
    subject: "Gurukul feedback: " + type + (where ? " — " + where : ""),
    body: body,
    name: "Purview Gurukul"
  };
  if (replyTo) mail.replyTo = replyTo;
  if (files.length) mail.attachments = files;
  MailApp.sendEmail(mail);
  windowAdd_(cache, "burst", BURST_WINDOW, burst);           // counted only once the mail has really gone
  return { ok: true };
}

/* up to MAX_FILES real PNG or JPG images, each checked by its first bytes, within the size limits */
function screenshots_(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  let total = 0;
  list.slice(0, MAX_FILES).forEach(function (f, i) {
    if (!f || typeof f.data !== "string") return;
    let bytes;
    try { bytes = Utilities.base64Decode(f.data.replace(/^data:[^,]*,/, "")); } catch (err) { return; }
    if (!bytes || !bytes.length || bytes.length > MAX_FILE_BYTES || total + bytes.length > MAX_TOTAL_BYTES) return;
    const u = function (k) { return (bytes[k] + 256) % 256; };
    const png = bytes.length > 8 && u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4e && u(3) === 0x47;
    const jpg = bytes.length > 3 && u(0) === 0xff && u(1) === 0xd8 && u(2) === 0xff;
    if (!png && !jpg) return;
    total += bytes.length;
    const base = line_(f.name, 60).replace(/\.[a-z0-9]+$/i, "").replace(/[^\w .-]+/g, "").trim() || ("screenshot-" + (i + 1));
    out.push(Utilities.newBlob(bytes, png ? "image/png" : "image/jpeg", base + (png ? ".png" : ".jpg")));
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
  if (list.indexOf(email) < 0) return { ok: false, error: "not-allowed" };

  /* every request names the team member it is for: the supervisor sees who asks, and the approval is for that person */
  const name = cleanName_(d.name);
  if (!name) return { ok: false, error: "no-name" };
  /* the wait between two requests is per person asking, so team members can ask the same supervisor side by side */
  const gapKey = "otpgap:" + email + "|" + name.toLowerCase();
  const cache = CacheService.getScriptCache();
  if (cache.get(gapKey)) return { ok: false, error: "wait", seconds: OTP_GAP };
  const count = window_(cache, "otpcount:" + email, 3600);
  if (count.n >= OTP_PER_HOUR) return { ok: false, error: "limit" };
  const burst = window_(cache, "otpburst", 600);
  if (burst.n >= OTP_BURST) return { ok: false, error: "busy" };

  let left = 1;
  try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
  if (left < 1) return { ok: false, error: "quota" };

  const code = otpCode_(), salt = Utilities.getUuid(), until = Date.now() + OTP_MINUTES * 60000;
  const rid = Utilities.getUuid().replace(/-/g, "").slice(0, 16);   // this request's own OTP
  MailApp.sendEmail({
    to: email,
    subject: "Purview Gurukul OTP for " + name + ": " + code,
    body: name + " asks to take one assessment on the Purview Gurukul Certification page.\n\n" +
      "If you approve, give " + name + " this one-time password (OTP):\n\n" + code +
      "\n\nIt works once, for " + OTP_MINUTES + " minutes, for one assessment. If you do not approve, do not share it.\n",
    htmlBody: '<p><b>' + html_(name) + '</b> asks to take one assessment on the Purview Gurukul Certification page.</p>' +
      '<p>If you approve, give ' + html_(name) + ' this one-time password (OTP):</p>' +
      '<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:12px 0">' + code + '</p>' +
      '<p>It works once, for ' + OTP_MINUTES + ' minutes, for one assessment. If you do not approve, do not share it.</p>',
    name: "Purview Gurukul"
  });
  cache.put("otp:" + email + ":" + rid, JSON.stringify({ s: salt, h: digest_(salt + code), t: 0, x: until, n: name }), OTP_MINUTES * 60);
  cache.put(gapKey, "1", OTP_GAP);
  windowAdd_(cache, "otpcount:" + email, 3600, count);
  windowAdd_(cache, "otpburst", 600, burst);
  return { ok: true, minutes: OTP_MINUTES, rid: rid };
}

function otpVerify_(d) {
  const email = line_(d.email, 120).toLowerCase();
  const code = String(d.code == null ? "" : d.code).replace(/\D/g, "").slice(0, 6);
  if (approved_().indexOf(email) < 0) return { ok: false, error: "not-allowed" };
  /* each request has its own OTP: the request id comes back with the code */
  const cache = CacheService.getScriptCache(), rid = String(d.rid || "").replace(/[^a-f0-9]/g, "").slice(0, 16);
  const key = "otp:" + email + ":" + rid, raw = rid.length === 16 ? cache.get(key) : null;
  if (!raw) return { ok: false, error: "expired" };
  const done = function () { cache.remove(key); };
  let rec = null;
  try { rec = JSON.parse(raw); } catch (err) { rec = null; }
  if (!rec || typeof rec !== "object" || !rec.n) { done(); return { ok: false, error: "expired" }; }
  const left = Math.floor((rec.x - Date.now()) / 1000);
  if (left <= 0) { done(); return { ok: false, error: "expired" }; }
  if (code.length === 6 && digest_(rec.s + code) === rec.h) {
    done();                                                  // an OTP works once
    const until = Date.now() + ACCESS_HOURS * 3600000;
    const who = roster_(email);
    return { ok: true, email: email, hours: ACCESS_HOURS, token: token_(email, until), name: who.name, manager: who.manager, sign: signature_(who.name), managerSign: signature_(who.manager), trainee: String(rec.n || "") };
  }
  rec.t = (rec.t || 0) + 1;
  if (rec.t >= OTP_TRIES) { done(); return { ok: false, error: "too-many" }; }
  cache.put(key, JSON.stringify(rec), Math.max(1, left));
  return { ok: false, error: "wrong", left: OTP_TRIES - rec.t };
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

/* ── access tokens: email|until signed with a secret that lives only in Script Properties ── */
function secret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty("GK_SECRET");
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("GK_SECRET", s); }
  return s;
}
function sign_(body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_(), Utilities.Charset.UTF_8));
}
function token_(email, until) {
  const body = Utilities.base64EncodeWebSafe(email + "|" + until, Utilities.Charset.UTF_8);
  return body + "." + sign_(body);
}
/* the email ID behind a valid token, or "" */
function tokenEmail_(d) {
  const t = String(d && d.token || ""), i = t.indexOf(".");
  if (i < 1) return "";
  const body = t.slice(0, i), sig = t.slice(i + 1);
  if (sign_(body) !== sig) return "";
  let dec;
  try { dec = Utilities.newBlob(Utilities.base64DecodeWebSafe(body)).getDataAsString(); } catch (err) { return ""; }
  const j = dec.lastIndexOf("|"), email = dec.slice(0, j).toLowerCase(), until = Number(dec.slice(j + 1));
  if (!EMAIL_RE.test(email) || !(until > Date.now())) return "";
  if (approved_().indexOf(email) < 0) return "";
  return email;
}

/* ── dashboard ─────────────────────────────────────────────────────────────── */
function projects_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("DASH_PROJECTS") || "{}") || {}; } catch (err) { return {}; }
}
function certsFor_(k) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("CERTS_" + k) || "null") || { n: 0, people: {} }; } catch (err) { return { n: 0, people: {} }; }
}
function recent_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("CERT_RECENT") || "[]") || []; } catch (err) { return []; }
}
function dashGet_(d) {
  const email = tokenEmail_(d);
  if (!email) return { ok: false, error: "no-access" };
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), counts = {};
  /* distinct people: the union of fingerprints over all keys, and over each step's keys, so a person
     holding several certificates counts once */
  const groups = ["all", "rcm", "denials", "final", "proc", "qa", "spec"], seen = {};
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
  return { ok: true, email: email, projects: projects_(), counts: counts, holders: holders, recent: recent_() };
}
function dashSave_(d) {
  const email = tokenEmail_(d);
  if (!email) return { ok: false, error: "no-access" };
  const id = line_(d.id, 40).toLowerCase();
  if (!DASH_IDS.test(id)) return { ok: false, error: "bad-id" };
  if (["yes", "no", "other"].indexOf(d.status) < 0) return { ok: false, error: "bad-status" };
  const status = d.status;
  const reason = text_(d.reason, 600);
  if (status !== "yes" && !reason) return { ok: false, error: "reason-needed" };
  const row = {
    status: status, reason: status === "yes" ? "" : reason,
    manager: line_(d.manager, 80), tl: line_(d.tl, 80),
    scope: (Array.isArray(d.scope) ? d.scope : String(d.scope || "").split(",")).map(function (x) { return line_(x, 60); }).filter(Boolean).slice(0, 12),
    by: email, at: new Date().toISOString()
  };
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const all = projects_(); all[id] = row;
    try { PropertiesService.getScriptProperties().setProperty("DASH_PROJECTS", JSON.stringify(all)); }
    catch (err) { return { ok: false, error: "too-large" }; }   // the Script Property is full (about 9 KB)
  } finally { lock.releaseLock(); }
  return { ok: true, id: id, row: row };
}
/* one certificate issued: count it under its key, remember who (a fingerprint, not the ID), and list it as recent */
function certLog_(d) {
  const email = tokenEmail_(d);
  if (!email) return { ok: false, error: "no-access" };
  const k = line_(d.k, 60);
  if (!CERT_KEY_RE.test(k)) return { ok: false, error: "bad-key" };
  const name = line_(d.name, 80), pct = Math.max(0, Math.min(100, Math.round(Number(d.pct) || 0)));
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const props = PropertiesService.getScriptProperties();
    const c = certsFor_(k); c.n = (Number(c.n) || 0) + 1; c.people = c.people || {}; c.people[digest_(name ? email + "|" + name.toLowerCase().replace(/\s+/g, " ").trim() : email).slice(0, 16)] = new Date().toISOString().slice(0, 10);
    // past about 250 holders of one key the fingerprints no longer fit: the oldest are dropped, the count is kept
    const fps = Object.keys(c.people).sort(function (a, b) { return String(c.people[a]).localeCompare(String(c.people[b])); });
    while (fps.length > 1 && utf8Bytes_(JSON.stringify(c)) > RECENT_BYTES) delete c.people[fps.shift()];
    const r = recent_(); r.unshift({ t: new Date().toISOString(), k: k, name: name, pct: pct }); r.length = Math.min(r.length, RECENT_MAX);
    while (r.length > 1 && utf8Bytes_(JSON.stringify(r)) > RECENT_BYTES) r.pop();   // drop the oldest until it fits
    // the count first, then the recent list; if the recent list is refused the count is put back, so a refused call changes nothing
    const old = props.getProperty("CERTS_" + k);
    try { props.setProperty("CERTS_" + k, JSON.stringify(c)); }
    catch (err) { return { ok: false, error: "too-large" }; }
    try { props.setProperty("CERT_RECENT", JSON.stringify(r)); }
    catch (err) { if (old === null) props.deleteProperty("CERTS_" + k); else props.setProperty("CERTS_" + k, old); return { ok: false, error: "too-large" }; }
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* a certificate as a PDF, emailed to the person who is signed in and to nobody else: the address comes from
   the access token, never from the request. Nothing is stored. */
function certMail_(d) {
  const email = tokenEmail_(d);
  if (!email) return { ok: false, error: "no-access" };
  if (!CERT_KEY_RE.test(line_(d.k, 60))) return { ok: false, error: "bad-key" };
  if (typeof d.pdf !== "string" || !d.pdf || d.pdf.length > CERT_PDF_MAX * 1.4) return { ok: false, error: "bad-file" };
  let bytes;
  try { bytes = Utilities.base64Decode(d.pdf); } catch (err) { return { ok: false, error: "bad-file" }; }
  const u = function (i) { return (bytes[i] + 256) % 256; };
  if (!bytes || bytes.length < 200 || bytes.length > CERT_PDF_MAX || u(0) !== 0x25 || u(1) !== 0x50 || u(2) !== 0x44 || u(3) !== 0x46 || u(4) !== 0x2d) return { ok: false, error: "bad-file" };

  /* certificates never use the last of the day's mail allowance: OTP sign-in needs it */
  let left = 1000;
  try { left = MailApp.getRemainingDailyQuota(); } catch (err) {}
  if (left <= CERT_MAIL_RESERVE) return { ok: false, error: "quota" };
  /* checked and counted together under the lock, before sending, so requests sent side by side cannot all pass */
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const per = window_(cache, "certmail:" + email, 3600);
    if (per.n >= CERT_MAIL_PER_HOUR) return { ok: false, error: "limit" };
    const burst = window_(cache, "certmailburst", 600);
    if (burst.n >= CERT_MAIL_BURST) return { ok: false, error: "busy" };
    windowAdd_(cache, "certmail:" + email, 3600, per);
    windowAdd_(cache, "certmailburst", 600, burst);
  } finally { lock.releaseLock(); }

  const name = line_(d.name, 80), title = line_(d.title, 120);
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
    /* the mail did not go: give the two counts back */
    lock.waitLock(10000);
    try { windowSub_(cache, "certmail:" + email, 3600); windowSub_(cache, "certmailburst", 600); } finally { lock.releaseLock(); }
    return { ok: false, error: "send failed" };
  }
  return { ok: true, to: email };
}

/* ── helpers ───────────────────────────────────────────────────────────────── */
/* a fixed time window kept in the cache as {n, start}: the count goes back to 0 when the window that
   began with the first hit ends, however many hits came in between */
function window_(cache, key, seconds) {
  let w = null;
  try { w = JSON.parse(cache.get(key) || "null"); } catch (err) { w = null; }
  if (!w || typeof w !== "object" || !(Date.now() - Number(w.start) < seconds * 1000)) w = { n: 0, start: Date.now() };
  w.n = Number(w.n) || 0;
  return w;
}
function windowAdd_(cache, key, seconds, w) {
  w.n += 1;
  const left = Math.ceil((Number(w.start) + seconds * 1000 - Date.now()) / 1000);
  cache.put(key, JSON.stringify(w), Math.max(1, left));
}
/* a person's name as it goes in the supervisor's email and on the certificate: letters (any script), digits,
   spaces and . ' - only, at most 80 characters */
function cleanName_(s) {
  const t = line_(s, 200).normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\u200c\u200d .'\u2019-]+/gu, " ").replace(/\s+/g, " ")
    .replace(/ ?[\u200c\u200d]+ ?/g, function (m) { return /^ | $/.test(m) ? " " : m; }).replace(/^[\u200c\u200d]+|[\u200c\u200d]+$/g, "").replace(/\s+/g, " ").trim();
  return Array.from(t).slice(0, 80).join("").trim();   // cut by whole characters, never half of one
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
  cache.put(key, JSON.stringify(w), Math.max(1, Math.ceil((Number(w.start) + seconds * 1000 - Date.now()) / 1000)));
}
/* one line of plain text: no line breaks or control characters (C0, DEL, C1 such as U+0085, and the
   Unicode line and paragraph separators), trimmed and capped */
function line_(s, max) {
  return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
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
