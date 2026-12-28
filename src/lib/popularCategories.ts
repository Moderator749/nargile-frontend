// The shop's main categories, each with the words it is searched by: the
// homepage's "Popüler Kategoriler" (MoneyCategoryLinks) and, one more with
// them, the page of a search that found nothing (SearchEmpty).
// No path aliases for values here: `npm test` imports this file as it is.

import type { Category } from "@/types";
import { DEFAULT_LOCALE, type Locale } from "./i18n/config.ts";

export interface PopularCategory {
  slug: string;
  label: string;
}

const POPULAR: { slug: string; tr: string }[] = [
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

/**
 * After a search that found nothing: most of those are for a tobacco or a
 * flavour by its name, which the shop does not sell; its tobacco-free herbal
 * products are the shelf nearest to them.
 */
const AFTER_A_SEARCH: { slug: string; tr: string }[] = [...POPULAR, { slug: "bitkisel-urunler", tr: "Bitkisel Ürünler" }];

function labelled(list: { slug: string; tr: string }[], categories: Pick<Category, "slug" | "name">[], locale: Locale) {
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  return list.flatMap(({ slug, tr }): PopularCategory[] => {
    const category = bySlug.get(slug);
    // Not visible (inactive, or hidden from the visitor's group): left out.
    return category ? [{ slug, label: locale === DEFAULT_LOCALE ? tr : category.name }] : [];
  });
}

/** The main categories a visitor can open, in the page's language (`categories` are what they may see). */
export const popularCategories = (categories: Pick<Category, "slug" | "name">[], locale: Locale) =>
  labelled(POPULAR, categories, locale);

/** The same, with what a search for a tobacco or a flavour is nearest to. */
export const searchCategories = (categories: Pick<Category, "slug" | "name">[], locale: Locale) =>
  labelled(AFTER_A_SEARCH, categories, locale);
