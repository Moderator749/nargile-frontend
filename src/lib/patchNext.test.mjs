// `npm test` — the two fixes of scripts/patch-next.mjs are in the Next that
// builds and serves the site.
//
// Without the first a page that redirects while it is drawn for the cache (ISR
// MISS: /kozlukler?page=2, a sold-out product's old address) answered with two
// Location headers (2026-12-21). Without the second no photo left the server
// for about five minutes after every start (2026-12-28).
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

const require = createRequire(import.meta.url);
const root = dirname(require.resolve("next/package.json"));

test("both builds of Next's page handler skip a cached header the response already has", () => {
  for (const rel of ["dist/build/templates/app-page-runtime.js", "dist/esm/build/templates/app-page-runtime.js"]) {
    const code = readFileSync(join(root, rel), "utf8");
    const at = code.indexOf("if (cachedData.headers) {");
    assert.ok(at > 0, rel);
    const block = code.slice(at, at + 900);
    assert.match(block, /nm-patch: no duplicate cached headers \*\/ \{ const had = res\.getHeader\(key\);[^}]*continue; \}/, rel);
    assert.ok(block.indexOf("nm-patch") < block.indexOf("res.appendHeader"), `${rel}: the guard comes before the append`);
  }
});

test("the guard's rule: the same value is not appended twice, a different one is", () => {
  // The guard as patched in, on a stand-in response.
  const headers = new Map([["location", "/kozlukler"]]);
  const res = { getHeader: (k) => headers.get(k), appendHeader: (k, v) => headers.set(k, headers.has(k) ? [headers.get(k), v].flat() : v) };
  const apply = (cached) => {
    for (let [key, value] of Object.entries(cached)) {
      { const had = res.getHeader(key); if (had !== undefined && String(had) === String(Array.isArray(value) ? value.join(", ") : value)) continue; }
      res.appendHeader(key, value);
    }
  };
  apply({ location: "/kozlukler", "x-next-cache-tags": "a" });
  assert.equal(headers.get("location"), "/kozlukler");
  apply({ link: "</a>; rel=preload" });
  apply({ link: "</b>; rel=preload" });
  assert.deepEqual(headers.get("link"), ["</a>; rel=preload", "</b>; rel=preload"]);
});

// ── Photos while the image optimizer still reads its disk cache ──────────────

const { ImageOptimizerCache } = require("next/dist/server/image-optimizer.js");
const { resetDiskLRU } = require("next/dist/server/lib/disk-lru-cache.external.js");

const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** Next's own image cache on an empty folder, limited to `max` bytes. */
function imageCache(max = 1_000_000, distDir = mkdtempSync(join(tmpdir(), "nm-images-"))) {
  dirs.push(distDir);
  resetDiskLRU(); // as after a restart: the inventory is read again
  const nextConfig = { images: { maximumDiskCacheSize: max, minimumCacheTTL: 60 }, experimental: { isrFlushToDisk: true } };
  return { cache: new ImageOptimizerCache({ distDir, nextConfig }), distDir, stored: () => readdirSync(join(distDir, "cache", "images")).sort() };
}
const photo = (size) => ({ kind: "IMAGE", etag: "e", upstreamEtag: "u", extension: "avif", buffer: Buffer.alloc(size, 1) });
const month = { cacheControl: { revalidate: 2678400 } };
/** The answer, or "waited" when it takes longer than a request should. */
const soon = (promise) => Promise.race([promise, new Promise((r) => setTimeout(r, 1000, "waited"))]);

test("a cached photo and a new one are answered before the inventory is read", async () => {
  const { cache, stored } = imageCache();
  await cache.set("cached", photo(300), month);

  // An inventory that is not finished until the test says so.
  let finish;
  cache.cacheDiskLRU = new Promise((r) => (finish = r));
  const hit = await soon(cache.get("cached"));
  assert.notEqual(hit, "waited", "a cached photo waited");
  assert.equal(hit.value.buffer.byteLength, 300);
  assert.equal(hit.isStale, false);
  assert.notEqual(await soon(cache.set("new", photo(500), month)), "waited", "a new photo waited");
  assert.deepEqual(stored(), ["cached", "new"], "the new photo is on the disk");

  // The inventory is there: the photo written meanwhile is counted, and lookups count as use again.
  const seen = [];
  finish({ get: (key) => seen.push(["used", key]), set: (key, size) => seen.push(["counted", key, size]) });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(seen, [["counted", "new", 500]]);
  await cache.get("cached");
  assert.deepEqual(seen.at(-1), ["used", "cached"]);
});

test("the disk limit still holds: the photo unused for longest goes first, after a restart too", async () => {
  const first = imageCache(1000);
  for (const [i, key] of ["a", "b", "c"].entries()) await first.cache.set(key, photo(300), { cacheControl: { revalidate: 2678400 + i } });
  await first.cache.get("a"); // used again: "b" is the oldest now
  await first.cache.set("d", photo(300), month);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(first.stored(), ["a", "c", "d"]);

  const again = imageCache(1000, first.distDir);
  await again.cache.cacheDiskLRU;
  await again.cache.set("e", photo(300), month);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(again.stored().length, 3, "still under the limit");
  assert.ok(again.stored().includes("e"));
});
