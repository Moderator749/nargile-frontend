import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { CategorySidebar } from "@/components/layout/CategorySidebar";
import { ProductInStockAlternatives } from "@/components/catalog/InStockAlternatives";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductHubLinks } from "@/components/product/ProductHubLinks";
import { RelatedCategories } from "@/components/product/RelatedCategories";
import { ProductReviews, RatingSummary } from "@/components/reviews/ProductReviews";
import { reviewMessages } from "@/lib/i18n/messages/reviews";
import { SimilarProducts } from "@/components/product/SimilarProducts";
import { JsonLd } from "@/components/seo/JsonLd";
import { ancestorsOf, categoryCopy, hasCategoryCopy } from "@/lib/categories";
import { DEFAULT_LOCALE, localePath } from "@/lib/i18n/config";
import { RETIRED_PRODUCTS } from "@/lib/legacy/opencart";
import { getI18n } from "@/lib/i18n/server";
import { breadcrumbJsonLd, pageMetadata, productHref, productJsonLd, type Breadcrumb, categoryHref } from "@/lib/seo";
import { PAGE_CONTAINER } from "@/lib/layout";
import { pickSimilar, relatedCategories } from "@/lib/related";
import {
  getBrands,
  getCategories,
  getCategoryBySlug,
  getProductShelf,
  getCategoryProducts,
  getFreeShippingFrom,
  getProduct,
  getProductReviews,
  required,
} from "@/lib/server/catalog";
import { getHomepage } from "@/lib/server/homepage";
import { SITE_NAME } from "@/lib/site";
import { advantageSources } from "@/lib/storeAdvantages";
import { nameWithCode } from "@/lib/slug";
import { blockBreaks, cleanCode, distinctDescription, leadText, productDescription, productLabel, productTitle, productType, sharesName, withCode, type ShippingPromise } from "@/lib/productSeo";
import { colorLabel } from "@/lib/i18n/colors";
import { formatMoneyCompact } from "@/lib/format";
import { htmlToText } from "@/lib/richText";
import { resolveNav } from "@/lib/storefrontNav";
import { displayVariant, soldOut } from "@/lib/variants";

import { BrandPage, brandMetadata } from "./brand";
import { CategoryPage, categoryMetadata } from "./category";

// Same freshness window as the catalog (a day; CATALOG_REVALIDATE); admin
// edits refresh it immediately.
export const revalidate = 86400;

/*
 * /<slug> at the root: a category's page, a brand's or a product's. The three
 * share the one namespace — the backend gives none of them another's slug
 * (app/services/root_slugs.py) — and the shop's own pages (/cart, /blog…) are
 * folders of their own, which Next serves first (lib/rootRoutes). A slug is a
 * category's when the category list (cached, the same read every page makes)
 * has it, else a brand's when the brand list has it exactly, else it is
 * looked up as a product.
 */

/**
 * The categories are built ahead; products are not — there are hundreds, in
 * three languages — but declaring the list makes the route incrementally
 * static: each product page is drawn on its first visit and served from the
 * cache after, instead of being drawn for every visitor and every crawl.
 */
export async function generateStaticParams() {
  const [categories, brands] = await Promise.all([getCategories(), getBrands()]);
  const slugs = new Set([...(categories ?? []).map((c) => c.slug), ...(brands ?? []).filter((b) => b.is_active).map((b) => b.slug)]);
  return [...slugs].map((slug) => ({ slug }));
}

/**
 * The category or brand this slug names, if any; throws when the API is down,
 * so an outage is never a 404. A brand by its exact slug only: a slug that
 * begins with a brand's name is more often a product's.
 */
async function findShelf(slug: string) {
  const [categories, brands] = await Promise.all([required(await getCategories(), "/categories"), getBrands()]);
  const listed = categories.find((c) => c.slug === slug) ?? null;
  // The list is light (lib/server/catalog getCategories): the page's own
  // category is read in full — description, closing passage, SEO fields.
  const shelf = listed ? ((await getCategoryBySlug(listed.slug)) ?? listed) : null;
  const brand = shelf ? null : ((brands ?? []).find((b) => b.is_active && b.slug === slug) ?? null);
  return { categories, brands: brands ?? [], shelf, brand };
}

async function load(slug: string) {
  const [product, categories] = await Promise.all([getProduct(slug), getCategories()]);
  const category = product?.category_id != null ? categories?.find((c) => c.id === product.category_id) : undefined;
  return { product, categories: categories ?? [], category };
}

export async function generateMetadata(props: PageProps<"/[locale]/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const [{ shelf, brand }, i18n] = await Promise.all([findShelf(slug), getI18n()]);
  if (shelf) return categoryMetadata(shelf, i18n);
  if (brand) return brandMetadata(brand, i18n);
  const { locale, t } = i18n;
  const { product, categories, category } = await load(slug);
  if (!product) return { title: t.meta.productNotFound, robots: { index: false } };

  // "Açıklama ve SEO" wins when the admin filled it in; otherwise the page falls
  // back to the description, then to the category's standing copy.
  // A meta title the admin wrote is the whole <title>, suffix included if they
  // want one, so it bypasses the layout's "%s | <shop>" template (title.absolute).
  // A colour or model variant named like another product of its category (in
  // this language): its title carries its code, or the two read the same
  // (2026-12-10 crawl: 47 English, 44 Arabic, 4 Turkish groups of such twins).
  // The page's own "similar products" read: the same cached request.
  const siblings = category ? await getCategoryProducts(category.slug) : [];
  const twin = sharesName(product, siblings);
  const code = cleanCode(product.base_code, product.name) ?? product.base_code?.trim() ?? null;
  const metaTitle = twin ? product.meta_title?.trim() && withCode(product.meta_title.trim(), code, SITE_NAME) : product.meta_title?.trim();
  // The admin's own description as written; otherwise the product's text,
  // topped up with the category's standing copy when it is too short to say
  // anything (a one-line "Ürün Kodu: …" is common in the imported catalogue).
  // (In English and Arabic the name and the description are the translation,
  // and so is the category copy where the shop wrote one; without it, the
  // shared default gives way to the shop's offer.)
  const standing =
    locale === DEFAULT_LOCALE || hasCategoryCopy(category?.slug)
      ? categoryCopy(category?.slug, locale).description
      : `${t.meta.genuine} ${t.meta.shopPromise}`;
  const fallback = `${product.name}${product.brand ? `, ${product.brand}` : ""}${category ? ` · ${category.name}` : ""}. ${standing}`;
  // The admin's own, unless it is boilerplate copied onto many products.
  // (Quotes round it, or a stray one at its start, as some were pasted, and doubled spaces go.)
  const adminDescription = product.meta_description_shared
    ? ""
    : product.meta_description
        ?.replace(/^\s*["“”']+|["“”']+\s*$/g, "")
        .replace(/\s+/g, " ")
        .trim();
  // "<Ürün> — <Marka> | <Mağaza>": the brand is what people search with, so
  // it goes in the title unless the name already says it.
  const brandSuffix =
    product.brand && !product.name.toLocaleLowerCase(locale).includes(product.brand.toLocaleLowerCase(locale))
      ? ` — ${product.brand}`
      : "";
  const lead = displayVariant(product);
  const price = lead?.flash_sale?.price ?? lead?.list_price;

  // Turkish: written for the search result (lib/productSeo) — what it is, its
  // brand, the shop's promise, within what Google shows. English and Arabic
  // keep the translation's own words.
  let generatedTitle = `${nameWithCode(product.name, product.base_code)}${brandSuffix}`;
  // How the description names this product, so no colour, size or twin of one
  // model shares another's (lib/productSeo productLabel).
  // Its one colour, unless the name already names a variant ("… - White Base,
  // Gold Collar") or the colour has no word in this language yet.
  const rawColour = product.color_names?.length === 1 ? product.color_names[0] : null;
  const shownColour = rawColour ? colorLabel(rawColour, locale) : null;
  const colour =
    rawColour && !/\s-\s/.test(product.name) && (locale === DEFAULT_LOCALE || shownColour !== rawColour) ? shownColour : null;
  const label = productLabel({ name: product.name, colour, code: twin ? code : null });
  const ownText = htmlToText(product.description).replace(/\s+/g, " ").trim();
  const promise = t.meta.genuine;
  let generatedDescription = distinctDescription(ownText.length >= 70 ? ownText : `${ownText ? `${ownText} ` : ""}${fallback}`, label, undefined, promise);
  if (locale === DEFAULT_LOCALE) {
    const root = (ancestorsOf(category, categories)[0] ?? category)?.slug;
    const type = productType(root, product.name);
    const freeFrom = await getFreeShippingFrom();
    // Checkout's rule, as the offer's structured data states it (lib/seo shippingJsonLd).
    const amount = price ? Number(price.price_incl_tax) : null;
    const shipping: ShippingPromise =
      freeFrom === null ? "none" : amount !== null && amount >= freeFrom ? "free" : "threshold";
    generatedTitle = productTitle({ name: product.name, code: cleanCode(product.base_code, product.name) ?? (twin ? code : null), brand: product.brand, type, keepCode: twin });
    generatedDescription = productDescription({
      lead: leadText(htmlToText(blockBreaks(product.description)), product.name, product.brand),
      name: product.name,
      brand: product.brand,
      type,
      shipping,
      threshold: formatMoneyCompact(freeFrom ?? 0),
      label,
    });
  }
  // Turkish: the admin's own as written. English and Arabic: the translation's,
  // named so siblings differ (their texts were translated once per model).
  // A Turkish one another product of its shelf carries word for word (two
  // sizes of one foil, a 1 kg and a 20 kg pack) is named too.
  const sharedOnShelf =
    !!adminDescription && siblings.some((o) => o.id !== product.id && o.meta_description?.replace(/\s+/g, " ").trim() === adminDescription);
  const description =
    locale === DEFAULT_LOCALE && !sharedOnShelf
      ? adminDescription || generatedDescription
      : adminDescription
        ? distinctDescription(adminDescription, label, undefined, promise)
        : generatedDescription;
  return pageMetadata({
    title: metaTitle || generatedTitle,
    absoluteTitle: !!metaTitle,
    description,
    href: productHref(product),
    locale,
    locales: product.locales,
    images: product.image_urls?.length ? product.image_urls : [product.image_url],
    imageAlt: product.name,
    // Open Graph product tags: some chat apps print the price under the preview.
    other: {
      ...(price ? { "product:price:amount": String(price.price_incl_tax), "product:price:currency": price.currency } : {}),
      "product:availability": soldOut(product) ? "out of stock" : "in stock",
      ...(product.brand ? { "product:brand": product.brand } : {}),
    },
  });
}

export default async function RootSlugPage(props: PageProps<"/[locale]/[slug]">) {
  const { slug } = await props.params;
  const [{ categories: shelves, brands, shelf, brand }, i18n] = await Promise.all([findShelf(slug), getI18n()]);
  if (shelf) return <CategoryPage category={shelf} categories={shelves} {...i18n} />;
  if (brand) return <BrandPage brand={brand} brands={brands} categories={shelves} {...i18n} />;
  return ProductPage(slug, i18n);
}

async function ProductPage(slug: string, { locale, t }: Awaited<ReturnType<typeof getI18n>>) {
  const [{ product, categories, category }, home] = await Promise.all([load(slug), getHomepage()]);
  if (!product) {
    // A category's slug the admin has since changed leads on to its current
    // address.
    const renamed = await getCategoryBySlug(slug);
    if (renamed && renamed.slug !== slug) permanentRedirect(localePath(locale, categoryHref(renamed.slug)));
    // A product the shop no longer sells (an old store's, or one unpublished
    // since): its model or its shelf (RETIRED_PRODUCTS), in the page's
    // language — its English and Arabic pages were indexed too.
    const next = RETIRED_PRODUCTS[slug];
    if (next) permanentRedirect(localePath(locale, next.replace(/^\/(?:product|catalog)\//, "/")));
    // Any other product the shop has taken off sale (unpublished, deleted):
    // its category, so an indexed or shared address never ends in a 404.
    // An address no product ever had still does.
    const shelf = await getProductShelf(slug);
    if (shelf) permanentRedirect(localePath(locale, categoryHref(shelf)));
    notFound();
  }
  // Asked by an old store's spelling, by id or in other letter case: one
  // address per product. src/proxy.ts answers an id and capitals with a 301
  // before this renders; this is the fallback.
  if (product.slug !== slug) permanentRedirect(localePath(locale, productHref(product)));

  // Internal links under the product: its category's other products, and the
  // categories (and brand) a shopper goes on to. Cached reads, the category's
  // list shared by every product page of that category.
  const [categoryList, brands, freeShippingFrom, reviews] = await Promise.all([
    category ? getCategoryProducts(category.slug) : Promise.resolve([]),
    getBrands(),
    getFreeShippingFrom(),
    getProductReviews(product.id),
  ]);
  const similar = pickSimilar(categoryList, product);
  const reviewLabels = reviewMessages[locale];
  const related = relatedCategories(product, categories, brands ?? [], undefined, locale);

  // Ana Sayfa > (Grup > (Alt kategori >)) Kategori > Ürün: the path a visitor takes from a menu to here.
  const crumbs: Breadcrumb[] = [
    { name: t.nav.crumbHome, href: "/" },
    ...ancestorsOf(category, categories).map((c) => ({ name: c.name, href: categoryHref(c.slug) })),
    ...(category ? [{ name: category.name, href: categoryHref(category.slug) }] : []),
    { name: product.name, href: productHref(product) },
  ];

  return (
    // White, the same white the product photos are shot on.
    <main className="flex flex-1 flex-col bg-white dark:bg-background">
      {/* Stars in the markup only from approved reviews, at least one (lib/reviewJsonLd). */}
      <JsonLd
        data={productJsonLd(product, category, locale, {
          freeShippingFrom,
          reviews,
          // The shelf's slugs, root first: `category` is Google's taxonomy entry for them (lib/productJsonLd).
          categorySlugs: category ? [...ancestorsOf(category, categories).map((c) => c.slug), category.slug] : undefined,
        })}
      />
      <JsonLd data={breadcrumbJsonLd(crumbs, locale)} />
      <ProductDetail
        initialProduct={product}
        category={category}
        categories={categories}
        breadcrumbs={crumbs}
        // Keyed: the client page sets it among its own children, and an element
        // a server component hands over arrives unchecked for a key.
        sidebar={<CategorySidebar key="sidebar" items={resolveNav(home.navigation.sidebar, categories, brands ?? [])} fit />}
        advantages={advantageSources(home)}
        alternatives={<ProductInStockAlternatives key="alternatives" product={product} category={category} categories={categories} />}
        rating={<RatingSummary key="rating" summary={reviews} label={reviewLabels.summary} />}
      />
      {/* Its category, brand and group, linked in a sentence under the details. */}
      <ProductHubLinks
        category={category}
        categories={categories}
        // The brand's page (/<slug>: where a category holds the slug, that category is it), unless it is the product's own category.
        brand={(brands ?? []).find((b) => b.is_active && b.slug === product.brand_slug && b.slug !== category?.slug)}
        locale={locale}
      />
      <ProductReviews productId={product.id} summary={reviews} />
      {(similar.length > 0 || related.length > 0) && (
        <div className={`${PAGE_CONTAINER} -mt-6 pb-10 sm:-mt-8`}>
          {category && <SimilarProducts products={similar} categories={categories} category={category} />}
          <RelatedCategories links={related} />
        </div>
      )}
    </main>
  );
}
