// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeTrMobile, parseStockAlertContact, stockAlertOutcome, stockAlertPayload } from "./stockAlert.ts";
import { hasSoldOutColour } from "./stockAlternatives.ts";

test("a Turkish mobile in any common spelling becomes 905XXXXXXXXX, as the server's", () => {
  for (const raw of ["0532 123 45 67", "+90 (532) 123-45-67", "5321234567", "905321234567"]) {
    assert.equal(normalizeTrMobile(raw), "905321234567");
  }
  for (const raw of ["0212 123 45 67", "12345", "+44 7700 900123", ""]) assert.equal(normalizeTrMobile(raw), null);
});

test("the one field takes an e-mail or a mobile, nothing else", () => {
  assert.deepEqual(parseStockAlertContact("  Ali@Example.COM "), { kind: "email", value: "ali@example.com" });
  assert.deepEqual(parseStockAlertContact("0532 123 45 67"), { kind: "sms", value: "905321234567" });
  for (const raw of ["", "   ", "ali@", "ali@example", "a b@c.de", "0212 123 45 67"]) {
    assert.equal(parseStockAlertContact(raw), null, raw);
  }
});

test("the payload always carries consent and a known locale", () => {
  assert.deepEqual(stockAlertPayload("v1", " a@b.co ", "en"), { variant_id: "v1", contact: "a@b.co", consent: true, locale: "en" });
  assert.equal(stockAlertPayload("v1", "x", "de").locale, "tr");
  assert.equal(stockAlertPayload("v1", "x", "ar").locale, "ar");
});

test("the answer decides what the form says", () => {
  assert.equal(stockAlertOutcome(200, true), "done");
  assert.equal(stockAlertOutcome(200, false), "already");
  assert.equal(stockAlertOutcome(422), "invalid");
  assert.equal(stockAlertOutcome(429), "error");
  assert.equal(stockAlertOutcome(500), "error");
});

test("a product needs alternatives on its page only when some colour is sold out", () => {
  assert.equal(hasSoldOutColour({ variants: [{ in_stock: true }, { in_stock: false }] }), true);
  assert.equal(hasSoldOutColour({ variants: [{ in_stock: true }, {}] }), false);
});

test("a signed-in visitor's mobile, else e-mail, fills the field", async () => {
  const { prefillStockAlertContact } = await import("./stockAlert.ts");
  assert.equal(prefillStockAlertContact(null), "");
  assert.equal(prefillStockAlertContact({ email: "a@b.com", phone: "+90 532 123 45 67" }), "05321234567");
  assert.equal(prefillStockAlertContact({ email: "a@b.com", phone: "0212 555 00 00" }), "a@b.com");
  assert.equal(prefillStockAlertContact({ email: "not-an-email", phone: null }), "");
});
