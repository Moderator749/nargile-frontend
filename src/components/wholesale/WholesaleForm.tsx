"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { CheckCircle2 } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import Link from "@/components/i18n/Link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";
import { trackWholesaleLead } from "@/lib/gaEvents";
import {
  BUSINESS_TYPES,
  PRODUCT_GROUPS,
  VOLUME_BANDS,
  wholesaleMessages,
  type BusinessType,
  type ProductGroup,
  type VolumeBand,
} from "@/lib/i18n/messages/wholesale";
import { readUtm, rememberUtm, type Utm } from "@/lib/utm";

type Problem = keyof ReturnType<typeof useWholesaleMessages>["problems"];
const useWholesaleMessages = () => useMessages(wholesaleMessages);

interface Values {
  company: string;
  contact: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  businessType: BusinessType | "";
  groups: ProductGroup[];
  volume: VolumeBand | "";
  taxNumber: string;
  taxOffice: string;
  note: string;
  consent: boolean;
  /** The honeypot: hidden from people, filled only by bots. */
  website: string;
}

const EMPTY: Values = {
  company: "",
  contact: "",
  phone: "",
  email: "",
  city: "",
  district: "",
  businessType: "",
  groups: [],
  volume: "",
  taxNumber: "",
  taxOffice: "",
  note: "",
  consent: false,
  website: "",
};

const SELECT =
  "block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100";
const LABEL = "block text-sm font-medium text-slate-700 dark:text-zinc-300";

/** What the form checks before sending (the server checks it all again). */
function problemsOf(v: Values): Partial<Record<keyof Values, Problem>> {
  const out: Partial<Record<keyof Values, Problem>> = {};
  for (const key of ["company", "contact", "city"] as const) if (v[key].trim().length < 2) out[key] = "required";
  const digits = v.phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) out.phone = "phone";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim())) out.email = "email";
  if (!v.businessType) out.businessType = "required";
  if (!v.volume) out.volume = "required";
  if (v.groups.length === 0) out.groups = "groups";
  const tax = v.taxNumber.replace(/\D/g, "");
  if (tax && tax.length !== 10 && tax.length !== 11) out.taxNumber = "taxNumber";
  if (!v.consent) out.consent = "consent";
  return out;
}

/**
 * The /toptan-satis application: one POST /wholesale-applications. The UTM
 * tags the visitor arrived with (kept for the session, lib/utm) and the
 * referring page go with it, so a lead from sultannargile.com is told apart;
 * the GA4 event says which business type and source, never who.
 */
export function WholesaleForm() {
  const m = useWholesaleMessages();
  const locale = useLocale();
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [shown, setShown] = useState<Partial<Record<keyof Values, Problem>>>({});
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "tooMany" | "failed">("idle");
  const utm = useRef<Utm>({});
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    utm.current = rememberUtm(window.location.search) ?? readUtm();
  }, []);
  useEffect(() => {
    if (status === "done") done.current?.focus();
  }, [status]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (shown[key]) setShown((s) => ({ ...s, [key]: undefined }));
  };
  const error = (key: keyof Values) => (shown[key] ? m.problems[shown[key]] : undefined);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "busy") return;
    const problems = problemsOf(values);
    if (Object.values(problems).some(Boolean)) {
      setShown(problems);
      const first = Object.keys(problems)[0];
      event.currentTarget.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    setStatus("busy");
    try {
      await api.post("/wholesale-applications", {
        company_name: values.company.trim(),
        contact_name: values.contact.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        city: values.city.trim(),
        district: values.district.trim() || null,
        business_type: values.businessType,
        product_groups: values.groups,
        monthly_volume: values.volume,
        tax_number: values.taxNumber.trim() || null,
        tax_office: values.taxOffice.trim() || null,
        note: values.note.trim() || null,
        consent: values.consent,
        locale,
        utm_source: utm.current.source ?? null,
        utm_medium: utm.current.medium ?? null,
        utm_campaign: utm.current.campaign ?? null,
        referrer: document.referrer || null,
        website: values.website || null,
      });
      trackWholesaleLead({
        business_type: values.businessType as BusinessType,
        monthly_volume: values.volume as VolumeBand,
        product_groups: values.groups.join(","),
        utm_source: utm.current.source,
        utm_medium: utm.current.medium,
        utm_campaign: utm.current.campaign,
      });
      setStatus("done");
    } catch (err) {
      setStatus(axios.isAxiosError(err) && err.response?.status === 429 ? "tooMany" : "failed");
    }
  }

  if (status === "done") {
    return (
      <div
        ref={done}
        tabIndex={-1}
        role="status"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 outline-none dark:border-emerald-500/30 dark:bg-emerald-500/10"
      >
        <p className="flex items-center gap-2 text-base font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> {m.done.title}
        </p>
        <p className="mt-2 text-sm text-emerald-900 dark:text-emerald-200">{m.done.text}</p>
      </div>
    );
  }

  const optional = (label: string) => `${label} (${m.fields.optional})`;
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input data-field="company" label={`${m.fields.company} *`} value={values.company} maxLength={200} autoComplete="organization" onChange={(e) => set("company", e.target.value)} error={error("company")} />
        <Input data-field="contact" label={`${m.fields.contact} *`} value={values.contact} maxLength={120} autoComplete="name" onChange={(e) => set("contact", e.target.value)} error={error("contact")} />
        <Input data-field="phone" label={`${m.fields.phone} *`} type="tel" inputMode="tel" value={values.phone} maxLength={30} autoComplete="tel" placeholder="05xx xxx xx xx" onChange={(e) => set("phone", e.target.value)} error={error("phone")} />
        <Input data-field="email" label={`${m.fields.email} *`} type="email" inputMode="email" value={values.email} maxLength={254} autoComplete="email" onChange={(e) => set("email", e.target.value)} error={error("email")} />
        <Input data-field="city" label={`${m.fields.city} *`} value={values.city} maxLength={60} autoComplete="address-level1" onChange={(e) => set("city", e.target.value)} error={error("city")} />
        <Input label={optional(m.fields.district)} value={values.district} maxLength={60} autoComplete="address-level2" onChange={(e) => set("district", e.target.value)} />
        <div className="space-y-1.5">
          <label htmlFor={`${id}-type`} className={LABEL}>{`${m.fields.businessType} *`}</label>
          <select
            id={`${id}-type`}
            data-field="businessType"
            value={values.businessType}
            onChange={(e) => set("businessType", e.target.value as BusinessType)}
            aria-invalid={!!shown.businessType || undefined}
            className={SELECT}
          >
            <option value="">{m.choose}</option>
            {BUSINESS_TYPES.map((type) => (
              <option key={type} value={type}>
                {m.businessTypes[type]}
              </option>
            ))}
          </select>
          {shown.businessType && <p className="text-xs text-red-600 dark:text-red-400">{m.problems.required}</p>}
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-volume`} className={LABEL}>{`${m.fields.volume} *`}</label>
          <select
            id={`${id}-volume`}
            data-field="volume"
            value={values.volume}
            onChange={(e) => set("volume", e.target.value as VolumeBand)}
            aria-invalid={!!shown.volume || undefined}
            className={SELECT}
          >
            <option value="">{m.choose}</option>
            {VOLUME_BANDS.map((band) => (
              <option key={band} value={band}>
                {m.volumes[band]}
              </option>
            ))}
          </select>
          {shown.volume && <p className="text-xs text-red-600 dark:text-red-400">{m.problems.required}</p>}
        </div>
      </div>

      <fieldset>
        <legend className={LABEL}>{`${m.fields.groups} *`}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PRODUCT_GROUPS.map((group, i) => (
            <label
              key={group}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 text-sm text-slate-800 transition-colors duration-150 has-[:checked]:border-neutral-900 dark:border-white/10 dark:text-zinc-200 dark:has-[:checked]:border-white"
            >
              <input
                type="checkbox"
                data-field={i === 0 ? "groups" : undefined}
                checked={values.groups.includes(group)}
                onChange={(e) =>
                  set("groups", e.target.checked ? [...values.groups, group] : values.groups.filter((g) => g !== group))
                }
                className="h-4 w-4 shrink-0 rounded border-zinc-300 accent-red-600"
              />
              {m.groups[group]}
            </label>
          ))}
        </div>
        {shown.groups && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{m.problems.groups}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input data-field="taxNumber" label={optional(m.fields.taxNumber)} inputMode="numeric" value={values.taxNumber} maxLength={20} onChange={(e) => set("taxNumber", e.target.value)} error={error("taxNumber")} />
        <Input label={optional(m.fields.taxOffice)} value={values.taxOffice} maxLength={80} onChange={(e) => set("taxOffice", e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-note`} className={LABEL}>{optional(m.fields.note)}</label>
        <textarea
          id={`${id}-note`}
          value={values.note}
          maxLength={2000}
          rows={3}
          onChange={(e) => set("note", e.target.value)}
          className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>

      {/* The honeypot: off-screen and out of the tab order; a person never fills it. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input
          id={`${id}-website`}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => set("website", e.target.value)}
        />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-700 dark:text-zinc-300">
          <input
            type="checkbox"
            data-field="consent"
            checked={values.consent}
            onChange={(e) => set("consent", e.target.checked)}
            aria-invalid={!!shown.consent || undefined}
            className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-300 accent-red-600"
          />
          <span>
            {m.consent.before}
            <Link href="/sozlesmeler/kvkk-aydinlatma-metni" target="_blank" className="font-medium underline underline-offset-2">
              {m.consent.link}
            </Link>
            {m.consent.after}
          </span>
        </label>
        {shown.consent && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{m.problems.consent}</p>}
      </div>

      {(status === "tooMany" || status === "failed") && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {m.problems[status]}
        </p>
      )}
      <Button type="submit" loading={status === "busy"} className="sm:w-auto sm:px-8">
        {status === "busy" ? m.sending : m.submit}
      </Button>
    </form>
  );
}
