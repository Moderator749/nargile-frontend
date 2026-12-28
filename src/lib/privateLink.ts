/**
 * The pages a one-time link opens (?token=…), sent by e-mail or SMS: a new
 * password, a guest's payment details, an order's reviews, an unsubscribe.
 * Whoever holds the address holds the key, and Google Analytics and Microsoft
 * Clarity read the whole address of the page they run on — on opening, on
 * every client-side navigation, on Back, and as the next page's referrer
 * (2026-12-27 audit: the keys were in GA4's page_location). So:
 *
 * - neither is on these pages (components/analytics/SiteAnalytics), nor
 *   starts anywhere the address carries a token (ANALYTICS_ALLOWED);
 * - a link or the search leads out of them with a full page load
 *   (`leaveWithFullLoad`): the shop's other pages are measured as ever, in a
 *   document of their own, and Back brings back one without analytics;
 * - the next page is told where the visitor came from without the address
 *   (Referrer-Policy, next.config.ts).
 *
 * The key stays in the address bar: a payment page is reloaded and bookmarked.
 *
 * No path aliases here: `npm test` and next.config.ts read this file as it is.
 */

const PRIVATE_LINKS: ReadonlySet<string> = new Set(["/sifre-yenile", "/order/payment-info", "/yorum", "/abonelikten-cik"]);

/** The query parameter every one-time link carries its key in. */
export const TOKEN_PARAM = "token";

declare global {
  interface Window {
    /** This document has shown a one-time link's page: no analytics in it from then on. */
    __analyticsOff?: boolean;
  }
}

/** Whether a page is one a one-time link opens; `path` without its language (usePagePath). */
export const isPrivateLink = (path: string): boolean => PRIVATE_LINKS.has(path.replace(/\/+$/, ""));

/**
 * The condition the analytics' inline scripts start under, as script text:
 * not in a document that has shown a one-time link's page, and not at an
 * address with a token in it, whichever page that is — which settles it for
 * the document, so that Back to that address finds nothing listening.
 */
export const ANALYTICS_ALLOWED =
  `(function(w){if(/[?&]${TOKEN_PARAM}=/i.test(w.location.search))w.__analyticsOff=true;return !w.__analyticsOff})(window)`;

/** What `leaveWithFullLoad` needs of a click, a link and the page. */
interface Click {
  defaultPrevented: boolean;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}
interface Address {
  origin: string;
  pathname: string;
  search: string;
}

/** Whether a click opens another page of the shop in this tab (not a new tab, a download or a place on this page). */
export function opensPage(click: Click, link: Address & { target: string; hash: string; download: string }, page: Address): boolean {
  if (click.defaultPrevented || click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return false;
  if ((link.target && link.target !== "_self") || link.download || link.origin !== page.origin) return false;
  return !(link.hash && link.pathname === page.pathname && link.search === page.search);
}

/**
 * On a one-time link's page: a link or the search opens the next page with a
 * full load, as a browser does by itself — the router, listening below, never
 * hears of it. Returns what undoes it.
 */
export function leaveWithFullLoad(): () => void {
  window.__analyticsOff = true;
  const onClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (link && opensPage(event, link, window.location)) event.stopPropagation();
  };
  const onSubmit = (event: SubmitEvent) => {
    // The header's search (next/form), a plain GET form; the page's own forms name no action.
    const form = event.target;
    if (form instanceof HTMLFormElement && form.hasAttribute("action") && form.method === "get") event.stopPropagation();
  };
  window.addEventListener("click", onClick, true);
  window.addEventListener("submit", onSubmit, true);
  return () => {
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("submit", onSubmit, true);
  };
}
