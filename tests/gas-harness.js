/* Loads tools/gurukul-email.gs into a Node vm with hand-written mocks of the Google services.
   Nothing is sent anywhere: MailApp only records what it was asked to send. The clock is ours
   (set clock.now), so expiry can be tested without waiting. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const SRC = fs.readFileSync(path.join(__dirname, "..", "tools", "gurukul-email.gs"), "utf8");

function signed(buf) { return Array.from(buf, b => (b > 127 ? b - 256 : b)); }   // Apps Script bytes are signed
function toBuf(x, enc) { return Array.isArray(x) || x instanceof Uint8Array ? Buffer.from(x.map ? x.map(b => (b + 256) % 256) : x) : Buffer.from(String(x), "utf8"); }
const B64 = /^[A-Za-z0-9+/_-]*={0,2}$/;

function load(opts) {
  opts = opts || {};
  const clock = { now: opts.start || Date.UTC(2026, 10, 25, 10, 0, 0) };
  const props = new Map(); const sent = []; const slept = []; const quota = { left: opts.quotaLeft === undefined ? 100 : opts.quotaLeft };   // the day's mail allowance still unused
  const limit = opts.propLimit === undefined ? 9 * 1024 : opts.propLimit;   // Apps Script: about 9 KB per property value
  const cacheMap = new Map(), cacheCap = opts.cacheCap === undefined ? 1000 : opts.cacheCap, evicted = { times: 0, items: 0 };
  /* what the script writes with console.log, console.warn and console.error is kept here (never printed), so a test can read it */
  const logs = [];
  const rec = level => (...a) => { logs.push({ level, text: a.map(x => typeof x === "string" ? x : x instanceof Error ? String(x.stack || x) : JSON.stringify(x)).join(" ") }); };
  const fakeConsole = { log: rec("log"), info: rec("log"), warn: rec("warn"), error: rec("error") };
  const lock = { held: false, taken: 0, refused: 0, heldInMail: 0, heldInSleep: 0 };   // the script lock: is it held, and was it ever held while a mail went out or the script slept
  const cache = {
    get(k) { const e = cacheMap.get(k); if (!e) return null; if (e.exp <= clock.now) { cacheMap.delete(k); return null; } return e.v; },
    /* as at Google (CacheService documentation): 21,600 seconds at most, and at most 1,000 items. When one more is written,
       only the 900 items furthest from their end are kept. opts.cacheCap: 0 switches this off */
    put(k, v, s) {
      cacheMap.delete(k);
      cacheMap.set(k, { v: String(v), exp: clock.now + Math.min(21600, s === undefined ? 600 : s) * 1000 });
      if (cacheCap && cacheMap.size > cacheCap) {
        cacheMap.forEach((e, x) => { if (e.exp <= clock.now) cacheMap.delete(x); });
        if (cacheMap.size > cacheCap) { evicted.times++; Array.from(cacheMap).sort((a, b) => b[1].exp - a[1].exp).slice(Math.floor(cacheCap * 0.9)).forEach(e => { evicted.items++; cacheMap.delete(e[0]); }); }
      }
    },
    remove(k) { cacheMap.delete(k); },
    /* as at Google: one read for many keys; only the keys that are there come back. Goes through get, so a test that
       wraps cache.get also sees these reads */
    getAll(keys) { const o = {}; keys.forEach(k => { const v = this.get(k); if (v !== null) o[k] = v; }); return o; }
  };
  const FakeDate = class extends Date {
    constructor(...a) { if (a.length) super(...a); else super(clock.now); }
    static now() { return clock.now; }
  };
  const blob = (bytes, type, name) => ({ bytes, type, name, getDataAsString(cs) { return toBuf(bytes).toString(cs === "ISO-8859-1" ? "latin1" : "utf8"); }, getContentType() { return type; }, getName() { return name; } });
  const sandbox = {
    Date: FakeDate, JSON, Math, Number, String, Array, Object, RegExp, parseInt, isNaN, console: fakeConsole,
    PropertiesService: { getScriptProperties() { return {
      getProperty: k => props.has(k) ? props.get(k) : null,
      setProperty(k, v) { v = String(v); if (opts.propFails && opts.propFails(k)) throw new Error("Exception: Service error: " + k); if (limit && Buffer.byteLength(v) > limit) throw new Error("Exception: Property value too large: " + k); props.set(k, v); },
      getProperties() { const o = {}; props.forEach((v, k) => { o[k] = v; }); return o; },
      deleteProperty(k) { props.delete(k); }
    }; } },
    CacheService: { getScriptCache() { return cache; } },
    /* one script lock for all. A second run that asks for it while it is held would wait in Apps Script;
       here it is refused at once (as a wait that timed out), so a test sees when the lock is held */
    LockService: { getScriptLock() { return {
      waitLock() { if (lock.held) { lock.refused++; throw new Error("Exception: Lock timeout: another process was holding the lock for too long."); } lock.held = true; lock.taken++; },
      releaseLock() { lock.held = false; }
    }; } },
    MailApp: { getRemainingDailyQuota() { return quota.left; }, sendEmail(m) { if (lock.held) lock.heldInMail++; if (opts.mailFails) throw new Error("mail quota");
      /* with opts.quotaCounts each recipient uses one of the day's emails, as at Google */
      if (opts.quotaCounts) { const n = String(m.to || "").split(",").filter(Boolean).length; if (quota.left < n) throw new Error("Exception: Service invoked too many times for one day: email."); quota.left -= n; }
      const c = JSON.parse(JSON.stringify(Object.assign({}, m, { attachments: undefined }))); if (m.attachments) c.attachments = m.attachments.map(a => ({ name: a.name, type: a.type, size: toBuf(a.bytes).length })); sent.push(c); } },
    ContentService: { MimeType: { JSON: "JSON" }, createTextOutput(s) { return { s, setMimeType() { return this; }, getContent() { return s; } }; } },
    Utilities: {
      Charset: { UTF_8: "UTF_8" }, DigestAlgorithm: { SHA_256: "SHA_256" },
      getUuid() { return crypto.randomUUID(); },
      base64Encode(x) { return toBuf(x).toString("base64"); },
      base64Decode(s) { if (!B64.test(String(s).replace(/\s+/g, ""))) throw new Error("Invalid base64"); return signed(Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64")); },
      base64EncodeWebSafe(x) { return toBuf(x).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"); },
      base64DecodeWebSafe(s) { if (!B64.test(String(s))) throw new Error("Invalid base64"); return signed(Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64")); },
      computeDigest(alg, v) { return signed(crypto.createHash("sha256").update(toBuf(v)).digest()); },
      computeHmacSha256Signature(v, k) { return signed(crypto.createHmac("sha256", toBuf(k)).update(toBuf(v)).digest()); },
      newBlob: blob,
      /* recorded, never waited for; with opts.sleepMoves the clock moves on by that much */
      sleep(ms) { if (lock.held) lock.heldInSleep++; slept.push(ms); if (opts.sleepMoves) clock.now += ms; }
    }
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(opts.src || SRC, ctx,   /* opts.src: the text of another version of the script, for tests of old and new together */
    { filename: "gurukul-email.gs" });
  const run = code => vm.runInContext(code, ctx);
  const exp = run("({doGet,doPost,FEEDBACK_TO,approved_,tokenInfo_,token_,sign_,digest_,otpCode_,line_,text_,EMAIL_RE,RECENT_MAX,OTP_MINUTES,ACCESS_HOURS,ASSESS_HOURS,BURST_LIMIT,MAX_FILE_BYTES})");
  const otpMails = () => sent.filter(m => /OTP|sign-in code/.test(m.subject));   // certificate emails may arrive in between
  const lastRid = {}, key = e => String(e == null ? "" : e).trim().toLowerCase();
  const post = body => {
    if (body && typeof body === "object" && !Array.isArray(body)) {
      body = Object.assign({}, body);
      if (body.action === "otp-send" && !("name" in body)) body.name = "Test Person";
      if (body.action === "otp-verify" && !("rid" in body)) body.rid = lastRid[key(body.email)] || "";
    }
    const r = JSON.parse(exp.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).getContent());
    if (body && body.action === "otp-send" && r && r.ok && r.rid) lastRid[key(body.email)] = r.rid;
    return r;
  };
  return { clock, props, sent, slept, cacheMap, cache, evicted, lock, quota, logs, post, get: () => JSON.parse(exp.doGet().getContent()), exp, run,
    setList(list) { props.set("CERT_EMAILS", list); },
    /* full sign-in: send the OTP, read it from the recorded mail, verify; returns the verify reply */
    login(email) { const r = post({ action: "otp-send", email }); if (!r.ok) return r; const m = otpMails()[otpMails().length - 1]; const code = /\n\n(\d{6})\n/.exec(m.body)[1]; return post({ action: "otp-verify", email, code }); },
    /* a supervisor's own sign-in (purpose "self"): the token opens the Dashboard */
    loginSelf(email) { const r = post({ action: "otp-send", email, purpose: "self" }); if (!r.ok) return r; const m = otpMails()[otpMails().length - 1]; const code = /\n\n(\d{6})\n/.exec(m.body)[1]; return post({ action: "otp-verify", email, code }); },
    /* a supervisor's QA sign-in (purpose "qa"), as the page sends it */
    loginQa(email) { const r = post({ action: "otp-send", email, purpose: "qa", name: "" }); if (!r.ok) return r; const m = otpMails()[otpMails().length - 1]; const code = /\n\n(\d{6})\n/.exec(m.body)[1]; return post({ action: "otp-verify", email, code }); },
    /* a joining OTP (purpose "join"): the reply holds "approval", good for one joining result */
    loginJoin(email, name, paper) { const r = post({ action: "otp-send", email, purpose: "join", name, paper }); if (!r.ok) return r; const m = otpMails()[otpMails().length - 1]; const code = /\n\n(\d{6})\n/.exec(m.body)[1]; return post({ action: "otp-verify", email, code }); },
    /* a one-assessment approval for `trainee`, signed by the script itself as otp-verify does, without the
       mail and the waits: for tests that record many certificates */
    oneToken(email, trainee, hours) { return exp.token_(key(email), clock.now + (hours || 4) * 3600000, "one", crypto.randomBytes(8).toString("hex"), trainee); },
    codeOf(i) { const m = i === undefined ? otpMails()[otpMails().length - 1] : sent[i]; return /\n\n(\d{6})\n/.exec(m.body)[1]; }
  };
}
/* a tiny real PNG / JPG header plus padding, as base64 */
function png(extra) { return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(extra || 32, 1)]).toString("base64"); }
function jpg(extra) { return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(extra || 32, 2)]).toString("base64"); }
module.exports = { load, png, jpg, crypto };
