"use client";

import { useRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * /checkout on a phone (below `md`): a step that is already settled, in a line
 * or two with "Değiştir", in place of its whole section. `folded` false — or
 * any wider screen — shows the section itself, which stays mounted throughout.
 */
export function PhoneFold({
  folded,
  loading = false,
  Icon,
  title,
  line,
  notes = [],
  change,
  onOpen,
  children,
}: {
  folded: boolean;
  /** What the line says is still on its way: its room is held. */
  loading?: boolean;
  Icon: LucideIcon;
  title: string;
  /** The answer itself, on one line. */
  line: string;
  /** Smaller lines under it. */
  notes?: string[];
  change: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  const section = useRef<HTMLDivElement>(null);
  return (
    <>
      {folded && (
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 md:hidden dark:border-white/10 dark:bg-zinc-900">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
          <div className="min-w-0 flex-1" aria-busy={loading}>
            <h2 className="text-xs font-medium text-slate-500 dark:text-zinc-400">{title}</h2>
            {loading ? (
              <div className="mt-1 h-5 w-4/5 rounded bg-slate-200 motion-safe:animate-pulse dark:bg-white/10" />
            ) : (
              <p dir="auto" className="mt-0.5 truncate text-sm font-semibold text-slate-900 in-[[dir=rtl]]:text-right dark:text-zinc-100">{line}</p>
            )}
            {notes.map((note, i) => (
              <p key={i} className="mt-0.5 truncate text-xs text-slate-500 dark:text-zinc-400">
                {loading ? "\u00a0" : note}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onOpen();
              // The button goes with the line: the reader carries on in the section it opened.
              requestAnimationFrame(() => section.current?.focus({ preventScroll: true }));
            }}
            disabled={loading}
            aria-label={`${title}: ${change}`}
            className="-my-1 -me-2 inline-flex h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-red-700 transition-colors duration-200 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            {change}
          </button>
        </div>
      )}
      <div ref={section} tabIndex={-1} className={`outline-none ${folded ? "max-md:hidden" : ""}`}>
        {children}
      </div>
    </>
  );
}
