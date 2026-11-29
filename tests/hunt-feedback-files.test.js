/* Bug hunt: Feedback uploads and the no-script fallback. Real page in Chromium, the real Apps Script code
   through the harness (mocked Google services), and a copy of the page with SCRIPT_URL empty for the
   mail-app fallback. Pictures are made here from plain colours. Made-up data only. */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib");
const { suite, ROOT } = require("./helpers");
const C = require("./cert-common");
const t = suite("Hunt: feedback uploads and fallback");

function crc32(buf) { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function makePng(w, h) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 200)]); const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const PNG = makePng(60, 40);
const f = (name, type, buf) => ({ name, mimeType: type, buffer: buf || PNG });
const b64 = b => b.toString("base64");

(async () => {
  const a = await C.openCert({ signedIn: false });
  const p = a.page, g = a.g;
  const calls = () => a.calls.filter(c => !c.action);
  const toast = () => p.textContent("#toast");
  const thumbs = () => p.$$eval("#fbThumbs .fbthumb", e => e.length);
  const names = () => p.evaluate(() => FB_FILES.map(x => x.name));
  const mkFile = (name, w, h) => p.evaluate(async ([n, w, h]) => { const c = document.createElement("canvas"); c.width = w || 50; c.height = h || 50; c.getContext("2d").fillRect(0, 0, 9, 9); const b = await new Promise(r => c.toBlob(r, "image/png")); window.__f = window.__f || {}; window.__f[n] = new File([b], n, { type: "image/png" }); return true; }, [name, w, h]);
  await p.click("#fbOpen");

  /* ---- 0 screenshots, then 1 to 3 ---- */
  await p.fill("#fbMsg", "Zero screenshots message"); await p.click("#fbSend"); await p.waitForTimeout(500);
  let last = calls()[calls().length - 1], mail = g.sent[g.sent.length - 1];
  t.check(last && last.attachments.length === 0 && mail && !mail.attachments && !/Screenshots:/.test(mail.body), "0 screenshots: sent without attachments and the mail does not mention screenshots", mail && mail.body);
  t.check(/went by email to .*\.$/.test(await p.textContent("#fbDoneTo")) && !/screenshot/.test(await p.textContent("#fbDoneTo")), "0 screenshots: the done message does not mention screenshots", await p.textContent("#fbDoneTo"));
  await p.click("#fbAgain");

  /* ---- types ---- */
  await p.setInputFiles("#fbFile", [f("a.pdf", "application/pdf", Buffer.from("%PDF-1.4"))]);
  t.check(/Only images/.test(await toast()) && await thumbs() === 0, "type: a PDF is refused with a message");
  await p.setInputFiles("#fbFile", [f("z.png", "image/png", Buffer.alloc(0))]); await p.waitForTimeout(300);
  t.check(/could not be read/.test(await toast()) && await thumbs() === 0, "type: a zero-byte .png is refused with a message");
  await p.setInputFiles("#fbFile", [f("fake.png", "image/png", Buffer.from("this is text"))]); await p.waitForTimeout(300);
  t.check(/could not be read/.test(await toast()) && await thumbs() === 0, "type: a text file renamed .png is refused");
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><script>window.__xss=1</script><rect width="10" height="10"/></svg>');
  await p.setInputFiles("#fbFile", [f("pic.svg", "image/svg+xml", svg)]); await p.waitForTimeout(300);
  t.check(await p.evaluate(() => FB_FILES.length === 1 && FB_FILES[0].type === "image/png" && !window.__xss && FB_FILES[0].data.indexOf("svg") < 0), "type: an SVG is redrawn as a PNG, no script runs, no SVG text goes out");
  await p.evaluate(() => fbClearFiles());
  await p.setInputFiles("#fbFile", [f("a.gif", "image/gif", Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"))]); await p.waitForTimeout(300);
  t.check(await p.evaluate(() => FB_FILES.length === 1 && FB_FILES[0].type === "image/png"), "type: a GIF is accepted and sent as a PNG");
  await p.evaluate(() => fbClearFiles());
  await p.setInputFiles("#fbFile", [f("mixed.txt", "text/plain", Buffer.from("x")), f("ok.png", "image/png")]); await p.waitForTimeout(300);
  t.check(await thumbs() === 1, "type: a text file picked together with a PNG keeps the PNG");
  await p.evaluate(() => fbClearFiles());

  /* ---- file names ---- */
  const nm = {};
  for (const n of ['<img src=x onerror=alert(1)>.png', 'a"b\'c.png', "../../etc/passwd.png", "my shot (1).png", "x.PNG", ".png", "image.png"]) {
    await p.evaluate(() => fbClearFiles()); await p.setInputFiles("#fbFile", [f(n, "image/png")]); await p.waitForTimeout(250);
    nm[n] = (await names())[0];
  }
  t.check(Object.values(nm).every(x => /^[\w .-]+\.png$/.test(x)), "names: HTML, quotes, path parts and odd names all become clean file names", nm);
  t.check(nm["image.png"] === "screenshot-1.png" && nm[".png"] === "screenshot-1.png", "names: the plain default names are replaced by screenshot-N", nm);
  await p.evaluate(() => fbClearFiles());
  await p.setInputFiles("#fbFile", [f("résumé 画面.png", "image/png")]); await p.waitForTimeout(250);
  t.check((await names())[0] === "rsum.png" || (await names())[0] === "r sum.png", "names: non-ASCII letters are dropped from the name (accents are lost, but the name stays safe)", await names());
  await p.evaluate(() => fbClearFiles());

  /* ---- counts, same file twice, remove then add ---- */
  await p.setInputFiles("#fbFile", [f("same.png", "image/png"), f("same.png", "image/png")]); await p.waitForTimeout(400);
  const nn = await names();
  t.check(nn.length === 2, "twice: the same file picked twice is attached twice (no silent merge)", nn);
  await p.evaluate(() => fbClearFiles());
  await p.setInputFiles("#fbFile", [f("image.png", "image/png"), f("image.png", "image/png")]); await p.waitForTimeout(400);
  await p.click('#fbThumbs button[data-i="0"]');
  await p.setInputFiles("#fbFile", [f("image.png", "image/png")]); await p.waitForTimeout(300);
  const rn = await names();
  t.check(rn.length === 2 && rn[0] !== rn[1], "remove then add: after removing screenshot 1 and adding another, the two names differ", rn);
  await p.evaluate(() => fbClearFiles());
  await p.setInputFiles("#fbFile", [f("1.png", "image/png"), f("2.png", "image/png"), f("3.png", "image/png"), f("4.png", "image/png"), f("5.png", "image/png")]); await p.waitForTimeout(600);
  t.check(await thumbs() === 3 && /Up to 3/.test(await toast()), "limit: picking 5 keeps 3 and says up to 3");
  await p.setInputFiles("#fbFile", [f("6.png", "image/png")]); await p.waitForTimeout(300);
  t.check(await thumbs() === 3, "limit: a 4th added later is refused");
  await p.click('#fbThumbs button[data-i="1"]'); t.check(await thumbs() === 2, "limit: removing one frees a slot");
  await p.evaluate(() => fbClearFiles());

  /* two drops or pastes quickly one after the other */
  await mkFile("x1.png"); await mkFile("x2.png"); await mkFile("x3.png");
  await p.evaluate(async () => { const fl = [__f["x1.png"], __f["x2.png"], __f["x3.png"]]; await Promise.all([fbAddFiles(fl), fbAddFiles(fl)]); });
  const over = await p.evaluate(() => FB_FILES.length);
  t.check(over <= 3, "limit: two quick drops cannot push the count past 3", over + " screenshots held, thumbnails " + await thumbs());
  await p.fill("#fbMsg", "Quick double drop"); await p.check("#fbPhi"); await p.click("#fbSend"); await p.waitForTimeout(700);
  mail = g.sent[g.sent.length - 1];
  const said = (/with (\d+) screenshot/.exec(await p.textContent("#fbDoneTo")) || [])[1];
  t.check(mail.attachments && Number(said) === mail.attachments.length, "send: the done message states the number of screenshots that were really attached", "page said " + said + ", mail had " + (mail.attachments || []).length);
  await p.click("#fbAgain");

  /* ---- very large image ---- */
  const big = await p.evaluate(async () => { const c = document.createElement("canvas"); c.width = 6000; c.height = 4000; const x = c.getContext("2d"); const id = x.createImageData(6000, 4000); for (let i = 0; i < id.data.length; i++) id.data[i] = (Math.random() * 256) | 0; for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255; x.putImageData(id, 0, 0); const b = await new Promise(r => c.toBlob(r, "image/png")); const r = await fbShrink(new File([b], "big.png", { type: "image/png" }), 1); return { src: b.size, len: r.data.length, w: r.w, type: r.type, name: r.name }; });
  t.check(big.len <= 2200000 && big.w <= 2000 && big.type === "image/jpeg" && /\.jpg$/.test(big.name), "large: an 80 MB photo of noise is shrunk under the 2.2M-character cap and renamed .jpg", big);

  /* ---- script side with the real script ---- */
  const fb = body => g.post(Object.assign({ type: "Suggestion", where: "Ask", name: "Asha", email: "", page: "x", message: "hello there", website: "" }, body));
  const n0 = g.sent.length;
  let r = fb({ attachments: [{ name: "a.png", type: "image/png", data: b64(PNG) }, { name: "b.png", type: "image/png", data: b64(PNG) }, { name: "c.png", type: "image/png", data: b64(PNG) }, { name: "d.png", type: "image/png", data: b64(PNG) }, { name: "e.png", type: "image/png", data: b64(PNG) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(r.ok && mail.attachments.length === 3, "script: 5 attachments in one request, only 3 are mailed", mail.attachments.length);
  fb({ attachments: [{ name: "x.png", type: "image/png", data: b64(Buffer.from("not a picture at all")) }, { name: "y.png", type: "image/png", data: b64(Buffer.alloc(0)) }, { name: "z.svg", type: "image/svg+xml", data: b64(svg) }, { name: "w.pdf", type: "application/pdf", data: b64(Buffer.from("%PDF-1.4 hello hello")) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(!mail.attachments && !/Screenshots:/.test(mail.body), "script: text, empty, SVG and PDF data pretending to be pictures are all dropped", mail.attachments);
  const hugeBytes = Buffer.concat([PNG, Buffer.alloc(g.exp.MAX_FILE_BYTES + 10)]);
  r = fb({ attachments: [{ name: "huge.png", type: "image/png", data: b64(hugeBytes) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(r.ok && !mail.attachments, "script: a picture over the 4 MB cap is left out and the mail still goes", mail.attachments);
  r = fb({ message: "see the screenshot", attachments: [{ name: "huge.png", type: "image/png", data: b64(hugeBytes) }] });
  // info only, Suggestion 21 in findings-round2.md: the script reply has no attached count.
  t.info(Object.keys(r).some(k => k !== "ok"), "script: when a screenshot is dropped the reply tells the page so it can warn the sender", JSON.stringify(r));
  r = fb({ attachments: [{ name: "j.jpg", type: "image/jpeg", data: "data:image/jpeg;base64," + b64(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)])) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(mail.attachments && mail.attachments[0].type === "image/jpeg" && /\.jpg$/.test(mail.attachments[0].name), "script: a real JPEG keeps image/jpeg and .jpg even when the page said otherwise");
  r = fb({ attachments: [{ name: "evil.exe", type: "application/x-msdownload", data: b64(PNG) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(mail.attachments[0].type === "image/png" && /\.png$/.test(mail.attachments[0].name), "script: the attachment type and extension come from the bytes, not from the name or type the page sent", mail.attachments);
  r = fb({ attachments: [{ name: '<b>"a"</b>\r\nBcc: x@y.z.png', type: "image/png", data: b64(PNG) }] });
  mail = g.sent[g.sent.length - 1];
  t.check(/^[\w .-]+\.png$/.test(mail.attachments[0].name), "script: an attachment name with HTML or line breaks is cleaned", mail.attachments[0].name);
  r = fb({ attachments: "nope" }); t.check(r.ok, "script: attachments that are not a list are ignored");
  r = fb({ attachments: [null, 5, { data: 7 }, { name: "q.png" }] }); t.check(r.ok, "script: odd attachment entries do not crash it");

  /* ---- message lengths ---- */
  for (const n of [3999, 4000, 4001]) {
    fb({ message: "a".repeat(n) }); mail = g.sent[g.sent.length - 1];
    const got = (mail.body.split("\n\n")[1] || "").length;
    t.check(got === Math.min(n, 4000), "message: " + n + " characters arrive as " + Math.min(n, 4000), got);
  }
  r = fb({ message: "   \n\n\t  " }); t.check(r.ok === false && r.error === "empty", "message: only spaces and newlines is refused as empty", JSON.stringify(r));
  r = fb({ message: "ab" }); t.check(r.ok === false, "message: 2 characters is refused");
  fb({ message: "line one\r\nline two\rline three" }); mail = g.sent[g.sent.length - 1];
  t.check(/line one\nline two\nline three/.test(mail.body), "message: line breaks are normalised in the mail");

  /* ---- mail content and privacy ---- */
  fb({ type: "T\nBcc: a@b.c", where: "Ask — <b>x</b>\r\nBcc: q@w.e", name: "Asha\nBcc: z@z.zz", email: "asha@example.com", page: "https://x/?a=1#b" });
  mail = g.sent[g.sent.length - 1];
  t.check(!/[\r\n]/.test(mail.subject) && mail.subject === "Gurukul feedback: T Bcc: a@b.c — Ask — <b>x</b> Bcc: q@w.e", "mail: the subject is one clean line even if type or where has line breaks", mail.subject);
  t.check(mail.replyTo === "asha@example.com" && !mail.htmlBody && !mail.cc && !mail.bcc, "mail: reply-to set, plain text only, no cc or bcc");
  for (const bad of ["not-an-email", "a@b", "a@b.c, d@e.f", "<x@y.zz>", ""]) { fb({ email: bad }); mail = g.sent[g.sent.length - 1]; if (mail.replyTo) t.check(false, "mail: an invalid reply-to is not used: " + bad, mail.replyTo); }
  t.check(true, "mail: invalid or empty reply-to emails (no address, a@b, two addresses, angle brackets) set no reply-to");
  const sent = JSON.stringify(g.sent.slice(n0));
  t.check(!/token|otp|gk_cert/i.test(sent.replace(/Bcc/g, "")), "mail: no OTP, token or certificate data appears in any feedback mail");
  const long = fb({ email: "x".repeat(110) + "@example.com" }); mail = g.sent[g.sent.length - 1];
  t.check(!mail.replyTo || mail.replyTo === "x".repeat(110) + "@example.com", "mail: a too-long reply-to email is never silently changed into a different address", mail.replyTo);

  /* ---- page failure messages ---- */
  const b = await C.openCert({ signedIn: false, over: async body => { if (body.action) return undefined; if (body.message === "SENDFAIL") return { ok: false, error: "send failed" }; if (body.message === "EMPTYERR") return { ok: false, error: "empty" }; return undefined; } });
  const q = b.page; await q.click("#fbOpen");
  await q.fill("#fbMsg", "SENDFAIL"); await q.click("#fbSend"); await q.waitForTimeout(500);
  const err = await q.textContent("#fbErr");
  t.check(/Not sent/.test(err) && await q.isEnabled("#fbSend") && /Send feedback/.test(await q.textContent("#fbSend")), "failure: Not sent is shown and the Send button is usable again");
  t.check(!/could not be reached/.test(err), "failure: when the script answered with an error, the page does not say the service could not be reached", err);
  await a.browser.close(); await b.browser.close();

  /* ---- context line from Ask when the newest question had no match ---- */
  const c = await C.openCert({ signedIn: false }); const w = c.page;
  await w.evaluate(() => { $("#q").value = "what is a deductible"; ask(); });
  await w.evaluate(() => { fbOpen(); }); const w1 = await w.inputValue("#fbCtx"); await w.evaluate(() => fbClose());
  t.check(/^Ask — .*(deductible|Cost sharing)/i.test(w1), "where: after an Ask answer the line names that topic", w1);
  await w.evaluate(() => { $("#q").value = "zzzzqqq nothing"; ask(); });
  await w.evaluate(() => { fbOpen(); }); const w2 = await w.inputValue("#fbCtx"); await w.evaluate(() => fbClose());
  t.check(!/deductible|Cost sharing/i.test(w2), "where: after a question that matched nothing the line does not name an older answer", w2);
  await w.evaluate(() => showPanel("browsePanel")); await w.evaluate(() => { document.querySelector("#browseList details").open = true; });
  await w.click("#browseList button[data-name]"); await w.waitForTimeout(300);
  t.check(/^Ask — /.test(await w.evaluate(() => { fbOpen(); return $("#fbCtx").value; })), "where: a denial opened from All Denials is named after it lands on Ask");
  await w.evaluate(() => fbClose()); await w.evaluate(() => showPanel("basicsPanel"));
  await w.evaluate(() => { const d = document.querySelector("#basicsTree details.les"); d.closest("details").open = true; d.open = true; }); await w.waitForTimeout(300);
  await w.evaluate(() => document.querySelectorAll("#basicsTree details").forEach(x => { x.open = false; })); await w.waitForTimeout(200);
  const w3 = await w.evaluate(() => { fbOpen(); return $("#fbCtx").value; });
  t.check(w3 === "RCM Basics", "where: after every RCM Basics topic is closed the line does not name a topic that is no longer open", w3);
  await w.evaluate(() => fbClose());
  t.check(!c.errors.length, "no page errors", c.errors);
  await c.browser.close();

  /* ---- no script: a copy of the page with SCRIPT_URL empty ---- */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gk-nourl-"));
  for (const n of fs.readdirSync(ROOT)) { if (n === "index.html") continue; try { fs.symlinkSync(path.join(ROOT, n), path.join(dir, n)); } catch (e) {} }
  fs.writeFileSync(path.join(dir, "index.html"), fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/const SCRIPT_URL="[^"]*";/, 'const SCRIPT_URL="";'));
  const { chromium } = require("playwright");
  const br = await chromium.launch(), cx = await br.newContext({ viewport: { width: 1280, height: 900 } });
  await cx.addInitScript(() => { window.__nav = []; });
  const m = await cx.newPage(); const merrs = []; m.on("pageerror", e => merrs.push(e.message));
  await m.goto("file://" + path.join(dir, "index.html")); await m.waitForTimeout(300);
  await m.click("#fbOpen");
  t.check(await m.isVisible("#fbMail") && !(await m.isVisible("#fbSend")) && !(await m.isVisible("#fbShots")) && await m.isVisible("#fbShotsMail"), "no script: Open in email is the main button, screenshots are replaced by a note about attaching them");
  await m.fill("#fbMsg", "Line one\nLine two & <b>bold</b> 50% done"); await m.fill("#fbName", "Asha"); await m.fill("#fbEmail", "asha@example.com");
  const url = await m.evaluate(() => fbMailto());
  const q2 = new URL("http://x/?to=" + url.replace(/^mailto:/, "").replace("?", "&"));
  t.check(/^mailto:shreya\.k@purview-healthcare\.com,sweety\.t@purviewservices\.com\?subject=/.test(url), "no script: the mail link goes to both maintainers");
  t.check(url.indexOf("%0A") > 0 && !/[\n ]/.test(url) && q2.searchParams.get("body").indexOf("Line one\nLine two & <b>bold</b> 50% done") > 0, "no script: new lines, ampersands, angle brackets and percent signs survive the link", url.slice(0, 200));
  t.check(q2.searchParams.get("subject") === "Gurukul feedback: Content correction — Ask", "no script: the subject names the type and where", q2.searchParams.get("subject"));
  t.check(!/gk_|token|otp/i.test(q2.searchParams.get("body")), "no script: nothing private is in the mail link");
  await m.fill("#fbMsg", "x".repeat(4000)); const longUrl = await m.evaluate(() => fbMailto());
  // info only, Suggestion 20 in findings-round2.md: the mail link is never shortened.
  t.info(longUrl.length <= 2000, "no script: a 4000 character message makes a mail link of 2000 characters or less, which mail apps can open (otherwise text is lost, use Copy)", "link is " + longUrl.length + " characters");
  await m.fill("#fbMsg", "Ok message"); await m.fill("#fbEmail", "bad"); await m.click("#fbMail");
  t.check(/Check the email address/.test(await m.textContent("#toast")), "no script: a bad email is refused before the mail app opens");
  await m.fill("#fbEmail", ""); await m.fill("#fbMsg", "   \n  "); await m.click("#fbCopy");
  t.check(/Write a line/.test(await m.textContent("#toast")), "no script: Copy with only spaces and newlines is refused");
  await m.fill("#fbMsg", "Ok message"); await m.click("#fbMail"); await m.waitForTimeout(900);
  t.check(!(await m.isVisible("#fbWrap")) && /Opening your email app/.test(await m.textContent("#toast")), "no script: Open in email closes the form after opening the mail app");
  t.check(!merrs.length, "no script: no page errors", merrs);
  await br.close(); fs.rmSync(dir, { recursive: true, force: true });
  t.done();
})().catch(e => { console.log("  FAIL  hunt crashed  ->  " + e.message); process.exitCode = 1; setTimeout(() => process.exit(1), 200); });
