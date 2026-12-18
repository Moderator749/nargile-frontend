"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import { Check, LayoutGrid, PanelLeftClose, PanelLeftOpen, Square } from "lucide-react";

import { CatalogFilterSheet } from "@/components/catalog/CatalogFilterSheet";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { SORT_OPTIONS, type CatalogFilters, type SortKey } from "@/lib/catalogFilters";
import { setCatalogDensity, useCatalogDensity } from "@/lib/catalogView";
import { catalogMessages } from "@/lib/i18n/messages/catalog";
import { isSidebarCollapsed, setSidebarCollapsed, subscribeSidebar } from "@/lib/sidebar";

// On a phone the bar is one compact row, so its labels are for screen readers only.
const LABEL = "text-[11px] font-bold uppercase tracking-wider text-neutral-500 max-md:sr-only dark:text-neutral-400";
// One height for every control in the bar: the price boxes, the stock pill,
// the sort and the catalogue button (PriceCatalogExport) are all h-9.
const FIELD = [
  "h-9 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-bold text-neutral-800",
  "transition-colors duration-200 focus:border-red-500 focus:outline-none",
  "dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
].join(" ");

interface CatalogFilterBarProps {
  value: CatalogFilters;
  onChange: (patch: Partial<CatalogFilters>) => void;
  /** The cheapest and dearest on screen, shown as the inputs' placeholders. */
  bounds: { min: number; max: number } | null;
  /** Beside the sort, at the far end of the bar (the B2B catalogue download). */
  trailing?: ReactNode;
}

/**
 * One row in two clusters: the filters (the category column's switch, price
 * range, stock) at the start; the sort — and, for a B2B account or an admin,
 * the red catalogue button — at the end. One line on a desktop, for every
 * group and language; where it cannot be (a narrow window, a tablet), the end
 * cluster wraps whole to a second line, still at the end.
 *
 * On a phone it is a compact strip instead, held under the header as the grid
 * scrolls: the sort across the free width, then "Filtrele" (the price range
 * and the stock pill, in a sheet: CatalogFilterSheet) and the grid's
 * two-or-one switch (`DensityToggle`), every button 40px to the thumb. One
 * line edge to edge, sliding sideways if an account's extra button does not fit.
 *
 * Everything here narrows what is already on screen (see `lib/catalogFilters`),
 * so the controls are plain inputs rather than links: nothing behind them to
 * crawl, and the grid answers immediately. The grid writes them into the
 * address all the same (`lib/catalogFilterParams`), for a reload or a link.
 */
/**
 * The category column's switch, where the shopping happens: the same state as
 * the header's "KATEGORİLER" button (lib/sidebar), so hiding the column for a
 * wider grid is in reach from the grid itself: "Kategorileri Gizle / Göster",
 * an outlined button in the shop's red — a filter tool, so a tint and a
 * hairline, never the solid red of a buy button — that says what it does.
 * Desktop only — on a phone the column is a drawer, opened from the header.
 */
function SidebarToggle() {
  // Catalog pages open with the column showing, which is what the server renders.
  const collapsed = useSyncExternalStore(subscribeSidebar, isSidebarCollapsed, () => false);
  const t = useMessages(catalogMessages).filters;
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <button
      type="button"
      onClick={() => setSidebarCollapsed(!collapsed)}
      aria-expanded={!collapsed}
      data-sidebar-toggle
      title={collapsed ? t.showCategories : t.widenPage}
      className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-accent/25 bg-white px-3 text-xs font-semibold text-accent transition-colors duration-200 hover:border-accent/50 hover:bg-accent/5 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:inline-flex dark:border-accent/40 dark:bg-neutral-900 dark:hover:bg-accent/10"
    >
      {/* The column is at the reading direction's start: on the right in Arabic. */}
      <Icon className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
      {/* The icon alone where the bar is tight (see the bar's @container): its name stays for screen readers and as its tooltip. */}
      <span className="@max-[51.5rem]:sr-only">{collapsed ? t.showCategories : t.widenPage}</span>
    </button>
  );
}

/**
 * A phone's grid: two products to a row (the default) or one, full width.
 * Remembered in this browser (lib/catalogView). Phones only: wider screens
 * have their own columns.
 */
function DensityToggle() {
  const density = useCatalogDensity();
  const t = useMessages(catalogMessages).filters;
  const option = (value: "two" | "one", label: string, Icon: typeof LayoutGrid) => (
    <button
      type="button"
      onClick={() => setCatalogDensity(value)}
      aria-pressed={density === value}
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
        density === value
          ? "bg-white text-red-600 shadow-sm dark:bg-neutral-700 dark:text-red-400"
          : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
  return (
    <div
      role="group"
      aria-label={t.view}
      className="flex h-10 shrink-0 items-center rounded-[10px] bg-neutral-100 ring-1 ring-inset ring-neutral-200 md:hidden dark:bg-neutral-800 dark:ring-neutral-700"
    >
      {option("two", t.viewTwo, LayoutGrid)}
      {option("one", t.viewOne, Square)}
    </div>
  );
}

export function CatalogFilterBar({ value, onChange, bounds, trailing }: CatalogFilterBarProps) {
  const minId = useId();
  const maxId = useId();
  const sortId = useId();
  const t = useMessages(catalogMessages).filters;

  return (
    <div
      className={[
        "flex w-full items-center justify-between gap-2 border-neutral-200/80 bg-white dark:border-neutral-800 dark:bg-neutral-900",
        // Tablet and up: the rounded box it has always been, holding two
        // clusters — the filters at the start, the sort and any button at the
        // end. One line wherever they fit; where they do not, the end cluster
        // drops whole to a second line, still at the end, so nothing is left
        // floating in the middle.
        "md:mb-8 md:flex-wrap md:justify-between md:gap-x-4 md:gap-y-3 md:rounded-2xl md:border md:p-4 md:shadow-sm",
        // Its own width decides, not the window's (a zoomed browser, the
        // category column, a long label in English): as the bar narrows, the
        // labels the controls speak for themselves without step aside one by
        // one — "Sırala", then the column switch's words, then "Fiyat", then
        // the price boxes narrow — so every account's line holds down to a
        // ~700px bar before it wraps.
        "md:@container",
        // Phone: a strip held under the header (--header-height, set by the
        // Navbar), edge to edge across the page's padding, one line.
        "max-md:sticky max-md:top-[var(--header-height,4rem)] max-md:z-30 max-md:mb-4 max-md:-mx-4 max-md:w-auto max-md:flex-nowrap max-md:overflow-x-auto max-md:border-b max-md:bg-white/95 max-md:px-4 max-md:py-2 max-md:shadow-[0_6px_12px_-10px_rgb(0_0_0/0.35)] max-md:backdrop-blur-md max-md:[scrollbar-width:none] sm:max-md:-mx-6 sm:max-md:px-6 dark:max-md:bg-neutral-900/95",
      ].join(" ")}
    >
      {/* The filters: on a phone the range and the stock pill are in the "Filtrele" sheet. */}
      <div className="flex shrink-0 items-center gap-2 max-md:hidden">
        <div className="flex shrink-0 items-center gap-2">
          <SidebarToggle />
          <span className={`${LABEL} whitespace-nowrap @max-[47rem]:sr-only`} id={`${minId}-label`}>
            <span aria-hidden>{t.priceShort}</span>
            <span className="sr-only">{t.priceRange}</span>
          </span>
          <label className="sr-only" htmlFor={minId}>
            {t.minPrice}
          </label>
          <input
            id={minId}
            inputMode="decimal"
            maxLength={9}
            value={value.min}
            onChange={(e) => onChange({ min: e.target.value })}
            placeholder={bounds ? String(bounds.min) : "0"}
            className={`${FIELD} w-16 text-center @max-[44rem]:w-14`}
          />
          <span aria-hidden className="text-xs font-bold text-neutral-400">
            –
          </span>
          <label className="sr-only" htmlFor={maxId}>
            {t.maxPrice}
          </label>
          <input
            id={maxId}
            inputMode="decimal"
            maxLength={9}
            value={value.max}
            onChange={(e) => onChange({ max: e.target.value })}
            placeholder={bounds ? String(bounds.max) : "1000"}
            className={`${FIELD} w-16 text-center @max-[44rem]:w-14`}
          />
        </div>

        {/* A button rather than a checkbox: `aria-pressed` says the same thing to
            a screen reader, and the pill can then carry the shop's red when on. */}
        <button
          type="button"
          aria-pressed={value.inStock}
          onClick={() => onChange({ inStock: !value.inStock })}
          className={`flex h-9 shrink-0 select-none items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-[11px] font-bold uppercase tracking-wider transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            value.inStock
              ? "border-red-600 bg-red-600 text-white shadow-sm"
              : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-red-400/50 hover:text-red-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
          }`}
        >
          <span
            aria-hidden
            className={`flex h-4 w-4 items-center justify-center rounded-md border transition-colors duration-200 ${
              value.inStock ? "border-white/70 bg-white/20" : "border-neutral-300 dark:border-neutral-600"
            }`}
          >
            {value.inStock && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          {t.inStock}
        </button>
      </div>

      {/* The sort and any button (the catalogue's): never split, and at the
          far end (the left in Arabic) on its own line too when it has to wrap. */}
      <div className="flex items-center justify-end gap-2 max-md:min-w-[7rem] max-md:flex-1 md:ms-auto md:shrink-0 md:flex-nowrap">
        <label className={`${LABEL} whitespace-nowrap @max-[55rem]:sr-only`} htmlFor={sortId}>
          {t.sort}
        </label>
        <select
          id={sortId}
          value={value.sort}
          onChange={(e) => onChange({ sort: e.target.value as SortKey })}
          className={`${FIELD} cursor-pointer pe-8 max-md:h-10 max-md:w-full max-md:min-w-0 max-md:ps-3 md:w-40`}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t.sortOptions[option.value]}
            </option>
          ))}
        </select>
        {trailing}
      </div>
      <CatalogFilterSheet value={value} onChange={onChange} bounds={bounds} />
      <DensityToggle />
    </div>
  );
}
