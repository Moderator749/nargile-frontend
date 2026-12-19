"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { readStoreParameters } from "@/hooks/useStoreParameters";
import { LOCALES } from "@/lib/i18n/config";
import { snowHiddenOn } from "@/lib/snowfall";

// The canvas and its loop load only once the snow is actually going to fall:
// a visitor with reduced motion, or the switch off, never downloads them.
const SnowCanvas = dynamic(() => import("./SnowCanvas"), { ssr: false });

function withoutLocale(path: string): string {
  const first = path.split("/")[1];
  return (LOCALES as readonly string[]).includes(first) ? path.slice(first.length + 1) || "/" : path;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The operating system's "reduce motion", followed live. */
function useReducedMotion(): boolean {
  // Assume reduced until known: nothing falls before the first effect runs.
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * "Yılbaşı Kar Efekti": a light snowfall over the storefront, switched from
 * the panel (Parametreler). Mounted by StorefrontChrome only, so no /admin page
 * ever has it. It starts after the page has settled (an idle moment) and only
 * once the live parameters say it is on, so turning it off in January leaves
 * no flash of snow; it stays off with reduced motion and on the basket and
 * payment steps. Native dialogs (login, drawers, the cart's sheets) sit in the
 * browser's top layer and popups use z-60 and up, so it always stays behind them.
 */
export function SnowEffect() {
  const path = withoutLocale(usePathname() ?? "/");
  const reduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let live = true;
    const start = () => {
      readStoreParameters()
        .then((p) => {
          if (live) setEnabled(p.snow_effect_enabled !== false);
        })
        .catch(() => {
          // Decorative: no answer, no snow.
        });
    };
    // Out of the way of the page's own first work (LCP, hydration).
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 1200);
    return () => {
      live = false;
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);

  if (!enabled || reduced || snowHiddenOn(path)) return null;
  return <SnowCanvas />;
}
