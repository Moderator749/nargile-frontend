/*
 * Which price groups a B2B account's catalogue ("Fiyat Kataloğu İndir") may
 * hold, and what each is called on screen and in the PDF. Pure, so `npm test`
 * reads it.
 *
 * An account may put its own group and every dearer one in a catalogue —
 * never a cheaper group's price. Its own group is never named: it is "Alış
 * Fiyatınız" in the dialog, the preview and the file, so a catalogue sent on
 * to a customer does not say which list the sender buys from. The server
 * enforces the same rule (PRICE_LIST_GROUPS in app/api/v1/products.py).
 */

export type CatalogGroup = "DEALER" | "WHOLESALE" | "CAFE" | "RETAIL";
export type B2BSegment = "DEALER" | "WHOLESALE" | "CAFE";

/** Cheapest first: Bayi buys below Toptan, Toptan below Kafe, Kafe below retail. */
export const GROUP_ORDER: readonly CatalogGroup[] = ["DEALER", "WHOLESALE", "CAFE", "RETAIL"];

export const isB2BSegment = (code: string | null | undefined): code is B2BSegment =>
  code === "DEALER" || code === "WHOLESALE" || code === "CAFE";

/** The groups the dialog offers an account, its own first (the one ticked at the start). */
export function catalogGroupsFor(own: B2BSegment): CatalogGroup[] {
  return GROUP_ORDER.slice(GROUP_ORDER.indexOf(own));
}

/**
 * The name a group goes by for this viewer: their own group's is "Alış
 * Fiyatınız" (`ownLabel`), any other its own name. An admin's catalogue (no
 * `own`) names every group.
 */
export function catalogGroupName<N extends string>(
  group: CatalogGroup,
  own: B2BSegment | null | undefined,
  names: Record<CatalogGroup, N>,
  ownLabel: string,
): string {
  return own && group === own ? ownLabel : names[group];
}
