"use client";

import { useSyncExternalStore } from "react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { SATURDAY_CUTOFF_HOUR, SHIPPING_CUTOFF_HOUR, dispatchCutoff } from "@/lib/cartRecovery";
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
  const shown = cutoff === undefined ? t.trustFast : cutoff === null ? t.dispatchNext : t.dispatchToday(cutoff);
  // Every wording it can take, stacked in one grid cell: the cell is as wide as
  // the longest from the first (server) frame, so the browser's swap from
  // "Hızlı Teslimat" to the cutoff line moves nothing after it (it pushed
  // "14 Gün İade Hakkı" along: CLS, 2026-12-10). Only the current one is seen.
  const all = [t.trustFast, t.dispatchNext, t.dispatchToday(SHIPPING_CUTOFF_HOUR), t.dispatchToday(SATURDAY_CUTOFF_HOUR)];
  return (
    <span className="inline-grid">
      {all.map((text) => (
        <span key={text} className={`col-start-1 row-start-1 ${text === shown ? "" : "invisible"}`} aria-hidden={text === shown ? undefined : true}>
          {text}
        </span>
      ))}
      {!all.includes(shown) && <span className="col-start-1 row-start-1">{shown}</span>}
    </span>
  );
}
