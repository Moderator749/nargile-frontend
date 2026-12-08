"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Info } from "lucide-react";

import { formatMoney } from "@/lib/format";
import { DASH, formatCount } from "@/lib/reportFormat";
import { reportTierMargins, type HavaleScenario, type TierMargin, type TierMarginRow } from "@/lib/reportsApi";
import {
  DEFAULT_MINIMUMS,
  PRICE_MODE_LABEL,
  RATIO_MODE_LABEL,
  SEGMENTS,
  STATUS_LABEL,
  breakdown,
  havaleLabel,
  minimumParams,
  priceOf,
  ratioOf,
  signedLira,
  type MarginStatus,
  type PriceMode,
  type RatioMode,
  type Segment,
} from "@/lib/tierMargins";

import { DataTable, Figure, ProductCell, type Column } from "./DataTable";
import { ExportButton } from "./ExportButton";
import { ReportPanel } from "./ReportPanel";
import { Segmented } from "./Segmented";
import { useReport } from "./useReport";

type Params = Record<string, string | number | boolean>;

const SHOW = [
  { value: "alerts", label: "Yalnız uyarılar" },
  { value: "all", label: "Tüm ürünler" },
] as const;
const PRICE_MODES = (["incl", "excl"] as const).map((value) => ({ value, label: PRICE_MODE_LABEL[value] }));
const RATIO_MODES = (["margin", "markup"] as const).map((value) => ({ value, label: RATIO_MODE_LABEL[value] }));
/** Rows drawn at once; the counts and the Excel file cover all of them. */
const SHOWN = 200;
const FETCHED = 3000;
const PREFS_KEY = "nm_tier_margins";

const TONE: Record<MarginStatus, string> = {
  loss: "bg-red-600 text-white dark:bg-red-500",
  low: "bg-orange-100 text-orange-900 ring-1 ring-inset ring-orange-300 dark:bg-orange-500/15 dark:text-orange-200 dark:ring-orange-500/30",
  ok: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25",
};

interface Prefs {
  price: PriceMode;
  ratio: RatioMode;
  minimums: Record<Segment, number>;
}
const DEFAULT_PREFS: Prefs = { price: "excl", ratio: "margin", minimums: DEFAULT_MINIMUMS };

/** The bar's choices, kept in this browser (a convenience; the defaults stand without it). */
function readPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Partial<Prefs> | null;
    if (!raw) return DEFAULT_PREFS;
    return {
      price: raw.price === "incl" ? "incl" : "excl",
      ratio: raw.ratio === "markup" ? "markup" : "margin",
      minimums: { ...DEFAULT_MINIMUMS, ...(raw.minimums ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // No storage: the choice lasts for this visit.
  }
}

/** A margin badge in the cell's colour: its status against the group's own minimum. */
function Badge({ status, children, title }: { status: MarginStatus | null; children: React.ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
        status ? TONE[status] : "text-slate-500"
      }`}
    >
      {status === "loss" && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

const statusOf = (margin: string | null, minimum: string): MarginStatus | null =>
  margin === null ? null : Number(margin) < 0 ? "loss" : Number(margin) < Number(minimum) ? "low" : "ok";

/** The cell's working, opened from its button (click, or focus with the keyboard). */
function Breakdown({ row, tier, label }: { row: TierMarginRow; tier: TierMargin; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const sections: { title: string; rows: { label: string; value: string }[] }[] = [
    { title: "Liste fiyatı", rows: breakdown(row.cost, tier) },
    ...tier.havale.map((s, i) => ({
      title: tier.segment === "RETAIL" && i > 0 ? havaleLabel(s, true) : havaleLabel(s, false),
      rows: breakdown(row.cost, tier, s),
    })),
  ];
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-red-500 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <Info className="h-3 w-3" aria-hidden /> Hesap
        <span className="sr-only"> dökümü: {label}</span>
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={`${label} hesap dökümü`}
          className="absolute end-0 top-full z-30 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs shadow-xl dark:border-white/10 dark:bg-zinc-900"
        >
          {sections.map((section) => (
            <dl key={section.title} className="mb-2 last:mb-0">
              <p className="mb-1 font-semibold text-slate-900 dark:text-zinc-100">
                {label} · {section.title}
              </p>
              {section.rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-3 py-0.5">
                  <dt className="text-slate-500 dark:text-zinc-400">{r.label}</dt>
                  <dd className="font-mono tabular-nums">{r.value}</dd>
                </div>
              ))}
            </dl>
          ))}
        </div>
      )}
    </div>
  );
}

function Cell({ row, tier, label, prefs }: { row: TierMarginRow; tier: TierMargin | undefined; label: string; prefs: Prefs }) {
  if (!tier || tier.price_excl_vat === null) return <span className="text-slate-400 dark:text-zinc-500">{DASH}</span>;
  const [standard, step] = tier.havale as [HavaleScenario | undefined, HavaleScenario | undefined];
  const listStatus = statusOf(tier.margin_percent, tier.min_margin_percent);
  return (
    <div className="flex min-w-[9.5rem] flex-col items-end gap-1">
      <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-zinc-400">{priceOf(tier, prefs.price)}</span>
      <Badge status={listStatus}>{ratioOf(tier, prefs.ratio)}</Badge>
      <span className="whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums">Net Kâr: {signedLira(tier.profit)}</span>
      {standard && (
        <Badge status={statusOf(standard.margin_percent, tier.min_margin_percent)} title={`Havale ile net kâr ${signedLira(standard.profit)}`}>
          <span className="font-sans font-medium">{havaleLabel(standard, false)}:</span> {ratioOf(standard, prefs.ratio)}
          <span className="font-sans font-normal opacity-80">· {signedLira(standard.profit)}</span>
        </Badge>
      )}
      {step && (
        <span className="whitespace-nowrap font-mono text-[11px] text-slate-500 tabular-nums dark:text-zinc-400">
          {havaleLabel(step, true)}: {ratioOf(step, prefs.ratio)} · {signedLira(step.profit)}
        </span>
      )}
      {tier.status && tier.status !== "ok" && (
        <span className={`whitespace-nowrap rounded px-1.5 text-[10px] font-semibold ${tier.status === "loss" ? "text-red-700 dark:text-red-400" : "text-orange-700 dark:text-orange-300"}`}>
          {STATUS_LABEL[tier.status]} (asgari %{Number(tier.min_margin_percent)})
        </span>
      )}
      <Breakdown row={row} tier={tier} label={label} />
    </div>
  );
}

/** "Asgari marj": each group's minimum, typed as a percent, applied on Enter or on leaving the box. */
function MinimumInput({ segment, label, value, onChange }: { segment: Segment; label: string; value: number; onChange: (s: Segment, v: number) => void }) {
  const id = useId();
  const [typed, setTyped] = useState(String(value));
  const [typedFor, setTypedFor] = useState(value);
  if (typedFor !== value) {
    setTypedFor(value);
    setTyped(String(value));
  }
  const apply = () => {
    const n = Number(typed.replace(",", "."));
    if (Number.isFinite(n) && n >= -100 && n <= 100) onChange(segment, Math.round(n * 10) / 10);
    else setTyped(String(value));
  };
  return (
    <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300">
      {label}
      <span className="relative">
        <span className="pointer-events-none absolute inset-y-0 start-2 flex items-center text-slate-400">%</span>
        <input
          id={id}
          inputMode="decimal"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={apply}
          onKeyDown={(e) => e.key === "Enter" && apply()}
          className="h-8 w-16 rounded-md border border-slate-300 bg-white ps-5 pe-2 font-mono text-xs tabular-nums focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-white/15 dark:bg-zinc-900"
        />
      </span>
    </label>
  );
}

/**
 * "Fiyat Grubu Marjları": every costed product's list price per group against
 * today's cost, with the havale price each group is really charged (backend
 * app.services.havale, the cart's own rule): Perakende 5% and ≥₺30,000 7%;
 * Kafe / Toptan / Bayi a fixed 5% where the product's switch for the group is
 * on, nothing otherwise. Each group is judged against its own minimum margin.
 */
export function TierMarginsPanel({ base }: { base: Params }) {
  const [show, setShow] = useState<"alerts" | "all">("alerts");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  // The bar as this browser left it, read once it has loaded.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPrefs(readPrefs()), []);
  const update = (next: Partial<Prefs>) =>
    setPrefs((p) => {
      const merged = { ...p, ...next };
      savePrefs(merged);
      return merged;
    });

  const mins = minimumParams(prefs.minimums);
  const params = { ...base, ...mins, only_alerts: show === "alerts", limit: FETCHED };
  const { data, error, loading } = useReport(`tiers|${JSON.stringify(params)}`, (signal) => reportTierMargins(params, signal));
  const alerts = data?.filter((r) => r.alert).length ?? 0;
  const losses = data?.filter((r) => r.status === "loss").length ?? 0;
  const tier = (r: TierMarginRow, s: Segment) => r.tiers.find((t) => t.segment === s);
  const priceLabel = PRICE_MODE_LABEL[prefs.price];

  const columns: Column<TierMarginRow>[] = [
    {
      key: "name",
      header: "Ürün",
      render: (r) => (
        <ProductCell
          code={r.code}
          name={r.name}
          note={
            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              {r.status && r.status !== "ok" && <Badge status={r.status}>{STATUS_LABEL[r.status]}</Badge>}
              {r.brand}
            </span>
          }
        />
      ),
      sortValue: (r) => r.name,
    },
    {
      key: "cost",
      header: "Maliyet (KDV hariç)",
      align: "right",
      render: (r) => <Figure muted>{formatMoney(r.cost)}</Figure>,
      sortValue: (r) => Number(r.cost),
    },
    ...SEGMENTS.map(
      ({ segment, label }): Column<TierMarginRow> => ({
        key: segment,
        header: `${label} · ${priceLabel} · ${RATIO_MODE_LABEL[prefs.ratio]}`,
        align: "right",
        render: (r) => <Cell row={r} tier={tier(r, segment)} label={label} prefs={prefs} />,
        sortValue: (r) => {
          const t = tier(r, segment);
          const m = t?.havale_margin_percent ?? t?.margin_percent;
          return m == null ? null : Number(m);
        },
      }),
    ),
  ];

  return (
    <ReportPanel
      id="tiers"
      title="Fiyat Grubu Marjları"
      description={
        <>
          Bugünkü liste fiyatları bugünkü maliyete karşı. Net kâr her zaman KDV hariç, adet başı. Havale: Perakende %5 (≥30.000 TL sepette %7);
          Kafe, Toptan ve Bayi yalnızca ürünün o grup için havale indirimi açıksa sabit %5 — sepet tutarı ne olursa olsun %7 uygulanmaz.
          Durum: grubun asgari marjının altında <strong>Düşük Marj</strong>, %0&apos;ın altında <strong>Zararda</strong> (liste ve %5 havale fiyatından düşük olanına göre).
          {data && ` ${formatCount(alerts)} üründe uyarı, ${formatCount(losses)} üründe zarar.`}
          {data && data.length > SHOWN && ` İlk ${SHOWN} ürün gösteriliyor; tamamı Excel'de.`}
        </>
      }
      controls={
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Segmented label="Gösterilen ürünler" value={show} options={SHOW} onChange={setShow} />
            <Segmented label="Fiyat görünümü" value={prefs.price} options={PRICE_MODES} onChange={(price) => update({ price })} />
            <Segmented label="Oran görünümü" value={prefs.ratio} options={RATIO_MODES} onChange={(ratio) => update({ ratio })} />
          </div>
          <fieldset className="flex flex-wrap items-center gap-3">
            <legend className="sr-only">Grup bazlı asgari marj</legend>
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">Asgari marj</span>
            {SEGMENTS.map(({ segment, label }) => (
              <MinimumInput
                key={segment}
                segment={segment}
                label={label}
                value={prefs.minimums[segment]}
                onChange={(s, v) => update({ minimums: { ...prefs.minimums, [s]: v } })}
              />
            ))}
          </fieldset>
        </div>
      }
      actions={<ExportButton report="tier-margins" params={{ ...base, ...mins, only_alerts: show === "alerts" }} />}
      error={error}
    >
      <DataTable
        caption="Fiyat grubu marjları"
        columns={columns}
        rows={data ? data.slice(0, SHOWN) : null}
        rowKey={(r) => r.product_id}
        loading={loading}
        empty={show === "alerts" ? "Asgari marjın altında ürün yok." : "Maliyeti girilmiş ürün yok."}
        rowClassName={(r) =>
          r.status === "loss" ? "bg-red-50/70 dark:bg-red-500/[0.07]" : r.status === "low" ? "bg-orange-50/50 dark:bg-orange-500/[0.05]" : ""
        }
      />
    </ReportPanel>
  );
}
