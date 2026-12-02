// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CART_ADDON_LIMIT, addonChoice, addonKey, addonsFor } from "./cartAddons.ts";

const price = (amount, currency = "TRY") => ({ currency, price_incl_tax: amount, price_excl_tax: amount, vat_rate: "20.00" });
let n = 0;
const offer = (amount, { inStock = true, colours = 1, sale = null, currency = "TRY" } = {}) => {
  n += 1;
  return {
    id: `p${n}`,
    variants: Array.from({ length: colours }, (_, i) => ({
      id: `v${n}-${i}`,
      in_stock: inStock,
      price: amount === null ? null : price(amount, currency),
      flash_sale: sale ? { price: price(sale), ends_at: null } : null,
    })),
  };
};

test("one click adds the one colour, at its deal price when it has one", () => {
  const plain = offer("20.00");
  assert.deepEqual(addonChoice(plain), { variant: plain.variants[0], price: plain.variants[0].price, saleLive: false });
  const deal = offer("250.00", { sale: "150.00" });
  const choice = addonChoice(deal);
  assert.equal(choice.price.price_incl_tax, "150.00");
  assert.equal(choice.saleLive, true);
});

test("not one click under 200 TL: no offer", () => {
  assert.equal(addonChoice(offer("200.00")), null);
  assert.equal(addonChoice(offer("20.00", { inStock: false })), null);
  assert.equal(addonChoice(offer("20.00", { colours: 2 })), null);
  assert.equal(addonChoice(offer(null)), null);
  assert.equal(addonChoice(offer("5.00", { currency: "USD" })), null);
});

test("the strip leaves out what the cart holds and keeps the server's order", () => {
  const [a, b, c] = [offer("20.00"), offer("17.00"), offer("8.00")];
  assert.deepEqual(addonsFor([a, b, c], []), [a, b, c]);
  // b is added from the strip: it goes at once, before the server answers again.
  assert.deepEqual(addonsFor([a, b, c], [b.variants[0].id]), [a, c]);
  // Junk the server should never send is dropped too.
  assert.deepEqual(addonsFor([offer("999.00"), a], ["x"]), [a]);
});

test("at most the limit", () => {
  const many = Array.from({ length: 10 }, () => offer("10.00"));
  assert.equal(addonsFor(many, []).length, CART_ADDON_LIMIT);
  assert.equal(addonsFor(many, [], 4).length, 4);
});

test("the cart's key does not change with the order of its lines", () => {
  assert.equal(addonKey(["b", "a"]), addonKey(["a", "b"]));
  assert.notEqual(addonKey(["a"]), addonKey(["a", "b"]));
});
