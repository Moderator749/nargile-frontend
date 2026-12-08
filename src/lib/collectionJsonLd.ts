/**
 * A listing page (a category, a brand) as one schema.org graph: the
 * `CollectionPage` itself, its `BreadcrumbList` and the `ItemList` of the
 * products it shows, tied together by `@id` — one script, so no two blocks
 * describe the page twice. Each item is only the product page's address (the
 * full Product, with its offer, is stated once, on that page).
 *
 * Pure (absolute URLs in, JSON out): lib/seo turns site paths into URLs.
 */

export interface CollectionInput {
  /** The page's canonical URL, absolute, without a query string. */
  url: string;
  name: string;
  description?: string | null;
  /** BCP 47, e.g. "tr-TR". */
  inLanguage: string;
  /** The site's WebSite node (`…/#website`), when there is one to point at. */
  websiteId?: string;
  crumbs: { name: string; url: string }[];
  /** The products' own page URLs, in the order shown; empty = no ItemList. */
  items: string[];
}

export function collectionPageJsonLd(page: CollectionInput) {
  const url = page.url.split(/[?#]/)[0];
  const breadcrumbId = `${url}#breadcrumb`;
  const listId = `${url}#itemlist`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "CollectionPage",
      "@id": `${url}#webpage`,
      url,
      name: page.name,
      ...(page.description ? { description: page.description } : {}),
      inLanguage: page.inLanguage,
      ...(page.websiteId ? { isPartOf: { "@id": page.websiteId } } : {}),
      breadcrumb: { "@id": breadcrumbId },
      ...(page.items.length > 0 ? { mainEntity: { "@id": listId } } : {}),
    },
    {
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: page.crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
    },
  ];
  if (page.items.length > 0) {
    graph.push({
      "@type": "ItemList",
      "@id": listId,
      url,
      numberOfItems: page.items.length,
      itemListElement: page.items.map((item, i) => ({ "@type": "ListItem", position: i + 1, url: item })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
