"use client";

/*
 * Tütün Fiyat Cetveli — kiosk /yonetim ve nargilemalzemesi.com/admin › Aroma Kiosk'ta birebir aynı dosya.
 * Marka × gramaj başına bir satır: Alış (KDV hariç/dahil, KDV %) → +Toptan % → +Kafe % → +Perakende %;
 * sonuç KDV dahil Toptan / Kafe / Perakende canlı hesaplanır (tobaccoPricing.ts = sunucudaki hesap).
 * "Markaya uygula" kuralı ve o markanın o gramajdaki tüm aromalarının fiyatlarını TASLAĞA yazar
 * (Perakende → iki şubenin fiyatı); hepsi "Değişiklikleri Kaydet" ile tek işlemde kaydedilir.
 * Tekil aroma fiyatı sonra satırdan değiştirilebilir.
 *
 * Sağdaki Toptan / Kafe / Perakende kutuları hesaplanan fiyatı gösterir; üzerine yazılan rakam o kademenin elle son
 * fiyatı olur (ör. 123,59 yerine 125). Boşaltınca ya da "↺" ile hesaplanana döner. Elle fiyat zinciri beslemez;
 * Perakende elle de tam liraya yukarı yuvarlanır.
 */

import { useState } from "react";

import { catPrice } from "./aromaCatalog";
import {
  computeRule, EMPTY_RULE, finalRule, OVERRIDE_FIELD, overriddenTiers, type PriceRule, ruleForServer, ruleProblem,
  type RuleFigures, VAT_RATES,
} from "./tobaccoPricing";

export interface RuleBrand {
  id: number;
  name: string;
  flavorCount: number;
}

type ServerRule = ReturnType<typeof ruleForServer>;
/** Kayıtlı (ya da taslaktaki) kural: elle fiyat alanları boş/yok olabilir. */
type StoredRule = Omit<PriceRule, "wholesale_price" | "cafe_price" | "retail_price"> & {
  wholesale_price?: string | null;
  cafe_price?: string | null;
  retail_price?: string | null;
};

const field = "h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 text-right text-sm tabular-nums text-zinc-900 outline-none focus:border-red-500";

const display = (v: string | null | undefined) => (v ?? "").replace(".", ",");
const TIER_LABEL = { WHOLESALE: "Toptan", CAFE: "Kafe", RETAIL: "Perakende" } as const;

/** Sonuç hücresi: boşken hesaplanan fiyat (placeholder) görünür; yazılan rakam elle son fiyat olur. */
function OverrideCell({ label, tier, computed, value, final, onChange }: {
  label: string;
  tier: keyof RuleFigures;
  computed: number | null;
  value: string;
  final: number | null;
  onChange: (v: string) => void;
}) {
  const manual = value.trim() !== "";
  const auto = computed === null ? "—" : catPrice(computed).replace(" ₺", "");
  return (
    <td className="w-[118px] py-2 pe-2 align-top" data-testid={`rule-${tier}`} data-manual={manual || undefined}>
      <div className={`flex h-9 items-center rounded-md border pe-1.5 ${manual ? "border-amber-500 bg-amber-50 ring-1 ring-amber-400" : "border-zinc-200 bg-zinc-50"}`}>
        <input aria-label={`${label} ${TIER_LABEL[tier]} son fiyat`} inputMode="decimal" value={value} placeholder={auto}
          onChange={(e) => onChange(e.target.value)}
          className="h-full w-full min-w-0 bg-transparent px-2 text-right font-mono text-sm font-bold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-900 focus:placeholder:text-zinc-400" />
        <span className="text-xs text-zinc-500">₺</span>
      </div>
      {manual && (
        <div className="mt-1 flex items-center justify-end gap-1 text-[10.5px] leading-tight">
          <span className="font-semibold text-amber-700" title={`Hesaplanan: ${auto} ₺`}>
            elle{tier === "RETAIL" && final !== null && Number(value.replace(/\./g, "").replace(",", ".")) !== final ? ` → ${catPrice(final)}` : ""}
          </span>
          <button type="button" onClick={() => onChange("")} aria-label={`${label} ${TIER_LABEL[tier]} otomatiğe dön`}
            title={`Hesaplanana dön (${auto} ₺)`}
            className="rounded px-1 font-semibold text-zinc-600 ring-1 ring-inset ring-zinc-300 hover:bg-zinc-100">↺ {auto}</button>
        </div>
      )}
    </td>
  );
}

function RuleRow({ brand, size, saved, dirty, onApply, onClear }: {
  brand: RuleBrand;
  size: number;
  saved: StoredRule | null;
  dirty: boolean;
  onApply: (rule: ServerRule, figures: RuleFigures) => void;
  onClear: () => void;
}) {
  const start: PriceRule = saved ? { ...saved, cost: display(saved.cost), wholesale_pct: display(saved.wholesale_pct),
    cafe_pct: display(saved.cafe_pct), retail_pct: display(saved.retail_pct), wholesale_price: display(saved.wholesale_price),
    cafe_price: display(saved.cafe_price), retail_price: display(saved.retail_price) } : EMPTY_RULE;
  const [rule, setRule] = useState<PriceRule>(start);
  const set = <K extends keyof PriceRule>(k: K, v: PriceRule[K]) => setRule((r) => ({ ...r, [k]: v }));
  const figures = computeRule(rule);                     // yüzdelerden
  const final = finalRule(rule);                         // elle fiyat varsa o
  const manual = overriddenTiers(rule);
  const problem = rule.cost.trim() ? ruleProblem(rule) : null;
  const label = `${brand.name} ${size}GR`;

  return (
    <tr data-testid="rule-row" data-dirty={dirty || undefined} className={`border-b border-zinc-100 ${dirty ? "bg-amber-50/70" : ""}`}>
      <td className="whitespace-nowrap py-2 pe-2 ps-3 text-sm font-semibold text-zinc-800">
        {dirty && <span aria-hidden className="me-1.5 inline-block h-2 w-2 rounded-full bg-amber-500" />}
        {size}GR
      </td>
      <td className="w-[96px] py-2 pe-2">
        <input aria-label={`${label} alış`} inputMode="decimal" placeholder="—" value={rule.cost} onChange={(e) => set("cost", e.target.value)} className={field} />
      </td>
      <td className="py-2 pe-2">
        <div className="flex gap-1">
          <select aria-label={`${label} KDV durumu`} value={rule.vat_mode} onChange={(e) => set("vat_mode", e.target.value as PriceRule["vat_mode"])}
            className="h-9 rounded-md border border-zinc-300 bg-white px-1.5 text-xs text-zinc-900">
            <option value="EXCL">KDV hariç</option>
            <option value="INCL">KDV dahil</option>
          </select>
          <select aria-label={`${label} KDV oranı`} value={rule.vat_rate} onChange={(e) => set("vat_rate", Number(e.target.value))}
            className="h-9 rounded-md border border-zinc-300 bg-white px-1.5 text-xs text-zinc-900">
            {VAT_RATES.map((r) => <option key={r} value={r}>%{r}</option>)}
          </select>
        </div>
      </td>
      {(["wholesale_pct", "cafe_pct", "retail_pct"] as const).map((k) => (
        <td key={k} className="w-[78px] py-2 pe-2">
          <input aria-label={`${label} ${k === "wholesale_pct" ? "Toptan" : k === "cafe_pct" ? "Kafe" : "Perakende"} %`} inputMode="decimal" placeholder="0"
            value={rule[k]} onChange={(e) => set(k, e.target.value)} className={field} />
        </td>
      ))}
      {(["WHOLESALE", "CAFE", "RETAIL"] as const).map((t) => (
        <OverrideCell key={t} label={label} tier={t} computed={figures ? figures[t] : null} final={final ? final[t] : null}
          value={rule[OVERRIDE_FIELD[t]]} onChange={(v) => set(OVERRIDE_FIELD[t], v)} />
      ))}
      <td className="whitespace-nowrap py-2 pe-3 text-right align-top">
        {manual.size > 0 && <span className="me-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-800">elle ayarlandı</span>}
        <button type="button" disabled={!final || brand.flavorCount === 0}
          onClick={() => final && onApply(ruleForServer(rule), final)}
          title={problem ?? `${brand.name} markasının ${brand.flavorCount} aromasına ${size}GR fiyatlarını taslak olarak yazar`}
          className="h-9 rounded-lg bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40">
          Markaya uygula
        </button>
        {saved && (
          <button type="button" onClick={() => { setRule(EMPTY_RULE); onClear(); }} aria-label={`${label} kuralını sil`}
            className="ms-1 h-9 rounded-lg px-2 text-xs font-semibold text-zinc-500 ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50">
            Sil
          </button>
        )}
        {problem && <div role="alert" className="mt-1 text-[11px] font-medium text-red-600">{problem}</div>}
      </td>
    </tr>
  );
}

export function TobaccoPriceRules({ brands, sizes, ruleOf, isDirty, onApply, onClear, version }: {
  brands: RuleBrand[];
  sizes: number[];
  /** Taslak uygulanmış kural (yoksa null). */
  ruleOf: (brandId: number, size: number) => StoredRule | null;
  isDirty: (brandId: number, size: number) => boolean;
  onApply: (brandId: number, size: number, rule: ServerRule, figures: RuleFigures) => void;
  onClear: (brandId: number, size: number) => void;
  /** Kaydet / Vazgeç sonrası satırları kayıtlı hâle döndürmek için. */
  version: number;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-sm [color-scheme:light]" data-testid="tobacco-rules">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h3 className="text-sm font-bold">Tütün Fiyat Cetveli <span className="font-medium text-zinc-500">· Toptan → Kafe → Perakende</span></h3>
        <p className="mt-0.5 text-xs leading-relaxed text-zinc-600">
          {"Fiyat Hesaplama Cetveli'nin zinciri: alışın üstüne sırayla Toptan, Kafe ve Perakende yüzdesi eklenir; KDV bir kez. "}
          {"Sonuçlar KDV dahil — Toptan/Kafe kuruşlu, Perakende tam liraya yukarı. Perakende = tabletteki şube fiyatı (iki şube). "}
          {"Toptan/Kafe/Perakende kutularına yazdığınız rakam elle son fiyat olur (zinciri değiştirmez); ↺ ile hesaplanana döner. "}
          {"“Markaya uygula” taslağa yazar; alttaki "}<b>Değişiklikleri Kaydet</b>{" ile kural ve fiyatlar birlikte kaydedilir."}
        </p>
      </div>
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-zinc-800 bg-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-700">
            <th className="py-2 pe-2 ps-3">Gramaj</th><th className="py-2 pe-2 text-right">Alış ₺</th><th className="py-2 pe-2">KDV</th>
            <th className="py-2 pe-2 text-right">Toptan %</th><th className="py-2 pe-2 text-right">Kafe %</th><th className="py-2 pe-2 text-right">Perakende %</th>
            <th className="py-2 pe-3 text-right">Toptan ₺</th><th className="py-2 pe-3 text-right">Kafe ₺</th><th className="py-2 pe-3 text-right">Perakende ₺</th><th />
          </tr>
        </thead>
        {brands.map((b) => (
          <tbody key={b.id}>
            <tr className="bg-zinc-50">
              <th colSpan={10} className="px-3 py-1.5 text-left text-xs font-extrabold uppercase tracking-[0.14em] text-red-800">
                {b.name} <span className="font-semibold normal-case tracking-normal text-zinc-500">· {b.flavorCount} aroma</span>
              </th>
            </tr>
            {sizes.map((g) => (
              <RuleRow key={`${b.id}:${g}:${version}`} brand={b} size={g} saved={ruleOf(b.id, g)} dirty={isDirty(b.id, g)}
                onApply={(rule, figures) => onApply(b.id, g, rule, figures)} onClear={() => onClear(b.id, g)} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
