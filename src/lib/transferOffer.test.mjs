// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { TRANSFER_AFTER_FAILURE_HOURS, transferOffer } from "./transferOffer.ts";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const failed = (over = {}) => ({
  status: "PAYMENT_FAILED",
  payment_method: "CREDIT_CARD",
  segment_code: "RETAIL",
  is_quote: false,
  created_at: "2026-12-01T11:00:00Z",
  total_amount: "28.00",
  shipping_cost: "0.00",
  discount_amount: "0.00",
  ...over,
});

test("Umut's 28,00 TL failed card order: 26,60 TL by havale at 5%", () => {
  assert.deepEqual(transferOffer(failed(), 0.05, NOW), { percent: 5, before: 28, after: 26.6, discount: 1.4 });
});

test("rounded half up in kuruş, as the server: 1.551,52 → 1.473,94; 7% from 30.000 TL", () => {
  assert.deepEqual(transferOffer(failed({ total_amount: "1551.52" }), 0.05, NOW), { percent: 5, before: 1551.52, after: 1473.94, discount: 77.58 });
  const big = transferOffer(failed({ total_amount: "30000.00" }), 0.07, NOW);
  assert.deepEqual(big, { percent: 7, before: 30000, after: 27900, discount: 2100 });
  // What it was to pay: its points or volume discount already off.
  assert.equal(transferOffer(failed({ total_amount: "1000.00", discount_amount: "100.00" }), 0.05, NOW).after, 855);
  // No rung reached: the server's 5%.
  assert.equal(transferOffer(failed(), 0, NOW).percent, 5);
});

test("offered only on a retail or guest order's failed card payment, within the window", () => {
  assert.ok(transferOffer(failed({ segment_code: null }), 0.05, NOW));
  assert.equal(transferOffer(failed({ segment_code: "DEALER" }), 0.05, NOW), null);
  assert.equal(transferOffer(failed({ is_quote: true }), 0.05, NOW), null);
  assert.equal(transferOffer(failed({ status: "AWAITING_TRANSFER", payment_method: "BANK_TRANSFER" }), 0.05, NOW), null);
  assert.equal(transferOffer(failed({ status: "APPROVED" }), 0.05, NOW), null);
  const old = new Date(NOW - (TRANSFER_AFTER_FAILURE_HOURS * 3600 + 60) * 1000).toISOString();
  assert.equal(transferOffer(failed({ created_at: old }), 0.05, NOW), null);
});
