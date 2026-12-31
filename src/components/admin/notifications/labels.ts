import type { NotificationCategory, NotificationGroup, NotificationSource, NotificationStatus } from "@/lib/notificationsApi";

/** The panel's words for "Bildirimler" (Turkish only, as the rest of the panel). */

export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  price_drop: "Fiyat Düştü",
  price_rise: "Fiyat Güncellendi",
  back_in_stock: "Tekrar Stokta",
  new_product: "Yeni Ürün",
  vip_offer: "Size Özel",
  announcement: "Duyuru",
};

export const CATEGORY_TONE: Record<NotificationCategory, string> = {
  price_drop: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  price_rise: "bg-slate-200 text-slate-800 dark:bg-white/10 dark:text-zinc-200",
  back_in_stock: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  new_product: "bg-violet-600 text-white",
  vip_offer: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200",
  announcement: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-zinc-300",
};

/** In the order the form offers them; "Tümü" first. */
export const GROUPS: { value: NotificationGroup; label: string }[] = [
  { value: "ALL", label: "Tümü" },
  { value: "RETAIL", label: "Perakende" },
  { value: "CAFE", label: "Kafe" },
  { value: "WHOLESALE", label: "Toptan" },
  { value: "DEALER", label: "Bayi" },
];

export const groupLabel = (groups: NotificationGroup[]) =>
  groups.map((g) => GROUPS.find((x) => x.value === g)?.label ?? g).join(", ");

export const SOURCE_LABEL: Record<NotificationSource, string> = {
  manual: "Manuel",
  auto_price_drop: "Otomatik · fiyat",
  auto_price_rise: "Otomatik · fiyat",
  auto_back_in_stock: "Otomatik · stok",
  auto_new_product: "Otomatik · yeni ürün",
};

export const STATUS_LABEL: Record<NotificationStatus, string> = {
  draft: "Taslak",
  published: "Yayında",
  archived: "Arşiv",
};
