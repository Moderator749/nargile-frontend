// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { ratingJsonLd } from "./reviewJsonLd.ts";

const review = (n) => ({ author_name: `Ahmet ${n}.`, rating: 4, comment: "Ürün açıklamadaki gibi geldi.", created_at: "2026-12-08T10:00:00Z" });

test("no approved review, no stars in the markup", () => {
  assert.deepEqual(ratingJsonLd(null), {});
  assert.deepEqual(ratingJsonLd({ average: null, count: 0, reviews: [] }), {});
});

test("one approved review or more: AggregateRating and the latest reviews", () => {
  const out = ratingJsonLd({ average: "4.3", count: 7, reviews: Array.from({ length: 7 }, (_, i) => review(i)) });
  assert.deepEqual(out.aggregateRating, { "@type": "AggregateRating", ratingValue: "4.3", reviewCount: 7, bestRating: 5, worstRating: 1 });
  assert.equal(out.review.length, 5);
  assert.deepEqual(out.review[0].reviewRating, { "@type": "Rating", ratingValue: 4, bestRating: 5, worstRating: 1 });
  assert.equal(out.review[0].datePublished, "2026-12-08");
});
