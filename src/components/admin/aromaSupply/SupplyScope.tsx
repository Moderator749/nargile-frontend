import { Check } from "lucide-react";

import type { SupplyBrand } from "@/components/admin/aromaSupply/SupplyBrands";

/** Which brands go into the PDF, once more than one has boxes: a tick for each, and the next likely choice in one tap. */
export function SupplyScope({ brands, scope, shortcut, onToggle }: {
  /** The ones with boxes. */
  brands: SupplyBrand[];
  scope: readonly number[];
  shortcut: { label: string; choose: () => void } | null;
  onToggle: (id: number) => void;
}) {
  return (
    <fieldset className="mb-2.5 min-w-0">
      <legend className="sr-only">PDF&apos;e girecek markalar</legend>
      <div className="flex items-center gap-3">
        <span aria-hidden className="hidden shrink-0 text-xs font-semibold text-slate-600 sm:block dark:text-zinc-400">PDF&apos;e girecek:</span>
        {/* Fading out at its end: on a phone the third brand is already out of sight. The padding keeps a chip's focus ring and the last chip whole. */}
        <div className="-m-0.5 flex min-w-0 gap-1.5 overflow-x-auto p-0.5 pe-6 [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] [scrollbar-width:none]">
          {brands.map((b) => {
            const on = scope.includes(b.id);
            return (
              <label key={b.id} className={`flex h-9 shrink-0 cursor-pointer select-none items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-slate-900 dark:focus-within:ring-white ${
                on ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                  : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-transparent dark:text-zinc-300 dark:hover:bg-white/5"}`}>
                <input type="checkbox" checked={on} onChange={() => onToggle(b.id)} className="sr-only" />
                <span aria-hidden className={`flex h-4 w-4 items-center justify-center rounded border ${on ? "border-current" : "border-slate-400 dark:border-zinc-500"}`}>
                  {on && <Check className="h-3 w-3" strokeWidth={3.5} />}
                </span>
                {b.name} <span className="font-normal tabular-nums opacity-80">{b.boxes}</span>
                {b.docNo && <span className="text-xs font-normal opacity-80">PDF&apos;i alındı</span>}
              </label>
            );
          })}
        </div>
        {shortcut && (
          <button type="button" onClick={shortcut.choose} className="ml-auto h-9 shrink-0 whitespace-nowrap text-xs font-bold text-red-700 underline underline-offset-4 hover:text-red-800 sm:ml-0 sm:text-sm dark:text-red-300 dark:hover:text-red-200">
            {shortcut.label}
          </button>
        )}
      </div>
    </fieldset>
  );
}
