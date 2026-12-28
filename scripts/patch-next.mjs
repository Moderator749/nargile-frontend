// `npm ci` runs this (package.json "postinstall"): two fixes to Next itself,
// until Next ships them. Both are idempotent, and both fail the install (and so
// the build) when Next's code no longer reads as expected, rather than shipping
// the bug again unnoticed: check the new version for it, then update or drop
// the fix.
//
// 1. A page that redirects while it is drawn for the cache (permanentRedirect()
// in an ISR route, on a cache MISS) answered with its Location header twice
// (2026-12-21 audit: /kozlukler?page=2, /<sold-out product>): app-render sets
// the header on the response *and* records it in the cache entry's headers,
// and the page handler then appends every recorded header to the same
// response. Chrome tolerates the pair; other clients join them
// ("/kozlukler, /kozlukler") and land on a 404. On a cache HIT the response
// starts empty, so the header came once.
//
// The fix: a recorded header the response already carries with that very
// value is not appended again.
//
// 2. After every start no photo left the server for minutes (2026-12-28: 4 min
// 53 s, with 50.479 photos in the disk cache). To know which photos to delete
// first should the disk fill up, the image optimizer reads the whole cache, one
// file after another, and every /_next/image request waited for the end of it:
// a cached photo (looking one up marks it as just used) and a new one (it is
// counted before it is written).
//
// The fix: while that inventory is still being read, nobody waits for it. A
// cached photo is sent at once, without the mark; a new one is written, sent,
// and counted when the inventory is there. From then on it is Next's own code.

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

// 2. The image optimizer's inventory (dist/server only: what `next start` and the standalone server run).
const IMAGES = "dist/server/image-optimizer.js";
const IMAGES_MARK = "/* nm-patch: no waiting for the cache inventory */";
const WAIT = "const lru = await this.cacheDiskLRU;";
// Ready: the inventory, as before (it is first in the race). Not ready: null, which Next's code already allows for.
const NO_WAIT = `const lru = await Promise.race([this.cacheDiskLRU, null]); ${IMAGES_MARK}`;
const WRITE = "await writeToCacheDir(this.cacheDir, cacheKey, value.extension, revalidate, expireAt, value.buffer, value.etag, value.upstreamEtag);";
const COUNT_LATER = " if (!lru) this.cacheDiskLRU.then((late)=>late.set(cacheKey, value.buffer.byteLength)).catch(()=>{});";

const images = join(root, IMAGES);
const optimizer = readFileSync(images, "utf8");
if (!optimizer.includes(IMAGES_MARK)) {
  // One wait in get(), one in set(), one write.
  if (optimizer.split(WAIT).length !== 3 || optimizer.split(WRITE).length !== 2) {
    console.error(`patch-next: ${IMAGES} no longer waits for the disk cache as expected; see scripts/patch-next.mjs`);
    process.exit(1);
  }
  writeFileSync(images, optimizer.replaceAll(WAIT, NO_WAIT).replace(WRITE, WRITE + COUNT_LATER));
  console.log(`patch-next: ${IMAGES} patched (no waiting for the cache inventory)`);
}
