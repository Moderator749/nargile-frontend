// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { parseUtm } from "./utm.ts";

test("the sultannargile.com tags are read from the address", () => {
  assert.deepEqual(parseUtm("?utm_source=sultannargile.com&utm_medium=referral&utm_campaign=brand_site&utm_content=nav"), {
    source: "sultannargile.com",
    medium: "referral",
    campaign: "brand_site",
  });
});

test("an address without tags gives none, and long values are cut", () => {
  assert.equal(parseUtm("?q=lule"), null);
  assert.equal(parseUtm(""), null);
  assert.equal(parseUtm(`?utm_source=${"x".repeat(300)}`).source.length, 100);
});
