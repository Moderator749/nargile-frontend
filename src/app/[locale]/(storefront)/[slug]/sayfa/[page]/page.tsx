import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { parsePage } from "@/lib/catalogPager";
import { localePath } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { categoryHref } from "@/lib/seo";
import { getCategories, getCategoryBySlug, required } from "@/lib/server/catalog";
import type { Category } from "@/types";

import { CategoryPage, categoryMetadata, categoryPages } from "../../category";

/*
 * A category's numbered page, /<slug>?page=N (N ≥ 2), drawn here: the proxy
 * rewrites that address to /<slug>/sayfa/N (lib/catalogPager), so the page is
 * cached (ISR) like the first, which a page reading its search parameters
 * would not be. The public address stays /<slug>?page=N; the proxy answers
 * /<slug>/sayfa/N asked for by name with a 301 to it.
 */
export const revalidate = 86400;

// Every numbered page on demand, cached after its first visit.
export function generateStaticParams() {
  return [];
}

type Resolved =
  | { go: string }
  | { go?: undefined; category: Category; categories: Category[]; page: number };

/** The category and page this address names, or where to send it instead. */
async function resolve(slug: string, raw: string): Promise<Resolved> {
  const page = parsePage(raw);
  const categories = required(await getCategories(), "/categories");
  const listed = categories.find((c) => c.slug === slug);
  // Not a category (a product, a brand: one page each), or not a page number.
  if (!listed || page === null) return { go: `/${slug}` }
  const category = (await getCategoryBySlug(listed.slug)) ?? listed;
  const last = await categoryPages(category);
  // Past the last page (an old store's ?page=7, a listing that shrank): the first.
  if (page > last) return { go: categoryHref(slug) }
  return { category, categories, page }
}

export async function generateMetadata(props: PageProps<"/[locale]/[slug]/sayfa/[page]">): Promise<Metadata> {
  const [{ slug, page }, i18n] = await Promise.all([props.params, getI18n()]);
  const found = await resolve(slug, page);
  if (found.go !== undefined) return { robots: { index: false } };
  return categoryMetadata(found.category, i18n, found.page);
}

export default async function CategoryNumberedPage(props: PageProps<"/[locale]/[slug]/sayfa/[page]">) {
  const [{ slug, page }, i18n] = await Promise.all([props.params, getI18n()]);
  if (!/^[a-z0-9.-]+$/.test(slug)) notFound();
  const found = await resolve(slug, page);
  if (found.go !== undefined) permanentRedirect(localePath(i18n.locale, found.go));
  return <CategoryPage category={found.category} categories={found.categories} page={found.page} {...i18n} />;
}
