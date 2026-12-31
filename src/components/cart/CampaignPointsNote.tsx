"use client";

import { Lock, LockOpen } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { formatMoneyCompact } from "@/lib/format";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { campaignPointsState } from "@/lib/newYearCampaign";
import type { CampaignPoints } from "@/types";

/**
 * Campaign points beside the points box: locked, with what the cart is short
 * of and how far it has come, or open, with their last day. By the server's
 * quote, so it turns over with the total it stands next to.
 */
export function CampaignPointsNote({ campaign }: { campaign: CampaignPoints }) {
  const t = useMessages(cartMessages).loyalty;
  const locale = useLocale();
  const state = campaignPointsState(campaign);
  const open = state === "open";
  const min = Number(campaign.min_cart);
  const reached = min > 0 ? Math.max(0, Math.min(1, 1 - Number(campaign.missing) / min)) : 1;
  const Icon = open ? LockOpen : Lock;
  const day = campaign.expires_at
    ? new Intl.DateTimeFormat(INTL_LOCALE[locale], {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Europe/Istanbul",
      }).format(new Date(campaign.expires_at))
    : "";

  return (
    <div
      role="status"
      className={`rounded-lg px-3 py-2.5 text-xs leading-5 ring-1 ring-inset transition-colors duration-200 ${
        open
          ? "bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-500/25"
          : "bg-amber-50 text-amber-950 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-100 dark:ring-amber-400/25"
      }`}
    >
      <p className="flex items-center gap-1.5 font-semibold">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {t.campaign(campaign.points.toLocaleString(INTL_LOCALE[locale]))} · {open ? t.campaignOpen : t.campaignLocked}
      </p>
      <p className="mt-0.5">
        {state === "phone-used"
          ? t.campaignPhoneUsed
          : open
            ? t.campaignUntil(day)
            : t.campaignMissing(formatMoneyCompact(campaign.min_cart), formatMoneyCompact(campaign.missing))}
      </p>
      {state === "locked" && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-amber-200/70 dark:bg-white/10" aria-hidden>
          <div
            className="h-full origin-left rounded-full bg-amber-500 transition-transform duration-300 motion-reduce:transition-none rtl:origin-right"
            style={{ transform: `scaleX(${reached})` }}
          />
        </div>
      )}
    </div>
  );
}
