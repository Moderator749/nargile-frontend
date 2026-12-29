// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { paintBehind } from "./lookbookPdf.ts";

test("a snapshot's clear pixels get the page's white, under what is drawn", () => {
  const calls = [];
  const context = {
    fillRect(...box) {
      calls.push([this.globalCompositeOperation, this.fillStyle, box]);
    },
  };
  paintBehind({ width: 1406, height: 2056, getContext: () => context }, "#ffffff");
  // Behind the drawing ("destination-over"), or it would white the page out.
  assert.deepEqual(calls, [["destination-over", "#ffffff", [0, 0, 1406, 2056]]]);
});

test("without a 2D context the page is left as it is", () => {
  assert.doesNotThrow(() => paintBehind({ width: 1, height: 1, getContext: () => null }, "#ffffff"));
});
