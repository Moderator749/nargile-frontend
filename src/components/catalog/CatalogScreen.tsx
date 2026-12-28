import type { ReactNode } from "react";

import { CatalogHeading, CatalogIntro } from "@/components/catalog/CatalogHeading";
import { CategoryBanner } from "@/components/catalog/CategoryBanner";
import { CategoryClosing } from "@/components/catalog/CategoryClosing";
import { CategoryDescription } from "@/components/catalog/CategoryDescription";
import { CategoryFamilyNav } from "@/components/catalog/CategoryFamilyNav";
import { CategoryGuideLink } from "@/components/catalog/CategoryGuideLink";
import { CatalogPager } from "@/components/catalog/CatalogPager";
import { CatalogView } from "@/components/catalog/CatalogView";
import { CategorySidebar } from "@/components/layout/CategorySidebar";
import { JsonLd } from "@/components/seo/JsonLd";
import { getLocale } from "@/lib/i18n/server";
import { listingJsonLd, type Breadcrumb } from "@/lib/seo";
import type { CategoryFamily } from "@/lib/categories";
import { getHomepage } from "@/lib/server/homepage";
import { resolveNav } from "@/lib/storefrontNav";
import type { Brand, CatalogProduct, Category } from "@/types";

interface CatalogScreenProps {
  title: string;
  /** The page's <h1> where it says more than `title` (lib/categorySeo); `title` stays the trail's and "<title> Hakkında"'s. */
  heading?: string;
  breadcrumbs: Breadcrumb[];
  categories: Category[];
  activeCategory: Category | null;
  /** Anonymous first page from the server; null if the API was unreachable. */
  products: CatalogProduct[] | null;
  /** For the category column's brand rows; empty is fine (they fall back to a search). */
  brands?: Brand[];
  /** A brand page: the grid shows this brand's products instead of a category's. */
  brand?: Brand;
  /** Whether a brand's products came by the brand relation (else its search term, an older API). */
  brandByRelation?: boolean;
  /** A brand page's kinds of product, as chips over the grid (CatalogView). */
  groups?: { slug: string; name: string; ids: number[] }[];
  /** The page's introduction, plain muted text under its title; clamped, the full text in the page. */
  intro?: string | null;
  /** What the page is, for its CollectionPage markup (the meta description); none = left out. */
  seoDescription?: string | null;
  /** A category's description, under the grid with "Devamını Oku"; none = nothing there. */
  description?: string | null;
  /** A category's own passage at the page's foot; none = the page ends at the grid. */
  closing?: { title: string; html: string | null } | null;
  /** The whole catalog, where the header's search lands (see CatalogHeading). */
  searchable?: boolean;
  /** A category's group and its kinds, as links under the banner, over the filter bar. */
  family?: CategoryFamily | null;
  /** A category's wide banner under its heading; none = no space kept. */
  banner?: string | null;
  /** A category's numbered pages (lib/catalogPager): links under the grid; none = one page. */
  pager?: { base: string; current: number; last: number } | null;
  /** Where in the listing the server's products start (a numbered page's (n−1)×size); 0 = the start. */
  offset?: number;
  /** The buying guide written for this shelf (/rehber/…): one link at the page's foot. */
  guide?: { href: string; title: string } | null;
  /** Straight under the grid, before the description: e.g. in-stock alternatives on a sold-out shelf. */
  afterGrid?: ReactNode;
}

/** How many of the homepage's own picks a search that found nothing chooses from: some may be sold out. */
const SUGGESTED_FROM = 16;

/**
 * Server-rendered catalog shell: heading and JSON-LD, around the interactive
 * grid. The category column is the one edited in "Ana Sayfa Düzenleme"; the
 * homepage's on/off switches do not apply here.
 */
export async function CatalogScreen({
  title,
  heading: h1,
  breadcrumbs,
  categories,
  activeCategory,
  products,
  brands = [],
  brand,
  brandByRelation = false,
  groups,
  intro,
  seoDescription,
  description,
  closing,
  searchable,
  family,
  banner,
  afterGrid,
  guide,
  pager,
  offset = 0,
}: CatalogScreenProps) {
  const [home, locale] = await Promise.all([getHomepage(), getLocale()]);

  return (
    // White under the grid; the grey header and category column frame it.
    <main className="flex flex-1 flex-col bg-white text-foreground dark:bg-background">
      {/* One graph: the CollectionPage, its trail and the products shown. */}
      <JsonLd data={listingJsonLd({ name: h1 || title, description: seoDescription, breadcrumbs, products }, locale)} />

      <CatalogView
        categories={categories}
        activeCategory={activeCategory}
        initialProducts={products}
        offset={offset}
        brand={brand ? { name: brand.name, searchTerm: brand.search_term, slug: brand.slug, byRelation: brandByRelation } : undefined}
        groups={groups}
        // Where the header's search lands: what to offer when it finds nothing.
        picks={searchable ? home.picks.products.slice(0, SUGGESTED_FROM) : undefined}
        // Breadcrumb and title, the description, the banner and the family's
        // chips; then (in the grid) the filter bar and the products.
        heading={
          <>
            <CatalogHeading title={h1 || title} breadcrumbs={breadcrumbs} searchable={searchable} verbatim={brand?.name} compact />
            {intro && <CatalogIntro title={title} html={intro} />}
            {banner && <CategoryBanner src={banner} alt={title} />}
            {family && activeCategory && <CategoryFamilyNav family={family} current={activeCategory.slug} />}
          </>
        }
        sidebar={<CategorySidebar key="sidebar" items={resolveNav(home.navigation.sidebar, categories, brands)} fit />}
        // Under the grid, in its column (each block's own top padding is the
        // gap): the category's description, then its own passage. A page
        // with neither ends at the grid: the homepage's "Alt SEO Metni" is
        // the homepage's, and the same guide repeated on every listing would
        // be one text on fifty addresses.
        footer={
          (pager || afterGrid || description || closing || guide) && (
            <>
              {pager && <CatalogPager base={pager.base} current={pager.current} last={pager.last} locale={locale} />}
              {afterGrid}
              {description && <CategoryDescription title={title} html={description} />}
              {closing && <CategoryClosing title={closing.title} html={closing.html} />}
              {guide && <CategoryGuideLink href={guide.href} title={guide.title} />}
            </>
          )
        }
      />
    </main>
  );
}
