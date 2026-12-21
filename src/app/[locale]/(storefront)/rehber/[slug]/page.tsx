import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { CatalogHeading } from "@/components/catalog/CatalogHeading";
import { GuideProducts } from "@/components/guides/GuideProducts";
import Link from "@/components/i18n/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatMoney } from "@/lib/format";
import { GUIDE_COPY, GUIDES_HREF, guideHref } from "@/lib/guides";
import { guideJsonLd } from "@/lib/guideJsonLd";
import { localePath } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { categoryHref, pageMetadata, productHref, productImages } from "@/lib/seo";
import { getCategories, getGuide, getGuides, getProductsByIds } from "@/lib/server/catalog";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { displayVariant, soldOut } from "@/lib/variants";

export const revalidate = 86400;

// The published guides at build time, the rest on demand: with this the page
// is cached (ISR) like a blog article; without it Next rendered every request
// anew (Cache-Control: no-store). No `dynamicParams = false` (see blog/[slug]).
export async function generateStaticParams() {
  const guides = await getGuides();
  return (guides ?? []).map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata(props: PageProps<"/[locale]/rehber/[slug]">): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([props.params, getI18n()]);
  const guide = await getGuide(slug);
  if (!guide) return { title: GUIDE_COPY.listTitle, robots: { index: false } };
  return pageMetadata({
    title: guide.meta_title || guide.title,
    absoluteTitle: !!guide.meta_title,
    description: guide.meta_description || guide.excerpt || GUIDE_COPY.listDescription,
    href: guideHref(guide.slug),
    type: "article",
    locale,
    locales: ["tr"],
  });
}

/**
 * A buying guide: its article (the panel's HTML, cleaned by the API), the
 * live comparison of its products (today's price and stock), their cards, its
 * questions, and the category it leads to — all in the server's HTML, with
 * Article + BreadcrumbList + FAQPage markup.
 */
export default async function GuidePage(props: PageProps<"/[locale]/rehber/[slug]">) {
  const [{ slug }, { locale, t }] = await Promise.all([props.params, getI18n()]);
  const guide = await getGuide(slug);
  if (!guide) notFound();
  const [products, categories] = await Promise.all([
    guide.featured_product_ids.length > 0 ? getProductsByIds(guide.featured_product_ids) : Promise.resolve([]),
    getCategories(),
  ]);
  const target = guide.target_category_slug ? (categories ?? []).find((c) => c.slug === guide.target_category_slug) : undefined;
  const href = guideHref(guide.slug);
  const crumbs = [
    { name: t.nav.crumbHome, href: "/" },
    { name: GUIDE_COPY.crumb, href: GUIDES_HREF },
    { name: guide.title, href },
  ];
  const abs = (path: string) => `${SITE_URL}${localePath(locale, path)}`;
  const listed = products ?? [];
  const shopLink = target && (
    <Link
      href={categoryHref(target.slug)}
      className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
    >
      {GUIDE_COPY.shopAll(target.name)}
      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
    </Link>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={guideJsonLd({
          url: abs(href),
          title: guide.title,
          description: guide.meta_description || guide.excerpt,
          published: guide.published_at,
          updated: guide.updated_at,
          siteName: SITE_NAME,
          siteUrl: SITE_URL,
          logo: `${SITE_URL}/icon.png`,
          crumbs: crumbs.map((c) => ({ name: c.name, url: abs(c.href) })),
          faq: guide.faq,
          photos: listed.flatMap((p) => productImages(p).slice(0, 1)),
        })}
      />
      <CatalogHeading title={guide.title} breadcrumbs={crumbs} />
      {guide.excerpt && <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-700 dark:text-zinc-300">{guide.excerpt}</p>}
      {shopLink && <p className="mt-5">{shopLink}</p>}

      <article
        className="rich-text mt-8 max-w-3xl text-[15px] text-neutral-700 dark:text-zinc-300 [&_a]:font-semibold [&_a]:text-red-700 [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-red-400"
        dangerouslySetInnerHTML={{ __html: guide.body_html }}
      />

      {listed.length > 0 && (
        <section aria-labelledby="rehber-karsilastirma" className="mt-12">
          <h2 id="rehber-karsilastirma" className="text-xl font-bold tracking-tight text-foreground">
            {GUIDE_COPY.compareTitle}
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/5 dark:text-zinc-400">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start">{GUIDE_COPY.compareCols.product}</th>
                  <th scope="col" className="px-4 py-3 text-start">{GUIDE_COPY.compareCols.brand}</th>
                  <th scope="col" className="px-4 py-3 text-end">{GUIDE_COPY.compareCols.price}</th>
                  <th scope="col" className="px-4 py-3 text-end">{GUIDE_COPY.compareCols.stock}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {listed.map((p) => {
                  const lead = displayVariant(p);
                  const price = lead?.flash_sale?.price ?? lead?.price;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <Link href={productHref(p)} className="font-medium text-foreground hover:text-red-700">
                          {p.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-400">{p.brand ?? "—"}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums">{price ? formatMoney(price.price_incl_tax, price.currency) : "—"}</td>
                      <td className={`px-4 py-3 text-end ${soldOut(p) ? "text-slate-500" : "font-medium text-emerald-700 dark:text-emerald-400"}`}>
                        {soldOut(p) ? GUIDE_COPY.soldOut : GUIDE_COPY.inStock}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {listed.length > 0 && (
        <div className="mt-10">
          <GuideProducts title={GUIDE_COPY.productsTitle} products={listed} categories={categories ?? []} />
        </div>
      )}

      {guide.faq.length > 0 && (
        <section aria-labelledby="rehber-sss" className="mt-12 max-w-3xl">
          <h2 id="rehber-sss" className="text-xl font-bold tracking-tight text-foreground">
            {GUIDE_COPY.faqTitle}
          </h2>
          <div className="mt-4 divide-y divide-border rounded-2xl border border-border">
            {guide.faq.map((f) => (
              <div key={f.q} className="p-4">
                <h3 className="text-sm font-semibold text-foreground">{f.q}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-700 dark:text-zinc-300">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {shopLink && <p className="mt-10">{shopLink}</p>}
    </main>
  );
}
