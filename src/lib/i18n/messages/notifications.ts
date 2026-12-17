/**
 * "Bildirimler": the customer's notifications page. The notifications' own
 * titles and texts are the shop's, written in Turkish in the panel.
 */

import { defineMessages } from "@/lib/i18n/messages";

export const notificationsMessages = defineMessages({
  tr: {
    metaTitle: "Bildirimler",
    metaDescription: "Fiyatı düşen ürünler, tekrar stoğa girenler ve size özel fırsatlar.",
    title: "Bildirimler",
    unreadSummary: (n: number) => (n === 0 ? "Okunmamış bildiriminiz yok." : `${n} okunmamış bildirim`),
    markAll: "Tümünü okundu işaretle",
    empty: "Henüz bildiriminiz yok. Fiyatı düşen ya da yeniden stoğa giren ürünler burada görünür.",
    loadFailed: "Bildirimler yüklenemedi.",
    signInBefore: "Bildirimlerinizi görmek için ",
    signInLink: "giriş yapın",
    signInAfter: ".",
    unread: "Okunmadı",
    saving: (pct: number) => `%${pct} avantaj`,
    categories: { price_drop: "Fiyat Düştü", back_in_stock: "Tekrar Stokta", vip_offer: "Size Özel", announcement: "Duyuru" },
    defaultCta: "İncele",
    markRead: "Okundu işaretle",
    taxNote: "KDV dahil",
  },
  en: {
    metaTitle: "Notifications",
    metaDescription: "Price drops, products back in stock and offers made for you.",
    title: "Notifications",
    unreadSummary: (n: number) => (n === 0 ? "No unread notifications." : `${n} unread ${n === 1 ? "notification" : "notifications"}`),
    markAll: "Mark all as read",
    empty: "No notifications yet. Price drops and products back in stock will show up here.",
    loadFailed: "We couldn't load your notifications.",
    signInBefore: "",
    signInLink: "Sign in",
    signInAfter: " to see your notifications.",
    unread: "Unread",
    saving: (pct: number) => `${pct}% off`,
    categories: { price_drop: "Price drop", back_in_stock: "Back in stock", vip_offer: "Just for you", announcement: "Announcement" },
    defaultCta: "View",
    markRead: "Mark as read",
    taxNote: "VAT incl.",
  },
  ar: {
    metaTitle: "الإشعارات",
    metaDescription: "منتجات انخفض سعرها، ومنتجات عادت إلى المخزون، وعروض خاصة بك.",
    title: "الإشعارات",
    unreadSummary: (n: number) => (n === 0 ? "لا توجد إشعارات غير مقروءة." : `${n} إشعارات غير مقروءة`),
    markAll: "تحديد الكل كمقروء",
    empty: "لا توجد إشعارات بعد. ستظهر هنا المنتجات التي انخفض سعرها أو عادت إلى المخزون.",
    loadFailed: "تعذّر تحميل الإشعارات.",
    signInBefore: "",
    signInLink: "سجّل الدخول",
    signInAfter: " لرؤية إشعاراتك.",
    unread: "غير مقروء",
    saving: (pct: number) => `خصم ${pct}%`,
    categories: { price_drop: "انخفض السعر", back_in_stock: "عاد إلى المخزون", vip_offer: "خاص بك", announcement: "إعلان" },
    defaultCta: "عرض",
    markRead: "تحديد كمقروء",
    taxNote: "شامل الضريبة",
  },
});
