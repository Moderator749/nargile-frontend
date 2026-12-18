import type { User } from "@/types";

/*
 * Cari Ödeme belongs to the Toptan (WHOLESALE) and Bayi (DEALER) price lists
 * alone; the server (app/services/cari_payments.py) has the last word and
 * answers 403 to anyone else. Self-contained, so `npm test` reads it on its own.
 */

export const CARI_SEGMENTS = ["WHOLESALE", "DEALER"] as const;
export type CariSegment = (typeof CARI_SEGMENTS)[number];

/** 100,00 TL to 500.000,00 TL, in kuruş so no float is ever compared. */
export const CARI_MIN_KURUS = 10_000;
export const CARI_MAX_KURUS = 50_000_000;

/** Whether the account sees "Cari Ödeme": a signed-in Toptan or Bayi account, not a guest checkout. */
export function canUseCari(user: Pick<User, "segment_code" | "is_guest"> | null | undefined): boolean {
  if (!user || user.is_guest) return false;
  return (CARI_SEGMENTS as readonly string[]).includes(user.segment_code ?? "");
}

export type CariAmountProblem = "invalid" | "min" | "max";

/**
 * Checks an amount already normalised to "1250.50" (lib/format
 * `parseDecimalInput`; null when it could not be read). Null when it may be
 * sent; otherwise which bound it breaks.
 */
export function cariAmountProblem(decimal: string | null): CariAmountProblem | null {
  if (decimal === null || !/^\d+(\.\d{1,2})?$/.test(decimal)) return "invalid";
  const [whole, frac = ""] = decimal.split(".");
  const kurus = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isFinite(kurus) || kurus <= 0) return "invalid";
  if (kurus < CARI_MIN_KURUS) return "min";
  if (kurus > CARI_MAX_KURUS) return "max";
  return null;
}

/** The status of a payment as the badge shows it. */
export type CariStatus = "pending" | "paid" | "failed";

/** What the return page's query says PayTR did (only where the browser went; the row decides). */
export function returnOutcome(params: { get(name: string): string | null }): { outcome: "ok" | "failed"; ref: string } | null {
  const outcome = params.get("payment");
  const ref = params.get("ref")?.trim() ?? "";
  if ((outcome !== "ok" && outcome !== "failed") || !/^CARI-[A-Z0-9-]{6,40}$/.test(ref)) return null;
  return { outcome, ref };
}
