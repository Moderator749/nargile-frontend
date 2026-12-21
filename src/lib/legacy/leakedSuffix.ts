/**
 * An address crawlers took from a page's own data with a list index stuck on
 * (/toptan-satis-5, /rehber-6, /sozlesmeler/cerez-politikasi-8,
 * /bilgi/iptal-ve-iade-kosullari-4, /blog/<article>-2): the keys of linked
 * lists were `${href}-${i}` until 2026-12-10 (now `${i}:${href}`), and Search
 * Console still asks for them (2026-12-21). src/proxy.ts sends each to the
 * page meant, in one 301 — only where the suffix cannot be a real address: one
 * of the storefront's own top-level pages, or a document section, whose slugs
 * never end in "-<n>" (legacyPages.test.mjs) — the guides (from the database)
 * aside, which the proxy asks the API about first (`guide`).
 *
 * Pure, so `npm test` reads it as is.
 */

/** The sections whose pages are the shop's own documents (no product, no category). */
export const SUFFIX_SECTIONS: ReadonlySet<string> = new Set(["sozlesmeler", "bilgi", "blog", "rehber"]);
/** "<address>-<n>", n one or two digits. */
export const LEAKED_SUFFIX = /^(.+?)-\d{1,2}$/;
const SLUG = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

/** Where a leaked address goes (no language prefix), and whether it is a guide's, to be checked first; null when it is not one. */
export function leakedTarget(path: string, rootRoutes: ReadonlySet<string>): { target: string; guide: string | null } | null {
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 1) {
    const base = LEAKED_SUFFIX.exec(segments[0])?.[1];
    return base && rootRoutes.has(base) && !rootRoutes.has(segments[0]) ? { target: `/${base}`, guide: null } : null;
  }
  if (segments.length !== 2 || !SUFFIX_SECTIONS.has(segments[0])) return null;
  const base = LEAKED_SUFFIX.exec(segments[1])?.[1];
  if (!base || !SLUG.test(base)) return null;
  return { target: `/${segments[0]}/${base}`, guide: segments[0] === "rehber" ? segments[1] : null };
}
