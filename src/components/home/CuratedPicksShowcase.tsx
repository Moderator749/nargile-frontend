"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductList } from "@/components/catalog/ProductListContext";
import { FreeShippingPerk } from "@/components/home/FreeShippingPerk";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { useOwnPrices } from "@/hooks/useOwnPrices";
import { CURATED_PAGE_SIZE, CURATED_PER_ROW, curatedPages } from "@/lib/curatedPicks";
import { homeMessages } from "@/lib/i18n/messages/home";
import { PAGE_CONTAINER } from "@/lib/layout";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import type { CatalogProduct, Category, HomePicks } from "@/types";

const HEADING = "text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl dark:text-white";
const SUBTITLE = "mt-2 text-gray-500 dark:text-neutral-400";
// The same round arrows as the sliding rows (ProductRow), so the page reads as one.
const ARROW =
  "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition-colors duration-200 hover:border-gray-900 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:border-border dark:bg-transparent dark:text-neutral-300 dark:hover:border-white dark:hover:text-white dark:focus-visible:outline-white";

/**
 * "Sizin İçin Seçtiklerimiz": the products the admin picked in "Ana Sayfa
 * Düzenleme", in their order, as a grid of the catalog's own cards — three rows
 * of five on a desktop (15), four/three across on narrower screens; on a phone
 * three sideways-scrolling rows of five (two cards in view) — with
 * the free-shipping van (`FreeShippingPerk`) at the right of the heading. More
 * than fifteen picked: the arrows under the grid turn the page, fifteen at a
 * time (`lib/curatedPicks`); fifteen or fewer, no arrows.
 *
 * Server-rendered at the public (retail) price; a signed-in visitor gets the
 * grid re-priced for their own segment in one request (`useOwnPrices`).
 */
export function CuratedPicksShowcase({
  products,
  categories,
  copy,
}: {
  products: CatalogProduct[];
  categories: Category[];
  /** Its words, from "Ana Sayfa Düzenleme". */
  copy: HomePicks;
}) {
  const t = useMessages(homeMessages);
  const mine = useOwnPrices(products);
  const hydrated = useAuthHydrated();
  const token = useAuthStore((s) => s.token);
  const [page, setPage] = useState(0);
  const section = useRef<HTMLElement>(null);
  const turned = useRef(false);

  const pages = curatedPages(products);
  const current = Math.min(page, Math.max(pages.length - 1, 0));

  // A turned page starts at its heading when the grid's top has scrolled away
  // (a phone, two cards a row): the new cards are read from the first.
  useEffect(() => {
    if (!turned.current) return;
    const el = section.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [current]);

  if (products.length === 0) return null;
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const turn = (to: number) => {
    turned.current = true;
    setPage(to);
  };

  return (
    // On a white band, the same white the supplier photos are shot on; the lüle
    // row continues the white below, so this one keeps less at its foot.
    <section
      ref={section}
      aria-labelledby="sectiklerimiz-baslik"
      className="scroll-mt-24 bg-white pt-8 pb-8 sm:pt-10 sm:pb-10 dark:bg-transparent"
    >
      <div className={PAGE_CONTAINER}>
        <div className="mb-6 flex w-full flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="sectiklerimiz-baslik" className={HEADING}>
              {copy.title}
            </h2>
            <p className={SUBTITLE}>{copy.subtitle}</p>
          </div>
          <FreeShippingPerk eyebrow={copy.shipping_eyebrow} text={copy.shipping_text} className="self-start xl:justify-self-end" />
        </div>

        <ProductList id="sectiklerimiz" name="Ana sayfa: sectiklerimiz">
          {/* A phone: the page as up to three rows of five (1–5, 6–10, 11–15),
              each its own sideways scroller — two cards in view and the edge
              of the third, so it reads as swipeable. From `md` each row steps
              aside (`md:contents`) and every card is a cell of one grid: five
              across, three rows on a desktop, as before. Keyed by page, so a
              turned page starts each row at its first card. */}
          <div className="flex flex-col gap-5 pt-2 md:grid md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {curatedPages(pages[current], CURATED_PER_ROW).map((row, r) => (
              <ul
                key={`${current}-${r}`}
                className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:contents [&::-webkit-scrollbar]:hidden"
              >
                {row.map((listed, i) => {
                  // A signed-in visitor's own copy, once it is in; its price is theirs.
                  const product = mine?.get(listed.id) ?? listed;
                  return (
                    <li key={listed.id} className="flex w-[44%] min-w-0 shrink-0 snap-start flex-col md:w-auto">
                      <div className="flex w-full flex-1 flex-col [&>article]:flex-1">
                        <ProductCard
                          index={current * CURATED_PAGE_SIZE + r * CURATED_PER_ROW + i}
                          product={product}
                          category={product.category_id != null ? categoryById.get(product.category_id) : undefined}
                          isLoggedIn={hydrated && !!token}
                          publicPrices={!mine}
                          pricesPending={hydrated && !!token && !mine}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </ProductList>

        {pages.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button type="button" onClick={() => turn(current - 1)} disabled={current === 0} aria-label={t.previousProducts} className={ARROW}>
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
            </button>
            <span className="min-w-12 text-center text-sm font-medium tabular-nums text-gray-500 dark:text-neutral-400" aria-live="polite">
              {current + 1} / {pages.length}
            </span>
            <button
              type="button"
              onClick={() => turn(current + 1)}
              disabled={current === pages.length - 1}
              aria-label={t.nextProducts}
              className={ARROW}
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
