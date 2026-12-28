"use client";

import { Cookie } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import Link from "@/components/i18n/Link";
import { usePagePath } from "@/components/i18n/navigation";
import {
  CONSENT_OPEN_EVENT,
  readConsent,
  saveConsent,
  subscribeConsent,
  type ConsentChoice,
} from "@/lib/consent";
import { consentMessages } from "@/lib/i18n/messages/consent";
import { legalHref } from "@/lib/legalPages";

/** Not over the basket and checkout: nothing is tracked there until the visitor chooses (denied by default). */
const HIDDEN_ON = ["/cart", "/sepet", "/checkout", "/odeme"];

/** On the server and before hydration nothing is known yet: the banner is not drawn, so it never flashes. */
const UNKNOWN = "unknown" as const;
const serverSnapshot = () => UNKNOWN;

/** Both choices alike: the size, the place, the letters. */
const BUTTON =
  "inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3 text-[13px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 md:h-10 md:rounded-xl md:text-sm";
const POLICY_LINK =
  "font-semibold text-neutral-900 underline underline-offset-2 transition-colors duration-200 hover:text-red-600 dark:text-white dark:hover:text-red-400";

/**
 * KVKK cookie consent: never over the page itself (no overlay, nothing
 * blocked) until the visitor picks one of two. On a phone, a strip of two
 * lines in the bottom tab bar's own place, as tall as the bar: it covers no
 * product, and the bar is back with the choice (2026-12-29: a box there took
 * a third of the first screen, most of a product's photo with it). From md a
 * card in the bottom start corner, away from the WhatsApp button in the
 * other. Fixed, so it shifts nothing (no CLS). The footer's "Çerez
 * Tercihleri" opens it again.
 */
export function CookieConsentBanner() {
  const m = useMessages(consentMessages);
  const path = usePagePath();
  const stored = useSyncExternalStore<ConsentChoice | null | typeof UNKNOWN>(subscribeConsent, readConsent, serverSnapshot);
  const [reopened, setReopened] = useState(false);
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    const open = () => {
      setReopened(true);
      // The visitor asked for it: take them to it.
      requestAnimationFrame(() => card.current?.focus());
    };
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  const hiddenHere = HIDDEN_ON.some((p) => path === p || path.startsWith(`${p}/`));
  if (stored === UNKNOWN || (stored !== null && !reopened) || (hiddenHere && !reopened)) return null;

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setReopened(false);
  };

  return (
    <section
      ref={card}
      tabIndex={-1}
      role="region"
      aria-labelledby="cookie-consent-title"
      className="fixed inset-x-0 bottom-0 z-50 flex min-h-[calc(4rem+1px+env(safe-area-inset-bottom,0px))] flex-col justify-center gap-1 border-t border-gray-200 bg-white px-3 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] pt-1.5 shadow-[0_-8px_16px_-12px_rgb(0_0_0/0.35)] outline-none motion-safe:animate-[toast-in_200ms_ease-out] md:inset-x-auto md:start-6 md:bottom-6 md:block md:min-h-0 md:w-[30rem] md:rounded-2xl md:border md:bg-white/95 md:p-5 md:shadow-xl md:shadow-black/10 md:backdrop-blur-md dark:border-border dark:bg-neutral-900 md:dark:bg-neutral-900/95 md:dark:shadow-black/40 print:hidden"
    >
      <h2 id="cookie-consent-title" className="flex items-center gap-2 text-sm font-bold text-neutral-900 max-md:sr-only dark:text-white">
        <Cookie className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
        {m.title}
      </h2>
      <p className="text-center text-xs leading-4 text-neutral-600 md:hidden dark:text-neutral-300">
        {m.short}{" "}
        <Link href={legalHref("COOKIES")} aria-label={`${m.details}: ${m.policy}`} className={POLICY_LINK}>
          {m.details}
        </Link>
      </p>
      <p className="mt-2 text-[13px] leading-5 text-neutral-600 max-md:hidden dark:text-neutral-300">
        {m.before}
        <Link href={legalHref("COOKIES")} className={POLICY_LINK}>
          {m.policy}
        </Link>
        {m.after}
      </p>
      {/* KVKK: refusing is as easy as accepting — the same size, place and
          text, a real button either way. Only the colour leads: solid red
          for "Tümünü Kabul Et", a quiet grey for "Yalnızca Gerekli Çerezler". */}
      <div className="flex gap-2 md:mt-4">
        <button type="button" onClick={() => choose("denied")} className={`${BUTTON} bg-neutral-200/70 font-medium text-neutral-700 hover:bg-neutral-200 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15 dark:hover:text-white`}>
          <span className="md:hidden">{m.necessaryShort}</span>
          <span className="max-md:hidden">{m.necessaryOnly}</span>
        </button>
        <button type="button" onClick={() => choose("granted")} className={`${BUTTON} bg-red-600 font-semibold text-white shadow-red-600/25 hover:bg-red-700 md:shadow-md dark:shadow-red-950/40`}>
          {m.acceptAll}
        </button>
      </div>
    </section>
  );
}
