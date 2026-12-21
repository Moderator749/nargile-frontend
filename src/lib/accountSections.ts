/**
 * "Hesabım" as a hub: which sections an account has, which one `?tab=` opens,
 * and the figures the quick-action tiles show. Pure and self-contained, so
 * `npm test` reads it as it is (only types come from elsewhere).
 */

import type { OrderStatus } from "@/types";

/** The sections behind the hub, in the menu's order. Orders and notifications are pages of their own. */
export const ACCOUNT_SECTIONS = ["profile", "addresses", "wallet", "password", "communication", "business"] as const;
export type AccountSection = (typeof ACCOUNT_SECTIONS)[number];

/** What decides which sections an account has. */
export interface SectionAccess {
  /** Sultan Puan & Kumbara (lib/loyaltyAccess `showsWallet`). */
  wallet: boolean;
  /** The business application: a Perakende account only. */
  business: boolean;
}

/** The account's sections, in order. */
export function availableSections(access: SectionAccess): AccountSection[] {
  return ACCOUNT_SECTIONS.filter((s) => (s === "wallet" ? access.wallet : s === "business" ? access.business : true));
}

/**
 * The section `?tab=` asks for, or null for the hub itself: an unknown name,
 * or one this account does not have (a Kafe account's "wallet"), opens the hub.
 * `?tab=Addresses` and `?tab= addresses ` are read as "addresses".
 */
export function parseAccountTab(raw: string | null | undefined, available: readonly AccountSection[]): AccountSection | null {
  const tab = (raw ?? "").trim().toLowerCase();
  return (available as readonly string[]).includes(tab) ? (tab as AccountSection) : null;
}

/** The hub's address for a section ("/account?tab=addresses"); the hub itself for null. */
export function sectionHref(section: AccountSection | null): string {
  return section ? `/account?tab=${section}` : "/account";
}

/** An order still on its way: not yet in the customer's hands, cancelled, returned or failed. */
const ACTIVE: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  "PENDING_APPROVAL",
  "AWAITING_TRANSFER",
  "AWAITING_PAYMENT",
  "APPROVED",
  "SHIPPED",
]);

export function isActiveOrder(status: OrderStatus): boolean {
  return ACTIVE.has(status);
}

/** "Siparişlerim" tile: how many are on their way, out of how many. */
export function orderCounts(orders: readonly { status: OrderStatus }[]): { active: number; total: number } {
  return { active: orders.filter((o) => isActiveOrder(o.status)).length, total: orders.length };
}

/** The first letters of the first and last names ("Ayşe Nur Kaya" → "AK"), else of the e-mail. */
export function initialsOf(fullName: string | null | undefined, email: string): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const letters = words.length >= 2 ? [words[0], words[words.length - 1]] : words.length === 1 ? [words[0]] : [email];
  return letters
    .map((w) => [...w][0] ?? "")
    .join("")
    .toLocaleUpperCase("tr-TR");
}
