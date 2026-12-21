// `npm ci` runs this (package.json "postinstall"): one fix to Next itself,
// until Next ships it.
//
// A page that redirects while it is drawn for the cache (permanentRedirect()
// in an ISR route, on a cache MISS) answered with its Location header twice
// (2026-12-21 audit: /kozlukler?page=2, /<sold-out product>): app-render sets
// the header on the response *and* records it in the cache entry's headers,
// and the page handler then appends every recorded header to the same
// response. Chrome tolerates the pair; other clients join them
// ("/kozlukler, /kozlukler") and land on a 404. On a cache HIT the response
// starts empty, so the header came once.
//
// The fix: a recorded header the response already carries with that very
// value is not appended again. Idempotent; it fails the install (and so the
// build) when Next's code no longer reads as expected, rather than shipping
// the bug again unnoticed — check the new version for the duplicate, then
// update or drop this script.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const MARK = "/* nm-patch: no duplicate cached headers */";
const LOOP = "for (let [key, value] of Object.entries(headers)){";
const GUARD =
  `${LOOP} ${MARK} ` +
  "{ const had = res.getHeader(key); if (had !== undefined && String(had) === String(Array.isArray(value) ? value.join(', ') : value)) continue; }";

const require = createRequire(import.meta.url);
let root;
try {
  root = dirname(require.resolve("next/package.json"));
} catch {
  process.exit(0); // next is not installed here (a partial install): nothing to patch
}

const files = ["dist/build/templates/app-page-runtime.js", "dist/esm/build/templates/app-page-runtime.js"];
for (const rel of files) {
  const file = join(root, rel);
  const code = readFileSync(file, "utf8");
  if (code.includes(MARK)) continue;
  const at = code.indexOf("if (cachedData.headers) {");
  const loop = at === -1 ? -1 : code.indexOf(LOOP, at);
  if (loop === -1 || loop - at > 600 || code.indexOf(LOOP, loop + 1) !== -1) {
    console.error(`patch-next: ${rel} no longer has the expected cached-header loop; see scripts/patch-next.mjs`);
    process.exit(1);
  }
  writeFileSync(file, code.slice(0, loop) + GUARD + code.slice(loop + LOOP.length));
  console.log(`patch-next: ${rel} patched (duplicate cached headers)`);
}
