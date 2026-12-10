import type { Metadata } from "next";

import { CatalogScreen } from "@/components/catalog/CatalogScreen";
import { InStockAlternatives } from "@/components/catalog/InStockAlternatives";
import { ancestorsOf, categoryCopy, categoryFamily, hasCategoryCopy } from "@/lib/categories";
import { canonicalCategorySlug, indexableListing } from "@/lib/categoryTree";
import { CATEGORY_SEO, categorySeo } from "@/lib/categorySeo";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { categoryHead } from "@/lib/listingSeo";
import type { getI18n } from "@/lib/i18n/server";
import { textToHtml } from "@/lib/richText";
import { getBrands, getCategories, getCategoryTotal, getGuides, getPublicProducts, leanCategory } from "@/lib/server/catalog";
import { CATALOG_PAGE_SIZE } from "@/lib/config";
import { lastPage, pageHref } from "@/lib/catalogPager";
import { guideForCategory, guideHref } from "@/lib/guides";
import { categoryDescription, categoryHref, leadParagraph, metaDescription, pageMetadata } from "@/lib/seo";
import type { Category } from "@/types";

/*
 * A category's page, drawn at the root (/<slug>) by the page beside this
 * module, which tells a category's slug from a product's. Until 2026-10-29 it
 * was /catalog/<slug>, which now answers with a 301 here (src/proxy.ts).
 */

type I18n = Awaited<ReturnType<typeof getI18n>>;

/** "Sayfa 2" in the page's language, after a numbered page's title. */
const PAGE_WORD: Record<Locale, string> = { tr: "Sayfa", en: "Page", ar: "صفحة" };

/** The products on page `page` of a category (one: the first CATALOG_PAGE_SIZE). */
function pageProducts(slug: string, page: number) {
  return page <= 1 ? getPublicProducts(slug) : getPublicProducts(slug, CATALOG_PAGE_SIZE, (page - 1) * CATALOG_PAGE_SIZE);
}

/**
 * Whether a category draws numbered pages: not a twin's secondary (its
 * canonical is its primary's first page), and only with more than one page.
 */
/**
 * Shelves left as they are for now: /kozlukler runs a title test until
 * 2026-12-21 (A5) and its page must not change under it. Take it out then.
 */
const PAGER_HELD = new Set(["kozlukler"]);

export async function categoryPages(category: Category): Promise<number> {
  if (canonicalCategorySlug(category.slug) !== category.slug || PAGER_HELD.has(category.slug)) return 1;
  const total = await getCategoryTotal(category.slug);
  return total === null ? 1 : lastPage(total, CATALOG_PAGE_SIZE);
}

export async function categoryMetadata(category: Category, { locale, t }: I18n, page = 1): Promise<Metadata> {
  // The same request the page makes, so the data cache answers it once.
  const products = await pageProducts(category.slug, page);
  // A twin's secondary defers to its primary (lib/categoryTree TWIN_CANONICAL),
  // in the primary's languages; the page itself stays as it is.
  const primarySlug = canonicalCategorySlug(category.slug);
  const primary = primarySlug !== category.slug ? (await getCategories())?.find((c) => c.slug === primarySlug) : undefined;
  // The admin's own introduction (in the page's language: the API answers
  // with its translation), else written copy where the shop has it (in all
  // three languages, lib/categories), else built from what the category
  // sells, so no two categories share one description.
  const description = category.description
    ? metaDescription(leadParagraph(category.description))
    : hasCategoryCopy(category.slug)
      ? categoryCopy(category.slug, locale).description
      : categoryDescription(category, products, locale);
  // A category with its own title and description for this language's page (lib/categorySeo).
  const own = categorySeo(category.slug, locale);
  // The panel's own <title> and meta description (Kategoriler › SEO) come
  // first: written whole, so the title is used as it stands.
  const head = categoryHead(category, own, { title: t.meta.categoryTitle(category.name), description });
  // A numbered page is a page of its own: its own title, description and
  // canonical (/<slug>?page=2), so no two of them read the same.
  const numbered = page > 1 ? ` – ${PAGE_WORD[locale]} ${page}` : "";
  return pageMetadata({
    title: `${head.title}${numbered}`,
    absoluteTitle: head.absolute,
    description: page > 1 ? `${head.description.replace(/\.?\s*$/, "")} (${PAGE_WORD[locale]} ${page})` : head.description,
    href: pageHref(categoryHref(category.slug), page),
    locale,
    locales: category.locales,
    // The category's own photo, else its first products' — a link shared on
    // WhatsApp shows what the category sells.
    images: [category.image_url, ...(products ?? []).slice(0, 3).map((p) => p.image_url)],
    imageAlt: category.name,
    // A thin category (none, or fewer than three products) stays reachable,
    // its chip too, but is not one to index until it lists three.
    noindex: products !== null && !indexableListing(products.length),
    canonical: primary ? { href: categoryHref(primary.slug), locales: primary.locales } : undefined,
  });
}

export async function CategoryPage({
  category,
  categories,
  locale,
  t,
  page = 1,
}: { category: Category; categories: Category[]; page?: number } & I18n & { locale: Locale }) {
  const slug = category.slug;
  // The guides are Turkish only: an English or Arabic shelf links none.
  const [products, brands, guides, pages] = await Promise.all([
    pageProducts(slug, page),
    getBrands(),
    locale === DEFAULT_LOCALE ? getGuides() : Promise.resolve(null),
    categoryPages(category),
  ]);
  const guide = guideForCategory(slug, guides ?? []);
  const name = category.name;
  return (
    <CatalogScreen
      title={name}
      // The panel's H1, else the Turkish page's own heading where
      // lib/categorySeo gives one; the name everywhere else.
      heading={categoryHead(category, locale === DEFAULT_LOCALE ? CATEGORY_SEO[slug] : null, { title: name, description: "" }).h1}
      // One or two sentences above the grid (the panel's "Kısa özet"), plain
      // text: two lines at most before "Devamını Oku", so the products stay in view.
      intro={category.summary?.trim() ? textToHtml(category.summary.trim()) : null}
      seoDescription={category.meta_description?.trim() || categorySeo(slug, locale)?.description || null}
      breadcrumbs={[
        // Ana Sayfa > (Grup > (Alt kategori >)) Kategori, the first steps of the product's own trail.
        { name: t.nav.crumbHome, href: "/" },
        ...ancestorsOf(category, categories).map((c) => ({ name: c.name, href: categoryHref(c.slug) })),
        { name, href: categoryHref(slug) },
      ]}
      family={categoryFamily(category, categories)}
      banner={category.banner_url}
      categories={categories}
      // Light: the long fields are drawn here, on the server, not shipped to the grid.
      activeCategory={leanCategory(category)}
      products={products}
      brands={brands ?? []}
      // A shelf with (almost) nothing in stock offers what is, under its grid.
      afterGrid={<InStockAlternatives category={category} categories={categories} products={products} />}
      // The admin's description, else the shop's written copy where it has
      // one (the meta description's generated fallback is for search
      // results, not the page), under the products. Long text is clamped,
      // all of it in the HTML.
      description={category.description || (hasCategoryCopy(slug) ? categoryCopy(slug, locale).description : null)}
      // Its own passage at the foot, in place of the shop's. The API gives
      // the page's language its own passage or none (never the Turkish one
      // on an English or Arabic page).
      // Numbered pages under the grid (/<slug>?page=2 …): a crawler's way to
      // every product past the first page; "Daha fazla" goes on from this one.
      pager={pages > 1 ? { base: categoryHref(slug), current: page, last: pages } : null}
      offset={(page - 1) * CATALOG_PAGE_SIZE}
      // The buying guide written for this shelf, one plain link at its foot.
      guide={guide ? { href: guideHref(guide.slug), title: guide.title } : null}
      closing={
        category.seo_title?.trim() || category.seo_text?.trim()
          ? { title: category.seo_title?.trim() || category.name, html: category.seo_text?.trim() || null }
          : null
      }
    />
  );
}
