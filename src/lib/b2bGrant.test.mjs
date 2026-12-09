// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseGrant, reviewHref } from "./b2bGrant.ts";

test("?grant= accepts only segments an application can be approved as", () => {
  assert.equal(parseGrant("DEALER"), "DEALER");
  assert.equal(parseGrant(["WHOLESALE", "CAFE"]), "WHOLESALE");
  assert.equal(parseGrant("RETAIL"), null);
  assert.equal(parseGrant("dealer"), null);
  assert.equal(parseGrant(undefined), null);
});

test("İncele lands on the decision block of the customer's page", () => {
  assert.equal(reviewHref("abc", "DEALER"), "/admin/customers/abc?grant=DEALER#basvuru");
});
