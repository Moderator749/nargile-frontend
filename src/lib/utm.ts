/**
 * The campaign tags a visitor arrived with (utm_source / utm_medium /
 * utm_campaign), kept for the browser session, so a form sent a few pages
 * later still says where the visitor came from — sultannargile.com's links
 * carry `utm_source=sultannargile.com&utm_medium=referral&utm_campaign=brand_site`.
 * Session storage may be missing or refused: then only the current address counts.
 */

export interface Utm {
  source?: string;
  medium?: string;
  campaign?: string;
}

const KEY = "nm_utm";
const MAX = 100;

/** The tags in a query string; null when it has none. */
export function parseUtm(search: string): Utm | null {
  const params = new URLSearchParams(search);
  const pick = (name: string) => params.get(name)?.trim().slice(0, MAX) || undefined;
  const utm: Utm = { source: pick("utm_source"), medium: pick("utm_medium"), campaign: pick("utm_campaign") };
  return utm.source || utm.medium || utm.campaign ? utm : null;
}

/** The tags of this address, kept for the session; null when it has none. */
export function rememberUtm(search: string): Utm | null {
  const utm = parseUtm(search);
  if (utm) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(utm));
    } catch {
      // No storage: the tags count for this page only.
    }
  }
  return utm;
}

/** The tags kept earlier in the session; none = {}. */
export function readUtm(): Utm {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Utm) : {};
  } catch {
    return {};
  }
}
