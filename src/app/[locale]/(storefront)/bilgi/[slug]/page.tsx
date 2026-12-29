import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BilgiBody } from "@/components/bilgi/BilgiBody";
import { BilgiLayout } from "@/components/bilgi/BilgiLayout";
import { CompanySection } from "@/components/common/CompanyDetails";
import { BILGI_DOCUMENTS, BILGI_HREF, bilgiDocument, bilgiHref } from "@/lib/bilgi";
import { COMPANY } from "@/lib/company";
import { companyMessages } from "@/lib/i18n/messages/company";
import { bilgiMessages } from "@/lib/i18n/messages/info";
import { getI18n } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

// No `dynamicParams = false`: on a self-hosted server, revalidateTag("catalog",
// { expire: 0 }) (every admin save, /api/revalidate) expires the prerendered
// pages too, and a fallback-false route then has no entry and may not render
// one — a NoFallbackError 404 until the next restart. Unknown slugs still 404
// through notFound() below; known ones are rebuilt on demand.

// The slugs are Turkish in every language (/en/bilgi/mesafeli-satis-sozlesmesi).
export function generateStaticParams() {
  return BILGI_DOCUMENTS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata(props: PageProps<"/[locale]/bilgi/[slug]">): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([props.params, getI18n()]);
  const doc = bilgiDocument(slug, locale);
  if (!doc) return { title: bilgiMessages[locale].notFound, robots: { index: false } };
  return pageMetadata({ title: doc.title, description: doc.description, href: bilgiHref(doc), locale, locales: "all" });
}

export default async function BilgiDocumentPage(props: PageProps<"/[locale]/bilgi/[slug]">) {
  const [{ slug }, { locale, t }] = await Promise.all([props.params, getI18n()]);
  const doc = bilgiDocument(slug, locale);
  if (!doc) notFound();
  // The agreement and the returns page name the seller in their own articles.
  const namesSeller = JSON.stringify(doc.blocks).includes(COMPANY.taxNumber);

  return (
    <BilgiLayout
      title={doc.title}
      breadcrumbs={[
        { name: t.nav.crumbHome, href: "/" },
        { name: bilgiMessages[locale].title, href: BILGI_HREF },
        { name: doc.title, href: bilgiHref(doc) },
      ]}
    >
      <article>
        <BilgiBody blocks={doc.blocks} />
      </article>
      {!namesSeller && (
        <CompanySection locale={locale} heading={companyMessages[locale].heading} className="mt-10" />
      )}
    </BilgiLayout>
  );
}
