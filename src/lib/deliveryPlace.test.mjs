// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { deliveryPlace } from "./deliveryPlace.ts";

const blank = { city: "", district: "", line: "" };
const registered = { city: "İstanbul", district: "Kadıköy", line: "Atatürk Caddesi No: 12" };
const delivery = { city: "Ankara", district: "Çankaya", line: "Tunalı Hilmi Cad. No: 1" };
const lastOrder = { city: "İzmir", district: "Bornova", line: "Eski Sipariş Sokak No: 5" };
const base = { typed: null, picked: null, last: lastOrder, blank, savedCount: 1, formShown: false };

test("a returning customer's order goes to the picked registered address, not the last order's", () => {
  assert.deepEqual(deliveryPlace({ ...base, picked: registered }), registered);
});

test("and to the picked delivery address when that is the one on screen", () => {
  assert.deepEqual(deliveryPlace({ ...base, picked: delivery, savedCount: 2 }), delivery);
});

test("nothing is assumed while the saved addresses load", () => {
  assert.deepEqual(deliveryPlace({ ...base, savedCount: null }), blank);
});

test("the last order's address still fills a form that would open empty", () => {
  assert.deepEqual(deliveryPlace({ ...base, savedCount: 0 }), lastOrder);
  assert.deepEqual(deliveryPlace({ ...base, picked: { ...registered, line: "" }, formShown: true }), lastOrder);
  assert.deepEqual(deliveryPlace({ ...base, last: null, savedCount: 0 }), blank);
});

test("what the buyer types wins over everything", () => {
  assert.deepEqual(deliveryPlace({ ...base, typed: delivery, picked: registered }), delivery);
  assert.deepEqual(deliveryPlace({ ...base, typed: blank, picked: registered }), blank);
});
