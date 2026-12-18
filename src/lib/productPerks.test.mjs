// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { earnsPoints, takesHavale } from "./productPerks.ts";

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
