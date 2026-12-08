"use client";

import { useRouter } from "next/navigation";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { usePagePath } from "@/components/i18n/navigation";
import Link from "@/components/i18n/Link";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { localePath } from "@/lib/i18n/config";
import { navLabel, type ResolvedNav } from "@/lib/storefrontNav";

/**
 * One line of text per category, on the page itself: no box, no shadow, a
 * hairline between rows (on the <li>, so the last one goes without). Hover
 * brings the shop's red into the text and lifts the row to white — the page is
 * #f5f5f7, so a grey wash would not show.
 */
const ROW =
  "group flex w-full items-center justify-between gap-2 px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
const ITEM = `${ROW} text-gray-700 hover:bg-white hover:text-red-700 dark:text-neutral-300 dark:hover:bg-white/[0.04] dark:hover:text-red-400`;

/** The row the visitor is already on: in red, on the same faint wash. */
const CURRENT = `${ROW} bg-white text-red-700 dark:bg-white/[0.04] dark:text-red-400`;
/** An entry the admin marked red ("Kırmızı vurgula": the deals). */
const ACCENT = `${ROW} text-red-700 hover:bg-white dark:text-red-400 dark:hover:bg-white/[0.04]`;

/**
 * The category column's list.
 *
 * Shared by the sidebar and the phone drawer so the two cannot drift apart.
 * The row the visitor is on is marked — matched on the path for a category page
 * and on the search for a brand, which is how those entries link.
 *
 * Fetched ahead on the shopper's intent (pointer over, finger down, focus),
 * not on sight: each row is a whole category page (~75–80 KB), and the open
 * column put about 2 MB of them on the wire of every /mr-wood view on a
 * desktop (Lighthouse, 2026-12-07). Same pattern as lib/prefetch's ON_INTENT.
 */
export function CategoryList({
  items,
  onNavigate,
}: {
  items: ResolvedNav[];
  /** Close the drawer on a tap; the sidebar has nothing to close. */
  onNavigate?: () => void;
}) {
  // Without its language (/en/cart is /cart), as every check below expects.
  const pathname = usePagePath();
  const locale = useLocale();
  // The search a brand row links with (?q=), read from the address without
  // useSearchParams: that hook bails a static page out to client rendering,
  // which left this whole list — every category and brand link — out of the
  // server's HTML (2026-12-08). On the server, and on the first paint, there
  // is no query: only a brand row's highlight waits for the browser.
  const query = useLocationSearch().get("q");
  const router = useRouter();
  // prefetch={false} also stops next/link's own hover prefetch: done here instead.
  const warm = (href: string) => router.prefetch(localePath(locale, href));

  const isCurrent = ({ href }: ResolvedNav) => {
    const [path, search] = href.split("?");
    if (path !== pathname) return false;
    if (!search) return true;
    return new URLSearchParams(search).get("q") === query;
  };

  return (
    <ul>
      {items.map((item, i) => {
        const current = isCurrent(item);
        const label = navLabel(item, locale);
        return (
          <li key={`${item.href}-${i}`} className="border-b border-border last:border-0">
            <Link
              href={item.href}
              prefetch={false}
              onPointerEnter={() => warm(item.href)}
              onTouchStart={() => warm(item.href)}
              onFocus={() => warm(item.href)}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={current ? CURRENT : item.accent ? ACCENT : ITEM}
            >
              {/* No trailing ">": a row is a link to its page, and none opens a sub-menu. */}
              <span className="min-w-0 truncate" title={label}>
                {label}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
