"use client";

import { Truck } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { preInfoMessages } from "@/lib/i18n/messages/preInfo";
import { shippingFeeLines } from "@/lib/preInfo";
import type { ShippingBreakdown } from "@/types";

/**
 * Who pays the carrier when the shop does not, said plainly in the cart and at
 * checkout: from which amount shipping is free, and how the fee is worked out
 * and collected below it. Nothing to tick — the same words are in the "Ön
 * Bilgilendirme Formu", which the buyer confirms (LegalConsent).
 */
export function ShippingFeeNotice({
  reason,
  threshold,
}: {
  reason: ShippingBreakdown["reason"];
  /** The free-shipping limit, from the quote or the live parameters. */
  threshold: string | number;
}) {
  const words = useMessages(preInfoMessages).fee;
  if (reason === "free") return null;
  const lines = shippingFeeLines(words, reason, threshold);
  if (lines.length === 0) return null;
  return (
    <div className="flex gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13px] leading-5 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300">
      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold text-slate-900 dark:text-zinc-100">{words.title}</p>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}
