import Link from "@/components/i18n/Link";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { PAGE_CONTAINER } from "@/lib/layout";
import { categoryHref } from "@/lib/seo";
import type { Category } from "@/types";

/**
 * The shop's main categories as plain links in the homepage's own HTML, each
 * with the words it is searched by (2026-12-08 SEO diagnosis: the homepage
 * linked /rus-takimlar, /celik-takimlar, /siseler and /masaustu-takimlar
 * nowhere in its HTML, and itself competed for "nargile takımı").
 *
 * Under everything else, above the footer: nothing on the page moves for it
 * (no CLS), and the visual sections the admin arranges stay as they are. A
 * category that is not visible (inactive, or hidden from the visitor's group)
 * is left out.
 */
const LINKS: { slug: string; tr: string }[] = [
  { slug: "nargile-takimlari", tr: "Nargile Takımları" },
  { slug: "rus-takimlar", tr: "Rus Nargile Takımları" },
  { slug: "celik-takimlar", tr: "Çelik Nargile Takımları" },
  { slug: "klasik-takimlar", tr: "Klasik ve Kahveci Nargile Takımları" },
  { slug: "masaustu-takimlar", tr: "Masaüstü Nargile Takımları" },
  { slug: "cantali-nargile-takimlari", tr: "Çantalı Nargile Takımları" },
  { slug: "oduman", tr: "Oduman Nargile" },
  { slug: "luleler", tr: "Nargile Lüleleri" },
  { slug: "komurler", tr: "Nargile Kömürleri" },
  { slug: "marpuclar", tr: "Nargile Marpuçları" },
  { slug: "siseler", tr: "Nargile Şişeleri" },
];

const HEADING: Record<Locale, string> = { tr: "Popüler Kategoriler", en: "Popular categories", ar: "الفئات الشائعة" };

export function MoneyCategoryLinks({ categories, locale }: { categories: Category[]; locale: Locale }) {
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const links = LINKS.filter((l) => bySlug.has(l.slug)).map((l) => ({
    href: categoryHref(l.slug),
    label: locale === DEFAULT_LOCALE ? l.tr : bySlug.get(l.slug)!.name,
  }));
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby="populer-kategoriler" className={`${PAGE_CONTAINER} py-8`}>
      <h2 id="populer-kategoriler" className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
        {HEADING[locale]}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="inline-flex min-h-9 items-center rounded-full border border-border bg-white px-3.5 text-sm font-medium text-neutral-800 transition-colors duration-200 hover:border-neutral-900 hover:text-neutral-950 dark:bg-transparent dark:text-neutral-200 dark:hover:border-white"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
