import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

import { CatalogHeading } from "@/components/catalog/CatalogHeading";
import Link from "@/components/i18n/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { GUIDE_COPY, GUIDES_HREF, guideHref } from "@/lib/guides";
import { getI18n } from "@/lib/i18n/server";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getGuides } from "@/lib/server/catalog";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  return pageMetadata({
    title: GUIDE_COPY.listMetaTitle,
    absoluteTitle: true,
    description: GUIDE_COPY.listDescription,
    href: GUIDES_HREF,
    locale,
    // Written in Turkish only: an /en or /ar copy is not indexed.
    locales: ["tr"],
  });
}

/** /rehber: every published buying guide, newest first, all server-rendered. */
export default async function GuidesPage() {
  const [{ locale, t }, guides] = await Promise.all([getI18n(), getGuides()]);
  const crumbs = [
    { name: t.nav.crumbHome, href: "/" },
    { name: GUIDE_COPY.crumb, href: GUIDES_HREF },
  ];
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd data={breadcrumbJsonLd(crumbs, locale)} />
      <CatalogHeading title={GUIDE_COPY.listTitle} breadcrumbs={crumbs} />
      <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-700 dark:text-zinc-300">{GUIDE_COPY.listIntro}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {(guides ?? []).map((g) => (
          <li key={g.slug}>
            <Link
              href={guideHref(g.slug)}
              className="group flex h-full flex-col rounded-2xl border border-border bg-white p-5 transition-colors hover:border-neutral-900 dark:bg-muted dark:hover:border-white"
            >
              <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-white">{g.title}</h2>
              {g.excerpt && <p className="mt-2 flex-1 text-sm leading-6 text-neutral-600 dark:text-zinc-400">{g.excerpt}</p>}
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
                {GUIDE_COPY.read}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
