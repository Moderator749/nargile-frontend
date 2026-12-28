"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { SearchX } from "lucide-react";

import { ProductCard, ProductCardSkeleton } from "@/components/catalog/ProductCard";
import { ProductList } from "@/components/catalog/ProductListContext";
import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { fetchSuggestedProducts } from "@/lib/catalogApi";
import { catalogMessages } from "@/lib/i18n/messages/catalog";
import { searchCategories } from "@/lib/popularCategories";
import { categoryHref } from "@/lib/seo";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import type { CatalogProduct, Category } from "@/types";

/** Two rows at the widest grid. */
const SUGGESTED = 8;

const HEADING = "text-sm font-bold uppercase tracking-wider text-neutral-900 dark:text-white";

/** The listing around it, where nothing was found. */
interface SearchEmptyProps {
  categories: Category[];
  /** The products offered instead, by id: the homepage's own picks. */
  picks: string[];
  /** The listing's grid classes. */
  grid: string;
}

/**
 * A search that found nothing: what to try next, the main categories as links
 * and a few products — where an empty page was (2026-12-29: one search in
 * four ended on it, mostly a tobacco or a flavour the shop does not sell).
 */
export function SearchEmpty({ categories, picks, grid }: SearchEmptyProps) {
  const locale = useLocale();
  const t = useMessages(catalogMessages).grid;
  const links = searchCategories(categories, locale);
  return (
    <div className="pb-8">
      <div className="flex flex-col items-center px-2 pb-8 pt-4 text-center sm:pb-10 sm:pt-6">
        <SearchX className="h-9 w-9 text-slate-300 dark:text-zinc-700" strokeWidth={1.5} aria-hidden />
        <p className="mt-3 font-medium">{t.noMatchSearch}</p>
        <p className="mt-1 max-w-md text-pretty text-sm text-slate-500 dark:text-zinc-400">
          {t.trySearch} {t.noTobacco}
        </p>
      </div>
      {links.length > 0 && (
        <nav aria-labelledby="search-empty-categories">
          <h2 id="search-empty-categories" className={HEADING}>
            {t.popularCategories}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {links.map((c) => (
              <li key={c.slug}>
                <Link
                  href={categoryHref(c.slug)}
                  className="inline-flex min-h-10 items-center rounded-full border border-border bg-white px-3.5 text-sm font-medium text-neutral-800 transition-colors duration-200 hover:border-neutral-900 hover:text-neutral-950 dark:bg-transparent dark:text-neutral-200 dark:hover:border-white dark:hover:text-white"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Suggested categories={categories} picks={picks} grid={grid} title={t.suggested} />
    </div>
  );
}

/** The products under it, priced for the viewer; grey cards hold their place until they come, and nothing if they cannot. */
function Suggested({ categories, picks, grid, title }: SearchEmptyProps & { title: string }) {
  const hydrated = useAuthHydrated();
  const token = useAuthStore((s) => s.token);
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  // Keyed on the ids, not the array.
  const wanted = picks.join(",");

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    fetchSuggestedProducts(wanted ? wanted.split(",") : [], SUGGESTED, controller.signal)
      .then(setProducts)
      .catch((err: unknown) => {
        if (!axios.isCancel(err)) setProducts([]);
      });
    return () => controller.abort();
  }, [hydrated, token, wanted]);

  if (products?.length === 0) return null;
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  return (
    <section aria-labelledby="search-empty-products" aria-busy={products === null} className="mt-9">
      <h2 id="search-empty-products" className={HEADING}>
        {title}
      </h2>
      <ProductList id="search_empty" name="Sonuçsuz arama: Önerilen ürünler">
        <ul className={`${grid} mt-4`}>
          {products === null
            ? Array.from({ length: SUGGESTED }, (_, i) => (
                <li key={i} className="flex flex-col [&>div]:flex-1">
                  <ProductCardSkeleton />
                </li>
              ))
            : products.map((product, i) => (
                <li key={product.id} className="flex flex-col [&>article]:flex-1">
                  <ProductCard
                    product={product}
                    category={product.category_id != null ? categoryById.get(product.category_id) : undefined}
                    isLoggedIn={!!token}
                    publicPrices={false}
                    pricesPending={false}
                    index={i}
                  />
                </li>
              ))}
        </ul>
      </ProductList>
    </section>
  );
}
