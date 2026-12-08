"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * The address's query string, without `useSearchParams`.
 *
 * On a statically rendered page `useSearchParams` bails its whole Suspense
 * boundary out to client rendering: the server's HTML carries a
 * BAILOUT_TO_CLIENT_SIDE_RENDERING marker and only the fallback. For the
 * category column that fallback was an empty skeleton, so every category and
 * brand link was missing from the HTML a crawler first reads (2026-12-08).
 *
 * This reads `window.location.search` instead: empty on the server and during
 * hydration (so the HTML and the first client render agree), the real query
 * right after. It follows the back/forward buttons (popstate) and the app
 * router's own navigations, which go through history.pushState/replaceState —
 * wrapped once here to announce the change (after the call, on a microtask, so
 * no update is ever scheduled from inside React's own effects).
 */

const CHANGE = "nm:locationchange";
let wrapped = false;

function wrapHistory() {
  if (wrapped || typeof window === "undefined") return;
  wrapped = true;
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];
    window.history[method] = function (this: History, ...args: Parameters<History["pushState"]>) {
      const result = original.apply(this, args);
      queueMicrotask(() => window.dispatchEvent(new Event(CHANGE)));
      return result;
    } as History[typeof method];
  }
}

function subscribe(onChange: () => void) {
  wrapHistory();
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

const clientSearch = () => window.location.search;
const serverSearch = () => "";

/** The current query string ("" on the server and while hydrating). */
export function useLocationSearchString(): string {
  return useSyncExternalStore(subscribe, clientSearch, serverSearch);
}

/** The current query as URLSearchParams (a new object only when it changes). */
export function useLocationSearch(): URLSearchParams {
  const search = useLocationSearchString();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const yes = () => true;
const no = () => false;

/**
 * False on the server and while hydrating, true once the address has been
 * read: a reader that acts on the query (the catalog's UrlWatcher) waits for
 * it, so the empty query of the first render is never taken for the address's.
 */
export function useLocationReady(): boolean {
  return useSyncExternalStore(subscribe, yes, no);
}
