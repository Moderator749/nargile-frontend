// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { cariIsNewForMe, failedIsNewForMe } from "./adminSeen.ts";

test("a failed payment is new by the signed-in admin's own mark, not the shared stamp", () => {
  // Another admin looked (shared stamp set), this one has not.
  assert.equal(failedIsNewForMe({ status: "PAYMENT_FAILED", failed_seen_by_me: false, payment_failed_seen_at: "2026-12-21T08:00:00Z" }), true);
  assert.equal(failedIsNewForMe({ status: "PAYMENT_FAILED", failed_seen_by_me: true, payment_failed_seen_at: null }), false);
  // An older server without the per-admin answer: the shared stamp decides.
  assert.equal(failedIsNewForMe({ status: "PAYMENT_FAILED", payment_failed_seen_at: null }), true);
  assert.equal(failedIsNewForMe({ status: "PAYMENT_FAILED", failed_seen_by_me: null, payment_failed_seen_at: "2026-12-21T08:00:00Z" }), false);
  // Never on another status.
  assert.equal(failedIsNewForMe({ status: "APPROVED", failed_seen_by_me: false, payment_failed_seen_at: null }), false);
});

test("a cari payment is new only when paid and not seen by this admin", () => {
  assert.equal(cariIsNewForMe({ status: "paid", seen_by_me: false, admin_seen_at: "2026-12-21T08:00:00Z" }), true);
  assert.equal(cariIsNewForMe({ status: "paid", seen_by_me: true, admin_seen_at: null }), false);
  assert.equal(cariIsNewForMe({ status: "paid", admin_seen_at: null }), true);
  assert.equal(cariIsNewForMe({ status: "failed", seen_by_me: false }), false);
  assert.equal(cariIsNewForMe({ status: "pending", seen_by_me: false }), false);
});
