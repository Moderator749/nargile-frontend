import Link from "@/components/i18n/Link";
import { catalogMessages } from "@/lib/i18n/messages/catalog";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { getLocale, getMessages } from "@/lib/i18n/server";
import type { CategoryFamily } from "@/lib/categories";
import { categoryHref } from "@/lib/seo";

import { CURRENT, IDLE, PILL } from "./pillStyles";

/**
 * The category's family under its heading: "Tümü" (the group's own page),
 * then each of its kinds, the one on screen marked. Plain links in the
 * server's HTML, so every kind is a click — and a crawl — away from the group,
 * and the group from each kind. One scrolling line on a phone.
 */
/**
 * A group's chips in the order its buyers search, where that is not the
 * menu's: on /nargile-takimlari the kinds that bring the most searches and
 * sales first (2026-12-08 SEO plan), the rest after in menu order. A label
 * here replaces the category's name on its chip (Turkish pages only).
 */
const CHIP_ORDER: Record<string, { slug: string; tr?: string }[]> = {
  "nargile-takimlari": [
    { slug: "rus-takimlar" },
    { slug: "celik-takimlar" },
    { slug: "oduman" },
    { slug: "mr-wood" },
    { slug: "klasik-takimlar", tr: "Klasik / Kahveci Nargile Takımları" },
    { slug: "masaustu-takimlar" },
    { slug: "cantali-nargile-takimlari" },
  ],
};

export async function CategoryFamilyNav({ family, current }: { family: CategoryFamily; current: string }) {
  const [t, locale] = await Promise.all([getMessages(catalogMessages), getLocale()]);
  const order = CHIP_ORDER[family.group.slug] ?? [];
  const rank = (slug: string) => {
    const i = order.findIndex((o) => o.slug === slug);
    return i === -1 ? order.length : i;
  };
  const members = [...family.members].sort((a, b) => rank(a.slug) - rank(b.slug));
  const label = (slug: string, name: string) =>
    (locale === DEFAULT_LOCALE && order.find((o) => o.slug === slug)?.tr) || name;
  const links = [
    { slug: family.group.slug, name: t.familyAll },
    ...members.map((c) => ({ slug: c.slug, name: label(c.slug, c.name) })),
  ];
  return (
    <nav aria-label={t.family(family.group.name)} className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0">
      <ul className="flex gap-1.5 md:flex-wrap">
        {links.map(({ slug, name }) => {
          const here = slug === current;
          return (
            <li key={slug}>
              <Link
                href={categoryHref(slug)}
                aria-current={here ? "page" : undefined}
                className={`${PILL} ${here ? CURRENT : IDLE}`}
              >
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
