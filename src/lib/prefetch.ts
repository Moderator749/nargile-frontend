/**
 * Which links next/link may fetch ahead. Every link in view is prefetched, and
 * the chrome on every page (header, tab bar, cookie notice, perks bar, footer)
 * pointed at pages few visitors open from there — sign-in, cargo tracking,
 * contracts, the perks page — about 200 KB of a phone's data per page view
 * (Search Console traffic is ~90% mobile). These go on demand; the shop itself
 * (home, categories, products, brands, the catalogue, the cart) is still
 * fetched ahead, so a shopper's next tap opens at once.
 */
const ON_DEMAND = [
  "/login",
  "/register",
  "/sifremi-unuttum",
  "/sifre-yenile",
  "/account",
  "/orders",
  "/kargo-takip",
  "/sozlesmeler",
  "/bilgi",
  "/sss",
  "/magazalar",
  "/abonelikten-cik",
  "/admin",
];

/** Whether a site path (unprefixed, as the components write it) is fetched ahead by default. */
export function prefetchByDefault(path: string): boolean {
  const bare = path.split(/[?#]/)[0] ?? "";
  return !ON_DEMAND.some((root) => bare === root || bare.startsWith(`${root}/`));
}

/**
 * Pages fetched on the shopper's intent (pointer over, finger down, focus)
 * rather than on sight. Both are static, so next/link's sight-prefetch takes
 * the whole page: the homepage (~111 KB) from the logo and the catalogue
 * (~72 KB) from the tab bar, on every page view — an empty /cart on a phone
 * spent its first second on them (Lighthouse, 2026-12-07). The categories and
 * products (a ~1 KB shell each) still go on sight. /toptan-satis (the
 * footer's link on every page) is a page few visitors open: on intent too.
 */
const ON_INTENT = ["/", "/catalog", "/toptan-satis", "/rehber"];

/** Whether a site path is prefetched on intent instead of on sight. */
export function prefetchOnIntent(path: string): boolean {
  const bare = path.split(/[?#]/)[0] ?? "";
  return ON_INTENT.includes(bare);
}
