"use client";

import { useSyncExternalStore } from "react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { dispatchCutoff } from "@/lib/cartRecovery";
import { productMessages } from "@/lib/i18n/messages/product";

/** Once a minute: the cutoff passes on the hour, and a page can stay open a while. */
const everyMinute = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
};
/** On the server (and in the cached page) the clock is unknown: "Hızlı Teslimat" until the browser says. */
const unknown = () => undefined;

/**
 * When an order placed now leaves, on İstanbul's clock: "16:00'ya kadar verilen
 * sipariş bugün kargoda" (12:00 on Saturday), else "İlk sevkiyatta kargoda".
 * Worked out in the browser only, so a page cached at 15:59 never says "today"
 * at 17:00, and the server's markup never disagrees with the browser's.
 */
export function DispatchNote() {
  const t = useMessages(productMessages);
  const cutoff = useSyncExternalStore(everyMinute, dispatchCutoff, unknown);
  if (cutoff === undefined) return <>{t.trustFast}</>;
  return <>{cutoff === null ? t.dispatchNext : t.dispatchToday(cutoff)}</>;
}
