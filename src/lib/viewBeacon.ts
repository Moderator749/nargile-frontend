/**
 * The shop's own view counter ("En Çok İlgi Gören Sayfa ve Ürünler" in
 * Raporlar): which page a visitor opened, sent once per page to the backend
 * (app/services/page_views.py), which decides what it counts — a category, a
 * brand, a product or one of the shop's own pages — and drops bots and
 * reloads. Nothing is stored in the browser and nothing about the visitor is
 * sent: the path alone. Pages served from the cache are counted too, since
 * the beacon runs in the browser after the page is on screen.
 */

/** lib/config's API_PROXY_PATH + /track/view (kept free of imports for `npm test`). */
export const VIEW_ENDPOINT = "/api/backend/api/v1/track/view";

/** Waits this long after a page opens: a visit left at once is not a view. */
export const VIEW_DELAY_MS = 1_000;

// Pages that are a step of buying or of an account, not something to look at:
// the server would drop them anyway; not sending them saves the request.
const NOT_COUNTED = new Set([
  "abonelikten-cik", "account", "admin", "cart", "checkout", "erisim-kisitli", "login", "onizleme", "orders",
  "register", "sifre-yenile", "sifremi-unuttum",
]);
const LOCALES = new Set(["tr", "en", "ar"]);

export interface ViewContext {
  path: string;
  /** This browser is the team's (lib/consent INTERNAL_TRAFFIC_KEY). */
  internal: boolean;
  /** navigator.webdriver: a test runner, Lighthouse, a scraper. */
  automated: boolean;
  /** The cookie banner's choice; only an explicit "denied" keeps the count off. */
  consent: "granted" | "denied" | null;
}

export function shouldCount({ path, internal, automated, consent }: ViewContext): boolean {
  if (internal || automated || consent === "denied") return false;
  if (!path.startsWith("/")) return false;
  const parts = path.split("?")[0].split("/").filter(Boolean);
  const first = parts[0] && LOCALES.has(parts[0]) ? parts[1] : parts[0];
  return !(first && NOT_COUNTED.has(first));
}

/** The beacon's body: JSON, sent as text/plain so the browser needs no preflight. */
export function viewPayload(path: string): string {
  return JSON.stringify({ path: path.split("#")[0].split("?")[0] });
}

/** Sends the view, without waiting and without ever failing the page. */
export function sendView(path: string): void {
  const body = viewPayload(path);
  try {
    if (navigator.sendBeacon?.(VIEW_ENDPOINT, new Blob([body], { type: "text/plain;charset=UTF-8" }))) return;
  } catch {
    // Fall through to fetch.
  }
  fetch(VIEW_ENDPOINT, {
    method: "POST",
    body,
    keepalive: true,
    headers: { "content-type": "text/plain;charset=UTF-8" },
  }).catch(() => undefined);
}
