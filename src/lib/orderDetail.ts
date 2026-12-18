// "Siparişlerim" › Detay: what the order detail shows, worked out apart from the
// component so `npm test` can read it as is (no "@/" imports here).

import type { OrderDetailItem } from "@/types";

/** The product's page (root slug, as `lib/seo.productHref`), or null when it is no longer on the storefront. */
export function lineHref(item: Pick<OrderDetailItem, "product_slug">): string | null {
  return item.product_slug ? `/${item.product_slug}` : null;
}
