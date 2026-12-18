"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Check, FileDown, Loader2, RotateCw, X } from "lucide-react";

import { type CatalogListing, useCatalogListing } from "@/components/catalog/useCatalogListing";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { useLocalePath } from "@/components/i18n/navigation";
import { catalogParts } from "@/lib/catalogParts";
import { isExportAccount } from "@/lib/exportAccount";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { catalogMessages } from "@/lib/i18n/messages/catalog";
import { type B2BSegment, PRICE_LIST_MAX, catalogGroupsFor, isB2BSegment, storeCatalogRequest } from "@/lib/priceList";
import { useAuthStore } from "@/store/useAuthStore";
import type { SegmentType } from "@/types";

/**
 * "Fiyat Kataloğu İndir": the listing whole — the category, the brand or the
 * search, through every filter as it stands and in the grid's order, however
 * much of it "Daha fazla göster" has loaded — as a white-label PDF price
 * catalogue for a B2B account to send its own customers; over 200 products,
 * in parts of 200, a button each.
 *
 * Only for Bayi, Toptan and Kafe accounts. Each is offered its own group —
 * first, ticked at the start, and named "Alış Fiyatınız", never by the
 * group's name — and the dearer groups (a Toptan account: its own, Kafe,
 * Perakende), one or several at once (each product's plate then lists them one
 * under another). Unticking its own leaves a catalogue to send its customers
 * with only the dearer groups. Never a cheaper group's price: the server
 * refuses anything else.
 */
export function PriceCatalogExport({ listing, collection }: { listing: CatalogListing; collection: string }) {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const t = useMessages(catalogMessages).priceCatalog;
  const segment = user?.segment_code;
  if (!user || !isB2BSegment(segment) || isExportAccount(user)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={listing.products.length === 0}
        aria-label={t.download}
        title={t.download}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-red-600 bg-red-600 px-3 text-[11px] max-md:w-9 max-md:justify-center max-md:px-0 font-bold uppercase tracking-wider text-white shadow-sm transition-colors duration-200 hover:border-red-500 hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
      >
        <FileDown className="h-3.5 w-3.5" aria-hidden />
        {/* The icon alone in a phone's filter strip; "Katalog İndir" beside it from a
            tablet up, short so the filter bar keeps to one line (the full
            "Fiyat Kataloğu İndir" is its accessible name and tooltip). */}
        <span aria-hidden className="max-md:hidden">{t.downloadShort}</span>
      </button>
      {/* On <body>: on a phone the button sits in the filter strip, whose
          backdrop blur would hold a `fixed` child to the strip itself — the
          dialog squeezed into a 56px band instead of over the screen. */}
      {open &&
        createPortal(
          <ExportDialog
            own={segment}
            listing={listing}
            collection={collection}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  );
}

function ExportDialog({
  own,
  listing,
  collection,
  onClose,
}: {
  own: B2BSegment;
  listing: CatalogListing;
  collection: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const to = useLocalePath();
  const router = useRouter();
  const t = useMessages(catalogMessages).priceCatalog;
  const choices = catalogGroupsFor(own);
  // Its own price ticked at the start.
  const [picked, setPicked] = useState<ReadonlySet<SegmentType>>(() => new Set([own]));
  // In the plate's order (own, then dearer up to Perakende), whatever order they were ticked in.
  const groups = choices.filter((g) => picked.has(g));
  const state = useCatalogListing(listing);
  const products = state.status === "ready" ? state.products : [];
  const parts = catalogParts(products.length, PRICE_LIST_MAX);
  const number = (n: number) => n.toLocaleString(INTL_LOCALE[locale]);

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("input, button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggle(group: SegmentType) {
    setPicked((now) => {
      const next = new Set(now);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  }

  /** Part `n` of the catalogue (the only one, up to 200 products); the preview can go on to the others. */
  function create(n: number) {
    if (groups.length === 0 || products.length === 0) return;
    const key = storeCatalogRequest({ productIds: products.map((p) => p.id), groups, collection, own });
    // To the preview, in the page's language and in this tab (a phone handles a
    // second tab badly); "PDF İndir" there makes the file.
    onClose();
    router.push(to(`/fiyat-katalogu?k=${key}${parts.length > 1 ? `&bolum=${n}` : ""}`));
  }

  // 44px: a comfortable tap on a phone.
  const createButton =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-center text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    // The overlay scrolls too: the fallback where `dvh` is not known.
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/40 p-4"
      onMouseDown={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
        // Never taller than the screen as the phone's address bar leaves it (dvh); the rest scrolls inside.
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-background p-5 text-foreground shadow-2xl ring-1 ring-border sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {t.title}
          </h2>
          {/* A 44px tap around the small cross, pulled back into the corner. */}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="-me-2.5 -mt-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/[0.06]"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm text-muted-foreground">{t.whichGroup}</legend>
          <p className="mt-0.5 text-xs text-muted-foreground">{t.severalGroups}</p>
          <div className="mt-3 flex w-full flex-col gap-2">
            {choices.map((g) => {
              const on = picked.has(g);
              return (
                <label
                  key={g}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-red-600 ${
                    on ? "border-red-500 bg-red-50/60 dark:bg-red-500/10" : "border-border hover:bg-foreground/[0.03]"
                  }`}
                >
                  <input type="checkbox" value={g} checked={on} onChange={() => toggle(g)} className="sr-only" />
                  <span
                    aria-hidden
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-red-600 bg-red-600 text-white" : "border-slate-400"}`}
                  >
                    {on && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 break-words">{g === own ? t.ownGroup : t.groupPrices(g)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground" aria-live="polite">
          {state.status === "loading" ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> {t.counting}
            </span>
          ) : state.status === "error" ? (
            <span className="flex flex-wrap items-center gap-x-2 text-red-600 dark:text-red-400">
              {t.listFailed}
              <button type="button" onClick={state.retry} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                <RotateCw className="h-3 w-3" aria-hidden /> {t.retry}
              </button>
            </span>
          ) : (
            <>
              {t.total(listing.scope, number(products.length))}
              {parts.length > 1 && t.inParts(PRICE_LIST_MAX, parts.length)}
            </>
          )}{" "}
          {t.newTab}
        </p>

        {state.status === "ready" && parts.length > 1 && (
          // Over 200 products: a button a part, the preview going on from one to the next.
          <div role="group" aria-label={t.parts} className="mt-5 grid gap-2">
            {parts.map((part) => (
              <button key={part.n} type="button" onClick={() => create(part.n)} disabled={groups.length === 0} className={createButton}>
                <FileDown className="h-4 w-4" aria-hidden /> {t.part(part.n, number(part.from), number(part.to))}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium ring-1 ring-inset ring-border hover:bg-foreground/[0.04]"
          >
            {t.cancel}
          </button>
          {!(state.status === "ready" && parts.length > 1) && (
            <button
              type="button"
              onClick={() => create(1)}
              disabled={state.status !== "ready" || groups.length === 0 || products.length === 0}
              aria-busy={state.status === "loading"}
              className={createButton}
            >
              {state.status === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t.gathering}
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" aria-hidden /> {groups.length === 0 ? t.pickOne : t.create}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
