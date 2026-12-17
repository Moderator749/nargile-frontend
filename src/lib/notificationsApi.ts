import { api } from "@/lib/api";

/** "Bildirimler": what a signed-in customer reads, and what the panel writes. */

export type NotificationCategory = "price_drop" | "back_in_stock" | "vip_offer" | "announcement";
export type NotificationGroup = "ALL" | "RETAIL" | "CAFE" | "WHOLESALE" | "DEALER";
export type NotificationStatus = "draft" | "published" | "archived";
export type NotificationSource = "manual" | "auto_price_drop" | "auto_back_in_stock";

export interface CustomerNotification {
  id: number;
  title: string;
  body: string;
  category: NotificationCategory;
  product_id: string | null;
  cta_label: string | null;
  cta_url: string | null;
  /** KDV dahil TL, as Decimal strings. */
  old_price: string | null;
  new_price: string | null;
  published_at: string | null;
  expires_at: string | null;
  read_at: string | null;
}

export interface AdminNotification extends CustomerNotification {
  target_groups: NotificationGroup[];
  status: NotificationStatus;
  source: NotificationSource;
  rejected: boolean;
  created_at: string;
  updated_at: string;
  valid_days: number;
  read_count: number;
  product_name: string | null;
}

export interface NotificationWrite {
  title: string;
  body: string;
  category: NotificationCategory;
  target_groups: NotificationGroup[];
  product_id: string | null;
  cta_label: string | null;
  cta_url: string | null;
  old_price: string | null;
  new_price: string | null;
  valid_days: number;
}

export interface NotificationAutoSettings {
  mode: "queue" | "publish";
  min_drop_pct: string;
}

export type AdminNotificationView = "pending" | "published" | "drafts" | "archived" | "all";

// ── Customer ────────────────────────────────────────────────────────────────

export async function fetchUnreadCount(signal?: AbortSignal): Promise<number> {
  const { data } = await api.get<{ unread: number }>("/notifications/unread-count", { signal });
  return data.unread;
}

export async function fetchMyNotifications(signal?: AbortSignal): Promise<{ unread: number; items: CustomerNotification[] }> {
  const { data } = await api.get<{ unread: number; items: CustomerNotification[] }>("/notifications", { signal });
  return data;
}

export async function markNotificationRead(id: number): Promise<number> {
  const { data } = await api.post<{ unread: number }>(`/notifications/${id}/read`);
  return data.unread;
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data } = await api.post<{ unread: number }>("/notifications/read-all");
  return data.unread;
}

// ── Panel ───────────────────────────────────────────────────────────────────

export async function adminListNotifications(view: AdminNotificationView, signal?: AbortSignal) {
  const { data } = await api.get<{ items: AdminNotification[]; total: number }>("/admin/notifications", {
    params: { view },
    signal,
  });
  return data;
}

export async function adminPendingNotificationCount(signal?: AbortSignal): Promise<number> {
  const { data } = await api.get<{ pending: number }>("/admin/notifications/counts", { signal });
  return data.pending;
}

export async function adminCreateNotification(body: NotificationWrite, publish: boolean): Promise<AdminNotification> {
  const { data } = await api.post<AdminNotification>("/admin/notifications", body, { params: { publish } });
  return data;
}

export async function adminUpdateNotification(id: number, body: NotificationWrite, publish: boolean): Promise<AdminNotification> {
  const { data } = await api.put<AdminNotification>(`/admin/notifications/${id}`, body, { params: { publish } });
  return data;
}

export async function adminPublishNotifications(ids: number[]): Promise<void> {
  await api.post("/admin/notifications/publish", { ids });
}

export async function adminArchiveNotifications(ids: number[]): Promise<void> {
  await api.post("/admin/notifications/archive", { ids });
}

export async function adminRejectNotifications(ids: number[]): Promise<void> {
  await api.post("/admin/notifications/reject", { ids });
}

export async function adminDeleteNotification(id: number): Promise<void> {
  await api.delete(`/admin/notifications/${id}`);
}

export async function adminNotificationSettings(signal?: AbortSignal): Promise<NotificationAutoSettings> {
  const { data } = await api.get<NotificationAutoSettings>("/admin/notifications/settings", { signal });
  return data;
}

export async function adminSaveNotificationSettings(body: NotificationAutoSettings): Promise<NotificationAutoSettings> {
  const { data } = await api.put<NotificationAutoSettings>("/admin/notifications/settings", body);
  return data;
}

export async function adminScanNotifications(): Promise<{ created: number; updated: number; seen: number; skipped: boolean; bulk: boolean }> {
  const { data } = await api.post("/admin/notifications/scan");
  return data;
}

/** The panel menu's badge listens for this after the queue changes. */
export const PENDING_CHANGED_EVENT = "nm:notifications-pending";
