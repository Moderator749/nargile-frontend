"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { BellRing, Package } from "lucide-react";

import { ProductImage } from "@/components/catalog/ProductImage";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { StockAlertForm, type StockAlertColour } from "@/components/product/StockAlertForm";
import { Dialog } from "@/components/ui/Dialog";
import { productMessages } from "@/lib/i18n/messages/product";
import type { CatalogProduct } from "@/types";

/**
 * A sold-out card's "Haber Ver": a compact bell pill in the corner the "+"
 * holds on a card that can be bought (same spot, same height, so the card
 * never changes size), opening "Gelince Haber Ver" in a dialog — a bottom
 * sheet on a phone — without following the card's own link.
 *
 * `spot`/`glass`: ProductCard's corner and frosted-glass classes, so the pill
 * sits exactly where the "+" did.
 */
export function CardStockAlert({ product, spot, glass }: { product: CatalogProduct; spot: string; glass: string }) {
  const t = useMessages(productMessages);
  const [open, setOpen] = useState(false);
  const colours: StockAlertColour[] = product.variants.map((v) => ({
    id: v.id,
    label: v.color_name?.trim() || v.sku || product.name,
  }));
  const first = colours[0];
  if (!first) return null;

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          // Above the card-wide link: the dialog, not the product page.
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={t.stockAlertCardAria(product.name)}
        className={`${spot} ${glass} flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold before:absolute before:-inset-1.5 before:content-[''] transition-[background-color,color,transform] duration-200 ease-out hover:bg-accent hover:text-white hover:ring-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:active:scale-95 dark:hover:bg-accent`}
      >
        <BellRing className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden />
        <span className="@max-[11rem]:sr-only">{t.stockAlertCardButton}</span>
      </button>
      {open &&
        createPortal(
          <Dialog open={open} onClose={() => setOpen(false)} title={t.stockAlertTitle} size="sm" sheet>
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-100">
                <ProductImage
                  src={product.image_url}
                  alt=""
                  sizes="64px"
                  imageClassName="object-contain p-1 mix-blend-multiply"
                  fallback={
                    <div className="flex h-full items-center justify-center text-zinc-300">
                      <Package className="h-6 w-6" strokeWidth={1.25} aria-hidden />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-semibold leading-5">{product.name}</p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{t.stockAlertSoldOut}</p>
              </div>
            </div>
            <StockAlertForm
              framed={false}
              className="mt-4"
              variantId={first.id}
              colours={colours}
              productId={product.id}
              productName={product.name}
              onDone={() => setOpen(false)}
            />
          </Dialog>,
          document.body,
        )}
    </>
  );
}
