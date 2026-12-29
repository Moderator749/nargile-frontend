import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

import { panelClass } from "@/components/admin/AdminShell";
import { type Branch, focusNextBox, ROW_GRID, SupplyRow } from "@/components/admin/aromaSupply/SupplyRow";
import { type BoxValue, EMPTY_ROW, SUPPLY_SIZES, type SupplyAroma, type SupplyRows, type SupplySize } from "@/lib/aromaSupply";

/**
 * One brand's aromas, three boxes each. The search sits in the table's own head, which stays in
 * view as the list scrolls: find, Enter, type the boxes, find the next.
 */
export function SupplyTable({ brand, aromas, branches, rows, query, onQuery, onBoxes, onNote, children }: {
  brand: string;
  /** The ones to show. */
  aromas: SupplyAroma[];
  branches: Branch[];
  rows: SupplyRows;
  query: string;
  onQuery: (query: string) => void;
  onBoxes: (id: number, size: SupplySize, value: BoxValue) => void;
  onNote: (id: number, note: string) => void;
  /** The table's foot. */
  children?: ReactNode;
}) {
  return (
    // overflow-clip, not hidden: a hidden one would hold the pinned head back from the page's scroll.
    <section data-supply-table aria-label={`${brand} aromaları`} className={`${panelClass} overflow-clip`}>
      <div className={`${ROW_GRID} sticky top-[var(--header-height)] z-10 items-center border-b border-l-4 border-slate-200 border-l-transparent bg-slate-50 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:border-l-transparent dark:bg-zinc-900 dark:text-zinc-400`}>
        <label className="col-span-3 flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-slate-900 md:col-span-1 dark:border-white/15 dark:bg-zinc-950 dark:focus-within:ring-white">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder={`${brand}: kod, aroma, içerik ara…`} aria-label="Aroma ara" enterKeyHint="next"
            onKeyDown={(e) => {
              if (e.key === "Enter") focusNextBox(e.currentTarget);
            }}
            className="h-full w-full min-w-0 bg-transparent text-sm font-normal text-slate-900 outline-none dark:text-white" />
          {query && <button type="button" onClick={() => onQuery("")} aria-label="Aramayı temizle"><X className="h-4 w-4 text-slate-400" /></button>}
        </label>
        {SUPPLY_SIZES.map((g) => <span key={g} className="hidden text-center md:block">{g}GR <span className="font-normal">(koli)</span></span>)}
        <span className="hidden text-center md:block">Not</span>
      </div>
      {aromas.length === 0 && <p className="px-4 py-12 text-center text-sm text-slate-500 dark:text-zinc-400">Bu filtreyle {brand} aroması yok.</p>}
      {aromas.map((a) => <SupplyRow key={a.id} aroma={a} row={rows[a.id] ?? EMPTY_ROW} branches={branches} onBoxes={onBoxes} onNote={onNote} />)}
      {children}
    </section>
  );
}
