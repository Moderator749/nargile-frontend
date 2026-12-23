"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, ChevronRight, Loader2, Lock } from "lucide-react";

import { useKeyboardOpen } from "@/hooks/useKeyboardOpen";

/** The tab bar's height, which what floats over the page leaves free; there is none at /checkout. */
const TAB_BAR_PX = 65;

/**
 * /checkout on a phone (below `md`): the total and the button that places the
 * order, at the foot of the screen from the first moment to the last. What
 * stopped the last tap is said right above it. It steps aside while the
 * keyboard is up, so it never covers the field being typed in.
 */
export function PhonePayBar({
  label,
  totalLabel,
  total,
  action,
  secure,
  busy,
  alert,
  onAlert,
  onGo,
}: {
  label: string;
  totalLabel: string;
  total: string;
  action: string;
  /** Whether the button places the order (a lock) rather than going on to the next step. */
  secure: boolean;
  busy: boolean;
  /** What the order was held up by, once a tap has asked for it. */
  alert: string | null;
  /** To where it is put right; absent when there is nowhere to go. */
  onAlert?: () => void;
  onGo: () => void;
}) {
  const typing = useKeyboardOpen();
  const box = useRef<HTMLDivElement>(null);

  // Notices (a removal's "Geri Al", the cookie choice) rise over the bar, as over a product page's.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--buy-bar-height", `${element.offsetHeight - TAB_BAR_PX}px`);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--buy-bar-height");
    };
  }, []);

  const words = (
    <>
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{alert}</span>
      {onAlert && <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 rtl:-scale-x-100" aria-hidden />}
    </>
  );
  const alertClass =
    "flex w-full items-start gap-2 bg-red-50 px-4 py-2 text-start text-[13px] font-medium leading-5 text-red-800 dark:bg-red-500/15 dark:text-red-200";

  return (
    <div
      role="region"
      aria-label={label}
      inert={typing}
      data-pay-bar={typing ? "away" : "up"}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_16px_-12px_rgb(0_0_0/0.35)] transition-[transform,opacity] duration-200 motion-reduce:transition-none md:hidden dark:border-white/10 dark:bg-zinc-900 ${
        typing ? "pointer-events-none translate-y-full opacity-0" : "translate-y-0 opacity-100"
      }`}
    >
      <div ref={box}>
        <div role="alert">
          {alert &&
            (onAlert ? (
              <button type="button" onClick={onAlert} className={alertClass}>
                {words}
              </button>
            ) : (
              <p className={alertClass}>{words}</p>
            ))}
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-xs text-slate-500 dark:text-zinc-400">{totalLabel}</p>
            <p dir="ltr" className="truncate text-lg font-bold tabular-nums text-slate-900 rtl:text-right dark:text-zinc-100">
              {total}
            </p>
          </div>
          <button
            type="button"
            onClick={onGo}
            disabled={busy}
            aria-busy={busy}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-red-600 px-6 text-sm font-bold text-white transition-colors duration-200 hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              secure && <Lock className="h-4 w-4" aria-hidden />
            )}
            {action}
          </button>
        </div>
      </div>
    </div>
  );
}
