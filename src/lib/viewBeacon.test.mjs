// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { API_PROXY_PATH } from "./config.ts";
import { VIEW_ENDPOINT, shouldCount, viewPayload } from "./viewBeacon.ts";

const visitor = { internal: false, automated: false, consent: null };

test("a visitor's product, category and content pages are counted, in every language", () => {
  for (const path of ["/", "/lh013-legend-hookah", "/nargile-takimlari", "/en/nargile-takimlari", "/ar/blog/x", "/firsat-urunleri"]) {
    assert.equal(shouldCount({ ...visitor, path }), true, path);
  }
  // Undecided or accepted cookies alike: the counter keeps nothing on the device.
  assert.equal(shouldCount({ ...visitor, consent: "granted", path: "/" }), true);
});

test("buying, account and panel pages are not sent", () => {
  for (const path of ["/cart", "/checkout", "/en/checkout", "/account", "/login", "/orders/1/confirmation", "/admin/reports", "/ar/register"]) {
    assert.equal(shouldCount({ ...visitor, path }), false, path);
  }
});

test("the team's browsers, automation and a visitor who said no are not counted", () => {
  assert.equal(shouldCount({ ...visitor, internal: true, path: "/" }), false);
  assert.equal(shouldCount({ ...visitor, automated: true, path: "/" }), false);
  assert.equal(shouldCount({ ...visitor, consent: "denied", path: "/" }), false);
  assert.equal(shouldCount({ ...visitor, path: "https://elsewhere.example/" }), false);
});

test("the payload is the path alone, without the query or fragment", () => {
  assert.deepEqual(JSON.parse(viewPayload("/nargile-takimlari?sirala=fiyat#top")), { path: "/nargile-takimlari" });
  assert.equal(VIEW_ENDPOINT, `${API_PROXY_PATH}/track/view`);
});
