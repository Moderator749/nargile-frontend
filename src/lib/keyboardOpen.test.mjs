// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { keyboardOpen, takesKeyboard } from "./keyboardOpen.ts";

test("open while typing in a page the keyboard has cut short", () => {
  assert.equal(keyboardOpen(508, 844, true), true);
  assert.equal(keyboardOpen(407, 667, true), true);
});

test("not for the browser's own bars, nor for a cursor without a keyboard", () => {
  assert.equal(keyboardOpen(760, 844, true), false);
  assert.equal(keyboardOpen(844, 844, true), false);
});

test("not once the field is left, whatever the height", () => {
  assert.equal(keyboardOpen(508, 844, false), false);
});

test("text fields bring it up, ticks and buttons do not", () => {
  for (const [tag, type] of [["INPUT", "tel"], ["INPUT", "text"], ["INPUT", ""], ["TEXTAREA"], ["SELECT"]]) {
    assert.equal(takesKeyboard(tag, type), true, `${tag} ${type}`);
  }
  for (const [tag, type] of [["INPUT", "checkbox"], ["INPUT", "radio"], ["BUTTON", "submit"], ["DIV"]]) {
    assert.equal(takesKeyboard(tag, type), false, `${tag} ${type}`);
  }
});
