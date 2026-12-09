/** Segments a Kafe / Toptan / Bayi application can be approved as. */
const GRANTABLE = ["CAFE", "WHOLESALE", "DEALER"] as const;
export type GrantSegment = (typeof GRANTABLE)[number];

/** Anchor on the customer page where the application is decided. */
export const APPLICATION_ANCHOR = "basvuru";

/** A `?grant=` value from the applications queue, if it names a grantable segment. */
export function parseGrant(value: string | string[] | undefined | null): GrantSegment | null {
  const v = Array.isArray(value) ? value[0] : value;
  return (GRANTABLE as readonly string[]).includes(v ?? "") ? (v as GrantSegment) : null;
}

/** "İncele" in the queue: the customer's page, carrying the segment chosen there. */
export function reviewHref(userId: string, grant: string): string {
  return `/admin/customers/${userId}?grant=${encodeURIComponent(grant)}#${APPLICATION_ANCHOR}`;
}
