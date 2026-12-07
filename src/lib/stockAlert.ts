// "Gelince Haber Ver" (components/product/StockAlertForm): what the visitor
// typed in the one contact field, read the way the server reads it
// (app.services.stock_alerts.parse_contact), so a typo is caught before the
// request. Plain TypeScript, no imports: `npm test` loads it as is.

export type StockAlertContact = { kind: "email"; value: string } | { kind: "sms"; value: string };

const EMAIL = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;

/** A Turkish mobile as the gateways want it (905XXXXXXXXX), or null — the backend's normalize_tr_mobile. */
export function normalizeTrMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return digits.length === 10 && digits.startsWith("5") ? `90${digits}` : null;
}

/** An e-mail (lower-cased) or a Turkish mobile (normalised); null when it is neither. */
export function parseStockAlertContact(raw: string): StockAlertContact | null {
  const value = raw.trim();
  if (!value) return null;
  if (value.includes("@")) {
    return value.length <= 254 && EMAIL.test(value) ? { kind: "email", value: value.toLowerCase() } : null;
  }
  const phone = normalizeTrMobile(value);
  return phone ? { kind: "sms", value: phone } : null;
}

export interface StockAlertPayload {
  variant_id: string;
  contact: string;
  consent: true;
  locale: "tr" | "en" | "ar";
}

/** POST /stock-alerts's body; the contact as typed (the server normalises it again). */
export function stockAlertPayload(variantId: string, contact: string, locale: string): StockAlertPayload {
  return {
    variant_id: variantId,
    contact: contact.trim(),
    consent: true,
    locale: locale === "en" || locale === "ar" ? locale : "tr",
  };
}

export type StockAlertOutcome = "done" | "already" | "in_stock" | "invalid" | "error";

/** What the form says after the request: by the answer's status (and `created`). */
export function stockAlertOutcome(status: number, created?: boolean): StockAlertOutcome {
  if (status === 200) return created === false ? "already" : "done";
  if (status === 422) return "invalid";
  return "error";
}

/**
 * What the contact field starts with for a signed-in visitor: their mobile
 * (an SMS is the notice most likely seen), else their e-mail; "" for anyone
 * else. Shown in the field, so it can be changed before sending.
 */
export function prefillStockAlertContact(user: { email?: string | null; phone?: string | null } | null | undefined): string {
  if (!user) return "";
  const mobile = user.phone ? normalizeTrMobile(user.phone) : null;
  if (mobile) return `0${mobile.slice(2)}`;
  const email = user.email?.trim() ?? "";
  return EMAIL.test(email) ? email : "";
}
