"use client";

import { useMessages } from "@/components/i18n/LocaleProvider";
import type { CariStatus } from "@/lib/cariAccess";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";

const TONE: Record<CariStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
  pending: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30",
  failed: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30",
};

/** Başarılı / Bekliyor / Başarısız, in the shop's three status colours. */
export function CariStatusBadge({ status, label }: { status: CariStatus; label?: string }) {
  const m = useMessages(cariPaymentMessages);
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${TONE[status]}`}>
      {label ?? m.status[status]}
    </span>
  );
}
