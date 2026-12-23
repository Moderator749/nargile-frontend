"use client";

import { ChevronDown, ShoppingBag } from "lucide-react";

/**
 * /checkout on a phone (below `md`): the order in one line at the top — how
 * many products and what they come to — which opens to the lines and the
 * totals (`panelId`). From md the lines and the summary are on the page as ever.
 */
export function PhoneSummaryToggle({
  open,
  onToggle,
  panelId,
  title,
  count,
  total,
  busy,
}: {
  open: boolean;
  onToggle: () => void;
  panelId: string;
  title: string;
  count: string;
  total: string;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={panelId}
      className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-start transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 md:hidden dark:border-white/10 dark:bg-zinc-900"
    >
      <ShoppingBag className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-sm font-semibold text-slate-900 dark:text-zinc-100">{title}</span>
        <span className="block text-xs text-slate-500 dark:text-zinc-400">{count}</span>
      </span>
      <span
        dir="ltr"
        className={`shrink-0 text-base font-bold tabular-nums text-slate-900 transition-opacity duration-200 dark:text-zinc-100 ${busy ? "opacity-50" : ""}`}
      >
        {total}
      </span>
      <ChevronDown
        className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 motion-reduce:transition-none dark:text-zinc-500 ${open ? "rotate-180" : ""}`}
        aria-hidden
      />
    </button>
  );
}
