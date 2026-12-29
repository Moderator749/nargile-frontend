"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ExternalLink, Search, X } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { Alert } from "@/components/ui/Alert";
import { Dialog } from "@/components/ui/Dialog";
import {
  adminKioskBatch,
  adminKioskBrandLogo,
  adminKioskCatalog,
  adminKioskSsoUrl,
  adminKioskStatus,
  type KioskBranchSlug,
  type KioskCatalog,
  type KioskFlavor,
} from "@/lib/adminApi";
import {
  allIn,
  anyIn,
  formatPrice,
  guardedHref,
  type KioskFilter as Filter,
  matchesFilter,
  matchesQuery,
  parsePrice,
  isTierScope,
  type PriceScope,
  SCOPE_LABEL,
  scopedPrice,
} from "@/lib/aromaKiosk";
import {
  applyDraftAll, applyDraftRules, beforeUnloadGuard, changeCount, type Draft, DRAFT_BRANCHES, type DraftBranch, dirtyFlavorIds,
  draftPrice, draftRule, draftTier, isDirtyRule, isDirtyTier,
  draftStock, EMPTY_DRAFT, isDirtyPrice, isDirtyStock, toBatch, UNSAVED_BODY, UNSAVED_TITLE,
} from "@/lib/aromaKioskDraft";
import { brandChangeCounts, groupByBrand, useBrandAccordion } from "@/lib/aromaKioskAccordion";
import { getApiErrorMessage } from "@/lib/errors";
import { downloadLookbookPdf } from "@/lib/lookbookPdf";
import { AromaPriceCatalog } from "@/components/admin/aromaCatalog/AromaPriceCatalog";
import { TobaccoPriceRules } from "@/components/admin/aromaCatalog/TobaccoPriceRules";
import type { RuleFigures } from "@/components/admin/aromaCatalog/tobaccoPricing";
import { PriceListPanel } from "@/components/admin/aromaPriceList/PriceListPanel";
import { type SupplyHandle, SupplyPanel } from "@/components/admin/aromaSupply/SupplyPanel";

const MENU_URL = "https://menu.sultannargile.com/";
const fieldCls = "h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-white/10 dark:bg-zinc-900";

/** One ₺ box: saves on blur / Enter when the value changed; Esc restores. Empty or 0 clears ("—"). */
function PriceInput({ value, label, dirty, onSave }: {
  value: number | null | "mixed"; label: string; dirty?: boolean; onSave: (v: number | null) => void;
}) {
  const shown = value === "mixed" || value === null ? "" : String(value).replace(".", ",");
  const [text, setText] = useState(shown);
  const [bad, setBad] = useState(false);
  const [lastShown, setLastShown] = useState(shown);
  if (shown !== lastShown) {
    setLastShown(shown);
    setText(shown);
  }
  function commit() {
    const v = parsePrice(text);
    if (v === undefined) return setBad(true);
    setBad(false);
    const next = v === 0 ? null : v;
    if (value !== "mixed" && next === value) return setText(shown);
    if (value === "mixed" && next === null) return setText(shown);
    onSave(next);
  }
  return (
    <label data-dirty={dirty || undefined} className={`relative flex h-8 w-[84px] items-center rounded-md border pr-1.5 ${
      bad ? "border-red-500 bg-white dark:bg-zinc-900"
        : dirty ? "border-amber-500 bg-amber-50 ring-1 ring-amber-400 dark:bg-amber-500/10"
          : "border-slate-300 bg-white dark:border-white/15 dark:bg-zinc-900"}`}>
      {dirty && <span aria-hidden className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-900" />}
      <input inputMode="decimal" aria-label={label} value={text} placeholder={value === "mixed" ? "farklı" : "—"}
        onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setText(shown); setBad(false); }
        }}
        className="h-full w-full min-w-0 bg-transparent px-1.5 text-right text-xs font-semibold tabular-nums outline-none" />
      <span className="text-[11px] text-slate-400">₺</span>
    </label>
  );
}


/**
 * Aroma Kiosk: the in-store tablets' flavour menu (menu.sultannargile.com).
 * Each flavour has a Var/Yok switch per branch (BHS, ESN) and size (25/50/250 GR)
 * and ₺ prices; edits are a draft until "Değişiklikleri Kaydet" saves them in one
 * kiosk transaction, and the tablets show it within a minute. Brands, texts
 * and devices are managed in the kiosk's own panel (linked above).
 */
export function AdminAromaKioskView() {
  const [status, setStatus] = useState<{ configured: boolean; panel_url: string } | null>(null);
  const [saved, setData] = useState<KioskCatalog | null>(null);
  // Draft: switches and ₺ boxes collect here; "Değişiklikleri Kaydet" writes them in one batch.
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [draftVersion, setDraftVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const router = useRouter();
  const changes = changeCount(draft);
  // Tedarik Listesi: mounted on its first opening and kept, so a half-filled list outlives a look at another tab.
  const [supplyOpened, setSupplyOpened] = useState(false);
  const [supplyUnsaved, setSupplyUnsaved] = useState(false);
  const supply = useRef<SupplyHandle>(null);
  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current = changes > 0 || supplyUnsaved;
  }, [changes, supplyUnsaved]);
  const data = useMemo(() => saved && { ...saved, flavors: applyDraftAll(saved.flavors, draft) }, [saved, draft]);
  const savedById = useMemo(() => new Map((saved?.flavors ?? []).map((f) => [f.id, f])), [saved]);
  const dirtyIds = useMemo(() => dirtyFlavorIds(draft), [draft]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [brandId, setBrandId] = useState<number | "all">("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [bulkBranch, setBulkBranch] = useState<KioskBranchSlug>("bahcelievler");
  const [bulkSize, setBulkSize] = useState<number | null>(null);
  const [priceScope, setPriceScope] = useState<PriceScope>("both");
  const [bpBrand, setBpBrand] = useState<number | "">("");
  const [view, setView] = useState<"stock" | "catalog" | "prices" | "supply">("stock");
  const [logos, setLogos] = useState<Record<number, string>>({});
  const [bpVals, setBpVals] = useState<Record<string, string>>({});

  const load = useCallback((signal?: AbortSignal) => {
    adminKioskStatus(signal)
      .then((s) => {
        setStatus(s);
        if (s.configured) return adminKioskCatalog(signal).then(setData);
      })
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(getApiErrorMessage(err, "Aroma Kiosk yüklenemedi."));
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  /** The saved catalogue read again, for the Fiyat Listesi. */
  const saves = useRef(0);
  const refresh = useCallback(async () => {
    const before = saves.current;
    const next = await adminKioskCatalog();
    // Not over a save that went through meanwhile: this may have been read before it. Unchanged brands stay the same object, or their logos would load again.
    if (before === saves.current) setData((now) => (now && JSON.stringify(now.brands) === JSON.stringify(next.brands) ? { ...next, brands: now.brands } : next));
    return next;
  }, []);

  // Closing / reloading the tab: the browser's own prompt.
  useEffect(() => {
    const handler = beforeUnloadGuard(() => dirtyRef.current);
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // Leaving for another admin page through any link (sidebar, header…): ask first.
  // Capture phase on document runs before Next's <Link> handler, so the navigation never starts.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!dirtyRef.current) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const to = guardedHref(
        { href: link.href, target: link.target, hasDownload: link.hasAttribute("download") },
        event, window.location,
      );
      if (!to) return;
      event.preventDefault();
      event.stopPropagation();
      setLeaveTo(to);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const brands = useMemo(() => new Map((data?.brands ?? []).map((b) => [b.id, b.name])), [data]);

  // Brand logos, once, through the admin-only proxy (blob URLs: same-origin, so the catalogue PDF can draw them);
  // the stock list's brand headers use them too.
  const brandList = saved?.brands;
  useEffect(() => {
    if (!brandList) return;
    const controller = new AbortController();
    const made: string[] = [];
    Promise.all(brandList.map(async (b) => {
      const file = b.logo ?? b.logo_url?.split("/").pop();
      if (!file) return null;
      try {
        const url = await adminKioskBrandLogo(file, controller.signal);
        made.push(url);
        return [b.id, url] as const;
      } catch {
        return null;                        // no logo: the name alone
      }
    })).then((pairs) => {
      if (!controller.signal.aborted) setLogos(Object.fromEntries(pairs.filter((p) => p !== null)));
    });
    return () => {
      controller.abort();
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [brandList]);

  const list = useMemo(() => {
    if (!data) return [];
    return data.flavors.filter((f) =>
      (brandId === "all" || f.brand_id === brandId) && matchesFilter(f, filter) && matchesQuery(f, q, brands.get(f.brand_id)));
  }, [data, q, brandId, filter, brands]);

  // Brand accordion: every brand closed on first load; search / filter / one brand open the matching ones.
  const groups = useMemo(() => groupByBrand(list), [list]);
  const groupIds = useMemo(() => groups.map((g) => g.brandId), [groups]);
  const accordion = useBrandAccordion(groupIds, { query: q, filter, brand: brandId });
  const brandDirty = useMemo(() => brandChangeCounts(Object.values(draft), (id) => savedById.get(id)?.brand_id), [draft, savedById]);
  const brandTotals = useMemo(() => {
    const m = new Map<number, number>();
    for (const f of data?.flavors ?? []) m.set(f.brand_id, (m.get(f.brand_id) ?? 0) + 1);
    return m;
  }, [data]);
  const brandById = useMemo(() => new Map((data?.brands ?? []).map((b) => [b.id, b])), [data]);

  const counts = useMemo(() => {
    const fl = data?.flavors ?? [];
    return {
      all: fl.length,
      "out-bahcelievler": fl.filter((f) => !anyIn(f.stock.bahcelievler)).length,
      "out-esenyurt": fl.filter((f) => !anyIn(f.stock.esenyurt)).length,
      partial: fl.filter((f) => !(allIn(f.stock.bahcelievler) && allIn(f.stock.esenyurt))).length,
    } satisfies Record<Filter, number>;
  }, [data]);

  const scopeLabel = (sc: PriceScope) => SCOPE_LABEL[sc];
  const scopeBranches: DraftBranch[] = priceScope === "both" ? DRAFT_BRANCHES : isTierScope(priceScope) ? [] : [priceScope];

  // Tütün Fiyat Cetveli: the rule and the brand's Toptan / Kafe / Perakende at that size, all into the draft.
  const [rulesOpen, setRulesOpen] = useState(false);
  const rules = useMemo(() => applyDraftRules(saved?.rules ?? [], draft), [saved, draft]);
  const ruleBrands = useMemo(() => (saved?.brands ?? []).filter((b) => b.active).map((b) => ({
    id: b.id, name: b.name, flavorCount: (saved?.flavors ?? []).filter((f) => f.brand_id === b.id).length,
  })), [saved]);
  function applyRule(brandId: number, size: number, rule: Parameters<typeof draftRule>[4], figures: RuleFigures) {
    if (!saved) return;
    const savedRule = (saved.rules ?? []).find((r) => r.brand_id === brandId && r.size === size) ?? null;
    const targets = saved.flavors.filter((f) => f.brand_id === brandId);
    setDraft((d) => targets.reduce((acc, f) => {
      let n = draftTier(acc, f, "WHOLESALE", size, figures.WHOLESALE);
      n = draftTier(n, f, "CAFE", size, figures.CAFE);
      return draftPrice(n, f, DRAFT_BRANCHES, size, figures.RETAIL);
    }, draftRule(d, savedRule, brandId, size, rule)));
    setError(null);
    setNotice(`${brands.get(brandId)} ${size}GR: ${targets.length} aroma taslakta — Toptan ${formatPrice(figures.WHOLESALE)}, Kafe ${formatPrice(figures.CAFE)}, Perakende ${formatPrice(figures.RETAIL)}. Kaydetmeyi unutmayın.`);
  }
  function clearRule(brandId: number, size: number) {
    const savedRule = (saved?.rules ?? []).find((r) => r.brand_id === brandId && r.size === size) ?? null;
    setDraft((d) => draftRule(d, savedRule, brandId, size, null));
  }

  function toggle(f: KioskFlavor, branch: KioskBranchSlug, size: number) {
    const base = savedById.get(f.id);
    if (base) setDraft((d) => draftStock(d, base, branch, size, !f.stock[branch]?.[String(size)]));
  }

  function savePrice(f: KioskFlavor, size: number, price: number | null) {
    const base = savedById.get(f.id);
    if (!base) return;
    if (isTierScope(priceScope)) setDraft((d) => draftTier(d, base, priceScope, size, price));
    else setDraft((d) => draftPrice(d, base, scopeBranches, size, price));
  }

  function brandPricing() {
    if (!saved || bpBrand === "") return;
    const prices: Record<string, number | null> = {};
    for (const g of saved.sizes) {
      const raw = bpVals[String(g)] ?? "";
      if (!raw.trim()) continue;                                   // empty = leave that size alone
      const v = parsePrice(raw);
      if (v === undefined) return setError(`${g}GR fiyatı geçersiz.`);
      prices[String(g)] = v === 0 ? null : v;                     // 0 = clear
    }
    if (!Object.keys(prices).length) return setError("En az bir gramaj fiyatı girin.");
    const targets = saved.flavors.filter((f) => f.brand_id === bpBrand);
    const what = Object.entries(prices).map(([g, v]) => `${g}GR ${v === null ? "kaldır" : formatPrice(v)}`).join(", ");
    setDraft((d) => targets.reduce((acc, f) =>
      Object.entries(prices).reduce((a2, [g, v]) => isTierScope(priceScope)
        ? draftTier(a2, f, priceScope, Number(g), v) : draftPrice(a2, f, scopeBranches, Number(g), v), acc), d));
    setBpVals({});
    setError(null);
    setNotice(`${targets.length} aroma taslakta fiyatlandı (${brands.get(bpBrand)}, ${scopeLabel(priceScope)}: ${what}) — kaydetmeyi unutmayın.`);
  }

  /** Bulk Var/Yok also lands in the draft. */
  function bulk(value: boolean) {
    if (!saved) return;
    const bases = list.map((f) => savedById.get(f.id)).filter((f): f is KioskFlavor => !!f);
    const sizes = bulkSize ? [bulkSize] : saved.sizes;
    if (!bases.length) return;
    setDraft((d) => bases.reduce((acc, f) => sizes.reduce((a2, g) => draftStock(a2, f, bulkBranch, g, value), acc), d));
    const br = saved.branches.find((b) => b.slug === bulkBranch);
    setNotice(`${bases.length} aroma taslakta ${br?.code} ${bulkSize ? `${bulkSize}GR` : "tüm gramajlar"} ${value ? "VAR" : "YOK"} — kaydetmeyi unutmayın.`);
  }

  async function saveDraft(): Promise<boolean> {
    if (!saved || !Object.keys(draft).length) return true;
    setSaving(true);
    setError(null);
    try {
      const r = await adminKioskBatch(toBatch(draft));
      saves.current += 1;
      setData((d) => d && { ...d, rules: r.rule_list ?? d.rules,
        flavors: d.flavors.map((f) => (r.flavors[String(f.id)] ? { ...f, ...r.flavors[String(f.id)] } : f)) });
      setDraft(EMPTY_DRAFT);
      setDraftVersion((v) => v + 1);
      setNotice("✓ Değişiklikler kaydedildi");
      return true;
    } catch (err) {
      setError(getApiErrorMessage(err, "Değişiklikler kaydedilemedi; taslak duruyor, tekrar deneyin."));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    setDraft(EMPTY_DRAFT);
    setDraftVersion((v) => v + 1);
    setNotice(null);
  }

  const panelUrl = status?.panel_url ?? "https://menu.sultannargile.com/yonetim";

  // Plain click: open the tab at once (no popup blocker), then send it to a
  // fresh one-time SSO link. Middle/Ctrl-click keeps the plain href (login form).
  async function openPanel(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await adminKioskSsoUrl();
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (err) {
      if (tab) tab.location.href = panelUrl;
      setError(getApiErrorMessage(err, "Kiosk paneline otomatik giriş bağlantısı alınamadı; normal giriş ekranı açıldı."));
    }
  }
  const linkCls =
    "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200";
  const filters: [Filter, string][] = [
    ["all", "Tümü"],
    ["out-bahcelievler", "BHS'de hiç gramajı olmayan"],
    ["out-esenyurt", "ESN'de hiç gramajı olmayan"],
    ["partial", "Eksik gramajı olan"],
  ];

  return (
    <div>
      <AdminPageHeader
        title="Aroma Kiosk"
        description="Mağaza tabletlerindeki aroma menüsünün şube (BHS / ESN) ve gramaj (25 / 50 / 250 GR) stok durumu. Var/Yok kutuları ve ₺ fiyatları önce taslak olarak işaretlenir; alttaki “Değişiklikleri Kaydet” ile hepsi birlikte kaydedilir. Tabletler en geç 1 dakikada görür."
        actions={
          <div className="flex flex-wrap gap-2">
            <a href={panelUrl} target="_blank" rel="noopener" className={linkCls} onClick={openPanel}
              title="nargilemalzemesi.com oturumunuzla şifresiz açılır (tek kullanımlık, 60 sn)">
              Kiosk yönetim paneli <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
            <a href={MENU_URL} target="_blank" rel="noopener" className={linkCls}>
              Menüyü aç <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>
        }
      />

      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      {notice && <div className="mb-4"><Alert variant="success">{notice}</Alert></div>}
      {status && !status.configured && (
        <div className="mb-4">
          <Alert variant="error">Aroma Kiosk entegrasyonu sunucuda kapalı (AROMA_KIOSK_URL / AROMA_KIOSK_TOKEN). Stoku şimdilik kiosk yönetim panelinden değiştirin.</Alert>
        </div>
      )}

      {data && (
        <div role="tablist" aria-label="Aroma Kiosk görünümü" className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1 sm:inline-flex dark:bg-white/5">
          {([["stock", "Stok & Fiyat Düzenle"], ["catalog", "İçerik Listesi"], ["prices", "Fiyat Listesi"], ["supply", "Tedarik Listesi"]] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={view === k}
              onClick={() => {
                setView(k);
                if (k === "supply") setSupplyOpened(true);
              }}
              className={`h-9 flex-1 whitespace-nowrap rounded-lg px-1 text-[13px] font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
                view === k ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white" : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
              }`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {saved && view === "catalog" && (
        <AromaPriceCatalog
          title="Aroma İçerik Listesi"
          brands={saved.brands.map((b) => ({ id: b.id, name: b.name, active: b.active, logoUrl: logos[b.id] ?? null }))}
          flavors={saved.flavors}
          branches={saved.branches}
          sizes={saved.sizes}
          downloadPdf={downloadLookbookPdf}
          note={changes > 0 ? (
            <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Liste kayıtlı fiyat ve stoğu gösterir; {changes} kaydedilmemiş değişikliğiniz henüz içinde değil.
            </p>
          ) : null}
        />
      )}

      {saved && (
        <PriceListPanel open={view === "prices"} catalog={saved} saving={saving} onRefresh={refresh}
          note={changes > 0 ? (
            <p role="status" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Liste kayıtlı fiyatları gösterir; {changes} kaydedilmemiş değişikliğiniz henüz içinde değil.
            </p>
          ) : null} />
      )}

      {saved && supplyOpened && (
        <div hidden={view !== "supply"}>
          <SupplyPanel ref={supply} catalog={saved} logos={logos} onUnsaved={setSupplyUnsaved}
            note={changes > 0 ? (
              <p role="status" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                Stok ipuçları kayıtlı stoğu gösterir; “Stok &amp; Fiyat Düzenle” sekmesindeki {changes} kaydedilmemiş değişikliğiniz henüz içinde değil.
              </p>
            ) : null} />
        </div>
      )}

      {data && view === "stock" && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-zinc-900">
              <Search className="h-4 w-4 text-slate-400" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kod, aroma, içerik ara…"
                className="h-full w-full bg-transparent text-sm outline-none" aria-label="Aroma ara" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Aramayı temizle"><X className="h-4 w-4 text-slate-400" /></button>}
            </label>
            <select value={brandId} onChange={(e) => setBrandId(e.target.value === "all" ? "all" : Number(e.target.value))}
              aria-label="Marka" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-zinc-900">
              <option value="all">Tüm markalar</option>
              {data.brands.map((b) => <option key={b.id} value={b.id}>{b.name}{b.active ? "" : " (pasif)"}</option>)}
            </select>
          </div>

          <div role="tablist" aria-label="Stok filtresi" className="mb-3 flex flex-wrap gap-2">
            {filters.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  filter === k ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"
                }`}>
                {label} <span className="ml-1 tabular-nums opacity-70">{counts[k]}</span>
              </button>
            ))}
          </div>

          <div className={`${panelClass} mb-3 flex flex-wrap items-center gap-2 px-3 py-2.5 text-sm`}>
            <span className="text-slate-600 dark:text-zinc-400">Listelenen <b className="tabular-nums text-slate-900 dark:text-white">{list.length}</b> aroma için:</span>
            <select value={bulkBranch} onChange={(e) => setBulkBranch(e.target.value as KioskBranchSlug)} aria-label="Toplu işlem şubesi"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-zinc-900">
              {data.branches.map((b) => <option key={b.slug} value={b.slug}>{b.code} · {b.name}</option>)}
            </select>
            <select value={bulkSize ?? ""} onChange={(e) => setBulkSize(e.target.value ? Number(e.target.value) : null)} aria-label="Toplu işlem gramajı"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-zinc-900">
              <option value="">Tüm gramajlar</option>
              {data.sizes.map((g) => <option key={g} value={g}>{g}GR</option>)}
            </select>
            <button type="button" onClick={() => bulk(true)} disabled={!list.length}
              className="h-9 rounded-lg bg-emerald-600 px-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Var yap</button>
            <button type="button" onClick={() => bulk(false)} disabled={!list.length}
              className="h-9 rounded-lg border border-red-200 px-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/30 dark:text-red-300">Yok yap</button>
          </div>

          <div className={`${panelClass} mb-3 flex flex-wrap items-end gap-x-3 gap-y-2 border-amber-300/60 px-3 py-2.5 text-sm dark:border-amber-400/20`}>
            <div className="w-full font-semibold text-amber-800 dark:text-amber-300">
              Hızlı marka fiyatlandırma{" "}
              <span className="font-normal text-slate-500 dark:text-zinc-400">— boş bırakılan gramaj değişmez, 0 = fiyatı kaldır; satırdaki ₺ kutuları da bu fiyat seçimiyle çalışır</span>
            </div>
            <select value={bpBrand} onChange={(e) => setBpBrand(e.target.value ? Number(e.target.value) : "")} aria-label="Fiyatlanacak marka" className={fieldCls}>
              <option value="">Marka seçin</option>
              {data.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={priceScope} onChange={(e) => setPriceScope(e.target.value as PriceScope)} aria-label="Fiyat şubesi" className={fieldCls}>
              <option value="both">Perakende · Ortak (BHS + ESN)</option>
              {data.branches.map((b) => <option key={b.slug} value={b.slug}>Perakende · Yalnız {b.code}</option>)}
              <option value="CAFE">Kafe (iki şube)</option>
              <option value="WHOLESALE">Toptan (iki şube)</option>
            </select>
            {data.sizes.map((g) => (
              <label key={g} className="flex h-9 w-[118px] items-center rounded-lg border border-slate-200 bg-white pr-2 dark:border-white/10 dark:bg-zinc-900">
                <span className="pl-2 text-xs font-bold text-slate-500">{g}GR</span>
                <input inputMode="decimal" aria-label={`Toplu ${g}GR fiyat`} value={bpVals[String(g)] ?? ""} placeholder="—"
                  onChange={(e) => setBpVals({ ...bpVals, [String(g)]: e.target.value })}
                  className="h-full w-full min-w-0 bg-transparent px-1.5 text-right text-sm font-semibold tabular-nums outline-none" />
                <span className="text-xs text-slate-400">₺</span>
              </label>
            ))}
            <button type="button" onClick={brandPricing} disabled={bpBrand === ""}
              className="h-9 rounded-lg bg-amber-600 px-3 font-semibold text-white hover:bg-amber-700 disabled:opacity-40">
              Markaya uygula (taslak)
            </button>
          </div>

          <div className="mb-3">
            <button type="button" onClick={() => setRulesOpen(!rulesOpen)} aria-expanded={rulesOpen}
              className={`${panelClass} flex min-h-11 w-full items-center justify-between px-3 text-left text-sm font-semibold`}>
              <span>Tütün Fiyat Cetveli <span className="font-normal text-slate-500 dark:text-zinc-400">— marka × gramaj: Alış → Toptan → Kafe → Perakende</span></span>
              <span aria-hidden>{rulesOpen ? "▴" : "▾"}</span>
            </button>
            {rulesOpen && (
              <div className="mt-2">
                <TobaccoPriceRules brands={ruleBrands} sizes={data.sizes} version={draftVersion}
                  ruleOf={(b, g) => rules.find((r) => r.brand_id === b && r.size === g) ?? null}
                  isDirty={(b, g) => isDirtyRule(draft, b, g)} onApply={applyRule} onClear={clearRule} />
              </div>
            )}
          </div>

          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">
              <b className="tabular-nums text-slate-900 dark:text-white">{groups.length}</b> marka ·{" "}
              <b className="tabular-nums text-slate-900 dark:text-white">{list.length}</b> aroma
            </span>
            <button type="button" onClick={accordion.toggleAll} disabled={!groups.length}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/5">
              {accordion.allOpen ? "Tümünü Kapat" : "Tümünü Aç"}
            </button>
          </div>

          <div className={`${panelClass} overflow-hidden`}>
            <div className="hidden grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">
              <span>Kod</span><span>Aroma</span><span className="w-[276px]">Stok · Var / Yok · Fiyat ({scopeLabel(priceScope)})</span>
            </div>
            {list.length === 0 && <p className="px-4 py-12 text-center text-sm text-slate-500">Bu filtreyle aroma yok.</p>}
            {groups.map(({ brandId: bid, flavors: rows }) => {
              const brand = brandById.get(bid);
              const isOpen = accordion.isOpen(bid);
              const total = brandTotals.get(bid) ?? rows.length;
              const brandChanges = brandDirty.get(bid) ?? 0;
              return (
                <section key={bid} aria-label={brand?.name} className="border-b border-slate-200 last:border-b-0 dark:border-white/10">
                  <h3>
                    <button type="button" onClick={() => accordion.toggle(bid)} aria-expanded={isOpen} aria-controls={`kiosk-brand-${bid}`}
                      className="flex min-h-12 w-full items-center gap-3 bg-slate-50/70 px-4 py-2 text-left transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]">
                      <ChevronRight aria-hidden className={`h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200 motion-reduce:transition-none dark:text-amber-300 ${isOpen ? "rotate-90" : ""}`} />
                      <span aria-hidden className="flex h-7 w-10 shrink-0 items-center justify-center">
                        {logos[bid] && (
                          // eslint-disable-next-line @next/next/no-img-element -- blob URL from the admin-only proxy
                          <img src={logos[bid]} alt="" className="max-h-7 max-w-10 object-contain dark:rounded dark:bg-white/90 dark:p-0.5" />
                        )}
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{brand?.name}</span>
                      <span className="text-xs tabular-nums text-slate-500 dark:text-zinc-400">
                        {rows.length === total ? `${total} aroma` : `${rows.length} / ${total} aroma`}
                      </span>
                      {brandChanges > 0 && (
                        <span data-testid="brand-changes" className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold tabular-nums text-amber-800 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/30">
                          {brandChanges} değişiklik
                        </span>
                      )}
                      {brand && !brand.active && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-zinc-300">Pasif</span>}
                    </button>
                  </h3>
                  {isOpen && (
                    <div id={`kiosk-brand-${bid}`} className="border-t border-slate-200 dark:border-white/10">
                      {rows.map((f) => (
                        <div key={f.id} data-dirty={dirtyIds.has(f.id) || undefined}
                          className={`grid gap-x-4 gap-y-2 border-b border-l-4 border-b-slate-100 px-4 py-2.5 last:border-b-0 md:grid-cols-[96px_minmax(0,1fr)_auto] md:items-center dark:border-b-white/5 ${
                            dirtyIds.has(f.id) ? "border-l-amber-400 bg-amber-50/60 dark:bg-amber-500/[0.06]" : "border-l-transparent"} ${f.visible ? "" : "opacity-60"}`}>
                          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{f.code}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {f.name_tr}
                              {!f.visible && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-zinc-300">Gizli</span>}
                            </div>
                            <div className="truncate text-xs text-slate-500 dark:text-zinc-400">{f.notes_tr}</div>
                          </div>
                          <div className="space-y-1">
                            {data.branches.map((b) => (
                              <div key={b.slug} className="flex items-center gap-1.5" role="group" aria-label={`${f.code} ${b.code}`}>
                                <span className="w-9 text-xs font-bold text-slate-500 dark:text-zinc-400">{b.code}</span>
                                {data.sizes.map((g) => {
                                  const on = !!f.stock[b.slug]?.[String(g)];
                                  const dirty = isDirtyStock(draft, f.id, b.slug, g);
                                  return (
                                    <button key={g} type="button" role="switch" aria-checked={on} aria-label={`${f.code} ${b.code} ${g}GR`}
                                      data-dirty={dirty || undefined} onClick={() => toggle(f, b.slug, g)}
                                      className={`relative h-8 min-w-[72px] flex-1 rounded-md border text-xs font-bold tabular-nums transition-colors md:flex-none ${
                                        on
                                          ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                          : "border-slate-300 bg-white text-slate-400 line-through hover:border-slate-400 dark:border-white/15 dark:bg-transparent dark:text-zinc-500"
                                      } ${dirty ? "ring-2 ring-amber-400 ring-offset-1 dark:ring-offset-zinc-900" : ""}`}>
                                      {g}GR
                                      {dirty && <span aria-hidden className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-900" />}
                                    </button>
                                  );
                                })}
                              </div>
                            ))}
                            <div className="flex items-center gap-1.5" role="group" aria-label={`${f.code} fiyat`}>
                              <span className="w-9 text-xs font-bold text-slate-500 dark:text-zinc-400">₺</span>
                              {data.sizes.map((g) => (
                                <PriceInput key={`${g}:${draftVersion}:${priceScope}`} value={scopedPrice(f, priceScope, g)} label={`${f.code} ${g}GR fiyat`}
                                  dirty={isTierScope(priceScope) ? isDirtyTier(draft, f.id, priceScope, g) : isDirtyPrice(draft, f.id, scopeBranches, g)}
                                  onSave={(v) => savePrice(f, g, v)} />
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
      {changes > 0 && view !== "supply" && <div className="h-20" aria-hidden />}
      {changes > 0 && view !== "supply" && (
        <div role="region" aria-label="Kaydedilmemiş değişiklikler"
          className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-amber-400 bg-amber-50/95 px-4 py-3 shadow-[0_-12px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur dark:bg-zinc-900/95">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-300">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span data-testid="unsaved-count">{changes} kaydedilmemiş değişiklik</span>
            </span>
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={discard} disabled={saving}
                className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-white/15 dark:bg-transparent dark:text-zinc-200">
                Vazgeç
              </button>
              <button type="button" onClick={() => void saveDraft()} disabled={saving}
                className="h-10 rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-60">
                {saving ? "Kaydediliyor…" : "Değişiklikleri Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={leaveTo !== null} onClose={() => !saving && setLeaveTo(null)} title={UNSAVED_TITLE}>
        <div>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            {UNSAVED_BODY}{" "}
            <b className="text-slate-900 dark:text-white">
              ({[changes > 0 && `${changes} değişiklik`, supplyUnsaved && "tedarik listesi"].filter(Boolean).join(" ve ")})
            </b>
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setLeaveTo(null)} disabled={saving}
              className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold disabled:opacity-40 dark:border-white/15">İptal</button>
            <button type="button" disabled={saving}
              onClick={() => {
                const to = leaveTo;
                discard();
                supply.current?.discardAll();
                dirtyRef.current = false;
                setLeaveTo(null);
                if (to) router.push(to);
              }}
              className="h-10 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/30 dark:text-red-300">
              Kaydetmeden Çık
            </button>
            <button type="button" disabled={saving}
              onClick={async () => {
                const to = leaveTo;
                if (!(await saveDraft())) return;
                if (supply.current && !(await supply.current.saveAll())) {
                  setView("supply");                 // it says there what is in the way
                  return setLeaveTo(null);
                }
                dirtyRef.current = false;
                setLeaveTo(null);
                if (to) router.push(to);
              }}
              className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
              {saving ? "Kaydediliyor…" : "Kaydet ve Devam Et"}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
