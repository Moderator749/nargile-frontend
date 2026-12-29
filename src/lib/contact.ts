/**
 * How the shop is reached, as it publishes it.
 *
 * One place for the three the storefront prints, so a changed number is one
 * edit rather than a search. These are the shop's own published contacts, not
 * anything a customer typed — which is why the WhatsApp link is built here
 * instead of through `lib/whatsapp`: that helper refuses a landline on purpose,
 * because a number a *customer* writes into a form has to be a mobile to be
 * worth opening a chat with. A business running WhatsApp Business on its
 * switchboard is a different case.
 *
 * The number and the address themselves are the shop's official ones (lib/company).
 */

import { COMPANY } from "@/lib/company";

export const PHONE = COMPANY.phone;
export const EMAIL = COMPANY.email;

/** `tel:` wants no spaces; Turkey's code for a number written the Turkish way. */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return `tel:+${digits}`;
  return `tel:+90${digits.replace(/^0/, "")}`;
}

/** The switchboard on wa.me. Swap in a mobile if WhatsApp lives elsewhere. */
export const WHATSAPP_HREF = `https://wa.me/90${PHONE.replace(/\D/g, "").replace(/^0/, "")}`;
