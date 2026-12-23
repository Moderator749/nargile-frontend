// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { earnsPoints, statesPerk, takesHavale } from "./productPerks.ts";

test("the general switches outside a deal, the Fırsat ones during it", () => {
  const p = { has_havale_discount: false, opp_has_havale_discount: true, gives_points: true, opp_gives_points: false };
  assert.equal(takesHavale(p, false), false);
  assert.equal(takesHavale(p, true), true);
  assert.equal(earnsPoints(p, false), true);
  assert.equal(earnsPoints(p, true), false);
});

test("an older API without the switches reads as on", () => {
  assert.equal(takesHavale({}, false), true);
  assert.equal(earnsPoints({}, true), true);
});

test("a product whose points switch is off states neither SultanPuan nor Kumbara", () => {
  const row = ["volume", "sultanpuan", "kumbara"];
  const off = { gives_points: false, opp_gives_points: true };
  assert.deepEqual(row.filter((k) => statesPerk(k, earnsPoints(off, false))), ["volume"]);
  assert.deepEqual(row.filter((k) => statesPerk(k, earnsPoints(off, true))), row);
  assert.deepEqual(row.filter((k) => statesPerk(k, earnsPoints({ gives_points: true }, false))), row);
});
