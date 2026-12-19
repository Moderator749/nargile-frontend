// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildDrift,
  DRIFT_SPECS,
  heightAt,
  icicleAt,
  isDriftKind,
  regrow,
  REGROW_AFTER_MS,
  REGROW_SECONDS,
  sweep,
} from "./snowDrift.ts";

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test("only the four surfaces carry snow", () => {
  for (const k of ["banner", "hero", "promo", "card"]) assert.equal(isDriftKind(k), true);
  assert.equal(isDriftKind("footer"), false);
  assert.equal(isDriftKind(null), false);
});

test("a card's cap stays thin, clear of its badges, and has no icicles", () => {
  const d = buildDrift("card", 240, 16, random);
  assert.equal(d.icicles.length, 0);
  assert.ok(Math.max(...d.base) <= DRIFT_SPECS.card.depth[1]);
  assert.ok(d.reach < 8);
});

test("the bank tapers into rounded corners and icicles hang near them", () => {
  const d = buildDrift("hero", 1100, 32, random);
  assert.ok(d.base[0] < 0.01 && d.base[d.base.length - 1] < 0.01);
  assert.ok(heightAt(d, 550) > 4);
  assert.ok(d.icicles.length >= 4 && d.icicles.length <= 6);
  for (const c of d.icicles) assert.ok(c.x < 1100 * 0.2 || c.x > 1100 * 0.8, `icicle at ${c.x}`);
});

test("the banner's icicles are spread along it", () => {
  const d = buildDrift("banner", 1440, 0, random);
  assert.ok(d.icicles.length >= 6);
  assert.ok(d.icicles.every((c) => c.length <= DRIFT_SPECS.banner.icicleLength[1]));
});

test("a sweep takes snow where the pointer passes, not elsewhere", () => {
  const d = buildDrift("hero", 1000, 32, random);
  const before = heightAt(d, 500);
  const far = heightAt(d, 200);
  const moved = sweep(d, 500, 1, 1000);
  assert.ok(moved > 0);
  assert.ok(heightAt(d, 500) < before * 0.5);
  assert.equal(heightAt(d, 200), far);
  assert.equal(d.touchedAt, 1000);
});

test("swept snow waits ~22s, then settles back whole", () => {
  const d = buildDrift("promo", 400, 32, random);
  for (let k = 0; k < 5; k++) sweep(d, 200, 1, 1000);
  d.icicles[0].growth = 0;
  const low = heightAt(d, 200);
  assert.equal(regrow(d, 0.5, 1000 + REGROW_AFTER_MS - 1), false);
  assert.equal(heightAt(d, 200), low);
  let now = 1000 + REGROW_AFTER_MS;
  let steps = 0;
  while (regrow(d, 0.1, now) && steps < 10_000) {
    now += 100;
    steps++;
  }
  assert.ok(steps * 0.1 <= REGROW_SECONDS + 1, `took ${steps * 0.1}s`);
  for (let i = 0; i < d.base.length; i++) assert.equal(d.height[i], d.base[i]);
  assert.equal(d.icicles[0].growth, 1);
  assert.equal(d.touchedAt, 0);
});

test("the pointer finds a full-grown icicle under it, not a broken one", () => {
  const d = buildDrift("hero", 1000, 32, random);
  const c = d.icicles[0];
  const hang = () => 10;
  assert.equal(icicleAt(d, c.x, 10 + c.length / 2, hang), c);
  assert.equal(icicleAt(d, c.x + 40, 10 + c.length / 2, hang), null);
  c.growth = 0.5;
  assert.equal(icicleAt(d, c.x, 10 + c.length / 2, hang), null);
});
