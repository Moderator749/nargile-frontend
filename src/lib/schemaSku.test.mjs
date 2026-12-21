// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { schemaSku } from "./schemaSku.ts";

test("spaces in a product code become single hyphens", () => {
  assert.equal(schemaSku("STEAM 91-1"), "STEAM-91-1");
  assert.equal(schemaSku("CSM 13"), "CSM-13");
  assert.equal(schemaSku("  Bobby 01-GOLD  BEYAZ "), "Bobby-01-GOLD-BEYAZ");
});

test("a clean code is unchanged and an empty one is left out", () => {
  assert.equal(schemaSku("LH013"), "LH013");
  assert.equal(schemaSku(""), undefined);
  assert.equal(schemaSku(null), undefined);
  assert.equal(schemaSku(undefined), undefined);
});

// 2026-12-21: Search Console "sku geçersiz" (25) and "productGroupID geçersiz" (30).
test("Turkish letters become ASCII, other characters a hyphen, within 50", async () => {
  const { SKU_MAX } = await import("./schemaSku.ts");
  assert.equal(schemaSku("LL281-1-KIRMIZI"), "LL281-1-KIRMIZI");
  assert.equal(schemaSku("SPS 01-MR-MOR"), "SPS-01-MR-MOR");
  assert.equal(schemaSku("NA-12-SİYAH/ŞEFFAF"), "NA-12-SIYAH-SEFFAF");
  assert.equal(schemaSku("KM 10-2 (20 Kg)"), "KM-10-2-20-Kg");
  const long = schemaSku("X".repeat(70));
  assert.equal(long.length, SKU_MAX);
  for (const code of ["RTK 53-1 black-BLACK", "ÇÖĞÜŞİ ıöü", "a//b..c--", "  -x- "]) assert.match(schemaSku(code), /^[A-Za-z0-9][A-Za-z0-9._-]*$/, code);
});

test("the variants of a page never share a sku", async () => {
  const { uniqueSkus } = await import("./schemaSku.ts");
  assert.deepEqual(uniqueSkus(["SPS 01-MR", "SPS-01-MR", null, "LH013"]), ["SPS-01-MR", "SPS-01-MR-2", undefined, "LH013"]);
});

test("a ProductGroup id is its code cleaned, else the product's id", async () => {
  const { schemaGroupId } = await import("./schemaSku.ts");
  assert.equal(schemaGroupId("MLZ 165-2", "uuid"), "MLZ-165-2");
  assert.equal(schemaGroupId("PN 01 V1", "uuid"), "PN-01-V1");
  assert.equal(schemaGroupId("", "3f2a-11"), "3f2a-11");
});
