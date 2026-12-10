import { ChevronLeft, ChevronRight } from "lucide-react";

import Link from "@/components/i18n/Link";
import { pageHref, pagerItems } from "@/lib/catalogPager";
import type { Locale } from "@/lib/i18n/config";

const WORDS: Record<Locale, { nav: string; page: (n: number) => string; prev: string; next: string }> = {
  tr: { nav: "Sayfalar", page: (n) => `Sayfa ${n}`, prev: "Önceki sayfa", next: "Sonraki sayfa" },
  en: { nav: "Pages", page: (n) => `Page ${n}`, prev: "Previous page", next: "Next page" },
  ar: { nav: "الصفحات", page: (n) => `صفحة ${n}`, prev: "الصفحة السابقة", next: "الصفحة التالية" },
};

const cell =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors duration-200";
const idle = `${cell} border-border bg-white text-neutral-800 hover:border-neutral-900 dark:bg-transparent dark:text-neutral-200 dark:hover:border-white`;
const here = `${cell} border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900`;

/**
 * A category's numbered pages (lib/catalogPager) as plain links under its
 * grid, in the server's HTML: how a crawler reaches the products past the first
 * page. Drawn with the page, below the products, so nothing moves for it (no CLS).
 */
export function CatalogPager({ base, current, last, locale }: { base: string; current: number; last: number; locale: Locale }) {
  const w = WORDS[locale];
  return (
    <nav aria-label={w.nav} className="flex justify-center px-4 pb-10">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {current > 1 && (
          <li>
            <Link href={pageHref(base, current - 1)} prefetch={false} rel="prev" aria-label={w.prev} className={idle}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        )}
        {pagerItems(current, last).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-neutral-400">
              …
            </li>
          ) : (
            <li key={item}>
              {item === current ? (
                <span aria-current="page" aria-label={w.page(item)} className={here}>
                  {item}
                </span>
              ) : (
                <Link href={pageHref(base, item)} prefetch={false} aria-label={w.page(item)} className={idle}>
                  {item}
                </Link>
              )}
            </li>
          ),
        )}
        {current < last && (
          <li>
            <Link href={pageHref(base, current + 1)} prefetch={false} rel="next" aria-label={w.next} className={idle}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
