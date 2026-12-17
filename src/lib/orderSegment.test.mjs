// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { segmentPill } from "./orderSegment.ts";

test("each group has its own pill, a missing one reads as Perakende", () => {
  assert.equal(segmentPill("RETAIL").label, "Perakende");
  assert.equal(segmentPill("CAFE").label, "Kafe");
  assert.equal(segmentPill("WHOLESALE").label, "Toptan");
  assert.equal(segmentPill("DEALER").label, "Bayi");
  assert.equal(segmentPill(null).label, "Perakende");
  assert.equal(segmentPill(undefined).label, "Perakende");
  assert.equal(segmentPill("VIP").label, "Perakende");
  assert.match(segmentPill("CAFE").tone, /amber/);
  assert.match(segmentPill("WHOLESALE").tone, /indigo/);
  assert.match(segmentPill("DEALER").tone, /emerald/);
});
