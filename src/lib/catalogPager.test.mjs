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

/** What one kind of screen shows, "gap" for the "…". */
const row = (screen, current, last) => pagerItems(current, last).filter((i) => i[screen]).map((i) => i.page ?? "gap");

test("the pager's numbers", () => {
  assert.deepEqual(row("wide", 1, 4), [1, 2, 3, 4]);
  assert.deepEqual(row("wide", 1, 12), [1, 2, 3, "gap", 12]);
  assert.deepEqual(row("wide", 6, 12), [1, "gap", 4, 5, 6, 7, 8, "gap", 12]);
  assert.deepEqual(row("wide", 12, 12), [1, "gap", 10, 11, 12]);
  assert.deepEqual(row("wide", 3, 12), [1, 2, 3, 4, 5, "gap", 12]);
});

test("on a phone: the first, the last and where you are", () => {
  assert.deepEqual(row("narrow", 2, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(row("narrow", 1, 12), [1, 2, 3, "gap", 12]);
  assert.deepEqual(row("narrow", 3, 12), [1, 2, 3, "gap", 12]);
  assert.deepEqual(row("narrow", 4, 12), [1, "gap", 4, "gap", 12]);
  assert.deepEqual(row("narrow", 6, 12), [1, "gap", 6, "gap", 12]);
  assert.deepEqual(row("narrow", 10, 12), [1, "gap", 10, 11, 12]);
  assert.deepEqual(row("narrow", 5, 9), [1, "gap", 5, "gap", 9]);
});

test("whatever the page: one row on a phone, the current page on both, no link lost", () => {
  for (let last = 2; last <= 130; last++)
    for (let current = 1; current <= last; current++) {
      const at = `${current}/${last}`, items = pagerItems(current, last);
      const narrow = row("narrow", current, last), wide = row("wide", current, last);
      assert.ok(narrow.length <= 5, `${at}: a phone shows ${narrow}`);
      for (const r of [narrow, wide]) {
        assert.ok(r.includes(current) && r[0] === 1 && r.at(-1) === last, `${at}: ${r}`);
        assert.ok(!r.some((x, i) => x === "gap" && r[i + 1] === "gap"), `${at}: two gaps in a row in ${r}`);
        // Numbers skip only where a "…" says so.
        r.forEach((x, i) => assert.ok(i === 0 || x === "gap" || r[i - 1] === "gap" || x === r[i - 1] + 1, `${at}: ${r}`));
      }
      // The links in the HTML are the wide row's, as they were before phones had a row of their own.
      assert.deepEqual(items.filter((i) => i.page).map((i) => i.page), wide.filter((x) => x !== "gap"), at);
    }
});
