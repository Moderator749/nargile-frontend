// `npm test` — the duplicate Location fix (scripts/patch-next.mjs) is in the
// Next that builds and serves the site. Without it a page that redirects
// while it is drawn for the cache (ISR MISS: /kozlukler?page=2, a sold-out
// product's old address) answered with two Location headers (2026-12-21).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";

const root = dirname(createRequire(import.meta.url).resolve("next/package.json"));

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
