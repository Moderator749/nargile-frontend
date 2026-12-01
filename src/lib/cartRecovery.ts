/*
 * "WhatsApp ile Kurtar" on a failed card payment: the shop offers the virtual
 * POS commission back as a transfer discount. The server makes the order a
 * transfer at 5% off (POST /admin/orders/{id}/recover-to-transfer); these are
 * the figures the button shows before that, and the message sent after it.
 */

/** The transfer discount offered, in percent — the server's rate, until an order says its own. */
export const RECOVERY_DISCOUNT_PERCENT = 5;

/**
 * The total before and after the discount, worked in kuruş so it rounds once,
 * half up, to the kuruş — as the server does: 1.551,52 TL → 1.473,94 TL.
 */
export function recoveryAmounts(
  total: number,
  percent: number = RECOVERY_DISCOUNT_PERCENT,
): { before: number; after: number; discount: number } {
  const kurus = Math.round(total * 100);
  const off = Math.round((kurus * percent) / 100);
  return { before: kurus / 100, after: (kurus - off) / 100, discount: off / 100 };
}

/** The hour (İstanbul) from which a parcel no longer leaves the same day: weekdays, then Saturday. */
export const SHIPPING_CUTOFF_HOUR = 16;
export const SATURDAY_CUTOFF_HOUR = 12;

const ISTANBUL_DAY_HOUR = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Istanbul",
  weekday: "short",
  hour: "numeric",
  hourCycle: "h23",
});

/**
 * The shop's dispatch day on İstanbul's clock — shared by this message, the
 * product page and the cart (DispatchNote): today's cutoff hour while it is
 * still ahead (16 Monday–Friday, 12 on Saturday), so an order placed now
 * ships today; null later, and all Sunday — it goes with the next dispatch.
 */
export function dispatchCutoff(now: Date = new Date()): number | null {
  const parts = ISTANBUL_DAY_HOUR.formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  if (weekday === "Sun") return null;
  const cutoff = weekday === "Sat" ? SATURDAY_CUTOFF_HOUR : SHIPPING_CUTOFF_HOUR;
  return hour < cutoff ? cutoff : null;
}

/**
 * Whether an order paid now still ships today, on İstanbul's clock: Monday–
 * Friday before 16:00, Saturday before 12:00. Later, and all Sunday, the
 * message says "ilk sevkiyatta" instead.
 */
export function shipsToday(now: Date = new Date()): boolean {
  return dispatchCutoff(now) !== null;
}

/**
 * The chat link with the message written in. `api.whatsapp.com/send`, not
 * `wa.me`: wa.me's redirect re-encodes the text, and some WhatsApp clients
 * (desktop and web) then show a 4-byte emoji (👋, 📦) as the replacement character (U+FFFD).
 */
export function whatsappSendHref(number: string, message: string): string {
  return `https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(message)}`;
}

/** A percent as Turkish writes it: 5 → "5", 2.5 → "2,5". */
function percentText(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", ",");
}

export interface RecoveryOffer {
  /** The customer's full name; the message greets them by the first. */
  name: string | null | undefined;
  /** The totals, already formatted ("1.551,52 TL"). */
  before: string;
  after: string;
  discountPercent: number;
  /** A guest checkout ("Üye olmadan devam et"), not a registered account. */
  guest: boolean;
  /** The Sultan Puan rate of the buyer's price list (a guest's as a member); null: none to offer. */
  loyaltyPercent: number | null;
  /** Whether this order earns it (its total inside the band): only then is it promised to a member. */
  earnsPoints: boolean;
  /** The moment the message is written, for the shipping sentence. */
  now?: Date;
}

/**
 * The message (the owner's copy of 2026-12-01, plain text: no WhatsApp bold).
 * Its third paragraph is the buyer's own: a guest is told what an account
 * brings, and never a member — who is promised the Sultan Puan this order
 * earns, when it earns any. Neither line is written when the shop's rules
 * would not give the points (B2B, Sultan Puan off; for a member, a total
 * outside the band): the message then goes from the discount to the IBAN.
 * No name: "Merhaba,".
 */
export function recoveryMessage(offer: RecoveryOffer): string {
  const first = offer.name?.trim().split(/\s+/)[0];
  const membership = !offer.loyaltyPercent
    ? null
    : offer.guest
      ? "Üyelik oluşturduğunuzda SultanPuan ve sepette indirim avantajlarından da yararlanabilirsiniz."
      : offer.earnsPoints
        ? `Bu siparişinizle %${percentText(offer.loyaltyPercent)} SultanPuan da hesabınıza tanımlanıyor.`
        : null;
  const shipping = shipsToday(offer.now)
    ? "Uygunsa IBAN bilgilerimizi ileteyim, siparişinizi bugün kargoya verelim."
    : "Uygunsa IBAN bilgilerimizi ileteyim, siparişinizi ilk sevkiyatta kargoya verelim.";
  return [
    `Merhaba${first ? ` ${first}` : ""}, Nargile Malzemesi'nden ulaşıyorum. 👋`,
    "Siparişinizde banka onayından kaynaklı ufak bir takılma olmuş, ürünlerinizi sizin için ayırdık.",
    `İşlemi havale ile tamamlamak isterseniz %${percentText(offer.discountPercent)} havale indirimiyle tutarınız ${offer.before} yerine ${offer.after}'ye düşüyor.`,
    membership,
    `${shipping} 📦`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
