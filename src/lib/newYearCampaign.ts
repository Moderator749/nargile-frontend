/**
 * "Yılbaşı 2027": 200 SultanPuan for every account opened from 1 January 00:00
 * to 3 January 2027 23:59:59, İstanbul time. The server gives the points and
 * holds the same two moments (app/services/point_campaigns.py); these only
 * decide when the shop talks about it.
 */
export const NEW_YEAR_2027 = {
  code: "NY2027_WELCOME_200",
  startsAt: Date.parse("2027-01-01T00:00:00+03:00"),
  /** Not included: at this moment it is over. */
  endsAt: Date.parse("2027-01-04T00:00:00+03:00"),
} as const;

export const newYearCampaignOpen = (now: number): boolean => now >= NEW_YEAR_2027.startsAt && now < NEW_YEAR_2027.endsAt;

/** The next moment the answer above changes; null once it is over for good. */
export function nextCampaignChange(now: number): number | null {
  if (now < NEW_YEAR_2027.startsAt) return NEW_YEAR_2027.startsAt;
  return now < NEW_YEAR_2027.endsAt ? NEW_YEAR_2027.endsAt : null;
}

/** How a cart stands to a wallet's campaign points (`campaign_points` of the server's quote). */
export function campaignPointsState(c: { missing: string; phone_used: boolean }): "phone-used" | "locked" | "open" {
  if (c.phone_used) return "phone-used";
  return Number(c.missing) > 0 ? "locked" : "open";
}

/** The points a cart asks for, held to what the server says it may spend (its whole balance until it has said). */
export function spendablePoints(asked: number, usable: number | null | undefined): number {
  return usable == null ? asked : Math.min(asked, usable);
}
