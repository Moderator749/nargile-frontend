"use client";

import { Banknote, Check, Coins, Handshake, Percent, Truck, type LucideIcon } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { useShippingPerks } from "@/hooks/useShippingPerks";
import { useStoreParameters } from "@/hooks/useStoreParameters";
import { homeMessages } from "@/lib/i18n/messages/home";
import { bandText } from "@/lib/storeAdvantages";
import { rateRange } from "@/lib/storeParameters";

interface Item {
  Icon: LucideIcon;
  text: string;
  /** The figure inside `text` to set apart ("%5 – %8", "3.000 TL"); none for a typed line. */
  figure?: string;
  /** The amounts it holds for, closing `text` in smaller type ("20.000–29.999 TL"). */
  band?: string;
}

/**
 * One line, its figure set apart: the figure in a warm near-white, semibold
 * with tabular numerals; the words around it lighter and quieter. The figure
 * is found inside the translated sentence, so it is emphasised wherever each
 * language puts it.
 */
function Line({ text, figure, band }: { text: string; figure?: string; band?: string }) {
  if (band && text.endsWith(band)) {
    return (
      <span className="flex min-w-0 items-baseline gap-1">
        <Line text={text.slice(0, -band.length).trimEnd()} figure={figure} />
        <span dir="ltr" className="shrink-0 text-[10.5px] tabular-nums tracking-tight text-white/75">
          {band}
        </span>
      </span>
    );
  }
  const at = figure ? text.indexOf(figure) : -1;
  if (!figure || at < 0) return <span className="min-w-0 truncate font-normal text-white/85">{text}</span>;
  return (
    <span className="min-w-0 truncate font-normal text-white/85">
      {text.slice(0, at)}
      {/* Isolated left-to-right, so "5% – 8%" keeps its order inside an Arabic line. */}
      <span dir="ltr" className="font-semibold tabular-nums text-amber-50 [unicode-bidi:isolate]">
        {figure}
      </span>
      {text.slice(at + figure.length)}
    </span>
  );
}

/**
 * The advantages card's short lines: the shop's money-saving rules as
 * "Parametreler" sets them today, each one line long. For a retail shopper,
 * the basket ("ciro") discount and the havale/EFT discount (each as its
 * range of rates), the SultanPuan rate with the order total it holds for, and the free-shipping threshold; a rule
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

  const items: Item[] = [];
  if (lines?.length) {
    items.push(...lines.map((text) => ({ Icon: Check, text })));
  } else if (show) {
    const volume = rateRange(params.volume_tiers, locale);
    const transfer = rateRange(params.bank_transfer_tiers, locale);
    if (volume) items.push({ Icon: Percent, text: t.aside.featureVolume(volume), figure: volume });
    if (transfer) items.push({ Icon: Banknote, text: t.aside.featureTransfer(transfer), figure: transfer });
    if (params.loyalty.enabled && rate > 0) {
      const percent = t.percent(rate);
      const band = bandText(params.loyalty.band_min, params.loyalty.band_max);
      items.push({ Icon: Coins, text: t.aside.featureLoyalty(percent, band), figure: percent, band });
    }
    items.push({ Icon: Truck, text: t.aside.featureShipping(thresholdTl), figure: thresholdTl });
  } else {
    items.push({ Icon: Handshake, text: t.aside.featureWholesale });
  }

  return (
    <ul className="space-y-2">
      {items.map(({ Icon, text, figure, band }, i) => (
        <li key={i} className="flex max-w-full items-center gap-2 whitespace-nowrap text-[12.5px] leading-5 tracking-[-0.005em]">
          {/* A small gold medallion: a fine ring, a warm glint, the line's own mark. */}
          <span
            aria-hidden
            className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-200/25 to-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-300/40"
          >
            <Icon className="h-[11px] w-[11px]" strokeWidth={2.5} />
          </span>
          <Line text={text} figure={figure} band={band} />
        </li>
      ))}
    </ul>
  );
}
