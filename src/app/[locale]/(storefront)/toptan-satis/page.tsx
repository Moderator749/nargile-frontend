import type { Metadata } from "next";
import { BadgeCheck, FileText, Phone, Truck, Warehouse } from "lucide-react";

import { CatalogHeading } from "@/components/catalog/CatalogHeading";
import Link from "@/components/i18n/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { WholesaleForm } from "@/components/wholesale/WholesaleForm";
import { PHONE, WHATSAPP_HREF, telHref } from "@/lib/contact";
import { wholesaleMessages, WHOLESALE_HREF } from "@/lib/i18n/messages/wholesale";
import { getI18n } from "@/lib/i18n/server";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const m = wholesaleMessages[locale];
  return pageMetadata({
    title: m.metaTitle,
    absoluteTitle: true,
    description: m.metaDescription,
    href: WHOLESALE_HREF,
    locale,
    locales: "all",
  });
}

const ICONS = [Warehouse, BadgeCheck, Truck, FileText];

/**
 * Toptan Satış: what the shop supplies to cafés, shops, wholesalers and
 * dealers, how an application goes, and the form. All of it server-rendered
 * (the form too, with its final layout), so nothing moves once it hydrates.
 */
export default async function WholesalePage() {
  const { locale, t } = await getI18n();
  const m = wholesaleMessages[locale];
  const crumbs = [
    { name: t.nav.crumbHome, href: "/" },
    { name: m.crumb, href: WHOLESALE_HREF },
  ];
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd data={breadcrumbJsonLd(crumbs, locale)} />
      {/* The questions below, as schema.org FAQPage: the same words the page shows. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: m.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }}
      />
      <CatalogHeading title={m.heading} breadcrumbs={crumbs} />
      <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-700 dark:text-zinc-300">{m.intro}</p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {m.points.map((point, i) => {
          const Icon = ICONS[i] ?? BadgeCheck;
          return (
            <li key={point.title} className="rounded-2xl border border-border bg-white p-5 dark:bg-muted">
              <h2 className="flex items-center gap-2 text-base font-semibold text-neutral-900 dark:text-white">
                <Icon className="h-5 w-5 shrink-0 text-red-600" aria-hidden />
                {point.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-zinc-400">{point.text}</p>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="toptan-surec" className="mt-12">
        <h2 id="toptan-surec" className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {m.stepsTitle}
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {m.steps.map((step, i) => (
            <li key={step.title} className="flex gap-4 rounded-2xl bg-neutral-50 p-5 dark:bg-white/[0.04]">
              <span
                aria-hidden
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-sm font-bold text-white dark:bg-white dark:text-neutral-900"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-zinc-400">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="toptan-basvuru" className="mt-12 rounded-3xl border border-border bg-white p-5 sm:p-8 dark:bg-muted">
        <h2 id="toptan-basvuru" className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {m.formTitle}
        </h2>
        <p className="mb-6 mt-2 text-sm text-neutral-600 dark:text-zinc-400">{m.formIntro}</p>
        <WholesaleForm />
      </section>

      <aside className="mt-8 flex flex-col gap-3 text-sm text-neutral-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 dark:text-zinc-300">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {m.otherWays}
          <a href={telHref(PHONE)} className="inline-flex items-center gap-1.5 font-medium hover:text-red-700">
            <Phone className="h-4 w-4" aria-hidden /> {m.call}: <span dir="ltr">{PHONE}</span>
          </a>
          <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-red-700">
            {m.whatsapp}
          </a>
        </span>
        <span>
          {m.account.text}{" "}
          <Link href="/register" className="font-medium underline underline-offset-2 hover:text-red-700">
            {m.account.link}
          </Link>
        </span>
      </aside>

      {/* Under the form, so the form keeps its place and look: what the shop
          supplies in bulk (with the shelves' links), then the questions a
          business asks before applying. Static text: nothing moves (no CLS). */}
      <section aria-labelledby="toptan-tedarik" className="mt-14 border-t border-border pt-10">
        <h2 id="toptan-tedarik" className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {m.supply.title}
        </h2>
        {m.supply.paragraphs.map((text) => (
          <p key={text.slice(0, 32)} className="mt-3 max-w-3xl text-sm leading-7 text-neutral-700 dark:text-zinc-300">
            {text}
          </p>
        ))}
        <p className="mt-5 text-sm font-semibold text-neutral-900 dark:text-white">{m.supply.linksLabel}</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {m.supply.links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-white px-3.5 text-sm font-medium text-neutral-800 transition-colors duration-200 hover:border-neutral-900 dark:bg-transparent dark:text-neutral-200 dark:hover:border-white"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="toptan-sss" className="mt-12">
        <h2 id="toptan-sss" className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {m.faqTitle}
        </h2>
        <dl className="mt-5 divide-y divide-border rounded-2xl border border-border bg-white dark:bg-muted">
          {m.faq.map((item) => (
            <div key={item.q} className="p-5">
              <dt className="text-sm font-semibold text-neutral-900 dark:text-white">{item.q}</dt>
              <dd className="mt-2 text-sm leading-6 text-neutral-600 dark:text-zinc-400">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
