import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";

import Link from "@/components/i18n/Link";
import { pageHref, pagerItems } from "@/lib/catalogPager";
import type { Locale } from "@/lib/i18n/config";

const WORDS: Record<Locale, { nav: string; page: (n: number) => string; prev: string; next: string }> = {
  tr: { nav: "Sayfalar", page: (n) => `Sayfa ${n}`, prev: "Önceki sayfa", next: "Sonraki sayfa" },
  en: { nav: "Pages", page: (n) => `Page ${n}`, prev: "Previous page", next: "Next page" },
  ar: { nav: "الصفحات", page: (n) => `صفحة ${n}`, prev: "الصفحة السابقة", next: "الصفحة التالية" },
};

/** Every box of the row: one height, round, its content in the middle. A number's box grows with its digits. */
const box = "inline-flex h-9 min-w-9 items-center justify-center rounded-full border text-sm font-medium tabular-nums";
const idle = `${box} border-border bg-white text-neutral-800 transition-colors duration-200 hover:border-neutral-900 dark:bg-transparent dark:text-neutral-200 dark:hover:border-white`;
const here = `${box} border-neutral-900 bg-neutral-900 px-2.5 text-white dark:border-white dark:bg-white dark:text-neutral-900`;
const dots = `${box} border-transparent bg-neutral-100 text-neutral-500 dark:bg-white/5 dark:text-neutral-400`;

/**
 * A category's numbered pages (lib/catalogPager) as plain links under its
 * grid, in the server's HTML: how a crawler reaches the products past the first
 * page. Drawn with the page, below the products, so nothing moves for it (no CLS).
 */
export function CatalogPager({ base, current, last, locale }: { base: string; current: number; last: number; locale: Locale }) {
  const w = WORDS[locale];
  return (
    // Its own top padding, as every block under the grid has: the "Daha fazla" button ends right above it.
    <nav aria-label={w.nav} className="flex justify-center pt-6 pb-10">
      <ul className="flex flex-wrap items-center justify-center gap-2 max-[359px]:gap-1">
        {current > 1 && (
          <li className="flex">
            <Link href={pageHref(base, current - 1)} prefetch={false} rel="prev" aria-label={w.prev} className={idle}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        )}
        {pagerItems(current, last).map(({ page, narrow, wide }, i) => {
          const shown = narrow && wide ? "flex" : narrow ? "flex sm:hidden" : "flex max-sm:hidden";
          return page === null ? (
            <li key={`gap-${i}`} aria-hidden="true" className={shown}>
              <span className={dots}>
                <Ellipsis className="h-4 w-4" />
              </span>
            </li>
          ) : (
            <li key={page} className={shown}>
              {page === current ? (
                <span aria-current="page" aria-label={w.page(page)} className={here}>
                  {page}
                </span>
              ) : (
                <Link href={pageHref(base, page)} prefetch={false} aria-label={w.page(page)} className={`${idle} px-2.5`}>
                  {page}
                </Link>
              )}
            </li>
          );
        })}
        {current < last && (
          <li className="flex">
            <Link href={pageHref(base, current + 1)} prefetch={false} rel="next" aria-label={w.next} className={idle}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
