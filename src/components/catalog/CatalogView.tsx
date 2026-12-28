"use client";

import { useLocationReady, useLocationSearch } from "@/hooks/useLocationSearch";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SearchX } from "lucide-react";

import { AdminCatalogPdf, useIsAdmin } from "@/components/catalog/AdminCatalogPdf";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { PriceCatalogExport } from "@/components/catalog/PriceCatalogExport";
import type { CatalogListing } from "@/components/catalog/useCatalogListing";
import { fetchAllProducts } from "@/lib/catalogApi";
import { isExportAccount } from "@/lib/exportAccount";
import { isB2BSegment } from "@/lib/priceList";
import { CatalogFilterBar } from "@/components/catalog/CatalogFilterBar";
import { useCatalogDensity } from "@/lib/catalogView";
import { ProductList } from "@/components/catalog/ProductListContext";
import { ProductCard, ProductCardSkeleton } from "@/components/catalog/ProductCard";
import { SearchEmpty } from "@/components/catalog/SearchEmpty";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useCatalog } from "@/hooks/useCatalog";
import { useNow } from "@/hooks/useNow";
import {
  EMPTY_FILTERS,
  applyCatalogFilters,
  priceBounds,
  type CatalogFilters,
} from "@/lib/catalogFilters";
import { filtersFromParams, filtersToParams } from "@/lib/catalogFilterParams";
import { listingTotal } from "@/lib/catalogTotal";
import { publishSearchCount } from "@/lib/searchCount";
import { catalogMessages } from "@/lib/i18n/messages/catalog";
import { useAuthStore } from "@/store/useAuthStore";
import type { CatalogProduct, Category } from "@/types";
import { track } from "@/lib/gaEvents";
import { CATALOG_GRID, PAGE_CONTAINER } from "@/lib/layout";
import { CURRENT, IDLE, PILL } from "@/components/catalog/pillStyles";

/** Cards whose photos load eagerly: the first row at the widest grid. */
const EAGER_CARDS = 4;
/** Grey cards standing in for the next page while it loads: a row at the widest grid, two on a phone. */
const LOADING_CARDS = 4;

const gridClass = CATALOG_GRID;

interface CatalogViewProps {
  categories: Category[];
  activeCategory: Category | null;
  initialProducts: CatalogProduct[] | null;
  /** Where in the listing `initialProducts` start: a category's numbered page (lib/catalogPager); 0 = the start. */
  offset?: number;
  /** The category's name and its trail, server-rendered. */
  heading: ReactNode;
  /**
   * A brand page: the grid is this brand's products, whatever the URL says, and
   * `initialProducts` are all of them, server-rendered. `byRelation`: asked
   * for by the brand they belong to (`slug`); else by its search term, as on
   * an API from before the relation.
   */
  brand?: { name: string; searchTerm: string; slug?: string; byRelation?: boolean };
  /**
   * The kinds of product a brand's page holds (its products' groups:
   * Nargile Takımları, Aksesuarlar…), as chips that narrow the grid to one,
   * kept in the address as ?tur=<group>. A category's page has none.
   */
  groups?: { slug: string; name: string; ids: number[] }[];
  /** Products to offer where a search finds nothing, by id (SearchEmpty); none = the best sellers. */
  picks?: string[];
  /** The always-open category column, beside the grid from `lg` up. */
  sidebar?: ReactNode;
  /**
   * What follows the grid (a category's description and closing passage):
   * in the grid's own column, so it centres on the products, not on the
   * page with the category column beside them.
   */
  footer?: ReactNode;
}

/**
 * The catalog's search term lives in the URL, not in a field on this page.
 *
 * The dock has no search box — the header's one, and the brand rows in the
 * category column, both navigate to `?q=…` — but the term still has to reach
 * the grid. The small reader (`UrlWatcher`) reads it with useLocationSearch —
 * no Suspense boundary, so nothing is bailed out to the client (2026-12-08).
 * The grid itself never waits on it: a grid in a boundary's fallback was
 * replaced by the real one at hydration — every card, photo included, mounted
 * anew, and the first row's photo (the page's LCP) counted only then (~1.2 s
 * later on a phone, 2026-11-19).
 */
export function CatalogView(props: CatalogViewProps) {
  // The page's frame, heading (its one <h1>) and category column stay outside
  // the boundary: a streamed boundary sends its fallback and its content both,
  // and either copy of the heading would otherwise be a second <h1>.
  // The bottom space belongs to whatever follows the grid — the closing
  // paragraphs' own padding (SeoIntro) — so this row keeps only enough to
  // clear its own cards.
  return (
    <section className={`${PAGE_CONTAINER} flex-1 pb-2 pt-4 sm:pt-6`}>
      <div className="lg:flex lg:items-start">
        {/* Kategoriler, beside the grid and open at all times. */}
        {props.sidebar}

        <div className="flex min-w-0 flex-1 flex-col">
          {props.heading}
          {/* A brand page's term is fixed by the route; its filters are in the URL all the same. */}
          <div>
            <CatalogGridFromUrl {...props} />
          </div>
          {props.footer}
        </div>
      </div>
    </section>
  );
}

/** A brand page's built-in search: none when its products come by the brand relation. */
const brandQuery = (brand: CatalogViewProps["brand"]) => (brand && !brand.byRelation ? brand.searchTerm : "");

/** The URL parameter of a brand page's group chips. */
const GROUP_PARAM = "tur";

interface UrlState {
  query: string;
  filters: CatalogFilters;
  group: string | null;
}

const urlKey = (u: UrlState) => `${u.query}\n${filtersToParams(u.filters, new URLSearchParams()).toString()}\n${u.group ?? ""}`;

/** Reads the address (useLocationSearch: no Suspense, no client-only bail-out) and reports it; draws nothing. */
function UrlWatcher({
  brand,
  groups,
  onChange,
}: Pick<CatalogViewProps, "brand" | "groups"> & { onChange: (url: UrlState) => void }) {
  const params = useLocationSearch();
  // Not before the address is read: the hydration render's empty query would
  // be taken for the address's, and a ?sort / ?stok / ?q it carries never restored.
  const ready = useLocationReady();
  const group = params.get(GROUP_PARAM);
  const url: UrlState = {
    query: brand ? brandQuery(brand) : (params.get("q") ?? "").trim(),
    filters: filtersFromParams(params),
    group: groups?.some((g) => g.slug === group) ? group : null,
  };
  const key = urlKey(url);
  useEffect(() => {
    if (ready) onChange(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for `url`
  }, [key, onChange, ready]);
  return null;
}

function CatalogGridFromUrl(props: CatalogViewProps) {
  // First render (the prerendered HTML and hydration alike): the bare page —
  // the brand's own term, no filters. The same grid then stays mounted.
  const initial = useMemo<UrlState>(() => ({ query: brandQuery(props.brand), filters: EMPTY_FILTERS, group: null }), [props.brand]);
  const [url, setUrl] = useState<UrlState>(initial);
  const [restored, setRestored] = useState(0);
  const seen = useRef(false);
  const onChange = useCallback(
    (next: UrlState) => {
      // An address that arrives with a term, filters or a group (a reload, the
      // back button, a shared link) starts the grid over once, with them.
      // Later the grid writes its own filters to the address; those need nothing.
      if (!seen.current && urlKey(next) !== urlKey(initial)) setRestored((n) => n + 1);
      seen.current = true;
      setUrl(next);
    },
    [initial],
  );
  return (
    <>
      <UrlWatcher brand={props.brand} groups={props.groups} onChange={onChange} />
      {/* Keyed on the term: a new search starts the grid over. */}
      <CatalogGrid
        key={`${url.query}\n${restored}`}
        {...props}
        query={url.query}
        initialFilters={url.filters}
        initialGroup={url.group}
      />
    </>
  );
}

function CatalogGrid({
  categories,
  activeCategory,
  initialProducts,
  offset = 0,
  brand,
  groups,
  picks = [],
  query,
  initialFilters,
  initialGroup,
}: CatalogViewProps & { query: string; initialFilters: CatalogFilters; initialGroup: string | null }) {
  const user = useAuthStore((s) => s.user);
  const locale = useLocale();
  const t = useMessages(catalogMessages).grid;
  const [filters, setFilters] = useState<CatalogFilters>(initialFilters);
  const [group, setGroup] = useState<string | null>(initialGroup);
  const listingCategory = activeCategory?.slug ?? null;
  const listingBrand = brand?.byRelation ? (brand.slug ?? null) : null;
  const catalog = useCatalog({
    category: listingCategory,
    query,
    brand: listingBrand,
    initialProducts,
    // A numbered page's products, and "Daha fazla" after them, start further on.
    offset: query ? 0 : offset,
    seedQuery: brandQuery(brand),
    // A brand's page has all its products at once (no brand has a hundred).
    ...(brand ? { pageSize: 100 } : {}),
  });
  // A visitor's own search, as opposed to the brand page's built-in one.
  const searched = query && !brand ? query : "";
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const segment = user?.segment_code;
  // Bayi / Toptan / Kafe (not export) accounts get the PDF price catalogue.
  const canExport = !!user && isB2BSegment(segment) && !isExportAccount(user);
  const isAdmin = useIsAdmin();

  // Sales expire while the page is open; the filters price what the cards price.
  const now = useNow(catalog.products.some((p) => p.variants.some((v) => v.flash_sale)));
  // The price boxes' hints: the whole listing's cheapest and dearest once the
  // API has said, else the loaded cards'.
  const { summary } = catalog;
  const loadedBounds = useMemo(() => priceBounds(catalog.products, now), [catalog.products, now]);
  const bounds =
    summary?.price_min != null && summary.price_max != null
      ? { min: Math.floor(Number(summary.price_min)), max: Math.ceil(Number(summary.price_max)) }
      : loadedBounds;
  const inGroup = useMemo(() => {
    const ids = new Set(groups?.find((g) => g.slug === group)?.ids ?? []);
    return ids.size === 0 ? null : ids;
  }, [groups, group]);
  // The grid's filters, order and group chip: for the cards, and for a price
  // catalogue's whole listing.
  const narrow = useCallback(
    (products: CatalogProduct[]) =>
      applyCatalogFilters(products, filters, now, locale).filter(
        (p) => inGroup === null || (p.category_id != null && inGroup.has(p.category_id)),
      ),
    [filters, now, locale, inGroup],
  );
  const shown = useMemo(() => narrow(catalog.products), [narrow, catalog.products]);
  // The listing whole, for a price catalogue, whatever "Daha fazla göster" has loaded of it.
  const loadAll = useCallback(
    (signal: AbortSignal) => fetchAllProducts({ category: listingCategory, q: query, brand: listingBrand }, signal),
    [listingCategory, query, listingBrand],
  );
  // "48 / 312 ürün" while a page of a longer listing is on screen.
  const total = listingTotal({
    total: summary?.total ?? null,
    loaded: catalog.products.length,
    shown: shown.length,
    hasMore: catalog.hasMore,
  });
  // The page's heading names the search with what it found ("‘lule’ için 48 sonuç").
  useEffect(() => {
    if (!searched) return;
    publishSearchCount(
      catalog.loading
        ? null
        : { query: searched, count: total ?? shown.length, more: total === null && catalog.hasMore },
    );
  }, [searched, catalog.loading, shown.length, total, catalog.hasMore]);
  // Google Analytics' search: once per term, when its results are in.
  const searchTracked = useRef("");
  useEffect(() => {
    if (!searched || catalog.loading || searchTracked.current === searched) return;
    searchTracked.current = searched;
    track("search", { search_term: searched });
  }, [searched, catalog.loading]);
  // A filter can empty a grid that has products behind it: say which it was.
  const filtered = shown.length === 0 && catalog.products.length > 0;

  // Written into the address as they change — replaced, not pushed, so the back
  // button leaves the catalog rather than stepping through every keystroke —
  // without asking the server for anything: the grid filters on its own.
  const apply = (next: CatalogFilters) => {
    setFilters(next);
    const params = filtersToParams(next, new URLSearchParams(window.location.search));
    const search = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
  };
  const patch = (next: Partial<CatalogFilters>) => apply({ ...filters, ...next });
  // A brand page's group chip, in the address the same way.
  const pickGroup = (next: string | null) => {
    setGroup(next);
    const params = new URLSearchParams(window.location.search);
    if (next) params.set(GROUP_PARAM, next);
    else params.delete(GROUP_PARAM);
    const search = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
  };
  // A phone's two-or-one choice (the filter bar's switch); wider screens keep their columns.
  const density = useCatalogDensity();
  const grid = `${gridClass} ${density === "one" ? "max-md:grid-cols-1" : ""}`;
  // Google Analytics' name for this grid: stable and Turkish (a category by
  // its slug, as its name changes with the page's language).
  const gaList = brand
    ? { id: `brand_${brand.slug ?? brand.name}`, name: `Marka: ${brand.name}` }
    : searched
      ? { id: "search_results", name: "Arama sonuçları" }
      : activeCategory
        ? { id: `category_${activeCategory.slug}`, name: `Kategori: ${activeCategory.slug}` }
        : { id: "all_products", name: "Tüm ürünler" };
  const collection = brand ? brand.name : searched ? t.searchCollection(searched) : (activeCategory?.name ?? t.allProducts);
  const narrowed = filters.min.trim() !== "" || filters.max.trim() !== "" || filters.inStock || inGroup !== null;
  const listing: CatalogListing = {
    products: shown,
    loadAll: catalog.hasMore ? loadAll : undefined,
    select: narrow,
    scope: narrowed ? "filtered" : brand ? "brand" : searched ? "search" : activeCategory ? "category" : "all",
  };

  return (
    <>
      {/* Over the filters, as a category's chips are: a brand page's kinds of product. */}
      {groups && groups.length > 1 && (
        <GroupChips groups={groups} value={group} onChange={pickGroup} allLabel={t.allProducts} />
      )}
      <CatalogFilterBar
        value={filters}
        onChange={patch}
        bounds={bounds}
        // The grid as shown, as a PDF price catalogue: an admin's at any
        // group's prices, a Bayi / Toptan / Kafe account's at the ones below it.
        trailing={
          isAdmin ? (
            <AdminCatalogPdf listing={listing} collection={collection} />
          ) : canExport ? (
            <PriceCatalogExport listing={listing} collection={collection} />
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {/* The grid's heading, over the cards' own <h3>s: the collection's name
            for the outline (and a screen reader), its count for the eye. */}
        <h2 id="products-heading" className="text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground">
          <span className="sr-only">{collection}: </span>
          {catalog.loading
            ? t.loading
            : total !== null
              ? searched
                ? t.countForOf(searched, shown.length, total)
                : t.countOf(shown.length, total)
              : searched
                ? t.countFor(searched, shown.length)
                : t.count(shown.length)}
        </h2>
        {segment && segment !== "RETAIL" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden />
            {t.segmentPrices(segment)}
          </span>
        )}
      </div>

      {catalog.loading ? (
        <div className={grid} aria-busy aria-label={t.loading}>
          {Array.from({ length: 8 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : catalog.products.length === 0 && catalog.error ? (
        <div className="mx-auto max-w-md space-y-3 py-10">
          <Alert variant="error">{catalog.error}</Alert>
          <Button type="button" onClick={catalog.retry}>
            {t.retry}
          </Button>
        </div>
      ) : shown.length === 0 && searched && !filtered ? (
        <SearchEmpty categories={categories} picks={picks} grid={grid} />
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <SearchX className="h-10 w-10 text-slate-300 dark:text-zinc-700" strokeWidth={1.5} aria-hidden />
          <p className="mt-4 font-medium">
            {filtered ? t.noMatchFilters : brand ? t.brandEmpty(brand.name) : t.categoryEmpty}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            {filtered ? t.widenFilters : t.comingSoon}
          </p>
          {filtered && (
            <div className="mt-5 w-40">
              <Button type="button" variant="secondary" onClick={() => apply(EMPTY_FILTERS)}>
                {t.clearFilters}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <ProductList {...gaList}>
          <ul
            className={`${grid} transition-opacity duration-200 ${catalog.refreshing ? "opacity-60" : ""}`}
            aria-busy={catalog.refreshing}
          >
            {shown.map((product, i) => (
              <li key={product.id} className="flex">
                <div className="flex w-full flex-col [&>article]:flex-1">
                  <ProductCard
                    product={product}
                    // The first row on a wide screen; the rest load lazily.
                    eager={i < EAGER_CARDS}
                    category={product.category_id != null ? categoryById.get(product.category_id) : undefined}
                    isLoggedIn={!!user}
                    publicPrices={catalog.publicPrices}
                    pricesPending={catalog.pricesPending}
                    index={i}
                  />
                </div>
              </li>
            ))}
            {/* The next page's place, held by grey cards while it loads. */}
            {catalog.loadingMore &&
              Array.from({ length: Math.min(LOADING_CARDS, summary ? Math.max(summary.total - catalog.products.length, 1) : LOADING_CARDS) }, (_, i) => (
                <li key={`loading-${i}`} className="flex" aria-hidden>
                  <div className="flex w-full flex-col [&>div]:flex-1">
                    <ProductCardSkeleton />
                  </div>
                </li>
              ))}
          </ul>
          </ProductList>

          {catalog.error && (
            <div className="mx-auto mt-8 max-w-md">
              <Alert variant="error">{catalog.error}</Alert>
            </div>
          )}
          {catalog.hasMore && (
            <div className="mx-auto mt-10 max-w-xs">
              <Button type="button" variant="secondary" onClick={catalog.loadMore} loading={catalog.loadingMore}>
                {catalog.loadingMore ? t.loadingMore : t.loadMore}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

/**
 * A brand page's kinds of product, one chip each, "all" first: picking one
 * narrows the grid to it, as the filters do, without leaving the page.
 */
function GroupChips({
  groups,
  value,
  onChange,
  allLabel,
}: {
  groups: { slug: string; name: string }[];
  value: string | null;
  onChange: (group: string | null) => void;
  allLabel: string;
}) {
  const chip = (active: boolean) => `${PILL} ${active ? CURRENT : IDLE}`;
  return (
    <div role="group" aria-label={allLabel} className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
      <button type="button" aria-pressed={value === null} className={chip(value === null)} onClick={() => onChange(null)}>
        {allLabel}
      </button>
      {groups.map((g) => (
        <button key={g.slug} type="button" aria-pressed={value === g.slug} className={chip(value === g.slug)} onClick={() => onChange(g.slug)}>
          {g.name}
        </button>
      ))}
    </div>
  );
}
