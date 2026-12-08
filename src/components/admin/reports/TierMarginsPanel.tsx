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

import { DataTable, ProductCell, type Column } from "./DataTable";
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
/** "Ürün" and "Maliyet" keep these widths (and stay put on a narrow window). */
const PRODUCT_WIDTH = 210;
const COST_WIDTH = 96;
/** A group's column never narrower than this: below it the table scrolls (Ürün and Maliyet stay put). */
const GROUP_MIN_WIDTH = 158;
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
  /** The groups shown as columns; all four by default. */
  groups: Segment[];
}
const ALL_GROUPS: Segment[] = SEGMENTS.map((s) => s.segment);
const DEFAULT_PREFS: Prefs = { price: "excl", ratio: "margin", minimums: DEFAULT_MINIMUMS, groups: ALL_GROUPS };

/** The bar's choices, kept in this browser (a convenience; the defaults stand without it). */
function readPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Partial<Prefs> | null;
    if (!raw) return DEFAULT_PREFS;
    return {
      price: raw.price === "incl" ? "incl" : "excl",
      ratio: raw.ratio === "markup" ? "markup" : "margin",
      minimums: { ...DEFAULT_MINIMUMS, ...(raw.minimums ?? {}) },
      groups: Array.isArray(raw.groups) && raw.groups.some((g) => ALL_GROUPS.includes(g))
        ? ALL_GROUPS.filter((g) => raw.groups!.includes(g))
        : ALL_GROUPS,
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
function Badge({
  status,
  children,
  title,
  icon = false,
}: {
  status: MarginStatus | null;
  children: React.ReactNode;
  title?: string;
  /** The warning sign on a loss: on the product's own label, not in the narrow cells. */
  icon?: boolean;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
        status ? TONE[status] : "text-slate-500"
      }`}
    >
      {icon && status === "loss" && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />}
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
        title="Hesap dökümü"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-red-500 dark:text-zinc-500 dark:hover:text-zinc-100"
      >
        <Info className="h-3.5 w-3.5" aria-hidden />
        <span className="sr-only">Hesap dökümü: {label}</span>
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
  const minimum = `asgari %${Number(tier.min_margin_percent)}`;
  const said = (s: MarginStatus | null) => (s ? `${STATUS_LABEL[s]} (${minimum})` : undefined);
  return (
    // Three lines at most: the price (and the working, ⓘ), the list margin and
    // net profit, then the havale price's — Perakende's ≥30.000 TL step is a
    // "%7" mark here and in full in the working.
    <div className="flex flex-col items-end gap-0.5 text-[11px] leading-tight tabular-nums">
      <span className="flex items-center gap-1 whitespace-nowrap">
        <span className="text-[12px] font-medium text-slate-700 dark:text-zinc-200">{priceOf(tier, prefs.price)}</span>
        {step && (
            <span
              title={`${havaleLabel(step, true)}: ${ratioOf(step, prefs.ratio)}, net kâr ${signedLira(step.profit)}`}
              className="rounded bg-slate-100 px-1 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-zinc-300"
            >
              %{Number(step.rate_percent)}
            </span>
          )}
        <Breakdown row={row} tier={tier} label={label} />
      </span>
      <span className="flex items-center gap-1 whitespace-nowrap">
        <Badge status={listStatus} title={said(listStatus)}>
          {ratioOf(tier, prefs.ratio)}
        </Badge>
        <span className="font-semibold">{signedLira(tier.profit)}</span>
      </span>
      {standard && (
        <span className="flex items-center gap-1 whitespace-nowrap">
          <Badge
            status={statusOf(standard.margin_percent, tier.min_margin_percent)}
            title={`${havaleLabel(standard, false)} ile: ${ratioOf(standard, prefs.ratio)}, net kâr ${signedLira(standard.profit)}`}
          >
            H(%{Number(standard.rate_percent)}):{ratioOf(standard, prefs.ratio)}
          </Badge>
          <span className="text-slate-600 dark:text-zinc-300">{signedLira(standard.profit)}</span>
        </span>
      )}
    </div>
  );
}

/**
 * "Tüm Gruplar" or any of the four, toggled on and off: a price manager can
 * look at one channel alone. At least one group always stays on.
 */
function GroupFilter({ value, onChange }: { value: Segment[]; onChange: (groups: Segment[]) => void }) {
  const all = value.length === ALL_GROUPS.length;
  const chip = (on: boolean) =>
    `h-8 rounded-md px-2.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-500 ${
      on ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100" : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
    }`;
  const toggle = (segment: Segment) => {
    // From "all", a click picks that group alone; otherwise it switches it on or off.
    const next = all ? [segment] : value.includes(segment) ? value.filter((g) => g !== segment) : [...value, segment];
    onChange(next.length ? ALL_GROUPS.filter((g) => next.includes(g)) : ALL_GROUPS);
  };
  return (
    <div role="group" aria-label="Gösterilen fiyat grupları" className="inline-flex flex-wrap rounded-lg bg-slate-100 p-0.5 dark:bg-white/5">
      <button type="button" aria-pressed={all} onClick={() => onChange(ALL_GROUPS)} className={chip(all)}>
        Tüm Gruplar
      </button>
      {SEGMENTS.map(({ segment, label }) => (
        <button key={segment} type="button" aria-pressed={!all && value.includes(segment)} onClick={() => toggle(segment)} className={chip(!all && value.includes(segment))}>
          {label}
        </button>
      ))}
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

  const columns: Column<TierMarginRow>[] = [
    {
      key: "name",
      header: "Ürün",
      width: PRODUCT_WIDTH,
      render: (r) => (
        <ProductCell
          code={r.code}
          name={r.name}
          lines={2}
          note={
            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              {r.status && r.status !== "ok" && (
                <Badge status={r.status} icon>
                  {STATUS_LABEL[r.status]}
                </Badge>
              )}
              {r.brand}
            </span>
          }
        />
      ),
      sortValue: (r) => r.name,
    },
    {
      key: "cost",
      header: "Maliyet",
      align: "right",
      width: COST_WIDTH,
      render: (r) => (
        <span className="whitespace-nowrap text-[11.5px] tabular-nums text-slate-500 dark:text-zinc-400" title="Maliyet (KDV hariç)">
          {formatMoney(r.cost)}
        </span>
      ),
      sortValue: (r) => Number(r.cost),
    },
    ...SEGMENTS.filter(({ segment }) => prefs.groups.includes(segment)).map(
      ({ segment, label }): Column<TierMarginRow> => ({
        key: segment,
        // The mode is the bar's (selected above); the header is the group alone.
        header: label,
        align: "right",
        className: "!px-1.5",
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
            <GroupFilter value={prefs.groups} onChange={(groups) => update({ groups })} />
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
        compact
        stickyColumns={2}
        minWidth={PRODUCT_WIDTH + COST_WIDTH + GROUP_MIN_WIDTH * prefs.groups.length}
        empty={show === "alerts" ? "Asgari marjın altında ürün yok." : "Maliyeti girilmiş ürün yok."}
        rowClassName={(r) =>
          r.status === "loss" ? "bg-red-50/70 dark:bg-red-500/[0.07]" : r.status === "low" ? "bg-orange-50/50 dark:bg-orange-500/[0.05]" : ""
        }
      />
    </ReportPanel>
  );
}
