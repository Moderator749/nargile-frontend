"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { uiMessages } from "@/lib/i18n/messages/layout";

const WIDTH = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl" } as const;
const WIDTH_FROM_SM = { sm: "sm:max-w-md", md: "sm:max-w-2xl", lg: "sm:max-w-4xl" } as const;

/**
 * A modal built on the native `<dialog>`, so the browser handles the focus trap,
 * the Escape key and the inert background rather than us re-implementing them.
 *
 * It renders nothing until it is opened, and closing is always the caller's
 * decision: Escape and the backdrop report a close instead of performing one,
 * which keeps the open flag the single source of truth.
 */
export function Dialog({
  open,
  onClose,
  title,
  size = "md",
  sheet = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** "lg" for a form with a wide table; "sm" for a short form. */
  size?: "sm" | "md" | "lg";
  /** On a phone, a bottom sheet (full width, from the bottom edge); centred from `sm`. */
  sheet?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const m = useMessages(uiMessages);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Escape closes it: tell the caller rather than letting the DOM and the
      // open flag drift apart. React also hands these handlers the cancel and
      // close of a dialog opened inside this one: only its own count.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      // The backdrop is the dialog's own box outside the panel below.
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      aria-label={title}
      className={`${sheet ? `mx-0 mb-0 mt-auto w-full max-w-none rounded-b-none sm:m-auto sm:w-[calc(100vw-2rem)] sm:rounded-b-2xl ${WIDTH_FROM_SM[size]}` : `m-auto w-[calc(100vw-2rem)] ${WIDTH[size]}`} max-h-[85dvh] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm open:flex open:flex-col dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100`}
    >
      {/* The panel only while open: a closed dialog's title would otherwise
          sit in the page as one more <h2>, out of the page's own outline. */}
      {open && (
        <>
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/10">
        <h2 className="text-base font-bold tracking-tight">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={m.close}
          className="-m-1 rounded-lg p-1 text-slate-400 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-white/5 dark:hover:text-zinc-200"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        </>
      )}
    </dialog>
  );
}
