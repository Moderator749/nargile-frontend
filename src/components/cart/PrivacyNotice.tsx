"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { Dialog } from "@/components/ui/Dialog";
import { RichText } from "@/components/ui/RichText";
import { cartMessages } from "@/lib/i18n/messages/cart";
import type { LegalDocument } from "@/types";

/**
 * Gizlilik bilgilendirmesi: what happens to what the customer just typed.
 *
 * The text comes from the panel, so the shop can reword it without a deploy.
 * The box holds its height while it loads, which keeps the summary beneath it
 * from moving. A phone at /checkout has it behind a link of its own name.
 */
export function PrivacyNotice({ document }: { document: LegalDocument | undefined | null }) {
  const t = useMessages(cartMessages).privacy;
  const [open, setOpen] = useState(false);
  return (
    <>
    <button
      type="button"
      onClick={() => setOpen(true)}
      disabled={!document}
      className="hidden min-h-11 items-center gap-2 px-1 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 max-md:group-data-phone-checkout/co:inline-flex dark:text-zinc-300 dark:decoration-white/20"
    >
      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
      {t.heading}
    </button>
    {document && (
      <Dialog open={open} onClose={() => setOpen(false)} title={document.title || t.heading}>
        <RichText html={document.body} nested className="text-sm text-slate-700 dark:text-zinc-300" />
      </Dialog>
    )}
    <section
      aria-labelledby="privacy-notice-heading"
      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 max-md:group-data-phone-checkout/co:hidden dark:border-white/10 dark:bg-white/[0.03] sm:p-6"
    >
      <h2
        id="privacy-notice-heading"
        className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900 dark:text-zinc-100"
      >
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        {t.heading}
      </h2>
      <div className="mt-2 min-h-[4.5rem]">
        {document ? (
          <RichText html={document.body} nested className="text-sm text-slate-700 dark:text-zinc-300" />
        ) : (
          <div className="space-y-2" aria-busy>
            <div className="h-3 w-full rounded bg-slate-200 motion-safe:animate-pulse dark:bg-white/10" />
            <div className="h-3 w-11/12 rounded bg-slate-200 motion-safe:animate-pulse dark:bg-white/10" />
            <div className="h-3 w-9/12 rounded bg-slate-200 motion-safe:animate-pulse dark:bg-white/10" />
          </div>
        )}
      </div>
    </section>
    </>
  );
}
