// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { localePath } from "./i18n/config.ts";
import { localizeLinks } from "./richText.ts";

const html =
  '<p><a href="/komurler">kömür</a>, <a class="x" href="/klasik-takimlar">klasik</a>, ' +
  '<a href="https://wa.me/90">wa</a>, <a href="//cdn.x/y">cdn</a>, <a href="#top">top</a>, ' +
  '<a href="mailto:destek@nargilemalzemesi.com">mail</a>, <a href="/en/luleler">en</a></p>';

test("a Turkish passage on /en links the English pages", () => {
  const out = localizeLinks(html, (p) => localePath("en", p));
  assert.match(out, /href="\/en\/komurler"/);
  assert.match(out, /class="x" href="\/en\/klasik-takimlar"/);
  assert.match(out, /href="https:\/\/wa\.me\/90"/);
  assert.match(out, /href="\/\/cdn\.x\/y"/);
  assert.match(out, /href="#top"/);
  assert.match(out, /href="mailto:destek@nargilemalzemesi\.com"/);
  assert.match(out, /href="\/en\/luleler"/); // already in a language: left alone
  assert.doesNotMatch(out, /\/en\/en\//);
});

test("on Turkish pages nothing changes", () => {
  assert.equal(localizeLinks(html, (p) => localePath("tr", p)), html);
});

test("Arabic too", () => {
  assert.match(localizeLinks('<a href="/sipsiler">s</a>', (p) => localePath("ar", p)), /href="\/ar\/sipsiler"/);
});
