"use client";

import { Banknote, Check, Coins, Handshake, Percent, Truck, type LucideIcon } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { useShippingPerks } from "@/hooks/useShippingPerks";
import { useStoreParameters } from "@/hooks/useStoreParameters";
import { homeMessages } from "@/lib/i18n/messages/home";
import { rateRange } from "@/lib/storeParameters";

/**
 * The advantages card's short lines: the shop's money-saving rules as
 * "Parametreler" sets them today, each one line long. For a retail shopper,
 * the basket ("ciro") discount and the havale/EFT discount (each as its
 * range of rates), the SultanPuan rate and the free-shipping threshold; a rule
 * that gives nothing is left out. A signed-in B2B account gets none of those
 * (they are retail only): its own wholesale prices instead. Lines typed in
 * /admin/promos (`lines`) take their place, as typed, each with a tick.
 */
export function AdvantageFeatures({ lines }: { lines?: string[] }) {
  const t = useMessages(homeMessages);
  const locale = useLocale();
  const params = useStoreParameters();
  const { show, thresholdTl } = useShippingPerks();
  const rate = Number(params.loyalty.base_rate) * 100;

  const items: { Icon: LucideIcon; text: string }[] = [];
  if (lines?.length) {
    items.push(...lines.map((text) => ({ Icon: Check, text })));
  } else if (show) {
    const volume = rateRange(params.volume_tiers, locale);
    const transfer = rateRange(params.bank_transfer_tiers, locale);
    if (volume) items.push({ Icon: Percent, text: t.aside.featureVolume(volume) });
    if (transfer) items.push({ Icon: Banknote, text: t.aside.featureTransfer(transfer) });
    if (params.loyalty.enabled && rate > 0) items.push({ Icon: Coins, text: t.aside.featureLoyalty(t.percent(rate)) });
    items.push({ Icon: Truck, text: t.aside.featureShipping(thresholdTl) });
  } else {
    items.push({ Icon: Handshake, text: t.aside.featureWholesale });
  }

  return (
    <ul className="space-y-1.5">
      {items.map(({ Icon, text }, i) => (
        <li key={i} className="flex max-w-full items-center gap-2 whitespace-nowrap text-[12.5px] font-semibold leading-5 tracking-[-0.005em] text-white/90">
          {/* A small gold medallion: a fine ring, a warm glint, the line's own mark. */}
          <span
            aria-hidden
            className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-200/25 to-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-300/40"
          >
            <Icon className="h-[11px] w-[11px]" strokeWidth={2.5} />
          </span>
          {/* Never cut on the site's own lines (they are written to fit); a long typed one ends in "…". */}
          <span className="min-w-0 truncate">{text}</span>
        </li>
      ))}
    </ul>
  );
}
