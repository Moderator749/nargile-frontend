"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { INTERNAL_TRAFFIC_KEY, readConsent } from "@/lib/consent";
import { VIEW_DELAY_MS, sendView, shouldCount } from "@/lib/viewBeacon";

function internal(): boolean {
  try {
    return localStorage.getItem(INTERNAL_TRAFFIC_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Counts each storefront page a visitor opens, for Raporlar's "En Çok İlgi
 * Gören" (lib/viewBeacon). Once per address: a client-side navigation counts
 * the new page, a re-render does not. Draws nothing.
 */
export function ViewBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    const timer = window.setTimeout(() => {
      const context = {
        path: pathname,
        internal: internal(),
        automated: navigator.webdriver === true,
        consent: readConsent(),
      };
      if (shouldCount(context)) sendView(pathname);
    }, VIEW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
