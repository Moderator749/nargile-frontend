import type { Metadata } from "next";

import { CatalogScreen } from "@/components/catalog/CatalogScreen";
import { rootOf, subtreeIds } from "@/lib/categories";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n/config";
import type { getI18n } from "@/lib/i18n/server";
import { textToHtml } from "@/lib/richText";
import { brandDescription, brandHref, metaDescription, pageMetadata } from "@/lib/seo";
import { brandTitleName } from "@/lib/productSeo";
import { getBrandProducts, getBrandSeo } from "@/lib/server/catalog";
import type { Brand, CatalogProduct, Category } from "@/types";

/*
 * A brand's page, drawn at the root (/<slug>) by the page beside this module:
 * every product the brand makes, its sets first, with a chip for each kind
 * of product it holds. Until 2026-10-29 it was /marka/<slug>, which leads
 * here (app/[locale]/(storefront)/marka/[slug]).
 */

type I18n = Awaited<ReturnType<typeof getI18n>>;

/** The admin's own words about the brand ("Markalar"): written in Turkish, so the Turkish page's only. */
const ownDescription = (brand: { description?: string | null }, locale: string) =>
  locale === DEFAULT_LOCALE && !!brand.description?.trim();

/**
 * The kinds of product among `products`: each one's group (the top-level
 * category above its category, or the category itself at the top), in the
 * menu's order, with every category id that falls under it, at any depth.
 */
function groupsOf(products: CatalogProduct[], categories: Category[]) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const groupOf = (id: number | null) => {
    const category = id != null ? byId.get(id) : undefined;
    return category ? rootOf(category, categories) : undefined;
  };
  const present = new Map<number, Category>();
  for (const p of products) {
    const group = groupOf(p.category_id);
    if (group) present.set(group.id, group);
  }
  return [...present.values()]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, "tr"))
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      ids: subtreeIds(g.id, categories),
    }));
}

export async function brandMetadata(brand: Brand, { locale, t }: I18n): Promise<Metadata> {
  const { products } = await getBrandProducts(brand);
  // The panel's own <title> and meta description, written in Turkish: the Turkish page's only.
  const turkish = locale === DEFAULT_LOCALE;
  const metaTitle = turkish ? brand.meta_title?.trim() : undefined;
  const ownMeta = turkish ? brand.meta_description?.trim() : undefined;
  return pageMetadata({
    title: metaTitle || t.meta.brandTitle(brandTitleName(brand)),
    absoluteTitle: metaTitle ? true : undefined,
    description:
      ownMeta || (ownDescription(brand, locale) ? metaDescription(brand.description) : brandDescription(brand, products, locale)),
    href: brandHref(brand.slug),
    locale,
    // A brand's page is in a language when its products are: a page of
    // Turkish product names under /en is not an English page.
    locales: LOCALES.filter((l) => (products ?? []).some((p) => p.locales?.includes(l))),
    images: [brand.logo_url, ...(products ?? []).slice(0, 3).map((p) => p.image_url)],
    imageAlt: brand.name,
    // A brand with nothing on sale is a page with no content: reachable from
    // the menu, never in the index.
    noindex: products !== null && products.length === 0,
  });
}

export async function BrandPage({
  brand,
  brands,
  categories,
  locale,
  t,
}: { brand: Brand; brands: Brand[]; categories: Category[] } & I18n & { locale: Locale }) {
  const turkish = locale === DEFAULT_LOCALE;
  const [{ products, byRelation }, seo] = await Promise.all([
    getBrandProducts(brand),
    // Its closing passage is written in Turkish: the Turkish page's only.
    turkish ? getBrandSeo(brand.slug) : Promise.resolve(null),
  ]);
  return (
    <CatalogScreen
      title={t.meta.brandHeading(brand.name)}
      // Plain text as the admin wrote it: escaped into paragraphs, never markup.
      intro={ownDescription(brand, locale) ? textToHtml(brand.description ?? "") : null}
      seoDescription={(turkish && brand.meta_description?.trim()) || null}
      // The brand's own guide under its products, as a category's "Alt SEO Metni".
      closing={
        seo?.seo_title?.trim() || seo?.seo_text?.trim()
          ? { title: seo.seo_title?.trim() || brand.name, html: seo.seo_text?.trim() || null }
          : null
      }
      breadcrumbs={[
        { name: t.nav.crumbHome, href: "/" },
        { name: brand.name, href: brandHref(brand.slug) },
      ]}
      categories={categories}
      activeCategory={null}
      products={products}
      brands={brands}
      brand={brand}
      brandByRelation={byRelation}
      groups={products ? groupsOf(products, categories) : undefined}
    />
  );
}
