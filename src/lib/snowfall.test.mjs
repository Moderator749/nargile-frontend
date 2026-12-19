// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { flakeCount, LAYERS, layerOf, makeFlake, snowHiddenOn, stepFlake, SNOW_ALPHA } from "./snowfall.ts";

test("no snow over the basket or any payment step", () => {
  for (const path of ["/cart", "/sepet", "/checkout", "/odeme", "/order/payment-info", "/account/cari-payment"])
    assert.equal(snowHiddenOn(path), true, path);
  for (const path of ["/", "/catalog", "/urun-x", "/account", "/cartier", "/orders"]) assert.equal(snowHiddenOn(path), false, path);
});

test("a dusting: ~40 flakes on a desktop, ~22 on a phone", () => {
  assert.equal(flakeCount(1440), 40);
  assert.equal(flakeCount(390), 22);
});

test("the layers split the flakes back to front, the front ones soft", () => {
  const n = 40;
  const layers = Array.from({ length: n }, (_, i) => layerOf(i, n));
  assert.equal(layers.filter((l) => l === LAYERS[0]).length, 20);
  assert.equal(layers.filter((l) => l === LAYERS[2]).length, 6);
  assert.ok(layers.filter((l) => l.bokeh).every((l) => l === LAYERS[2]));
});

test("light-theme flakes stay within 0.40–0.75 opacity", () => {
  for (let i = 0; i < 200; i++) {
    const f = makeFlake(i % 40, 40, 1440, 900, "light", true);
    assert.ok(f.alpha >= SNOW_ALPHA.light[0] && f.alpha <= SNOW_ALPHA.light[1]);
    assert.ok(f.y >= 0 && f.y <= 900 && f.x >= 0 && f.x <= 1440);
  }
});

test("a flake falls, and reports when it has left the bottom", () => {
  const f = makeFlake(0, 40, 1440, 900, "dark", false, () => 0.5);
  assert.ok(f.y < 0);
  const y = f.y;
  assert.equal(stepFlake(f, 0.016, 0, 1440, 900), true);
  assert.ok(f.y > y);
  f.y = 950;
  assert.equal(stepFlake(f, 0.016, 0, 1440, 900), false);
});
