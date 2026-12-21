// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ACCOUNT_SECTIONS,
  availableSections,
  initialsOf,
  isActiveOrder,
  orderCounts,
  parseAccountTab,
  sectionHref,
} from "./accountSections.ts";

test("a Perakende account has every section, in the menu's order", () => {
  assert.deepEqual(availableSections({ wallet: true, business: true }), [...ACCOUNT_SECTIONS]);
});

test("a Kafe / Toptan account has neither the wallet nor the business application", () => {
  assert.deepEqual(availableSections({ wallet: false, business: false }), ["profile", "addresses", "password", "communication"]);
});

test("?tab= opens a section the account has, else the hub", () => {
  const all = availableSections({ wallet: true, business: true });
  const b2b = availableSections({ wallet: false, business: false });
  assert.equal(parseAccountTab("addresses", all), "addresses");
  assert.equal(parseAccountTab(" Wallet ", all), "wallet");
  assert.equal(parseAccountTab("wallet", b2b), null);
  assert.equal(parseAccountTab("business", b2b), null);
  assert.equal(parseAccountTab("orders", all), null);
  assert.equal(parseAccountTab("", all), null);
  assert.equal(parseAccountTab(null, all), null);
  assert.equal(parseAccountTab(undefined, all), null);
});

test("each section has its own address; the hub has none", () => {
  assert.equal(sectionHref("password"), "/account?tab=password");
  assert.equal(sectionHref(null), "/account");
  for (const s of ACCOUNT_SECTIONS) assert.equal(parseAccountTab(new URL(sectionHref(s), "https://x").searchParams.get("tab"), ACCOUNT_SECTIONS), s);
});

test("active orders are the ones still on their way", () => {
  for (const s of ["PENDING_APPROVAL", "AWAITING_TRANSFER", "AWAITING_PAYMENT", "APPROVED", "SHIPPED"]) assert.equal(isActiveOrder(s), true, s);
  for (const s of ["DELIVERED", "RETURNED", "CANCELLED", "PAYMENT_FAILED"]) assert.equal(isActiveOrder(s), false, s);
  assert.deepEqual(
    orderCounts([{ status: "SHIPPED" }, { status: "DELIVERED" }, { status: "AWAITING_TRANSFER" }, { status: "CANCELLED" }]),
    { active: 2, total: 4 },
  );
  assert.deepEqual(orderCounts([]), { active: 0, total: 0 });
});

test("initials: first and last name, Turkish capitals, else the e-mail", () => {
  assert.equal(initialsOf("Ayşe Nur Kaya", "a@x.com"), "AK");
  assert.equal(initialsOf("ismail", "a@x.com"), "İ");
  assert.equal(initialsOf("  ", "zeynep@x.com"), "Z");
  assert.equal(initialsOf(null, "ömer@x.com"), "Ö");
});
