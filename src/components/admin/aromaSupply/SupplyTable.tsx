import { ChevronRight, Search, X } from "lucide-react";

import { panelClass } from "@/components/admin/AdminShell";
import type { KioskCatalog } from "@/lib/adminApi";
import type { BrandGroup } from "@/lib/aromaKioskAccordion";
import { type BoxValue, EMPTY_ROW, isPicked, sumBoxes, SUPPLY_SIZES, type SupplyAroma, type SupplyRows, type SupplySize } from "@/lib/aromaSupply";
import { type Branch, focusNextBox, ROW_GRID, SupplyRow } from "@/components/admin/aromaSupply/SupplyRow";

/**
 * The channel's aromas under their brands, three boxes each. The search sits in the table's own
 * head, which stays in view as the list scrolls: find, Enter, type the boxes, find the next.
 */
export function SupplyTable({ groups, totals, brands, logos, branches, rows, query, onQuery, isOpen, onToggle, onBoxes, onNote }: {
  groups: BrandGroup<SupplyAroma>[];
  /** brand → how many aromas it has when nothing is filtered out */
  totals: ReadonlyMap<number, number>;
  brands: ReadonlyMap<number, KioskCatalog["brands"][number]>;
  logos: Record<number, string>;
  branches: Branch[];
  rows: SupplyRows;
  query: string;
  onQuery: (query: string) => void;
  isOpen: (brandId: number) => boolean;
  onToggle: (brandId: number) => void;
  onBoxes: (id: number, size: SupplySize, value: BoxValue) => void;
  onNote: (id: number, note: string) => void;
}) {
  return (
    // overflow-clip, not hidden: a hidden one would hold the pinned head back from the page's scroll.
    <div data-supply-table className={`${panelClass} overflow-clip`}>
      <div className={`${ROW_GRID} sticky top-[var(--header-height)] z-10 items-center border-b border-l-4 border-slate-200 border-l-transparent bg-slate-50 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:border-l-transparent dark:bg-zinc-900 dark:text-zinc-400`}>
        <label className="col-span-3 flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-slate-900 md:col-span-1 dark:border-white/15 dark:bg-zinc-950 dark:focus-within:ring-white">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Kod, aroma, içerik ara…" aria-label="Aroma ara" enterKeyHint="next"
            onKeyDown={(e) => {
              if (e.key === "Enter") focusNextBox(e.currentTarget);
            }}
            className="h-full w-full min-w-0 bg-transparent text-sm font-normal text-slate-900 outline-none dark:text-white" />
          {query && <button type="button" onClick={() => onQuery("")} aria-label="Aramayı temizle"><X className="h-4 w-4 text-slate-400" /></button>}
        </label>
        {SUPPLY_SIZES.map((g) => <span key={g} className="hidden text-center md:block">{g}GR <span className="font-normal">(koli)</span></span>)}
        <span className="hidden text-center md:block">Not</span>
      </div>
      {groups.length === 0 && <p className="px-4 py-12 text-center text-sm text-slate-500 dark:text-zinc-400">Bu filtreyle aroma yok.</p>}
      {groups.map(({ brandId, flavors }) => {
        const brand = brands.get(brandId);
        const open = isOpen(brandId);
        const total = totals.get(brandId) ?? flavors.length;
        const boxes = sumBoxes(flavors.filter((a) => isPicked(rows[a.id])).map((a) => rows[a.id])).total;
        return (
          <section key={brandId} aria-label={brand?.name} className="border-b border-slate-200 last:border-b-0 dark:border-white/10">
            <h2>
              <button type="button" onClick={() => onToggle(brandId)} aria-expanded={open} aria-controls={`supply-brand-${brandId}`}
                className="flex min-h-12 w-full items-center gap-3 bg-slate-50/70 px-4 py-2 text-left transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]">
                <ChevronRight aria-hidden className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`} />
                <span aria-hidden className="flex h-7 w-10 shrink-0 items-center justify-center">
                  {logos[brandId] && (
                    // eslint-disable-next-line @next/next/no-img-element -- blob URL from the admin-only proxy
                    <img src={logos[brandId]} alt="" className="max-h-7 max-w-10 object-contain dark:rounded dark:bg-white/90 dark:p-0.5" />
                  )}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{brand?.name}</span>
                <span className="text-xs tabular-nums text-slate-500 dark:text-zinc-400">
                  {flavors.length === total ? `${total} aroma` : `${flavors.length} / ${total} aroma`}
                </span>
                {boxes > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
                    {boxes} koli
                  </span>
                )}
                {brand && !brand.active && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-zinc-300">Pasif</span>}
              </button>
            </h2>
            {open && (
              <div id={`supply-brand-${brandId}`} className="border-t border-slate-200 dark:border-white/10">
                {flavors.map((a) => <SupplyRow key={a.id} aroma={a} row={rows[a.id] ?? EMPTY_ROW} branches={branches} onBoxes={onBoxes} onNote={onNote} />)}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
