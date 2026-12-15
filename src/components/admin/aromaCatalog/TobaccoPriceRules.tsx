"use client";

/*
 * Tütün Fiyat Cetveli — kiosk /yonetim ve nargilemalzemesi.com/admin › Aroma Kiosk'ta birebir aynı dosya.
 * Marka × gramaj başına bir satır: Alış (KDV hariç/dahil, KDV %) → +Toptan % → +Kafe % → +Perakende %;
 * sonuç KDV dahil Toptan / Kafe / Perakende canlı hesaplanır (tobaccoPricing.ts = sunucudaki hesap).
 * "Markaya uygula" kuralı ve o markanın o gramajdaki tüm aromalarının fiyatlarını TASLAĞA yazar
 * (Perakende → iki şubenin fiyatı); hepsi "Değişiklikleri Kaydet" ile tek işlemde kaydedilir.
 * Tekil aroma fiyatı sonra satırdan değiştirilebilir.
 */

import { useState } from "react";

import { catPrice } from "./aromaCatalog";
import { computeRule, EMPTY_RULE, type PriceRule, ruleForServer, ruleProblem, VAT_RATES, type RuleFigures } from "./tobaccoPricing";

export interface RuleBrand {
  id: number;
  name: string;
  flavorCount: number;
}

type ServerRule = ReturnType<typeof ruleForServer>;

const field = "h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 text-right text-sm tabular-nums text-zinc-900 outline-none focus:border-red-500";

const display = (v: string) => v.replace(".", ",");

function RuleRow({ brand, size, saved, dirty, onApply, onClear }: {
  brand: RuleBrand;
  size: number;
  saved: PriceRule | null;
  dirty: boolean;
  onApply: (rule: ServerRule, figures: RuleFigures) => void;
  onClear: () => void;
}) {
  const start = saved ? { ...saved, cost: display(saved.cost), wholesale_pct: display(saved.wholesale_pct),
    cafe_pct: display(saved.cafe_pct), retail_pct: display(saved.retail_pct) } : EMPTY_RULE;
  const [rule, setRule] = useState<PriceRule>(start);
  const set = <K extends keyof PriceRule>(k: K, v: PriceRule[K]) => setRule((r) => ({ ...r, [k]: v }));
  const figures = computeRule(rule);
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
        <td key={t} data-testid={`rule-${t}`} className="whitespace-nowrap py-2 pe-3 text-right font-mono text-sm font-bold tabular-nums text-zinc-900">
          {figures ? catPrice(figures[t]) : "—"}
        </td>
      ))}
      <td className="whitespace-nowrap py-2 pe-3 text-right">
        <button type="button" disabled={!figures || brand.flavorCount === 0}
          onClick={() => figures && onApply(ruleForServer(rule), figures)}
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
  ruleOf: (brandId: number, size: number) => PriceRule | null;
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
          {"“Markaya uygula” taslağa yazar; alttaki "}<b>Değişiklikleri Kaydet</b>{" ile kural ve fiyatlar birlikte kaydedilir."}
        </p>
      </div>
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-zinc-800 bg-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-700">
            <th className="py-2 pe-2 ps-3">Gramaj</th><th className="py-2 pe-2 text-right">Alış ₺</th><th className="py-2 pe-2">KDV</th>
            <th className="py-2 pe-2 text-right">Toptan %</th><th className="py-2 pe-2 text-right">Kafe %</th><th className="py-2 pe-2 text-right">Perakende %</th>
            <th className="py-2 pe-3 text-right">Toptan</th><th className="py-2 pe-3 text-right">Kafe</th><th className="py-2 pe-3 text-right">Perakende</th><th />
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
