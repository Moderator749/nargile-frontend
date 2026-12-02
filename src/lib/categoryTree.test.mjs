// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ancestorsOf,
  branchIds,
  canPlaceUnder,
  categoryFamily,
  categoryTree,
  flattenTree,
  indexableListing,
  openedTo,
  sitemapCategories,
  canonicalCategorySlug,
  TWIN_CANONICAL,
  THIN_LISTING,
  pathOf,
  rootOf,
  subtreeIds,
} from "./categoryTree.ts";

const cat = (id, name, parent_id = null, product_count = 1, sort_order = 0) => ({
  id, name, slug: name.toLowerCase().replaceAll(" ", "-"), parent_id, product_count, sort_order,
});
// Nargile Takımları > Oduman Nargile > (Oduman Lüleler, Oduman Hortumlar); > Mya Nargile; Kömür alone.
const CATS = [
  cat(1, "Nargile Takımları"),
  cat(2, "Oduman Nargile", 1),
  cat(3, "Oduman Lüleler", 2, 4, 1),
  cat(4, "Oduman Hortumlar", 2, 2, 0),
  cat(5, "Mya Nargile", 1),
  cat(6, "Kömür"),
  cat(7, "Boş Alt", 6, 0),
];
const byId = (id) => CATS.find((c) => c.id === id);

test("the tree nests three levels, each in menu order", () => {
  const tree = categoryTree(CATS);
  assert.deepEqual(tree.map((g) => g.name), ["Kömür", "Nargile Takımları"]);
  const oduman = tree[1].children.find((c) => c.id === 2);
  assert.deepEqual(oduman.children.map((c) => c.name), ["Oduman Hortumlar", "Oduman Lüleler"]);
  assert.deepEqual(
    flattenTree(tree).map(({ category, depth }) => `${depth}:${category.id}`),
    ["0:6", "1:7", "0:1", "1:5", "1:2", "2:4", "2:3"],
  );
});

test("a loop in the data ends instead of recursing", () => {
  const tree = categoryTree([cat(1, "A"), cat(2, "B", 3), cat(3, "C", 2)]);
  assert.deepEqual(tree.map((g) => g.id), [1]);
  assert.deepEqual(ancestorsOf(cat(2, "B", 3), [cat(2, "B", 3), cat(3, "C", 2)]).map((c) => c.id), [3]);
});

test("ancestors, root, path and subtree", () => {
  assert.deepEqual(ancestorsOf(byId(3), CATS).map((c) => c.id), [1, 2]);
  assert.deepEqual(ancestorsOf(byId(1), CATS), []);
  assert.equal(rootOf(byId(3), CATS).id, 1);
  assert.equal(rootOf(byId(6), CATS).id, 6);
  assert.equal(pathOf(byId(3), CATS), "Nargile Takımları › Oduman Nargile › Oduman Lüleler");
  assert.deepEqual(subtreeIds(1, CATS).sort(), [1, 2, 3, 4, 5]);
});

test("placement follows the backend: three levels, never into one's own branch", () => {
  assert.equal(canPlaceUnder(null, 2, CATS), true); // a third level
  assert.equal(canPlaceUnder(null, 3, CATS), false); // a fourth
  assert.equal(canPlaceUnder(6, 1, CATS), true); // Kömür (with Boş Alt) under a group: two levels below it
  assert.equal(canPlaceUnder(6, 2, CATS), false); // one level lower: four
  assert.equal(canPlaceUnder(1, 6, CATS), false); // a three-level branch under anything
  assert.equal(canPlaceUnder(2, 3, CATS), false); // into its own branch
  assert.equal(canPlaceUnder(2, 2, CATS), false);
  assert.equal(canPlaceUnder(5, 2, CATS), true); // a leaf moves to the third level
});

test("chips: a category's own stocked children, else its neighbours", () => {
  // Group: its subcategories, "Tümü" itself (as before).
  const group = categoryFamily(byId(1), CATS);
  assert.equal(group.group.id, 1);
  assert.deepEqual(group.members.map((c) => c.id), [5, 2]); // same order: by name
  // Level 2 with children: the children, "Tümü" itself.
  const brand = categoryFamily(byId(2), CATS);
  assert.equal(brand.group.id, 2);
  assert.deepEqual(brand.members.map((c) => c.name), ["Oduman Hortumlar", "Oduman Lüleler"]);
  // Level 2 without children: its neighbours, "Tümü" the group (as before).
  const mya = categoryFamily(byId(5), CATS);
  assert.equal(mya.group.id, 1);
  // Level 3: its neighbours, "Tümü" the level-2 parent.
  const bowls = categoryFamily(byId(3), CATS);
  assert.equal(bowls.group.id, 2);
  assert.deepEqual(bowls.members.map((c) => c.id), [4, 3]);
  // Children with nothing listed count as none: Kömür's only child is empty.
  assert.equal(categoryFamily(byId(6), CATS), null);
});

test("the branches a tree view opens: every category with children, in menu order", () => {
  // Kömür (6) counts: it has a child, an empty one. It comes first: same order, by name.
  assert.deepEqual(branchIds(categoryTree(CATS)), [6, 1, 2]);
  assert.deepEqual(branchIds(categoryTree([cat(9, "Tek")])), []);
});

test("opened to a category: everything above it, the rest kept, the input untouched", () => {
  const open = new Set([6]);
  assert.deepEqual([...openedTo(open, 3, CATS)].sort(), [1, 2, 6]); // Oduman Lüleler: its group and brand
  assert.deepEqual([...openedTo(open, 1, CATS)], [6]); // a group has nothing above it
  assert.deepEqual([...openedTo(new Set(), 99, CATS)], []); // gone: nothing to open
  assert.deepEqual([...open], [6]);
});


// The 20 thin categories of the 2026-12-01 audit (1–2 products) and their neighbours.
const THIN_2026_12_01 = [
  "bs-hookah-rus-nargile-takimlari", "el-bomber-rus-nargile-takimlari", "mexanika-hookah-rus-nargile-takimlari",
  "panda-hookah-rus-nargile-takimlari", "shi-carver-rus-nargile-takimlari", "target-rus-nargile-takimlari",
  "first-hookah-rus-nargile-takimlari", "jetpack-rus-nargile-takimlari", "maklaud-hookah-rus-nargile-takimlari",
  "mamay-customs-rus-nargile-takimlari", "rock-star-rus-nargile-takimlari", "tortuga-hookah-rus-nargile-takimlari",
  "yapistiricilar", "lule-tipalari", "elekler", "pompalar", "izgaralar", "bez-bantlar", "mr-wood-siseleri",
  "mr-wood-yedek-siseleri",
];

test("a page listing fewer than three products is not indexed; three or more is", () => {
  assert.equal(THIN_LISTING, 3);
  for (const n of [undefined, null, 0, 1, 2]) assert.equal(indexableListing(n), false, String(n));
  for (const n of [3, 4, 165]) assert.equal(indexableListing(n), true, String(n));
});

test("the sitemap leaves out the thin categories and lists them again at three products", () => {
  const rus = { id: 264, name: "Rus", slug: "rus-takimlar", parent_id: 286, product_count: 122 };
  const thin = THIN_2026_12_01.map((slug, i) => ({ id: 900 + i, name: slug, slug, parent_id: 264, product_count: 1 + (i % 2) }));
  const union = { id: 388, name: "Union", slug: "union-rus-nargile-takimlari", parent_id: 264, product_count: 17 };
  const samsaris = { id: 504, name: "Samsaris", slug: "samsaris-nargile-lulesi", parent_id: 280, product_count: 3 };
  const empty = { id: 470, name: "Yarım Ay", slug: "yarim-ay-nargile-komuru", parent_id: 279, product_count: 0 };
  const listed = sitemapCategories([rus, ...thin, union, samsaris, empty]).map((c) => c.slug);
  assert.deepEqual(listed, ["rus-takimlar", "union-rus-nargile-takimlari", "samsaris-nargile-lulesi"]);
  // A brand that grows to three is listed again; the chips keep showing the thin ones meanwhile.
  const grown = thin.map((c, i) => (i === 0 ? { ...c, product_count: 3 } : c));
  assert.deepEqual(sitemapCategories(grown).map((c) => c.slug), [THIN_2026_12_01[0]]);
  const chips = categoryFamily(rus, [rus, ...thin, union]).members.map((c) => c.slug);
  assert.equal(chips.length, 21);
  assert.ok(THIN_2026_12_01.slice(0, 12).every((slug) => chips.includes(slug)));
});

test("a twin category's secondary defers to its primary and leaves the sitemap; the primary stays", () => {
  // The seven pairs of the 2026-12-01 audit, secondary → primary.
  assert.deepEqual(TWIN_CANONICAL, {
    "oduman-yedek-siseler": "oduman-nargile-siseleri",
    "sultan-siseler": "sultan-yedek-siseler",
    "legend-siseler": "legend-yedek-siseler",
    "steamulation-yedek-siseleri": "steamulation-siseleri",
    "oduman-luleler": "oduman-nargile-lulesi",
    "quasar-luleler": "quasar-nargile-lulesi",
    sipsiler: "ozel-sipsiler",
  });
  assert.equal(canonicalCategorySlug("legend-siseler"), "legend-yedek-siseler");
  assert.equal(canonicalCategorySlug("legend-yedek-siseler"), "legend-yedek-siseler");
  assert.equal(canonicalCategorySlug("luleler"), "luleler");
  // No primary is itself a secondary: one hop, never a chain.
  for (const primary of Object.values(TWIN_CANONICAL)) assert.equal(canonicalCategorySlug(primary), primary);
  const page = (slug, product_count = 10) => ({ slug, product_count });
  const listed = sitemapCategories(Object.entries(TWIN_CANONICAL).flat().map((slug) => page(slug))).map((c) => c.slug);
  assert.deepEqual(listed.sort(), Object.values(TWIN_CANONICAL).sort());
  // A primary that turns thin still leaves the sitemap by the thin rule.
  assert.deepEqual(sitemapCategories([page("quasar-nargile-lulesi", 2)]), []);
});
