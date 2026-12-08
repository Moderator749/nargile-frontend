// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { collectionPageJsonLd } from "./collectionJsonLd.ts";

const page = {
  url: "https://www.nargilemalzemesi.com/luleler?sort=price",
  name: "Nargile Lüleleri",
  description: "Kil, silikon ve phunnel lüleler.",
  inLanguage: "tr-TR",
  websiteId: "https://www.nargilemalzemesi.com/#website",
  crumbs: [
    { name: "Ana Sayfa", url: "https://www.nargilemalzemesi.com/" },
    { name: "Nargile Lüleleri", url: "https://www.nargilemalzemesi.com/luleler" },
  ],
  items: ["https://www.nargilemalzemesi.com/a", "https://www.nargilemalzemesi.com/b"],
};

test("one graph: CollectionPage, BreadcrumbList and ItemList, tied by @id", () => {
  const data = collectionPageJsonLd(page);
  assert.equal(data["@context"], "https://schema.org");
  const types = data["@graph"].map((n) => n["@type"]);
  assert.deepEqual(types, ["CollectionPage", "BreadcrumbList", "ItemList"]);
  const [collection, crumbs, list] = data["@graph"];
  assert.equal(collection.url, "https://www.nargilemalzemesi.com/luleler"); // never a query string
  assert.equal(collection.breadcrumb["@id"], crumbs["@id"]);
  assert.equal(collection.mainEntity["@id"], list["@id"]);
  assert.equal(collection.isPartOf["@id"], page.websiteId);
  assert.deepEqual(crumbs.itemListElement.map((c) => c.position), [1, 2]);
  assert.equal(list.numberOfItems, 2);
  assert.deepEqual(list.itemListElement[1], { "@type": "ListItem", position: 2, url: page.items[1] });
  // Every @id is unique: nothing describes the page twice.
  const ids = data["@graph"].map((n) => n["@id"]);
  assert.equal(new Set(ids).size, ids.length);
});

test("an empty listing has no ItemList and no mainEntity", () => {
  const data = collectionPageJsonLd({ ...page, items: [], description: null });
  assert.deepEqual(data["@graph"].map((n) => n["@type"]), ["CollectionPage", "BreadcrumbList"]);
  assert.equal(data["@graph"][0].mainEntity, undefined);
  assert.equal(data["@graph"][0].description, undefined);
});
