"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { uiMessages } from "@/lib/i18n/messages/layout";

/**
 * A modal that is a bottom sheet on a phone and a centred card from `sm`,
 * built for iOS Safari rather than on the native <dialog> (whose top layer
 * there left the sheet half under the toolbar, with no backdrop: 2026-12-07).
 *
 * - Portalled to <body>: no transform, overflow or stacking context of a card
 *   or a carousel can trap its `position: fixed`.
 * - The overlay follows the visual viewport (window.visualViewport), so when
 *   the keyboard opens the sheet sits above it, field and button in sight.
 * - `dvh`, never `vh`; the bottom padding (2.5rem + the safe area) clears Safari's toolbar and the home
 *   indicator (`env(safe-area-inset-bottom)`).
 * - No slide-in: the sheet is drawn whole, never caught half-way.
 * - Escape and the backdrop close it; focus stays inside and goes back to the
 *   button that opened it; the page behind does not scroll.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const m = useMessages(uiMessages);
  const headingId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<CSSProperties | undefined>(undefined);

  // The visual viewport: the part of the page not under the keyboard.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const follow = () => setViewport({ top: vv.offsetTop, height: vv.height, bottom: "auto" });
    follow();
    vv.addEventListener("resize", follow);
    vv.addEventListener("scroll", follow);
    return () => {
      vv.removeEventListener("resize", follow);
      vv.removeEventListener("scroll", follow);
    };
  }, [open]);

  // The page behind stays put; focus moves in, and back out on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    panel.current?.focus({ preventScroll: true });
    return () => {
      root.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panel.current) return;
    const focusable = panel.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      style={viewport}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="max-h-[85dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl bg-white pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-zinc-900 shadow-xl outline-none sm:max-w-md sm:rounded-2xl dark:bg-zinc-900 dark:text-zinc-100"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-zinc-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-zinc-900">
          <h2 id={headingId} className="text-base font-bold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="-m-1 rounded-lg p-1 text-zinc-400 transition-colors duration-200 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-white/5 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>
        <div className="px-5 pt-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
