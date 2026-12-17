/**
 * "Sizin İçin Seçtiklerimiz": a grid of three rows of five on a desktop, so a
 * page holds fifteen products. More than fifteen picked: the arrows under the
 * grid turn the page, fifteen at a time.
 */
export const CURATED_PER_ROW = 5;
export const CURATED_ROWS = 3;
export const CURATED_PAGE_SIZE = CURATED_PER_ROW * CURATED_ROWS;
/** The server's bound (app.schemas.homepage.PICKS_MAX): two full pages. */
export const CURATED_MAX = CURATED_PAGE_SIZE * 2;

/** The list cut into pages of `size`; the last one may be short. Never empty pages. */
export function curatedPages<T>(items: readonly T[], size: number = CURATED_PAGE_SIZE): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}

/** Where the n-th pick (0-based) lands: its page, and its row on a five-across desktop. */
export function curatedSlot(index: number): { page: number; row: number } {
  return {
    page: Math.floor(index / CURATED_PAGE_SIZE) + 1,
    row: Math.floor((index % CURATED_PAGE_SIZE) / CURATED_PER_ROW) + 1,
  };
}
