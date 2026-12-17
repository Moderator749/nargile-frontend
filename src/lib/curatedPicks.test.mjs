// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CURATED_MAX, CURATED_PAGE_SIZE, curatedPages, curatedSlot } from "./curatedPicks.ts";

test("a page is three rows of five, and the bound is two pages", () => {
  assert.equal(CURATED_PAGE_SIZE, 15);
  assert.equal(CURATED_MAX, 30);
});

test("the picks are cut into pages of fifteen, in order", () => {
  const ids = Array.from({ length: 22 }, (_, i) => i);
  const pages = curatedPages(ids);
  assert.equal(pages.length, 2);
  assert.deepEqual(pages[0], ids.slice(0, 15));
  assert.deepEqual(pages[1], ids.slice(15));
  assert.equal(curatedPages(ids.slice(0, 15)).length, 1);
  assert.deepEqual(curatedPages([]), []);
});

test("each pick knows its page and row", () => {
  assert.deepEqual(curatedSlot(0), { page: 1, row: 1 });
  assert.deepEqual(curatedSlot(4), { page: 1, row: 1 });
  assert.deepEqual(curatedSlot(5), { page: 1, row: 2 });
  assert.deepEqual(curatedSlot(14), { page: 1, row: 3 });
  assert.deepEqual(curatedSlot(15), { page: 2, row: 1 });
  assert.deepEqual(curatedSlot(29), { page: 2, row: 3 });
});
