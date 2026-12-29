"use client";

import type { ReactNode } from "react";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { preInfo, type LabelledLine, type PreInfo, type PreInfoOrder } from "@/lib/preInfo";

const headingClass = "text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100";

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className={headingClass}>{heading}</h3>
      {children}
    </section>
  );
}

/** Label over value on a phone, side by side from `sm`. A value may hold Turkish names on an Arabic page: `bdi`. */
function Lines({ lines }: { lines: LabelledLine[] }) {
  return (
    <dl className="space-y-1.5 sm:space-y-1">
      {lines.map(({ label, value }) => (
        <div key={label} className="sm:grid sm:grid-cols-[13rem_1fr] sm:gap-3">
          <dt className="text-slate-500 dark:text-zinc-400">{label}</dt>
          <dd className="min-w-0 font-medium text-slate-900 [overflow-wrap:anywhere] dark:text-zinc-100">
            <bdi>{value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Goods({ goods }: { goods: PreInfo["goods"] }) {
  if (!goods.totals) return <p>{goods.pending}</p>;
  return (
    <>
      <ul className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-white/10 dark:border-white/10">
        {goods.items.map((item) => (
          <li key={item.key} className="flex items-start justify-between gap-4 py-2">
            <div className="min-w-0">
              <p className="font-medium text-slate-900 dark:text-zinc-100">
                <bdi>{item.name}</bdi>
              </p>
              <p className="text-slate-500 [overflow-wrap:anywhere] dark:text-zinc-400">
                {item.detail} · {item.quantity} · <bdi>{item.unitPrice}</bdi>
              </p>
            </div>
            <p dir="ltr" className="shrink-0 tabular-nums text-slate-900 dark:text-zinc-100">
              {item.total}
            </p>
          </li>
        ))}
      </ul>
      <dl className="space-y-1">
        {goods.totals.map(({ label, value, strong }) => (
          <div
            key={label}
            className={`flex justify-between gap-4 ${strong ? "font-bold text-slate-900 dark:text-zinc-100" : ""}`}
          >
            <dt>{label}</dt>
            <dd className="text-end tabular-nums">
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-slate-500 dark:text-zinc-400">{goods.note}</p>
    </>
  );
}

/**
 * The "Ön Bilgilendirme Formu" in its dialog: the order on screen, line by line.
 * Set at 16px throughout — the regulation asks for at least 12 points.
 */
export function PreInfoForm({ order }: { order: PreInfoOrder }) {
  const form = preInfo(order, useLocale());
  return (
    <div className="space-y-5 text-base leading-6 text-slate-700 dark:text-zinc-300">
      <p>{form.intro}</p>
      <Section heading={form.seller.heading}>
        <Lines lines={form.seller.lines} />
      </Section>
      <Section heading={form.buyer.heading}>
        <Lines lines={form.buyer.lines} />
      </Section>
      <Section heading={form.goods.heading}>
        <Goods goods={form.goods} />
      </Section>
      {form.sections.map(({ heading, lines, paragraphs }) => (
        <Section key={heading} heading={heading}>
          {lines && <Lines lines={lines} />}
          {paragraphs?.map((text) => <p key={text}>{text}</p>)}
        </Section>
      ))}
    </div>
  );
}

/** The buyer and the goods alone: what the agreement's own dialog shows above its text. */
export function AgreementOrder({ order, heading }: { order: PreInfoOrder; heading: string }) {
  const form = preInfo(order, useLocale());
  return (
    <section className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-white/5">
      <h3 className={headingClass}>{heading}</h3>
      <Lines lines={form.buyer.lines} />
      <Goods goods={form.goods} />
    </section>
  );
}
