"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Package, Plus } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { ProductImage } from "@/components/catalog/ProductImage";
import { useListImpressions } from "@/components/catalog/useListImpressions";
import { useDisplayMoney } from "@/hooks/useDisplayMoney";
import { CART_ADDON_DESKTOP, CART_ADDON_LIMIT, addonChoice, addonKey, addonsFor } from "@/lib/cartAddons";
import { cartLineFor } from "@/lib/cartLine";
import { fetchCartAddons } from "@/lib/catalogApi";
import { listItem, trackSelectItem, type GaList } from "@/lib/gaEvents";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { productHref } from "@/lib/seo";
import { useCartStore } from "@/store/useCartStore";
import type { CatalogProduct } from "@/types";

/*
 * "Sepetinizi Tamamlayın": a compact row of small add-ons under the cart's
 * lines (lib/cartAddons). One click adds one: the line appears above, and the
 * quote, the shipping and the Sultan Puan preview follow from the cart store
 * as they do for any change. A phone scrolls the row sideways; from `lg` it is
 * a row of four. Nothing is shown when there is nothing to offer.
 */

// The row's height, held while the offers load and kept by the row itself, so
// the order summary below it (on a phone) does not jump when they arrive.
const ROW_HEIGHT = "min-h-[23rem] lg:min-h-[25.5rem]";

/** Google Analytics' list for this row: view_item_list, select_item (2026-12-07). */
export const CART_ADDONS_LIST: GaList = { id: "cart_addons", name: "cart_addons" };

export function CartAddons({ ready, isLoggedIn }: { ready: boolean; isLoggedIn: boolean }) {
  const t = useMessages(cartMessages).addons;
  const money = useDisplayMoney();
  const items = useCartStore((s) => s.items);
  const variantIds = items.map((i) => i.variant_id);
  const key = addonKey(variantIds);
  // The last answer, kept while the next one loads (no flicker after an add).
  const [offers, setOffers] = useState<CatalogProduct[] | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    fetchCartAddons(key ? key.split(",") : [], CART_ADDON_LIMIT, controller.signal)
      .then(setOffers)
      .catch((err: unknown) => {
        // Optional: on an error the row simply stays as it was (or away).
        if (!axios.isCancel(err)) setOffers((current) => current ?? []);
      });
    return () => controller.abort();
  }, [key, ready]);

  const shown = offers ? addonsFor(offers, variantIds) : [];
  const row = useRef<HTMLUListElement>(null);
  const gaItemAt = (index: number) => {
    const product = shown[index];
    const choice = product ? addonChoice(product) : null;
    return product && choice ? listItem(product, choice.variant, choice.price) : null;
  };
  useListImpressions(row, CART_ADDONS_LIST, gaItemAt, shown.map((p) => p.id).join(","));

  if (offers === null) {
    // Loading (and before the session is known): the row's space, quietly.
    return <div className={`mt-6 rounded-2xl bg-slate-100/60 motion-safe:animate-pulse dark:bg-white/5 ${ROW_HEIGHT}`} aria-hidden />;
  }
  if (shown.length === 0) return null;

  const selected = (index: number) => {
    const gaItem = gaItemAt(index);
    if (gaItem) trackSelectItem(CART_ADDONS_LIST, gaItem, index);
  };

  function add(product: CatalogProduct, index: number) {
    const choice = addonChoice(product);
    if (!choice) return;
    // Chosen from this row: GA ties the add_to_cart that follows to the list.
    selected(index);
    useCartStore.getState().addItem(
      cartLineFor(product, choice.variant, choice.price, { quantity: 1, isLoggedIn, saleLive: choice.saleLive }),
    );
    setAnnounce(t.added(product.name));
  }

  return (
    <section
      aria-labelledby="cart-addons-heading"
      className={`mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-5 dark:border-white/10 dark:bg-zinc-900 sm:px-6 ${ROW_HEIGHT}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="cart-addons-heading" className="text-base font-semibold tracking-tight">
          {t.title}
        </h2>
        <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{t.subtitle}</p>
      </div>
      <ul
        ref={row}
        className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:thin] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {shown.map((product, index) => {
          const choice = addonChoice(product);
          if (!choice) return null;
          const href = productHref(product);
          return (
            <li
              key={product.id}
              data-ga-index={index}
              className={`flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 lg:w-auto ${index >= CART_ADDON_DESKTOP ? "lg:hidden" : ""}`}
            >
              <Link href={href} onClick={() => selected(index)} className="relative block aspect-square border-b border-slate-100 bg-white dark:border-b-0 dark:bg-zinc-100">
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  sizes="160px"
                  imageClassName="object-contain p-2 mix-blend-multiply"
                  fallback={
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <Package className="h-8 w-8" strokeWidth={1.25} aria-hidden />
                    </div>
                  }
                />
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <Link
                  href={href}
                  onClick={() => selected(index)}
                  className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-neutral-800 transition-colors duration-200 hover:text-accent dark:text-zinc-200"
                >
                  {product.name}
                </Link>
                <p className="text-sm font-semibold tabular-nums">{money.format(choice.price)}</p>
                <button
                  type="button"
                  onClick={() => add(product, index)}
                  aria-label={t.addAria(product.name)}
                  className="mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-slate-300 text-xs font-medium transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:active:scale-[0.98] dark:border-white/20"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  {t.add}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
