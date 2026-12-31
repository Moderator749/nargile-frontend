"use client";

import { useEffect, useState } from "react";
import { ImageOff, Loader2, Search, X } from "lucide-react";

import { CATEGORY_LABEL, GROUPS } from "@/components/admin/notifications/labels";
import { NotificationCard } from "@/components/notifications/NotificationsView";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { adminListProductsPage } from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";
import { parseTlInput } from "@/lib/notificationDisplay";
import {
  adminCreateNotification,
  adminUpdateNotification,
  type AdminNotification,
  type NotificationCategory,
  type NotificationGroup,
  type NotificationTexts,
  type NotificationWrite,
} from "@/lib/notificationsApi";

const field =
  "block w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-4 focus:ring-red-500/15 dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-600";
const labelClass = "block text-sm font-medium text-slate-700 dark:text-zinc-300";
const hintClass = "mt-1 text-xs text-slate-500 dark:text-zinc-400";

interface ProductPick {
  id: string;
  name: string;
  code: string | null;
  image: string | null;
}

interface FormState {
  title: string;
  body: string;
  /** The English and Arabic words of an automatic price draft; null for any other. */
  texts: NotificationTexts | null;
  category: NotificationCategory;
  groups: NotificationGroup[];
  product: ProductPick | null;
  ctaLabel: string;
  ctaUrl: string;
  oldPrice: string;
  newPrice: string;
  validDays: string;
}

const EMPTY: FormState = {
  title: "",
  body: "",
  texts: null,
  category: "announcement",
  groups: ["ALL"],
  product: null,
  ctaLabel: "",
  ctaUrl: "",
  oldPrice: "",
  newPrice: "",
  validDays: "30",
};

function fromNotification(n: AdminNotification): FormState {
  // An automatic link to the product is re-made from the product on save.
  const auto = n.product_id && n.cta_url?.startsWith("/product/");
  return {
    title: n.title,
    body: n.body,
    texts: n.translations ?? null,
    category: n.category,
    groups: n.target_groups,
    product: n.product_id ? { id: n.product_id, name: n.product_name ?? "Ürün", code: null, image: null } : null,
    ctaLabel: n.cta_label ?? "",
    ctaUrl: auto ? "" : (n.cta_url ?? ""),
    oldPrice: n.old_price ?? "",
    newPrice: n.new_price ?? "",
    validDays: String(n.valid_days),
  };
}

const LANGUAGES = [
  ["en", "İngilizce"],
  ["ar", "Arapça"],
] as const;

/**
 * "Yeni Bildirim Oluştur" — and the same form for editing one (an automatic
 * draft from the queue, a manual draft). A live preview at the side shows the
 * card exactly as a customer will see it.
 */
export function NotificationForm({
  editing,
  onSaved,
  onCancel,
}: {
  editing: AdminNotification | null;
  onSaved: (n: AdminNotification, published: boolean) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => (editing ? fromNotification(editing) : EMPTY));
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const oldP = parseTlInput(form.oldPrice);
  const newP = parseTlInput(form.newPrice);
  const priceError =
    oldP === "invalid" || newP === "invalid"
      ? "Fiyatı rakamla girin (ör. 1850 veya 1.850,00)."
      : (oldP === null) !== (newP === null)
        ? "Eski ve yeni fiyatı birlikte girin."
        : oldP && newP && form.category === "price_rise" && Number(newP) <= Number(oldP)
          ? "“Fiyat Güncellendi” için yeni fiyat eski fiyattan yüksek olmalı."
          : oldP && newP && form.category !== "price_rise" && Number(newP) >= Number(oldP)
            ? "Yeni fiyat eski fiyattan düşük olmalı."
            : null;
  const days = Number(form.validDays);
  const daysError = Number.isInteger(days) && days >= 1 && days <= 365 ? null : "1 ile 365 gün arası.";
  const texts = form.texts;
  const titleError =
    form.title.trim().length < 2
      ? "Başlık en az 2 karakter."
      : LANGUAGES.some(([l]) => texts?.[l] && texts[l].title.trim().length < 2)
        ? "İngilizce ve Arapça başlık en az 2 karakter."
        : null;

  function toggleGroup(g: NotificationGroup) {
    if (g === "ALL") return set({ groups: ["ALL"] });
    const rest = form.groups.filter((x) => x !== "ALL");
    const next = rest.includes(g) ? rest.filter((x) => x !== g) : [...rest, g];
    set({ groups: next.length ? next : ["ALL"] });
  }

  async function save(publish: boolean) {
    if (titleError || priceError || daysError) {
      setError(titleError ?? priceError ?? daysError);
      return;
    }
    const body: NotificationWrite = {
      title: form.title.trim(),
      body: form.body.trim(),
      translations: texts,
      category: form.category,
      target_groups: form.groups,
      product_id: form.product?.id ?? null,
      cta_label: form.ctaLabel.trim() || null,
      cta_url: form.ctaUrl.trim() || null,
      old_price: oldP === "invalid" ? null : oldP,
      new_price: newP === "invalid" ? null : newP,
      valid_days: days,
    };
    setSaving(publish ? "publish" : "draft");
    setError(null);
    try {
      const saved = editing ? await adminUpdateNotification(editing.id, body, publish) : await adminCreateNotification(body, publish);
      if (!editing) setForm(EMPTY);
      onSaved(saved, publish);
    } catch (err) {
      setError(getApiErrorMessage(err, "Bildirim kaydedilemedi."));
    } finally {
      setSaving(null);
    }
  }

  const preview = {
    id: 0,
    title: form.title.trim() || "Bildirim başlığı",
    body: form.body.trim(),
    category: form.category,
    product_id: form.product?.id ?? null,
    cta_label: form.ctaLabel.trim() || (form.product ? "Ürüne Git" : form.ctaUrl.trim() ? "İncele" : null),
    cta_url: form.ctaUrl.trim() || (form.product ? "/product" : null),
    old_price: oldP && oldP !== "invalid" ? oldP : null,
    new_price: newP && newP !== "invalid" ? newP : null,
    published_at: new Date().toISOString(),
    expires_at: null,
    read_at: null,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="space-y-5">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="nt-title" className={labelClass}>Başlık</label>
            <span className="text-xs tabular-nums text-slate-400">{form.title.length}/120</span>
          </div>
          <input
            id="nt-title"
            value={form.title}
            maxLength={120}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="ör. Kafelere özel: Oduman kömürde fiyat düştü"
            className={`${field} mt-1.5 h-11`}
          />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="nt-body" className={labelClass}>Kısa açıklama</label>
            <span className="text-xs tabular-nums text-slate-400">{form.body.length}/600</span>
          </div>
          <textarea
            id="nt-body"
            value={form.body}
            maxLength={600}
            rows={3}
            onChange={(e) => set({ body: e.target.value })}
            placeholder="Tek iki cümle: ne değişti, neden şimdi bakmalı."
            className={`${field} mt-1.5 resize-y py-2.5`}
          />
        </div>

        {texts && (
          <fieldset className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <legend className="px-1 text-sm font-medium text-slate-700 dark:text-zinc-300">İngilizce ve Arapça metin</legend>
            <p className="-mt-3 text-xs text-slate-500 dark:text-zinc-400">Türkçe metni ya da fiyatı değiştirirseniz bunları da güncelleyin.</p>
            {LANGUAGES.map(([l, name]) => {
              const t = texts[l];
              if (!t) return null;
              const write = (patch: Partial<typeof t>) => set({ texts: { ...texts, [l]: { ...t, ...patch } } });
              return (
                <div key={l} className="space-y-2">
                  <input
                    aria-label={`${name} başlık`}
                    lang={l}
                    dir={l === "ar" ? "rtl" : "ltr"}
                    value={t.title}
                    maxLength={120}
                    onChange={(e) => write({ title: e.target.value })}
                    className={`${field} h-11`}
                  />
                  <textarea
                    aria-label={`${name} açıklama`}
                    lang={l}
                    dir={l === "ar" ? "rtl" : "ltr"}
                    value={t.body}
                    maxLength={600}
                    rows={2}
                    onChange={(e) => write({ body: e.target.value })}
                    className={`${field} resize-y py-2.5`}
                  />
                </div>
              );
            })}
          </fieldset>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="nt-category" className={labelClass}>Kategori</label>
            <select
              id="nt-category"
              value={form.category}
              onChange={(e) => set({ category: e.target.value as NotificationCategory })}
              className={`${field} mt-1.5 h-11`}
            >
              {(Object.keys(CATEGORY_LABEL) as NotificationCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nt-days" className={labelClass}>Geçerlilik (gün)</label>
            <input
              id="nt-days"
              type="number"
              min={1}
              max={365}
              value={form.validDays}
              onChange={(e) => set({ validDays: e.target.value })}
              className={`${field} mt-1.5 h-11`}
            />
            <p className={daysError ? "mt-1 text-xs text-red-600" : hintClass}>{daysError ?? "Yayından sonra bu kadar gün görünür (varsayılan 30)."}</p>
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Hedef grup</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {GROUPS.map((g) => {
              const on = form.groups.includes(g.value);
              return (
                <button
                  key={g.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleGroup(g.value)}
                  className={`h-9 rounded-full px-4 text-sm font-semibold ring-1 transition-colors duration-200 ${
                    on
                      ? "bg-red-600 text-white ring-red-600"
                      : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-500 dark:bg-zinc-950 dark:text-zinc-300 dark:ring-white/15"
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          <p className={hintClass}>Müşteri yalnızca kendi grubuna ya da “Tümü”ne gönderilenleri görür.</p>
        </fieldset>

        <ProductPicker value={form.product} onChange={(product) => set({ product })} />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="nt-cta" className={labelClass}>Buton yazısı</label>
            <input
              id="nt-cta"
              value={form.ctaLabel}
              maxLength={40}
              onChange={(e) => set({ ctaLabel: e.target.value })}
              placeholder={form.product ? "Ürüne Git" : "Fırsatı İncele"}
              className={`${field} mt-1.5 h-11`}
            />
          </div>
          <div>
            <label htmlFor="nt-url" className={labelClass}>Bağlantı</label>
            <input
              id="nt-url"
              value={form.ctaUrl}
              maxLength={500}
              onChange={(e) => set({ ctaUrl: e.target.value })}
              placeholder={form.product ? "Ürün sayfası (otomatik)" : "/catalog/kozlukler"}
              className={`${field} mt-1.5 h-11`}
            />
            <p className={hintClass}>Ürün seçiliyse boş bırakın: ürün sayfasına gider.</p>
          </div>
        </div>

        <div>
          <p className={labelClass}>Fiyat vurgusu (isteğe bağlı, KDV dahil TL)</p>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            <input
              aria-label="Eski fiyat"
              inputMode="decimal"
              value={form.oldPrice}
              onChange={(e) => set({ oldPrice: e.target.value })}
              placeholder="Eski: 1.850"
              className={`${field} h-11`}
            />
            <input
              aria-label="Yeni fiyat"
              inputMode="decimal"
              value={form.newPrice}
              onChange={(e) => set({ newPrice: e.target.value })}
              placeholder="Yeni: 1.690"
              className={`${field} h-11`}
            />
          </div>
          {priceError && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{priceError}</p>}
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" onClick={() => save(true)} loading={saving === "publish"} disabled={!!saving} className="sm:w-auto! sm:px-6">
            {editing && editing.status === "draft" && editing.source !== "manual" ? "Onayla ve Yayınla" : editing?.status === "published" ? "Kaydet" : "Yayınla"}
          </Button>
          {!(editing?.status === "published") && (
            <Button type="button" variant="secondary" onClick={() => save(false)} loading={saving === "draft"} disabled={!!saving} className="sm:w-auto! sm:px-6">
              {editing ? "Taslak olarak kaydet" : "Taslak Kaydet"}
            </Button>
          )}
          {onCancel && (
            <Button type="button" variant="secondary" onClick={onCancel} disabled={!!saving} className="sm:ms-auto sm:w-auto! sm:px-6">
              Vazgeç
            </Button>
          )}
        </div>
      </div>

      <aside aria-label="Canlı önizleme" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">Canlı önizleme</p>
        <NotificationCard n={preview} onOpen={() => undefined} intl="tr-TR" preview />
        <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">Müşterinin “Bildirimler” ekranında okunmamış hâli.</p>
      </aside>
    </div>
  );
}

function ProductPicker({ value, onChange }: { value: ProductPick | null; onChange: (p: ProductPick | null) => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ term: string; items: (ProductPick & { published: boolean })[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      adminListProductsPage({ q: term, page: 0, pageSize: 8 }, controller.signal)
        .then(({ products }) =>
          setFound({
            term,
            items: products.map((p) => ({ id: p.id, name: p.name, code: p.base_code, image: p.image_url, published: p.is_published })),
          }),
        )
        .catch(() => undefined)
        .finally(() => !controller.signal.aborted && setSearching(false));
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const results = found && found.term === term ? found.items : [];

  if (value) {
    return (
      <div>
        <p className={labelClass}>Ürün</p>
        <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 dark:border-white/10">
          <Thumb src={value.image} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{value.name}</span>
            {value.code && <span className="block truncate text-xs text-slate-500 dark:text-zinc-400">{value.code}</span>}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Ürünü kaldır"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <label htmlFor="nt-product" className={labelClass}>Ürün (isteğe bağlı)</label>
      <div className="relative mt-1.5">
        <Search className="pointer-events-none absolute start-3.5 top-3.5 h-4 w-4 text-slate-400" aria-hidden />
        <input
          id="nt-product"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ürün adı veya kodu ile arayın…"
          autoComplete="off"
          className={`${field} h-11 ps-10`}
        />
        {searching && <Loader2 className="absolute end-3.5 top-3.5 h-4 w-4 animate-spin text-slate-400" aria-hidden />}
      </div>
      {term.length >= 2 && found?.term === term && (
        <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-zinc-950">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">Sonuç yok.</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={!p.published}
                onClick={() => {
                  onChange(p);
                  setQuery("");
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-start hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-white/5"
              >
                <Thumb src={p.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-slate-500 dark:text-zinc-400">
                    {p.code}
                    {!p.published && " · Yayında değil"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className={hintClass}>Seçilince buton ürün sayfasına bağlanır.</p>
    </div>
  );
}

function Thumb({ src }: { src: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain ring-1 ring-slate-200 dark:ring-white/10" />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-white/5">
      <ImageOff className="h-4 w-4" aria-hidden />
    </span>
  );
}
