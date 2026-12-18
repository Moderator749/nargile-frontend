// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { canUseCari, cariAmountProblem, returnOutcome } from "./cariAccess.ts";

test("only signed-in Toptan and Bayi accounts see Cari Ödeme", () => {
  assert.equal(canUseCari({ segment_code: "WHOLESALE" }), true);
  assert.equal(canUseCari({ segment_code: "DEALER", is_guest: false }), true);
  for (const segment_code of ["RETAIL", "CAFE", null, undefined]) {
    assert.equal(canUseCari({ segment_code }), false, String(segment_code));
  }
  assert.equal(canUseCari({ segment_code: "WHOLESALE", is_guest: true }), false);
  assert.equal(canUseCari(null), false);
});

test("amounts between 100,00 and 500.000,00 TL pass", () => {
  for (const ok of ["100.00", "100", "1250.50", "500000.00", "499999.99"]) assert.equal(cariAmountProblem(ok), null, ok);
  assert.equal(cariAmountProblem("99.99"), "min");
  assert.equal(cariAmountProblem("0.00"), "invalid");
  assert.equal(cariAmountProblem("500000.01"), "max");
  for (const bad of [null, "", "-100", "abc", "1.234", "1e5"]) assert.equal(cariAmountProblem(bad), "invalid", String(bad));
});

test("the return query is read only when it is well formed", () => {
  const q = (s) => new URLSearchParams(s);
  assert.deepEqual(returnOutcome(q("payment=ok&ref=CARI-20261218143012-7F3A2C")), { outcome: "ok", ref: "CARI-20261218143012-7F3A2C" });
  assert.deepEqual(returnOutcome(q("payment=failed&ref=CARI-20261218143012-7F3A2C"))?.outcome, "failed");
  assert.equal(returnOutcome(q("payment=maybe&ref=CARI-20261218143012-7F3A2C")), null);
  assert.equal(returnOutcome(q("payment=ok&ref=<script>")), null);
  assert.equal(returnOutcome(q("")), null);
});
