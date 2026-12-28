// `npm test` — the pages a one-time link (?token=…) opens: no analytics there, and full page loads out of them.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import { ANALYTICS_ALLOWED, isPrivateLink, opensPage } from "./privateLink.ts";

test("the four pages a one-time link opens, and only those", () => {
  for (const path of ["/sifre-yenile", "/order/payment-info", "/yorum", "/abonelikten-cik", "/yorum/"]) assert.ok(isPrivateLink(path), path);
  for (const path of ["/", "/catalog", "/luleler", "/yorumlar", "/sifremi-unuttum", "/orders/1/confirmation", "/order"]) {
    assert.ok(!isPrivateLink(path), path);
  }
});

test("every storefront page that reads a token is one of them", () => {
  const root = new URL("../app/[locale]/(storefront)/", import.meta.url);
  const readers = readdirSync(root, { recursive: true })
    .filter((file) => file.endsWith("page.tsx"))
    .filter((file) => /\btoken\b/.test(readFileSync(new URL(file, root), "utf8")))
    .map((file) => `/${file.replace(/\/page\.tsx$/, "")}`);
  assert.ok(readers.length >= 4, readers.join());
  for (const path of readers) assert.ok(isPrivateLink(path), `${path} reads a token: add it to PRIVATE_LINKS`);
});

/** What the analytics' scripts ask before they start. */
const allowed = (window) => new Function("window", `return ${ANALYTICS_ALLOWED}`)(window);

test("a key in the address switches a document's analytics off for good", () => {
  const window = { location: { search: "?token=GIZLI" } };
  assert.equal(allowed(window), false);
  // The same document, gone on to another page by the router.
  window.location.search = "";
  assert.equal(allowed(window), false);
  assert.equal(allowed({ location: { search: "?q=lüle" } }), true);
});

const page = { origin: "https://www.nargilemalzemesi.com", pathname: "/yorum", search: "?token=GIZLI" };
const link = (over = {}) => ({ origin: page.origin, pathname: "/luleler", search: "", hash: "", target: "", download: "", ...over });
const click = (over = {}) => ({ defaultPrevented: false, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...over });

test("a plain click on one of the shop's links opens a new document", () => {
  assert.equal(opensPage(click(), link(), page), true);
  assert.equal(opensPage(click(), link({ target: "_self" }), page), true);
  assert.equal(opensPage(click(), link({ pathname: "/yorum", search: "" }), page), true);
});

test("a new tab, a download, another site and a place on the page are left alone", () => {
  for (const over of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    assert.equal(opensPage(click(over), link(), page), false, JSON.stringify(over));
  }
  assert.equal(opensPage(click(), link({ target: "_blank" }), page), false);
  assert.equal(opensPage(click(), link({ download: "katalog.pdf" }), page), false);
  assert.equal(opensPage(click(), link({ origin: "https://wa.me" }), page), false);
  assert.equal(opensPage(click(), link({ ...page, hash: "#yorumlar" }), page), false);
});
