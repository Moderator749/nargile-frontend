/**
 * A category's numbered pages for crawlers and readers alike: /<slug> is page
 * one, /<slug>?page=2 … the next CATALOG_PAGE_SIZE products each, every one a
 * page of its own (200, its own canonical) with plain <a> links between them.
 * "Daha fazla ürün göster" still adds the next products in place; the numbers
 * are how a crawler (which clicks no button) reaches the 49th product on.
 *
 * The proxy rewrites /<slug>?page=N to the internal route /<slug>/sayfa/N, so
 * both the first page and the others stay cached (ISR): a page that read its
 * own search parameters would be rendered anew on every request.
 *
 * Kept free of imports so `npm test` runs it as is.
 */

export const PAGE_PARAM = "page";
/** The internal route segment the proxy rewrites ?page=N to (never linked). */
export const PAGE_SEGMENT = "sayfa";
/** Past this, a "page" is not one of ours (an old store's, a scanner's). */
const MAX_PAGE = 999;

/** A page number worth its own page: 2…999 written plainly ("2", not "02" or "2.0"); else null. */
export function parsePage(value: string | null | undefined): number | null {
  if (!value || !/^[1-9]\d{0,2}$/.test(value)) return null;
  const n = Number(value);
  return n >= 2 && n <= MAX_PAGE ? n : null;
}

/** How many pages a listing of `total` products fills; at least one. */
export function lastPage(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** The address of page `n` of the listing at `base` (page one is the bare address). */
export function pageHref(base: string, n: number): string {
  return n <= 1 ? base : `${base}?${PAGE_PARAM}=${n}`;
}

/** One box of the pager: a page number, or the "…" in place of the numbers left out (`page` null). */
export interface PagerItem {
  page: number | null;
  /** Shown on a phone, where the pager is one row whatever the page. */
  narrow: boolean;
  /** Shown from 640 px up. */
  wide: boolean;
}

/**
 * The pager's boxes, in order. Wide: every number up to 9 pages, else the
 * first, the last and two either side of the current one. On a phone at most
 * five of them (seven with the arrows, what 360 px holds): the first, the last
 * and the current one, or three in a row at either end.
 *
 * A phone only ever hides numbers the wide row has, so the HTML carries every
 * link on every screen and a crawler's way through the pages is the same.
 */
export function pagerItems(current: number, last: number): PagerItem[] {
  const wide = last <= 9 ? null : new Set([1, last, current - 2, current - 1, current, current + 1, current + 2]);
  const narrow = last <= 5 ? null : new Set([1, last, ...(current <= 3 ? [2, 3] : current >= last - 2 ? [last - 2, last - 1] : [current])]);
  const out: PagerItem[] = [];
  let before = { narrow: true, wide: true };
  for (let n = 1; n <= last; n++) {
    const on = { narrow: narrow?.has(n) ?? true, wide: wide?.has(n) ?? true };
    // The first number a screen leaves out puts the "…" there; those after it add nothing.
    const gap = { page: null, narrow: before.narrow && !on.narrow, wide: before.wide && !on.wide };
    if (gap.narrow || gap.wide) out.push(gap);
    if (on.wide) out.push({ page: n, ...on });
    before = on;
  }
  return out;
}
