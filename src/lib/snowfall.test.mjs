// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CRYSTAL_LAYER,
  flakeCount,
  gust,
  GUST_RADIUS,
  LAYERS,
  layerOf,
  makeFlake,
  powderBurst,
  snowHiddenOn,
  stepFlake,
  stepPowder,
  SNOW_ALPHA,
} from "./snowfall.ts";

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
  assert.ok(layers.filter((l) => l.shape === "bokeh").every((l) => l === LAYERS[2]));
  assert.equal(makeFlake(n + 1, n, 100, 100, "light", true).shape, CRYSTAL_LAYER.shape);
});

test("light-theme flakes stay within their (stronger) opacity range", () => {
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

test("the pointer's wind pushes nearby flakes away, and only while it moves", () => {
  const [dx] = gust(30, 0, 1, 0.016);
  assert.ok(dx > 0);
  assert.deepEqual(gust(30, 0, 0, 0.016), [0, 0]);
  assert.deepEqual(gust(GUST_RADIUS + 1, 0, 2, 0.016), [0, 0]);
});

test("a sweep throws 6–10 grains of powder that fall and fade", () => {
  for (let k = 0; k < 50; k++) {
    const burst = powderBurst(100, 100, 1);
    assert.ok(burst.length >= 6 && burst.length <= 10);
  }
  const [p] = powderBurst(100, 100, 0, () => 0.5);
  let alive = true;
  for (let t = 0; t < 200 && alive; t++) alive = stepPowder(p, 0.016, 0);
  assert.equal(alive, false);
  assert.ok(p.y > 100);
});
