import assert from "node:assert/strict";
import { test } from "node:test";

import { brandTitleName } from "./productSeo.ts";

// A5 (2026-12-07): Metsan's <title> in Title Case; every other brand as stored.
test("Metsan's title name is Title Case, others untouched", () => {
  assert.equal(brandTitleName({ slug: "metsan-nargile", name: "METSAN NARGILE" }), "Metsan Nargile");
  assert.equal(brandTitleName({ slug: "metsan-nargile", name: "METSAN NARGİLE" }), "Metsan Nargile");
  assert.equal(brandTitleName({ slug: "oduman", name: "ODUMAN" }), "ODUMAN");
});
