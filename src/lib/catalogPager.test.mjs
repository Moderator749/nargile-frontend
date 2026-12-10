// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { lastPage, pageHref, pagerItems, parsePage } from "./catalogPager.ts";

test("only a plain number from 2 up is a page of its own", () => {
  assert.equal(parsePage("2"), 2);
  assert.equal(parsePage("12"), 12);
  for (const v of [null, undefined, "", "1", "0", "02", "2.0", "-2", "abc", "1000", "2 "]) assert.equal(parsePage(v), null, String(v));
});

test("pages a listing fills", () => {
  assert.equal(lastPage(0, 48), 1);
  assert.equal(lastPage(48, 48), 1);
  assert.equal(lastPage(49, 48), 2);
  assert.equal(lastPage(551, 48), 12);
});

test("page one is the bare address", () => {
  assert.equal(pageHref("/nargile-takimlari", 1), "/nargile-takimlari");
  assert.equal(pageHref("/nargile-takimlari", 3), "/nargile-takimlari?page=3");
});

test("the pager's numbers", () => {
  assert.deepEqual(pagerItems(1, 4), [1, 2, 3, 4]);
  assert.deepEqual(pagerItems(1, 12), [1, 2, 3, "gap", 12]);
  assert.deepEqual(pagerItems(6, 12), [1, "gap", 4, 5, 6, 7, 8, "gap", 12]);
  assert.deepEqual(pagerItems(12, 12), [1, "gap", 10, 11, 12]);
  assert.deepEqual(pagerItems(3, 12), [1, 2, 3, 4, 5, "gap", 12]);
});
