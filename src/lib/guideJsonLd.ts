/**
 * A buying guide's markup (/rehber/<slug>): Article, BreadcrumbList and, when
 * it has questions, FAQPage — one graph, tied by @id, built from what the page
 * shows. Pure (absolute URLs in), so `npm test` reads it as it is.
 */

export interface GuideMarkupInput {
  url: string;
  title: string;
  description: string | null;
  published: string | null;
  updated: string;
  siteName: string;
  siteUrl: string;
  logo: string;
  crumbs: { name: string; url: string }[];
  faq: { q: string; a: string }[];
}

export function guideJsonLd(g: GuideMarkupInput) {
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${g.url}#article`,
      headline: g.title,
      ...(g.description ? { description: g.description } : {}),
      inLanguage: "tr-TR",
      ...(g.published ? { datePublished: g.published } : {}),
      dateModified: g.updated,
      mainEntityOfPage: g.url,
      author: { "@type": "Organization", name: g.siteName, url: g.siteUrl },
      publisher: { "@type": "Organization", name: g.siteName, logo: { "@type": "ImageObject", url: g.logo } },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${g.url}#breadcrumb`,
      itemListElement: g.crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
    },
  ];
  if (g.faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${g.url}#faq`,
      mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
