import { COMPANY, companyLines, type CompanyLineKey } from "@/lib/company";
import { telHref } from "@/lib/contact";
import type { Locale } from "@/lib/i18n/config";

/** What a detail opens; a KEP address takes no ordinary e-mail, so it is only shown. */
const HREFS: Partial<Record<CompanyLineKey, string>> = {
  phone: telHref(COMPANY.phone),
  email: `mailto:${COMPANY.email}`,
};

const TONES = {
  /** On the footer's near-black, dark in both themes. */
  footer: {
    list: "sm:grid-cols-2 lg:grid-cols-4",
    label: "text-neutral-400",
    value: "text-neutral-100",
    link: "hover:text-red-400",
  },
  page: {
    list: "sm:grid-cols-2",
    label: "text-neutral-500 dark:text-neutral-400",
    value: "text-neutral-900 dark:text-white",
    link: "hover:text-red-700 dark:hover:text-red-400",
  },
} as const;

/**
 * The shop's official details, label over value: trade name, tax number, chamber,
 * KEP, head office, phone, e-mail — all from lib/company. The address takes two
 * columns, so the seven fill their rows. The values stay as registered in every
 * language, and read left to right on an Arabic page too.
 */
export function CompanyDetails({ locale, tone }: { locale: Locale; tone: keyof typeof TONES }) {
  const c = TONES[tone];
  return (
    <dl className={`grid grid-cols-1 gap-x-8 gap-y-4 ${c.list}`}>
      {companyLines(locale).map(({ key, label, value }) => {
        const href = HREFS[key];
        return (
          <div key={key} className={key === "address" ? "sm:col-span-2" : undefined}>
            <dt className={`text-xs leading-5 ${c.label}`}>{label}</dt>
            <dd className={`text-sm font-medium leading-6 [overflow-wrap:anywhere] ${c.value}`}>
              {href ? (
                // A finger's target on a phone, the line itself from md.
                <a
                  href={href}
                  className={`inline-block py-1.5 underline-offset-4 transition-colors duration-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:py-0 ${c.link}`}
                >
                  <bdi dir="ltr">{value}</bdi>
                </a>
              ) : (
                <bdi dir="ltr">{value}</bdi>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The same as a section of a page, under its heading: /magazalar, and a legal page whose text does not name the seller. */
export function CompanySection({ locale, heading, className = "" }: { locale: Locale; heading: string; className?: string }) {
  return (
    <section
      aria-labelledby="company-heading"
      className={`rounded-3xl border border-border bg-white p-6 sm:p-8 dark:bg-muted ${className}`}
    >
      <h2 id="company-heading" className="mb-5 text-lg font-bold tracking-tight text-neutral-900 dark:text-white">
        {heading}
      </h2>
      <CompanyDetails locale={locale} tone="page" />
    </section>
  );
}
