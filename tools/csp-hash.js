/* Refreshes the script hashes in the page policy (Content-Security-Policy) of index.html.
   Run it after ANY change to an inline script in index.html:   node tools/csp-hash.js
   Only look, change nothing:                                   node tools/csp-hash.js --check
   With a wrong hash the browser refuses the script and the page stays blank, so tests/csp.test.js checks them. */
"use strict";
const crypto = require("crypto"), fs = require("fs"), path = require("path");

/* the browser changes CRLF to LF before it hashes, so the same is done here */
function hashes(html) {
  return [...html.replace(/\r\n?/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m => "'sha256-" + crypto.createHash("sha256").update(m[1], "utf8").digest("base64") + "'");
}
function refresh(html) {
  const rule = "script-src 'self' " + hashes(html).join(" ");
  if (!/script-src [^;"]*/.test(html)) throw new Error("no script-src in the page");
  return html.replace(/script-src [^;"]*/, () => rule);
}
module.exports = { hashes, refresh };

if (require.main === module) {
  const file = path.join(__dirname, "..", "index.html"), was = fs.readFileSync(file, "utf8"), now = refresh(was);
  if (was === now) console.log("The script hashes are right.");
  else if (process.argv.includes("--check")) { console.log("The script hashes are WRONG. Run: node tools/csp-hash.js"); process.exitCode = 1; }
  else { fs.writeFileSync(file, now); console.log("The script hashes were refreshed."); }
}
