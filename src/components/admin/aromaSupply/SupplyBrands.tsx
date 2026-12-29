import { Check } from "lucide-react";

export interface SupplyBrand {
  id: number;
  name: string;
  active: boolean;
  boxes: number;
  /** The document it has gone out in, while its boxes are still the ones printed there. */
  docNo: string | null;
  /** One of its boxes holds something that is not a whole number. */
  wrong: boolean;
}

function badgeColour({ wrong, docNo }: SupplyBrand, on: boolean): string {
  if (wrong) return "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-200";
  if (on) return "bg-black/20 text-white";
  return docNo ? "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-zinc-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";
}

/** The kiosk's brands in the menu's order: one is open below, and a badge shows how many boxes each one has. */
export function SupplyBrands({ brands, open, onOpen }: { brands: SupplyBrand[]; open: number; onOpen: (id: number) => void }) {
  return (
    // Five in a row by the panel's own width, not the screen's: from lg on, the admin menu takes a part of it.
    <div className="@container mb-3">
      <div role="tablist" aria-label="Marka" className="grid grid-cols-2 gap-2 @4xl:grid-cols-5">
        {brands.map((b) => {
          const on = b.id === open;
          return (
            <button key={b.id} type="button" role="tab" aria-selected={on} onClick={() => onOpen(b.id)}
              className={`relative flex h-11 min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2.5 text-[13px] font-bold transition-colors sm:px-3 sm:text-sm ${
                on ? "border-red-600 bg-red-600 text-white" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-white/5"}`}>
              {/* Never cut short ("Revoshi…" is another brand): on the narrowest phones it takes a second line. */}
              <span className={`min-w-0 text-left leading-[1.15] ${b.active ? "" : "opacity-60"}`} title={b.active ? undefined : "Kioskta kapalı marka"}>{b.name}</span>
              {(b.boxes > 0 || b.wrong) && (
                <span className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] tabular-nums sm:px-2 sm:text-xs ${badgeColour(b, on)}`}>{b.wrong ? "Düzeltin" : `${b.boxes} koli`}</span>
              )}
              {b.docNo && (
                <span title={`${b.docNo} belgesinde`} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-50 bg-emerald-600 text-white dark:border-zinc-950">
                  <Check className="h-3 w-3" strokeWidth={3.5} aria-label="PDF'i alındı" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
