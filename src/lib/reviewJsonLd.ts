/**
 * The stars a product's markup may carry: Google shows an AggregateRating only
 * for real reviews the page also shows, so it is stated only from approved
 * reviews (the API counts nothing else) and only when there is at least one.
 * Pure: lib/seo adds the result to the Product (or ProductGroup).
 */

export interface RatingInput {
  average: string | null;
  count: number;
  reviews: { author_name: string; rating: number; comment: string; created_at: string }[];
}

/** The most recent reviews named in the markup (the page shows them too). */
export const MARKUP_REVIEWS = 5;

export function ratingJsonLd(input: RatingInput | null | undefined): Record<string, unknown> {
  if (!input || input.count < 1 || !input.average) return {};
  return {
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: input.average,
      reviewCount: input.count,
      bestRating: 5,
      worstRating: 1,
    },
    review: input.reviews.slice(0, MARKUP_REVIEWS).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author_name },
      datePublished: r.created_at.slice(0, 10),
      reviewBody: r.comment,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    })),
  };
}
