import assert from "node:assert/strict";
import { test } from "node:test";

import { LEGACY_PAGES } from "./categories.ts";

// B7 (2026-12-07): the guessed addresses that 404'd go to the page meant, in one hop.
test("guessed contact, sign-up and payment addresses have a target", () => {
  assert.equal(LEGACY_PAGES.contact, "/magazalar");
  assert.equal(LEGACY_PAGES["contact-us"], "/magazalar");
  assert.equal(LEGACY_PAGES["kayit-ol"], "/register");
  assert.equal(LEGACY_PAGES.odeme, "/cart");
});

test("every legacy page target is a single local path", () => {
  for (const [from, to] of Object.entries(LEGACY_PAGES)) {
    assert.match(to, /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/, from);
    assert.ok(!(to.slice(1) in LEGACY_PAGES), `${from} → ${to} would chain`);
  }
});
