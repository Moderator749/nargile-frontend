/**
 * A page's <title> as a search result shows it: about 60 characters. Pure, so
 * `npm test` reads it as is (titleFit.test.mjs); lib/seo pageMetadata applies
 * it to every page.
 *
 * - The shop's name follows the page's words when both fit ("… | Nargile
 *   Malzemesi"), and a short title (under 30 characters, as most Arabic
 *   product titles were) always gets it — a written (absolute) one too.
 * - A title past the limit loses, in this order, what says least: a bracketed
 *   aside ("(Marpuç Dahil)") but never the closing product code, then a
 *   listing's "Modelleri ve Fiyatları" / "Models & Prices" for its shorter
 *   form, then words from the end (never the code), ending on a word, not on
 *   a comma or "ve". Until 2026-12-21 such a title kept the shop's name too
 *   (81–87 characters, 6 Turkish pages; 61 English titles past 60).
 */

export const TITLE_LIMIT = 60;
/** Below this, a title says too little on its own: the shop's name goes after it. */
export const TITLE_SHORT = 30;

/** A closing product code in brackets ("(MLZ-162-1)", "(RTK 60-03)"): what tells twins apart. */
const CODE_TAIL = /\s\(([A-Z0-9ÇĞİÖŞÜ][A-Z0-9ÇĞİÖŞÜ .\-/]{1,24})\)$/u;

/** A listing's closing words and their shorter form, per language. */
const LISTING_TAILS: readonly [long: string, short: string][] = [
  [" Modelleri ve Fiyatları", " Fiyatları"],
  [" — Models & Prices", " — Prices"],
  [" — الموديلات والأسعار", " — الأسعار"],
];

/** Words a title must not end on. */
const DANGLING = /(?:\s+(?:ve|ile|veya|için|and|with|for|of|the|&|و|مع|من|في))+$|[\s,;:–—\-|/&+]+$/iu;

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

/** `title` within `max` characters, by the module's order; as it is when it fits. */
export function shortenTitle(title: string, max = TITLE_LIMIT): string {
  let t = clean(title);
  if (t.length <= max) return t;
  const code = CODE_TAIL.exec(t);
  const tail = code ? code[0] : "";
  let head = code ? t.slice(0, -tail.length) : t;

  // 1. Bracketed asides in the words (the code at the end stays).
  const unbracketed = clean(head.replace(/\s*\([^()]*\)/g, ""));
  if (unbracketed.length >= 10) head = unbracketed;
  if ((head + tail).length <= max) return head + tail;

  // 2. A listing's long closing words, in their short form.
  for (const [long, short] of LISTING_TAILS) {
    if (head.endsWith(long)) {
      head = head.slice(0, -long.length) + short;
      break;
    }
  }
  if ((head + tail).length <= max) return head + tail;

  // 3. A variant's name ("<model> - <colour>"): the colour is what tells it
  //    from its siblings, so the model's words go, from its end, first.
  const room = max - tail.length;
  const dash = head.lastIndexOf(" - ");
  if (dash > 0) {
    const variant = head.slice(dash);
    const words = head.slice(0, dash).split(" ");
    while (words.length > 2 && (words.join(" ") + variant).length > room) words.pop();
    const model = words.join(" ").replace(DANGLING, "");
    if ((model + variant).length <= room) return model + variant + tail;
  }

  // 4. Otherwise at the last clause that fits (", ", " with ", " – ", ": "…),
  //    else at a word, never into the code.
  const clauses = [...head.matchAll(/(?:,|;|:|\s[–—|]|\s(?:with|for|ile|için|مع))\s/giu)]
    .map((m) => m.index ?? 0)
    .filter((i) => i > 0 && i <= room && i >= room * 0.55);
  let cut: string;
  if (clauses.length > 0) cut = head.slice(0, clauses[clauses.length - 1]);
  else {
    cut = head.slice(0, room + 1);
    const space = cut.lastIndexOf(" ");
    cut = space > room * 0.5 ? cut.slice(0, space) : cut.slice(0, room);
  }
  for (let prev = ""; prev !== cut; ) {
    prev = cut;
    cut = cut.replace(DANGLING, "");
  }
  t = cut + tail;
  return t.length <= max ? t : t.slice(0, max);
}

/**
 * The whole <title> for a page: `{ title, absolute }`, `absolute` false when
 * the layout's "%s | <shop>" template is to add the shop's name.
 * `written`: the admin's own title (or a page's absolute one) — the shop's
 * name is added only when it is short.
 */
export function fitPageTitle(title: string, siteName: string, { written = false, max = TITLE_LIMIT } = {}): { title: string; absolute: boolean } {
  const own = clean(title);
  const withSite = `${own} | ${siteName}`;
  if (own.toLocaleLowerCase("tr").includes(siteName.toLocaleLowerCase("tr"))) return { title: shortenTitle(own, max), absolute: true };
  if (withSite.length <= max && (!written || own.length < TITLE_SHORT)) return { title: own, absolute: false };
  return { title: shortenTitle(own, max), absolute: true };
}
