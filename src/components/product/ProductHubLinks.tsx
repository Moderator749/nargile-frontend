import Link from "@/components/i18n/Link";
import { rootOf } from "@/lib/categories";
import type { Locale } from "@/lib/i18n/config";
import { PAGE_CONTAINER } from "@/lib/layout";
import { brandTitleName } from "@/lib/productSeo";
import { brandHref, categoryHref } from "@/lib/seo";
import type { Brand, Category } from "@/types";

/**
 * One sentence under the product's details linking its category, its brand
 * and, where it is deeper, its group ("…tüm Rus Nargile Takımları ve Oduman
 * modellerini inceleyin"). In the server's HTML, in the page's body: until
 * 2026-12-08 a product reached its category only through the breadcrumb, and
 * its brand through the tags at the page's foot.
 */
const COPY: Record<Locale, { lead: string; and: string; tail: string; all: string }> = {
  tr: { lead: "Bu kategorideki tüm", and: "ve", tail: "modellerini inceleyin.", all: "Tüm seçenekler:" },
  en: { lead: "See every", and: "and", tail: "model.", all: "Everything in" },
  ar: { lead: "تصفّح جميع موديلات", and: "و", tail: "", all: "كل الخيارات:" },
};

export function ProductHubLinks({
  category,
  categories,
  brand,
  locale,
}: {
  category: Category | undefined;
  categories: Category[];
  brand: Brand | undefined;
  locale: Locale;
}) {
  if (!category && !brand) return null;
  const t = COPY[locale];
  const root = category ? rootOf(category, categories) : undefined;
  const link = "font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-2 transition-colors hover:text-red-700 hover:decoration-red-300 dark:text-white dark:decoration-white/30";
  return (
    <p className={`${PAGE_CONTAINER} pb-8 text-sm leading-6 text-neutral-600 dark:text-zinc-400`}>
      {t.lead}{" "}
      {category && (
        <Link href={categoryHref(category.slug)} className={link}>
          {category.name}
        </Link>
      )}
      {category && brand && ` ${t.and} `}
      {brand && (
        <Link href={brandHref(brand.slug)} className={link}>
          {brandTitleName(brand)}
        </Link>
      )}
      {t.tail && ` ${t.tail}`}
      {root && category && root.id !== category.id && (
        <>
          {" "}
          {t.all}{" "}
          <Link href={categoryHref(root.slug)} className={link}>
            {root.name}
          </Link>
          .
        </>
      )}
    </p>
  );
}
