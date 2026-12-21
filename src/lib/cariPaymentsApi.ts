import { api } from "@/lib/api";
import type { CariSegment, CariStatus } from "@/lib/cariAccess";
import type { Locale } from "@/lib/i18n/config";
import type { DecimalString, ISODateTime, UUID } from "@/types";

/** One cari payment, as the customer sees it (no POS internals). */
export interface CariPayment {
  id: UUID;
  reference_code: string;
  amount: DecimalString;
  currency: "TRY";
  description: string | null;
  status: CariStatus;
  segment_code: CariSegment;
  failure_reason: string | null;
  test_mode: boolean;
  created_at: ISODateTime;
  paid_at: ISODateTime | null;
}

export interface CariList {
  items: CariPayment[];
  min_amount: DecimalString;
  max_amount: DecimalString;
}

/** A PayTR page opened for a cari payment: a single charge, signed by the server. */
export interface CariPage {
  reference_code: string;
  merchant_oid: string;
  amount: DecimalString;
  token: string;
  iframe_url: string;
  test_mode: boolean;
}

export async function fetchMyCariPayments(signal?: AbortSignal): Promise<CariList> {
  const { data } = await api.get<CariList>("/cari-payments", { signal });
  return data;
}

export async function fetchMyCariPayment(reference: string, signal?: AbortSignal): Promise<CariPayment> {
  const { data } = await api.get<CariPayment>(`/cari-payments/${encodeURIComponent(reference)}`, { signal });
  return data;
}

/** `amount` already normalised ("1250.50"); the server checks it again. */
export async function initiateCariPayment(amount: string, description: string, locale: Locale): Promise<CariPage> {
  const { data } = await api.post<CariPage>("/cari-payments/initiate", {
    amount,
    description: description.trim() || null,
    locale,
  });
  return data;
}

// ── Admin ────────────────────────────────────────────────────────────────────

export interface AdminCariPayment extends CariPayment {
  user_id: UUID;
  customer_name: string | null;
  customer_email: string;
  customer_phone: string | null;
  merchant_oid: string;
  pos_provider: string;
  pos_transaction_id: string | null;
  collected_amount: DecimalString | null;
  /** When an admin (the first to look) saw it; shared by the team. */
  admin_seen_at: ISODateTime | null;
  completed_at: ISODateTime | null;
  /** Whether the signed-in admin has seen it: the "Yeni" mark is theirs alone (lib/adminSeen). */
  seen_by_me?: boolean;
}

export interface AdminCariSummary {
  paid_total: DecimalString;
  paid_count: number;
  month_paid_total: DecimalString;
  month_paid_count: number;
  filtered_count: number;
  filtered_paid_total: DecimalString;
}

export interface AdminCariList {
  items: AdminCariPayment[];
  total: number;
  summary: AdminCariSummary;
  unseen_count: number;
}

export interface AdminCariFilters {
  status?: CariStatus | null;
  segment?: CariSegment | null;
  q?: string;
  dateFrom?: string;
  dateTo?: string;
}

export const ADMIN_CARI_PAGE_SIZE = 50;

function params(f: AdminCariFilters) {
  return {
    status: f.status || undefined,
    segment: f.segment || undefined,
    q: f.q?.trim() || undefined,
    date_from: f.dateFrom || undefined,
    date_to: f.dateTo || undefined,
  };
}

export async function adminListCariPayments(f: AdminCariFilters, skip = 0, signal?: AbortSignal): Promise<AdminCariList> {
  const { data } = await api.get<AdminCariList>("/admin/cari-payments", {
    params: { ...params(f), skip, limit: ADMIN_CARI_PAGE_SIZE },
    signal,
  });
  return data;
}

/** The "Cari Ödemeler" tab's badge: paid payments no one has looked at yet. */
export async function adminCariUnseenCount(signal?: AbortSignal): Promise<number> {
  const { data } = await api.get<{ unseen_count: number }>("/admin/cari-payments/unseen-count", { signal });
  return data.unseen_count;
}

/** The tab was opened: clears the badge (pending pages stay news until they finish). */
export async function adminMarkCariSeen(): Promise<number> {
  const { data } = await api.post<{ marked: number; unseen_count: number }>("/admin/cari-payments/mark-seen");
  return data.unseen_count;
}

/** "Excel / CSV İndir": the list under the same filters, saved by the browser. */
export async function downloadCariPayments(f: AdminCariFilters, format: "xlsx" | "csv"): Promise<void> {
  const response = await api.get<Blob>("/admin/cari-payments/export", {
    params: { ...params(f), format },
    responseType: "blob",
    timeout: 60_000,
  });
  const disposition = response.headers["content-disposition"] as string | undefined;
  const name = disposition?.match(/filename="?([^";]+)"?/i)?.[1] ?? `cari-odemeler.${format}`;
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
