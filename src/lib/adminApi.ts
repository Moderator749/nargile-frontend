import { api } from "@/lib/api";
import type { SupplyItem, SupplyOrder } from "@/lib/aromaSupply";
import type { CategoryBulkSettings } from "@/lib/categoryBulk";
import type { PlacedOrder } from "@/lib/orderAlerts";
import type {
  AccountType,
  Carrier,
  AdminCategory,
  AdminCustomer,
  AdminCustomerDetail,
  AdminDashboardData,
  AdminFlashSale,
  AdminFlashSaleWrite,
  AdminOrder,
  AdminProduct,
  Announcement,
  AnnouncementUpdate,
  AudienceCount,
  Campaign,
  CampaignCreate,
  CommunicationDrivers,
  SmsSettings,
  SmsSettingsWrite,
  SmsTestResult,
  MessageChannel,
  NotificationLogEntry,
  AdminNote,
  TeamMember,
  TeamMemberCreate,
  TeamMemberUpdate,
  AdminNoteWrite,
  NoteDeleteResult,
  BannerPreset,
  BannerPresetWrite,
  PopupAnnouncement,
  PopupAnnouncementUpdate,
  B2BApplication,
  B2BSegment,
  BankAccount,
  BankAccountWrite,
  Brand,
  CategoryProductOrderRow,
  BrandWrite,
  CategoryWrite,
  CustomerSort,
  HeroSlideContent,
  HeroSlideWrite,
  LegalDocument,
  LegalKey,
  OrderApproveResponse,
  OrderStatus,
  PriceImportAlias,
  PriceImportResult,
  ProductDeleteResult,
  ProductSheet,
  ProductSort,
  PromoBoxContent,
  StoreParameters,
  PromoBoxWrite,
  SavedProductSheet,
  Segment,
  SegmentType,
  ShippingMethod,
  SortDirection,
  Homepage,
  HomepageSettingsResponse,
  UploadedImage,
  Wallet,
} from "@/types";
import type { HomeTranslations } from "@/lib/homeTranslations";

export const ADMIN_PAGE_SIZE = 50;

/** Which orders the list shows: every one, the online ones, or a branch's / test account's ("Şube / Test"). */
export type OrderKind = "all" | "normal" | "internal";

export async function adminListOrders(
  params: {
    status?: OrderStatus | null;
    shippingMethod?: ShippingMethod | null;
    /** An order number, or its last six characters ("#A1B2C3"). */
    number?: string | null;
    /** "Normal Siparişler" / "Şube / Test" / "Tümü" (all, the default). */
    kind?: OrderKind;
    skip?: number;
    limit?: number;
  },
  signal?: AbortSignal,
): Promise<AdminOrder[]> {
  const { data } = await api.get<AdminOrder[]>("/admin/orders", {
    params: {
      status: params.status ?? undefined,
      shipping_method: params.shippingMethod ?? undefined,
      number: params.number || undefined,
      kind: params.kind && params.kind !== "all" ? params.kind : undefined,
      skip: params.skip ?? 0,
      limit: params.limit ?? ADMIN_PAGE_SIZE,
    },
    signal,
  });
  return data;
}

/** How many orders each status tab holds, under the same İstanbul filter as the list. */
/** The orders placed since `since` (none without it: only the server's clock), for the new-order chime. */
export async function adminLatestOrders(
  since: string | null,
  signal?: AbortSignal,
): Promise<{ now: string; orders: PlacedOrder[] }> {
  const { data } = await api.get<{ now: string; orders: PlacedOrder[] }>("/admin/orders/latest", {
    params: { since: since ?? undefined },
    signal,
  });
  return data;
}

export async function adminOrderStatusCounts(
  params: { shippingMethod?: ShippingMethod | null; kind?: OrderKind },
  signal?: AbortSignal,
): Promise<Record<OrderStatus, number>> {
  const { data } = await api.get<Record<OrderStatus, number>>("/admin/orders/status-counts", {
    params: {
      shipping_method: params.shippingMethod ?? undefined,
      kind: params.kind && params.kind !== "all" ? params.kind : undefined,
    },
    signal,
  });
  return data;
}

/** The "Ödeme başarısız" tab's badge: failed card payments no admin has seen on it yet. */
export async function adminUnseenFailedCount(
  params: { shippingMethod?: ShippingMethod | null; kind?: OrderKind },
  signal?: AbortSignal,
): Promise<number> {
  const { data } = await api.get<{ unseen_failed_count: number }>("/admin/orders/failed/unseen-count", {
    params: failedParams(params),
    signal,
  });
  return data.unseen_failed_count;
}

/** The tab has been looked at (under these filters): its new failures are seen. What is still new comes back. */
export async function adminMarkFailedSeen(params: { shippingMethod?: ShippingMethod | null; kind?: OrderKind }): Promise<number> {
  const { data } = await api.post<{ unseen_failed_count: number }>("/admin/orders/failed/mark-seen", null, {
    params: failedParams(params),
  });
  return data.unseen_failed_count;
}

function failedParams(params: { shippingMethod?: ShippingMethod | null; kind?: OrderKind }) {
  return {
    shipping_method: params.shippingMethod ?? undefined,
    kind: params.kind && params.kind !== "all" ? params.kind : undefined,
  };
}

/**
 * One order as it stands now.
 *
 * The listing is a page read at a moment; the sheet shows an order, and an
 * order changes — a note arrives with it, an admin corrects an address. The
 * sheet asks for this when it opens so what is on screen is never a row the
 * panel happened to fetch earlier.
 */
export async function adminGetOrder(orderId: string, signal?: AbortSignal): Promise<AdminOrder> {
  const { data } = await api.get<AdminOrder>(`/admin/orders/${orderId}`, { signal });
  return data;
}

export async function adminApproveOrder(orderId: string): Promise<OrderApproveResponse> {
  const { data } = await api.post<OrderApproveResponse>(`/admin/orders/${orderId}/approve`);
  return data;
}

export async function adminListProducts(
  params: { q?: string; category?: string | null; skip?: number; limit?: number },
  signal?: AbortSignal,
): Promise<AdminProduct[]> {
  const { data } = await api.get<AdminProduct[]>("/admin/products", {
    params: {
      q: params.q || undefined,
      category: params.category || undefined,
      skip: params.skip ?? 0,
      limit: params.limit ?? ADMIN_PAGE_SIZE,
    },
    signal,
  });
  return data;
}

// ── Product sheet ("Ürün Ekle / Düzenle") ────────────────────────────────────

/** Deletes the ticked products; the result says which were kept, and why. */
export async function adminDeleteProducts(productIds: string[]): Promise<ProductDeleteResult> {
  const { data } = await api.post<ProductDeleteResult>("/admin/products/delete", { product_ids: productIds });
  return data;
}

/** Deep-copies the ticked products as unpublished drafts, in the order given. */
export async function adminDuplicateProducts(productIds: string[]): Promise<AdminProduct[]> {
  const { data } = await api.post<AdminProduct[]>("/admin/products/duplicate", { product_ids: productIds });
  return data;
}

/** The stock column's quick edit: each given colour's stock; returns the row as it now is. */
export async function adminSetProductStock(
  productId: string,
  variants: { id: string; quantity: number }[],
): Promise<AdminProduct> {
  const { data } = await api.patch<AdminProduct>(`/admin/products/${productId}/stock`, { variants });
  return data;
}

/** Puts a product on the storefront, or takes it off, from the products list. */
export async function adminSetProductPublished(productId: string, isPublished: boolean): Promise<boolean> {
  const { data } = await api.patch<{ id: string; is_published: boolean }>(
    `/admin/products/${productId}/publish`,
    { is_published: isPublished },
  );
  return data.is_published;
}

/**
 * Stores images under the API's media root and returns their public URLs.
 * With `name` (a product's slug) each file is named for it, "<name>-<hash>.webp",
 * for image search; never the file's own name.
 */
export async function adminUploadImages(files: File[], name?: string): Promise<UploadedImage[]> {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  if (name?.trim()) form.append("name", name.trim());
  // Overrides the client's JSON default; the browser adds the multipart boundary.
  const { data } = await api.post<UploadedImage[]>("/admin/uploads", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

/** A promo card's background ("Promo Kutusu"), stored as a WebP up to 1200px. */
export async function adminUploadPromoCard(file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<UploadedImage>("/admin/uploads/promo-card", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

/** A category page's banner: stored as a WebP up to 2560px wide (wider than a product photo's 1800). */
export async function adminUploadBanner(file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<UploadedImage>("/admin/uploads/banner", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

/** The whole sheet in one request; the server writes its five tables atomically. */
export async function adminCreateProductSheet(body: ProductSheet): Promise<SavedProductSheet> {
  const { data } = await api.post<SavedProductSheet>("/admin/products/sheet", body);
  return data;
}

export async function adminGetProductSheet(productId: string, signal?: AbortSignal): Promise<SavedProductSheet> {
  const { data } = await api.get<SavedProductSheet>(`/admin/products/${productId}/sheet`, { signal });
  return data;
}

export async function adminUpdateProductSheet(productId: string, body: ProductSheet): Promise<SavedProductSheet> {
  const { data } = await api.put<SavedProductSheet>(`/admin/products/${productId}/sheet`, body);
  return data;
}

export async function adminListSegments(signal?: AbortSignal): Promise<Segment[]> {
  const { data } = await api.get<Segment[]>("/admin/segments", { signal });
  return data;
}

export async function adminGetAnnouncement(signal?: AbortSignal): Promise<Announcement> {
  const { data } = await api.get<Announcement>("/admin/announcement", { signal });
  return data;
}

export async function adminUpdateAnnouncement(payload: AnnouncementUpdate): Promise<Announcement> {
  const { data } = await api.put<Announcement>("/admin/announcement", payload);
  return data;
}

export async function adminListBannerPresets(signal?: AbortSignal): Promise<BannerPreset[]> {
  const { data } = await api.get<BannerPreset[]>("/admin/banner-presets", { signal });
  return data;
}

export async function adminCreateBannerPreset(body: BannerPresetWrite): Promise<BannerPreset> {
  const { data } = await api.post<BannerPreset>("/admin/banner-presets", body);
  return data;
}

export async function adminUpdateBannerPreset(id: number, body: BannerPresetWrite): Promise<BannerPreset> {
  const { data } = await api.put<BannerPreset>(`/admin/banner-presets/${id}`, body);
  return data;
}

export async function adminDeleteBannerPreset(id: number): Promise<void> {
  await api.delete(`/admin/banner-presets/${id}`);
}

export async function adminGetSmsSettings(signal?: AbortSignal): Promise<SmsSettings> {
  const { data } = await api.get<SmsSettings>("/admin/communications/sms-settings", { signal });
  return data;
}

export async function adminSaveSmsSettings(body: SmsSettingsWrite): Promise<SmsSettings> {
  const { data } = await api.put<SmsSettings>("/admin/communications/sms-settings", body);
  return data;
}

export async function adminSendTestSms(phone: string): Promise<SmsTestResult> {
  const { data } = await api.post<SmsTestResult>("/admin/communications/sms-settings/test", { phone });
  return data;
}

export async function adminCommunicationDrivers(signal?: AbortSignal): Promise<CommunicationDrivers> {
  const { data } = await api.get<CommunicationDrivers>("/admin/communications/status", { signal });
  return data;
}

export async function adminAudienceCounts(channel: MessageChannel, signal?: AbortSignal): Promise<AudienceCount[]> {
  const { data } = await api.get<AudienceCount[]>("/admin/communications/audiences", { params: { channel }, signal });
  return data;
}

export async function adminCreateCampaign(body: CampaignCreate): Promise<Campaign> {
  const { data } = await api.post<Campaign>("/admin/communications/campaigns", body);
  return data;
}

/** "Kalanlara gönder": an e-mail campaign sent again to whoever it has not reached yet. */
export async function adminResumeCampaign(id: number): Promise<Campaign> {
  const { data } = await api.post<Campaign>(`/admin/communications/campaigns/${id}/resume`);
  return data;
}

export async function adminListCampaigns(signal?: AbortSignal): Promise<Campaign[]> {
  const { data } = await api.get<Campaign[]>("/admin/communications/campaigns", { params: { limit: 30 }, signal });
  return data;
}

export async function adminNotificationLogs(signal?: AbortSignal): Promise<NotificationLogEntry[]> {
  const { data } = await api.get<NotificationLogEntry[]>("/admin/communications/logs", { params: { limit: 50 }, signal });
  return data;
}

export async function adminListNotes(signal?: AbortSignal): Promise<AdminNote[]> {
  const { data } = await api.get<AdminNote[]>("/admin/notes", { signal });
  return data;
}

export async function adminCreateNote(body: AdminNoteWrite): Promise<AdminNote> {
  const { data } = await api.post<AdminNote>("/admin/notes", body);
  return data;
}

export async function adminUpdateNote(id: number, body: AdminNoteWrite): Promise<AdminNote> {
  const { data } = await api.put<AdminNote>(`/admin/notes/${id}`, body);
  return data;
}

export async function adminDeleteNote(id: number): Promise<void> {
  await api.delete(`/admin/notes/${id}`);
}

/** Deletes the ticked notes; a locked one is kept and reported back. */
export async function adminDeleteNotes(ids: number[]): Promise<NoteDeleteResult> {
  const { data } = await api.post<NoteDeleteResult>("/admin/notes/delete", { note_ids: ids });
  return data;
}

/** Locks a note against deletion, or unlocks it (its locker or the Moderator only). */
export async function adminSetNoteLock(id: number, locked: boolean): Promise<AdminNote> {
  const { data } = await api.put<AdminNote>(`/admin/notes/${id}/lock`, { locked });
  return data;
}

// ── Yöneticiler: the Sistem Yöneticisi's alone (require_superadmin) ─────────

export async function adminListTeam(signal?: AbortSignal): Promise<TeamMember[]> {
  const { data } = await api.get<TeamMember[]>("/admin/users", { signal });
  return data;
}

export async function adminCreateTeamMember(body: TeamMemberCreate): Promise<TeamMember> {
  const { data } = await api.post<TeamMember>("/admin/users", body);
  return data;
}

export async function adminUpdateTeamMember(id: string, body: TeamMemberUpdate): Promise<TeamMember> {
  const { data } = await api.patch<TeamMember>(`/admin/users/${id}`, body);
  return data;
}

/** A new password for a member; their sessions end. */
export async function adminSetTeamPassword(id: string, password: string): Promise<void> {
  await api.post(`/admin/users/${id}/password`, { password });
}

/** Off the panel: the account stays, deactivated, its sessions ended. */
export async function adminRemoveTeamMember(id: string): Promise<void> {
  await api.delete(`/admin/users/${id}`);
}

export async function adminGetPopup(signal?: AbortSignal): Promise<PopupAnnouncement> {
  const { data } = await api.get<PopupAnnouncement>("/admin/announcements/popup", { signal });
  return data;
}

export async function adminUpdatePopup(payload: PopupAnnouncementUpdate): Promise<PopupAnnouncement> {
  const { data } = await api.put<PopupAnnouncement>("/admin/announcements/popup", payload);
  return data;
}

export async function adminListFlashSales(signal?: AbortSignal): Promise<AdminFlashSale[]> {
  const { data } = await api.get<AdminFlashSale[]>("/admin/flash-sales", { signal });
  return data;
}

export async function adminCreateFlashSale(body: AdminFlashSaleWrite): Promise<AdminFlashSale> {
  const { data } = await api.post<AdminFlashSale>("/admin/flash-sales", body);
  return data;
}

export async function adminUpdateFlashSale(id: number, body: AdminFlashSaleWrite): Promise<AdminFlashSale> {
  const { data } = await api.put<AdminFlashSale>(`/admin/flash-sales/${id}`, body);
  return data;
}

export async function adminDeleteFlashSale(id: number): Promise<void> {
  await api.delete(`/admin/flash-sales/${id}`);
}

// ── Menu taxonomy: categories, product mapping, brands ───────────────────────

export async function adminListCategories(signal?: AbortSignal): Promise<AdminCategory[]> {
  const { data } = await api.get<AdminCategory[]>("/admin/categories", { signal });
  return data;
}

export async function adminCreateCategory(body: CategoryWrite): Promise<AdminCategory> {
  const { data } = await api.post<AdminCategory>("/admin/categories", body);
  return data;
}

export async function adminUpdateCategory(id: number, body: CategoryWrite): Promise<AdminCategory> {
  const { data } = await api.put<AdminCategory>(`/admin/categories/${id}`, body);
  return data;
}

export async function adminDeleteCategory(id: number): Promise<void> {
  await api.delete(`/admin/categories/${id}`);
}

export async function adminAssignProductCategory(productIds: string[], categoryId: number | null): Promise<number> {
  const { data } = await api.post<{ updated: number }>("/admin/products/category", {
    product_ids: productIds,
    category_id: categoryId,
  });
  return data.updated;
}

/** How many products a category's bulk settings reach: its own, and with its subcategories'. */
export async function adminCategoryBulkScope(
  categoryId: number,
  signal?: AbortSignal,
): Promise<{ products: number; with_subcategories: number }> {
  const { data } = await api.get<{ products: number; with_subcategories: number }>(
    `/admin/categories/${categoryId}/bulk-update-settings`,
    { signal },
  );
  return data;
}

/** "Tüm Ürünlere Toplu Ayar Uygula": writes the sent fields on every product of the category; the count written. */
export async function adminCategoryBulkUpdate(categoryId: number, body: CategoryBulkSettings): Promise<number> {
  const { data } = await api.post<{ updated: number }>(`/admin/categories/${categoryId}/bulk-update-settings`, body);
  return data.updated;
}

export async function adminListBrands(signal?: AbortSignal): Promise<Brand[]> {
  const { data } = await api.get<Brand[]>("/admin/brands", { signal });
  return data;
}

export async function adminCreateBrand(body: BrandWrite): Promise<Brand> {
  const { data } = await api.post<Brand>("/admin/brands", body);
  return data;
}

export async function adminUpdateBrand(id: number, body: BrandWrite): Promise<Brand> {
  const { data } = await api.put<Brand>(`/admin/brands/${id}`, body);
  return data;
}

/** Every brand, first to last, as dragged: the menu's and the marquee's order. */
export async function adminReorderBrands(ids: number[]): Promise<Brand[]> {
  const { data } = await api.put<Brand[]>("/admin/brands/order", { ids });
  return data;
}

/** The products a category's page lists, in its order (the ranked first). */
export async function adminCategoryProductOrder(categoryId: number, signal?: AbortSignal): Promise<CategoryProductOrderRow[]> {
  const { data } = await api.get<CategoryProductOrderRow[]>(`/admin/categories/${categoryId}/product-order`, { signal });
  return data;
}

/** Rank these first on the category's page, in this order; the rest follow by name; `bottomIds` close it, in theirs. */
export async function adminSetCategoryProductOrder(
  categoryId: number,
  productIds: string[],
  bottomIds: string[] = [],
): Promise<CategoryProductOrderRow[]> {
  const { data } = await api.put<CategoryProductOrderRow[]>(`/admin/categories/${categoryId}/product-order`, {
    product_ids: productIds,
    bottom_ids: bottomIds,
  });
  return data;
}

export async function adminDeleteBrand(id: number): Promise<void> {
  await api.delete(`/admin/brands/${id}`);
}

export async function adminUploadBrandLogo(id: number, file: File): Promise<Brand> {
  const form = new FormData();
  form.append("file", file);
  // Overrides the client's JSON default (which would serialise FormData as JSON);
  // the browser adds the multipart boundary itself.
  const { data } = await api.post<Brand>(`/admin/brands/${id}/logo`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function adminDeleteBrandLogo(id: number): Promise<Brand> {
  const { data } = await api.delete<Brand>(`/admin/brands/${id}/logo`);
  return data;
}

// ── Homepage CMS: hero slides and the promo box (same REST shape) ────────────

function contentApi<Row, Write>(path: string) {
  return {
    list: async (signal?: AbortSignal) => (await api.get<Row[]>(path, { signal })).data,
    create: async (body: Write) => (await api.post<Row>(path, body)).data,
    update: async (id: number, body: Write) => (await api.put<Row>(`${path}/${id}`, body)).data,
    remove: async (id: number) => {
      await api.delete(`${path}/${id}`);
    },
    /** Every row, first to last, as dragged; the server numbers them 10, 20, 30… and sends the list back. */
    reorder: async (ids: number[]) => (await api.put<Row[]>(`${path}/order`, { ids })).data,
  };
}

function imageApi<Row>(path: string) {
  return {
    uploadImage: async (id: number, file: File) => {
      const form = new FormData();
      form.append("file", file);
      // Overrides the client's JSON default; the browser adds the multipart boundary.
      return (await api.post<Row>(`${path}/${id}/image`, form, { headers: { "Content-Type": "multipart/form-data" } })).data;
    },
    removeImage: async (id: number) => (await api.delete<Row>(`${path}/${id}/image`)).data,
  };
}

export const adminHeroSlides = {
  ...contentApi<HeroSlideContent, HeroSlideWrite>("/admin/hero-slides"),
  ...imageApi<HeroSlideContent>("/admin/hero-slides"),
};
/** "Promo Kutusu": the one box the homepage shows; null before its first save. */
export const adminPromoBox = {
  get: async (signal?: AbortSignal) => (await api.get<PromoBoxContent | null>("/admin/promo-box", { signal })).data,
  save: async (body: PromoBoxWrite) => (await api.put<PromoBoxContent>("/admin/promo-box", body)).data,
};

// ── Orders: mark paid / cancel; customers & wallets; bank accounts ────────────

/** "Kargola": who takes the parcel and how it is tracked; every field optional. */
export interface ShipOrderBody {
  carrier?: Carrier;
  carrier_name?: string | null;
  tracking_code?: string | null;
  /** Register it with the carrier's web service instead of taking a code (Yurtiçi). */
  use_api?: boolean;
}

/** Hands the order to the carrier and e-mails the customer the dispatch notice. */
export async function adminShipOrder(orderId: string, body: ShipOrderBody): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/ship`, body);
  return data;
}

/** What "Kargola" can offer: whether Yurtiçi's web service is connected, and in which mode. */
export interface ShippingIntegrations {
  yurtici_api: boolean;
  yurtici_test_mode: boolean;
  yurtici_customer_code: string | null;
}

export async function adminShippingIntegrations(signal?: AbortSignal): Promise<ShippingIntegrations> {
  const { data } = await api.get<ShippingIntegrations>("/admin/shipping/integrations", { signal });
  return data;
}

/** Asks the carrier about a web-service shipment now, rather than at the hourly sync. */
export async function adminRefreshShipment(orderId: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/shipment/refresh`);
  return data;
}

/** Withdraws a web-service shipment not yet collected; the order is back to "Onaylandı". */
export async function adminWithdrawShipment(orderId: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/shipment/cancel`);
  return data;
}

/** "Mağazadan Teslim": an approved order collected at the shop is delivered at once. */
export async function adminDeliverInStore(orderId: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/deliver-in-store`);
  return data;
}

/** İade: a shipped or delivered order came back; `restock` puts its goods back on sale. */
export async function adminReturnOrder(orderId: string, reason: string, restock: boolean): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/return`, { reason, restock });
  return data;
}

/** "Siparişi Kurtar": a cancelled order back, approved (`paid`) or waiting for payment again. */
export async function adminRecoverOrder(orderId: string, paid: boolean): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/recover`, { paid });
  return data;
}

/**
 * "WhatsApp ile Kurtar": a failed card payment back as a bank transfer at 5%
 * off, its stock taken again. A 409 when the goods have been sold since
 * ("Stok yetersiz, bu sipariş kurtarılamaz — …"), and the order is unchanged.
 */
export async function adminRecoverToTransfer(orderId: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/recover-to-transfer`);
  return data;
}

/**
 * "Kurtarmayı Geri Al": a "WhatsApp ile Kurtar" order back to the failed card
 * payment it was — stock released, the 5% off the total. A 409 once it is
 * paid or has the store's approval.
 */
export async function adminRevertRecovery(orderId: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/revert-recovery`);
  return data;
}

/** "Mağaza Onayı": gives (`approved`) or takes back the shop's release for packing. */
export async function adminSetStoreApproval(orderId: string, approved: boolean): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/store-approval`, { approved });
  return data;
}

/** "Gizli Mağaza Notu": saves (or, empty, clears) the shop's own note on the order. */
export async function adminSetInternalNote(orderId: string, note: string): Promise<AdminOrder> {
  const { data } = await api.put<AdminOrder>(`/admin/orders/${orderId}/internal-note`, { internal_note: note });
  return data;
}

/** Cancels and returns the updated order in the list shape, so an open row can be replaced. */
export async function adminCancelOrder(orderId: string, reason: string): Promise<AdminOrder> {
  const { data } = await api.post<AdminOrder>(`/admin/orders/${orderId}/cancel`, { reason });
  return data;
}

/** One page of customers plus the total number of matches (X-Total-Count), for page controls. */
export async function adminListCustomersPage(
  params: {
    q?: string;
    accountType?: AccountType | "";
    segment?: SegmentType | "";
    city?: string;
    page: number;
    pageSize?: number;
    /** Omitted: the server's default order (newest first). */
    orderBy?: CustomerSort | null;
    orderDir?: SortDirection;
  },
  signal?: AbortSignal,
): Promise<{ customers: AdminCustomer[]; total: number }> {
  const pageSize = params.pageSize ?? ADMIN_PAGE_SIZE;
  const { data, headers } = await api.get<AdminCustomer[]>("/admin/customers", {
    params: {
      q: params.q || undefined,
      account_type: params.accountType || undefined,
      segment: params.segment || undefined,
      city: params.city || undefined,
      order_by: params.orderBy || undefined,
      order_dir: params.orderBy ? (params.orderDir ?? "asc") : undefined,
      skip: params.page * pageSize,
      limit: pageSize,
    },
    signal,
  });
  return { customers: data, total: Number(headers["x-total-count"] ?? data.length) };
}

/** "Sipariş / Alışveriş Geçmişi": one line of an order, as the history lists it. */
export interface CustomerOrderLine {
  product_name: string;
  variant: string | null;
  sku: string;
  quantity: number;
}

export interface CustomerOrder {
  id: string;
  order_number: string;
  created_at: string;
  total_amount: string;
  currency: string;
  payment_method: string;
  status: string;
  is_quote: boolean;
  lines: CustomerOrderLine[];
}

export interface CustomerOrderHistory {
  orders: CustomerOrder[];
  order_count: number;
  paid_count: number;
  total_spent: string;
  currency: string;
}

/** A customer's orders, newest first, optionally within İstanbul days (YYYY-MM-DD, both inclusive). */
export async function adminCustomerOrders(
  userId: string,
  range: { from?: string; to?: string } = {},
  signal?: AbortSignal,
): Promise<CustomerOrderHistory> {
  const { data } = await api.get<CustomerOrderHistory>(`/admin/customers/${userId}/orders`, {
    params: { date_from: range.from || undefined, date_to: range.to || undefined },
    signal,
  });
  return data;
}

/** The cities customers are actually in, for the grid's İl filter. */
export async function adminCustomerCities(signal?: AbortSignal): Promise<string[]> {
  const { data } = await api.get<string[]>("/admin/customers/cities", { signal });
  return data;
}

/** One customer in full: identity, invoice details, addresses, orders, price list. */
export async function adminCustomerDetail(userId: string, signal?: AbortSignal): Promise<AdminCustomerDetail> {
  const { data } = await api.get<AdminCustomerDetail>(`/admin/customers/${userId}`, { signal });
  return data;
}

/**
 * Puts the customer on a price list. Sign-up grants no tier, so this is how a
 * kafe or a bayi gets theirs; it applies to their very next request.
 */
export async function adminAssignSegment(userId: string, segment: SegmentType): Promise<AdminCustomerDetail> {
  const { data } = await api.put<AdminCustomerDetail>(`/admin/customers/${userId}/segment`, { segment });
  return data;
}

/**
 * "Kalıcı Olarak Sil": an account without orders is deleted; one with orders is
 * emptied (personal details erased, login closed) and its orders kept.
 */
export async function adminDeleteCustomer(
  userId: string,
): Promise<{ mode: "deleted" | "anonymized"; orders_kept: number }> {
  const { data } = await api.delete<{ mode: "deleted" | "anonymized"; orders_kept: number }>(`/admin/customers/${userId}`);
  return data;
}

/** "Stok ve Raporlardan Hariç Tut (Şube / Test Hesabı)": on or off, from the account's next order on. */
export async function adminSetStockExclusion(userId: string, enabled: boolean): Promise<AdminCustomerDetail> {
  const { data } = await api.put<AdminCustomerDetail>(`/admin/customers/${userId}/stock-exclusion`, { enabled });
  return data;
}

/** "Hesap Türü": Bireysel, or Kurumsal with the firm's invoice details. The price list is not touched. */
export interface AccountTypeEdit {
  kind: "INDIVIDUAL" | "CORPORATE";
  business_type?: "CAFE" | "TOBACCO_SHOP" | null;
  company_title?: string | null;
  tax_office?: string | null;
  tax_number?: string | null;
}

export async function adminEditAccountType(userId: string, edit: AccountTypeEdit): Promise<AdminCustomerDetail> {
  const { data } = await api.put<AdminCustomerDetail>(`/admin/customers/${userId}/account-type`, edit);
  return data;
}

export async function adminCustomerWallet(userId: string, signal?: AbortSignal): Promise<Wallet> {
  const { data } = await api.get<Wallet>(`/admin/customers/${userId}/wallet`, { signal });
  return data;
}

/** + adds points (expire in a year), − removes them; a reason is required. */
export async function adminAdjustPoints(userId: string, amount: number, note: string): Promise<Wallet> {
  const { data } = await api.post<Wallet>(`/admin/customers/${userId}/points`, { amount, note });
  return data;
}

export const adminBankAccounts = contentApi<BankAccount, BankAccountWrite>("/admin/bank-accounts");

/** One page of products plus the total number of matches (X-Total-Count), for page controls. */
export async function adminListProductsPage(
  params: {
    q?: string;
    category?: string | null;
    page: number;
    pageSize?: number;
    /** Omitted: the server's default order (by name). */
    orderBy?: ProductSort | null;
    orderDir?: SortDirection;
  },
  signal?: AbortSignal,
): Promise<{ products: AdminProduct[]; total: number }> {
  const pageSize = params.pageSize ?? ADMIN_PAGE_SIZE;
  const { data, headers } = await api.get<AdminProduct[]>("/admin/products", {
    params: {
      q: params.q || undefined,
      category: params.category || undefined,
      order_by: params.orderBy || undefined,
      order_dir: params.orderBy ? (params.orderDir ?? "asc") : undefined,
      skip: params.page * pageSize,
      limit: pageSize,
    },
    signal,
  });
  const total = Number(headers["x-total-count"]);
  return { products: data, total: Number.isFinite(total) ? total : data.length };
}

// ── Dashboard & B2B applications ─────────────────────────────────────────────

export async function adminDashboard(signal?: AbortSignal): Promise<AdminDashboardData> {
  const { data } = await api.get<AdminDashboardData>("/admin/dashboard", { signal });
  return data;
}

export async function adminListB2BApplications(signal?: AbortSignal): Promise<B2BApplication[]> {
  const { data } = await api.get<B2BApplication[]>("/admin/b2b-applications", { signal });
  return data;
}

export async function adminApproveB2B(id: number, segment: B2BSegment | null): Promise<B2BApplication> {
  const { data } = await api.post<B2BApplication>(`/admin/b2b-applications/${id}/approve`, { segment });
  return data;
}

export async function adminRejectB2B(id: number, note: string): Promise<B2BApplication> {
  const { data } = await api.post<B2BApplication>(`/admin/b2b-applications/${id}/reject`, { note });
  return data;
}

export interface WholesaleApplication {
  id: string;
  company_name: string;
  contact_name: string;
  phone: string;
  email: string;
  city: string;
  district: string | null;
  business_type: string;
  product_groups: string[];
  monthly_volume: string | null;
  tax_number: string | null;
  tax_office: string | null;
  note: string | null;
  locale: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer: string | null;
  status: WholesaleStatus;
  admin_note: string | null;
  consent_at: string;
  created_at: string;
  updated_at: string | null;
  updated_by_name: string | null;
}
export type WholesaleStatus = "NEW" | "REVIEWING" | "APPROVED" | "REJECTED";

export async function adminListWholesale(
  status: WholesaleStatus | null,
  signal?: AbortSignal,
): Promise<{ items: WholesaleApplication[]; total: number; new_count: number }> {
  const { data } = await api.get("/admin/wholesale-applications", { params: status ? { status } : {}, signal });
  return data;
}

export async function adminUpdateWholesale(
  id: string,
  body: { status?: WholesaleStatus; admin_note?: string | null },
): Promise<WholesaleApplication> {
  const { data } = await api.patch<WholesaleApplication>(`/admin/wholesale-applications/${id}`, body);
  return data;
}

export async function adminGetLegalDocuments(signal?: AbortSignal): Promise<LegalDocument[]> {
  const { data } = await api.get<LegalDocument[]>("/admin/settings/legal", { signal });
  return data;
}

/** "Parametreler": the checkout's commercial rules; see `lib/settingsApi`. */
export async function adminGetStoreParameters(signal?: AbortSignal): Promise<StoreParameters> {
  const { data } = await api.get<StoreParameters>("/admin/settings/parameters", { signal });
  return data;
}

/** Saves all of them at once. The next cart calculation uses what is saved here. */
export async function adminUpdateStoreParameters(body: StoreParameters): Promise<StoreParameters> {
  const { data } = await api.put<StoreParameters>("/admin/settings/parameters", body);
  return data;
}

/** Saves one text. What the panel saves is what the next buyer accepts. */
export async function adminUpdateLegalDocument(
  key: LegalKey,
  body: { title: string; body: string },
): Promise<LegalDocument> {
  const { data } = await api.put<LegalDocument>(`/admin/settings/legal/${key}`, body);
  return data;
}

// ── Ana Sayfa Düzenleme ───────────────────────────────────────────────────────

/** The saved homepage document: only the sections an admin has saved. */
export async function adminGetHomepage(signal?: AbortSignal): Promise<HomepageSettingsResponse> {
  const { data } = await api.get<HomepageSettingsResponse>("/admin/home/settings", { signal });
  return data;
}

/** A product or category whose English or Arabic Claude wrote and nobody has approved yet. */
export interface TranslationDraftRow {
  kind: "product" | "category";
  id: string;
  name: string;
  languages: ("en" | "ar")[];
}

export async function adminTranslationDrafts(signal?: AbortSignal): Promise<TranslationDraftRow[]> {
  const { data } = await api.get<TranslationDraftRow[]>("/admin/translations/drafts", { signal });
  return data;
}

/** The homepage's translation memory (lib/homeTranslations): read publicly, written by an admin. */
export async function adminGetHomeTranslations(signal?: AbortSignal): Promise<HomeTranslations> {
  const { data } = await api.get<HomeTranslations>("/home/translations", { signal });
  return data;
}

export async function adminSaveHomeTranslations(body: Pick<HomeTranslations, "en" | "ar">): Promise<HomeTranslations> {
  const { data } = await api.put<HomeTranslations>("/admin/home/translations", body);
  return data;
}

/** Replaces the document; sections left out go back to the storefront default. */
export async function adminSaveHomepage(body: Partial<Homepage>): Promise<HomepageSettingsResponse> {
  const { data } = await api.put<HomepageSettingsResponse>("/admin/home/settings", body);
  return data;
}

/**
 * Toplu fiyat: the supplier's pricing workbook, matched to products. With
 * `dryRun` (the preview) nothing is written; without it every matched row's
 * four group prices are, all or nothing.
 */
export async function adminImportPrices(file: File, dryRun: boolean): Promise<PriceImportResult> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<PriceImportResult>("/admin/pricing/import-excel", form, {
    params: { dry_run: dryRun },
    headers: { "Content-Type": "multipart/form-data" },
    // A workbook of a few hundred blocks is matched against the whole catalog.
    timeout: 60_000,
  });
  return data;
}

/** A suggestion confirmed: this workbook name means this product on every later upload. */
export async function adminSaveImportAlias(excelName: string, productId: string): Promise<PriceImportAlias> {
  const { data } = await api.post<PriceImportAlias>("/admin/pricing/import-aliases", {
    excel_name: excelName,
    product_id: productId,
  });
  return data;
}

/** Several at once ("Güvenli önerileri eşleştir"): all saved, or none. */
export async function adminSaveImportAliases(
  aliases: { excelName: string; productId: string }[],
): Promise<PriceImportAlias[]> {
  const { data } = await api.post<PriceImportAlias[]>("/admin/pricing/import-aliases/batch", {
    aliases: aliases.map((a) => ({ excel_name: a.excelName, product_id: a.productId })),
  });
  return data;
}

export async function adminListImportAliases(signal?: AbortSignal): Promise<PriceImportAlias[]> {
  const { data } = await api.get<PriceImportAlias[]>("/admin/pricing/import-aliases", { signal });
  return data;
}

export async function adminDeleteImportAlias(id: number): Promise<void> {
  await api.delete(`/admin/pricing/import-aliases/${id}`);
}

// ── Müşteri yorumları ───────────────────────────────────────────────────────

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface AdminReview {
  id: number;
  product_id: string;
  product_name: string;
  product_slug: string;
  author_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  status: ReviewStatus;
  admin_reply: string | null;
  order_number: string | null;
  created_at: string;
  approved_at: string | null;
}

export async function adminListReviews(
  status: ReviewStatus | null,
  signal?: AbortSignal,
): Promise<{ items: AdminReview[]; total: number; pending_count: number }> {
  const { data } = await api.get("/admin/reviews", { params: status ? { status } : {}, signal });
  return data;
}

export async function adminUpdateReview(id: number, body: { status?: ReviewStatus; admin_reply?: string | null }): Promise<AdminReview> {
  const { data } = await api.patch<AdminReview>(`/admin/reviews/${id}`, body);
  return data;
}

// ── Rehberler (/rehber) ─────────────────────────────────────────────────────

export interface AdminGuide {
  id: number;
  slug: string;
  title: string;
  meta_title: string | null;
  meta_description: string | null;
  excerpt: string | null;
  body_html: string;
  faq: { q: string; a: string }[];
  target_category_slug: string | null;
  featured_product_skus: string | null;
  featured_product_ids: string[];
  is_published: boolean;
  published_at: string | null;
  updated_at: string;
  created_at: string;
}

export type GuideWrite = Omit<AdminGuide, "id" | "featured_product_ids" | "published_at" | "updated_at" | "created_at">;

export async function adminListGuides(signal?: AbortSignal): Promise<AdminGuide[]> {
  const { data } = await api.get<AdminGuide[]>("/admin/guides", { signal });
  return data;
}

export async function adminSaveGuide(id: number | null, body: GuideWrite): Promise<AdminGuide> {
  const { data } = id
    ? await api.put<AdminGuide>(`/admin/guides/${id}`, body)
    : await api.post<AdminGuide>("/admin/guides", body);
  return data;
}

export async function adminDeleteGuide(id: number): Promise<void> {
  await api.delete(`/admin/guides/${id}`);
}

// ── Aroma Kiosk (menu.sultannargile.com): şube × gramaj Var/Yok ────────────
// The backend proxies to the kiosk service on the server (admin-only); the
// kiosk's service token never reaches the browser.

export type KioskBranchSlug = "bahcelievler" | "esenyurt";
export type KioskStockGrid = Record<KioskBranchSlug, Record<string, boolean>>;

export interface KioskFlavor {
  id: number;
  brand_id: number;
  code: string;
  name_tr: string;
  notes_tr: string;
  visible: boolean;
  stock: KioskStockGrid;
  /** branch → size → ₺ (null = no price yet) */
  prices: KioskPriceGrid;
  /** Toptan / Kafe (VAT included, the same at both branches) — Tütün Fiyat Cetveli. */
  tiers?: Record<"WHOLESALE" | "CAFE", Record<string, number | null>>;
}

export interface KioskRule {
  brand_id: number;
  size: number;
  cost: string;
  vat_mode: "EXCL" | "INCL";
  vat_rate: number;
  wholesale_pct: string;
  cafe_pct: string;
  retail_pct: string;
  /** Hand-typed final prices (VAT included); null = the calculated one. */
  wholesale_price?: string | null;
  cafe_price?: string | null;
  retail_price?: string | null;
}

export type KioskPriceGrid = Record<KioskBranchSlug, Record<string, number | null>>;

export interface KioskCatalog {
  branches: { slug: KioskBranchSlug; name: string; code: string }[];
  sizes: number[];
  brands: { id: number; slug: string; name: string; active: boolean; logo?: string | null; logo_url?: string | null }[];
  flavors: KioskFlavor[];
  rules?: KioskRule[];
}

export async function adminKioskStatus(signal?: AbortSignal): Promise<{ configured: boolean; panel_url: string }> {
  const { data } = await api.get("/admin/aroma-kiosk/status", { signal });
  return data;
}

/** One size's price (₺) for one branch, or both when `branch` is null; null/0 clears it. */
export async function adminKioskSetPrice(
  flavorId: number, size: number, price: number | null, branch: KioskBranchSlug | null,
): Promise<{ prices: KioskPriceGrid }> {
  const { data } = await api.put<{ prices: KioskPriceGrid }>(`/admin/aroma-kiosk/prices/${flavorId}/${size}`, { price, branch });
  return data;
}

/** Brand pricing: every flavour of a brand gets these size prices; omitted sizes stay. */
export async function adminKioskBulkPrice(body: {
  brand_id: number;
  branch: KioskBranchSlug | null;
  prices: Record<string, number | null>;
}): Promise<{ updated: number }> {
  const { data } = await api.post<{ updated: number }>("/admin/aroma-kiosk/prices/bulk", body);
  return data;
}

/** "Değişiklikleri Kaydet": every drafted switch and price in one kiosk transaction (all or nothing). */
export async function adminKioskBatch(body: {
  stock: { flavor_id: number; branch: KioskBranchSlug; size: number; in_stock: boolean }[];
  prices: { flavor_id: number; branch: KioskBranchSlug; size: number; price: number | null }[];
  tiers: { flavor_id: number; tier: "WHOLESALE" | "CAFE"; size: number; price: number | null }[];
  rules: { brand_id: number; size: number; rule: Omit<KioskRule, "brand_id" | "size"> | null }[];
}): Promise<{
  stock: number;
  prices: number;
  flavors: Record<string, { stock: KioskStockGrid; prices: KioskPriceGrid; tiers?: KioskFlavor["tiers"] }>;
  rule_list?: KioskRule[];
}> {
  const { data } = await api.post("/admin/aroma-kiosk/batch", body);
  return data;
}

/** A brand's logo for the price catalogue, as an object URL (the caller revokes it). */
export async function adminKioskBrandLogo(name: string, signal?: AbortSignal): Promise<string> {
  const { data } = await api.get<Blob>(`/admin/aroma-kiosk/brand-logo/${encodeURIComponent(name)}`, { responseType: "blob", signal });
  return URL.createObjectURL(data);
}

/** A one-time (60 s) signed link that signs this admin straight into the
 *  kiosk's own panel (/yonetim) — no second password. */
export async function adminKioskSsoUrl(): Promise<{ url: string; expires_in: number }> {
  const { data } = await api.post<{ url: string; expires_in: number }>("/admin/aroma-kiosk/sso-url");
  return data;
}

export async function adminKioskCatalog(signal?: AbortSignal): Promise<KioskCatalog> {
  const { data } = await api.get<KioskCatalog>("/admin/aroma-kiosk/catalog", { signal });
  return data;
}

export async function adminKioskSetStock(flavorId: number, branch: KioskBranchSlug, size: number, inStock: boolean): Promise<void> {
  await api.put(`/admin/aroma-kiosk/stock/${flavorId}/${branch}/${size}`, { in_stock: inStock });
}

export async function adminKioskBulkStock(body: {
  branch: KioskBranchSlug;
  in_stock: boolean;
  size?: number | null;
  flavor_ids: number[];
}): Promise<{ updated: number }> {
  const { data } = await api.post("/admin/aroma-kiosk/stock/bulk", body);
  return data;
}

// ── Tedarik Listesi: supply lists in whole boxes, no price (src/lib/aromaSupply.ts) ──

/** Brands ordered together from one supplier. */
export interface KioskSupplyChannel {
  id: number;
  name: string;
  sort_order: number;
  brand_ids: number[];
  last_order: { id: number; doc_no: string; updated_at: number } | null;
}

export interface KioskSupplySummary {
  id: number;
  doc_no: string;
  /** null = the channel has been removed since. */
  channel_id: number | null;
  channel_name: string;
  updated_at: number;
  aromas: number;
  boxes_25g: number;
  boxes_50g: number;
  boxes_250g: number;
}

/** `base`: `updated_at` of the draft being edited (null = none); 409 `draft_changed` when it no longer is that one. */
export interface KioskSupplyList {
  note: string;
  items: SupplyItem[];
  base: number | null;
}

export async function adminSupply(
  signal?: AbortSignal,
): Promise<{ channels: KioskSupplyChannel[]; drafts: SupplyOrder[]; order_count: number }> {
  const { data } = await api.get("/admin/aroma-kiosk/supply", { signal });
  return data;
}

/** Every channel at once, in tab order; a channel in neither list means someone else added it: 409. */
export async function adminSupplySaveChannels(body: {
  channels: { id: number | null; name: string; brand_ids: number[] }[];
  remove: number[];
}): Promise<KioskSupplyChannel[]> {
  const { data } = await api.put<{ channels: KioskSupplyChannel[] }>("/admin/aroma-kiosk/supply/channels", body);
  return data.channels;
}

/** The channel's one draft; an empty list with no note deletes it (null). */
export async function adminSupplySaveDraft(channelId: number, list: KioskSupplyList): Promise<SupplyOrder | null> {
  const { data } = await api.put<{ draft: SupplyOrder | null }>(`/admin/aroma-kiosk/supply/drafts/${channelId}`, list);
  return data.draft;
}

/** Closes the list under its own number; the same list again on the same day returns the same document. */
export async function adminSupplyFinalize(channelId: number, list: KioskSupplyList): Promise<{ order: SupplyOrder; created: boolean }> {
  const { data } = await api.post("/admin/aroma-kiosk/supply/orders", { channel_id: channelId, ...list });
  return data;
}

export async function adminSupplyOrders(offset: number): Promise<{ orders: KioskSupplySummary[]; total: number }> {
  const { data } = await api.get("/admin/aroma-kiosk/supply/orders", { params: { offset, limit: 20 } });
  return data;
}

export async function adminSupplyOrder(id: number): Promise<SupplyOrder> {
  const { data } = await api.get<SupplyOrder>(`/admin/aroma-kiosk/supply/orders/${id}`);
  return data;
}
