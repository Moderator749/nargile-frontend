/**
 * A product page's <title> and meta description on its Turkish page when the
 * admin left "SEO Başlığı" / "SEO Açıklaması" blank — 915 of 917 products —
 * or the description is boilerplate copied onto many (the API's
 * `meta_description_shared`).
 *
 * Written for the search result: the product as people search it (its name,
 * what kind of thing it is when the name does not say, its brand), the shop's
 * promise (original goods; free shipping where checkout gives it), within what
 * Google shows (about 60 and 158 characters). A shouted name ("FALCON MILANO
 * 250 GR") is set in title case; a model code stays only when it is a clean
 * one ("LL105", "RTK 60-03"), never a jumble that repeats the name
 * ("NA53-1 KLASIK").
 *
 * Pure: the page passes what it knows (the lead as plain text, the shelf, the
 * shipping it can promise), so this is testable on its own.
 */

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;

/**
 * A part or accessory by what its name calls it. The brands' own shelves
 * (Legend, Oduman, Mr.Wood, Sultan, Quasar, Steamulation…) sit under
 * "nargile-takimlari" with their bottles, közlüks, lüles, hoses and bags, and
 * those are not sets: "Legend Hookah LH012 Nargile Şişesi Nargile Takımı" was
 * the title of 146 of them until 2026-11-30. "(Marpuç Dahil)" names a set by
 * what comes with it, so a name that says "dahil" is still a set.
 */
const PART = /[şs]i[şs]e|k[öo]zl[üu][kğ]|l[üu]le|marpu[çc]|hortum|sipsi|r[üu]zgarl[ıi]k|[çc]anta|ma[şs]a|tepsi|conta|adapt[öo]r|aparat|yedek|ba[şs]l[ıi][ğg]|ser seti|kapa[ğk]|dif[üu]z[öo]r|ayak|\bbase\b|\bhmd\b|tahliye|bilye/i;
const SAYS_SET = /tak[ıi]m/i;

/** What a product is, by the shelf it sits under (the root category), when its name does not already say it. */
const TYPES: Record<string, { label: string; said: { test(name: string): boolean } }> = {
  // A set's own name rarely says "takımı"; a part's always says what it is.
  "nargile-takimlari": { label: "Nargile Takımı", said: { test: (name) => SAYS_SET.test(name) || (PART.test(name) && !/dahil/i.test(name)) } },
  luleler: { label: "Nargile Lülesi", said: /l[üu]le|bowl|hazne/i },
  marpuclar: { label: "Nargile Marpucu", said: /marpu[çc]|hortum/i },
  siseler: { label: "Nargile Şişesi", said: /[şs]i[şs]e/i },
  komurler: { label: "Nargile Kömürü", said: /k[öo]m[üu]r/i },
  kozlukler: { label: "Közlük (HMD)", said: /k[öo]zl[üu]k|hmd/i },
  "bitkisel-urunler": { label: "Bitkisel Nargile Aroması", said: /aroma|bitkisel|mela[sş]/i },
};

export function productType(rootSlug: string | null | undefined, name: string): string | null {
  const type = rootSlug ? TYPES[rootSlug] : undefined;
  return type && !type.said.test(name) ? type.label : null;
}

const UNITS: Record<string, string> = { GR: "gr", KG: "kg", ML: "ml", MM: "mm", CM: "cm", ADET: "adet" };
/** Abbreviations that stay in capitals in a shouted name. */
const KEEP_CAPS = /^(?:XL|XXL|LED|HMD|NFX|MRA|DMK|USB|DIY)$/;

/** A name in capitals ("COSMIC TURKISH MASTIC 200 GR") in title case; any other name as written. */
export function tidyName(name: string): string {
  const plain = name.replace(/\s+/g, " ").trim();
  const letters = plain.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4 || letters !== letters.toLocaleUpperCase("tr")) return plain;
  return plain
    .split(" ")
    .map((word) => {
      if (UNITS[word]) return UNITS[word];
      if (/\d/.test(word) || KEEP_CAPS.test(word) || !/[AEIİOÖUÜ]/.test(word)) return word;
      // Turkish letters make it a Turkish word (I → ı); otherwise a brand or borrowed word, where I is i.
      const lower = /[ÇŞĞÜÖİ]/.test(word) ? word.toLocaleLowerCase("tr") : word.toLowerCase();
      return lower.charAt(0).toLocaleUpperCase("tr") + lower.slice(1);
    })
    .join(" ");
}

/**
 * A brand as a name: all lower case ("alpha hookah") or all capitals
 * ("PANADA HOOKAH", "ADYA COCO'S") in title case; mixed ("Mr.Wood") as written.
 */
export function tidyBrand(brand: string | null | undefined): string | null {
  const b = brand?.replace(/\s+/g, " ").trim();
  if (!b) return null;
  if (b !== b.toLocaleLowerCase("tr") && b !== b.toLocaleUpperCase("tr")) return b;
  // Brands are foreign names: "I" is "i", never the Turkish dotless "ı". The
  // dotted "İ" is "i" too: plain toLowerCase() turns it into "i" plus a
  // combining dot (U+0307), "SULTAN NARGİLE" → "Sultan Nargi̇le".
  return b
    .replace(/İ/g, "i")
    .toLowerCase()
    .normalize("NFC")
    .replace(/(^|[\s-])(\p{Ll})/gu, (_, lead: string, letter: string) => lead + letter.toLocaleUpperCase("tr"));
}

/**
 * Brands whose <title> (browser tab, search result) is in Title Case although
 * the page shows the name as stored, in capitals (brand rule of 2026-11-23):
 * "METSAN NARGILE Ürünleri…" read as shouting in the results. Approved for
 * Metsan on 2026-12-07; the <h1> and every visible name stay as they are.
 */
export const TITLE_CASE_BRAND_SLUGS: ReadonlySet<string> = new Set(["metsan-nargile"]);

/** The brand's name as its page's <title> says it. */
export const brandTitleName = (brand: { slug: string; name: string }): string =>
  TITLE_CASE_BRAND_SLUGS.has(brand.slug) ? (tidyBrand(brand.name) ?? brand.name) : brand.name;

/** For comparing: lower case with the dotted and dotless i as one, letters and digits only ("SAMSARIS" = "Samsaris"). */
const squash = (text: string) =>
  text.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]/gu, "");
/** A model code a buyer could search by: a short prefix and a number ("LL105", "RTK 60-03", "LH031-V1"). */
const CLEAN_CODE = /^[A-ZÇĞİÖŞÜ]{1,5}[ -]?\d{1,4}(?:[-. ]?[A-Z0-9]{1,4})?$/i;

export function cleanCode(code: string | null | undefined, name: string): string | null {
  const c = code?.trim();
  if (!c || !CLEAN_CODE.test(c) || squash(name).includes(squash(c))) return null;
  // A code as printed on the product, in capitals: "mlz 240" → "MLZ 240".
  return c.toUpperCase();
}

/**
 * "<Ad> <tür> (<kod>) — <Marka>", the parts dropped in that order of least
 * use — the code, then the brand, then the type — until it fits.
 *
 * `keepCode`: another product in its category has the same name (a colour or
 * model variant), so the code is what tells their titles apart — it is kept,
 * the brand and then the type dropped first, and kept even past the limit.
 */
export function productTitle({
  name,
  code,
  brand,
  type,
  keepCode = false,
}: {
  name: string;
  code: string | null;
  brand: string | null;
  type: string | null;
  keepCode?: boolean;
}): string {
  const n = tidyName(name);
  const b = tidyBrand(brand);
  const brandPart = b && !squash(n).includes(squash(b)) ? ` — ${b}` : "";
  const typePart = type ? ` ${type}` : "";
  const codePart = code ? ` (${code})` : "";
  if (keepCode && code) {
    const coded = [n + typePart + codePart + brandPart, n + typePart + codePart, n + codePart];
    return coded.find((t) => t.length <= TITLE_MAX) ?? n + codePart;
  }
  const tries = [
    n + typePart + codePart + brandPart,
    n + typePart + brandPart,
    n + typePart + codePart,
    n + typePart,
    n + brandPart,
  ];
  return tries.find((t) => t.length <= TITLE_MAX) ?? n;
}

/**
 * Whether another product of the list has this one's name, as a reader sees
 * it (case, spacing and Turkish letters aside): colour and model variants
 * named alike, whose titles must then carry their codes to differ.
 */
export function sharesName(product: { id: string; name: string }, others: readonly { id: string; name: string }[]): boolean {
  const own = squash(product.name);
  return others.some((o) => o.id !== product.id && squash(o.name) === own);
}

/**
 * A written title with the product's code in it, unless it already says it:
 * before the shop's name where the title ends with it ("… (COS 01 BK) | Shop").
 */
export function withCode(title: string, code: string | null, siteName = ""): string {
  if (!code || squash(title).includes(squash(code))) return title;
  const tail = siteName ? ` | ${siteName}` : "";
  return tail && title.endsWith(tail) ? `${title.slice(0, -tail.length)} (${code})${tail}` : `${title} (${code})`;
}

/** The trade's words in product names: lower case in a sentence, whatever the name does. */
const GENERIC = new Set(
  "nargile nargilesi takim takimi takimlari seti set marpuc marpucu lule lulesi luleler sise sisesi komur komuru kozluk kozlugu ahsap cam cami celik dokum pirinc kutu adet gr kg ml model modeli replika orijinal".split(" "),
);

/** Not whitespace, and not in the shop's copy: a block's end until the text is split on it. */
const BREAK = "¶";
const shouted = (word: string) => {
  const letters = word.replace(/[^\p{L}]/gu, "");
  return letters.length >= 2 && letters === letters.toLocaleUpperCase("tr") && letters !== letters.toLocaleLowerCase("tr");
};

/**
 * Runs of three or more words in capitals ("NARGİLE TAKIMINIZIN EN ASİL
 * PARÇASI") in lower case, the Turkish way (I → ı); the product's own name
 * and brand words keep their name's casing ("Naimi Woodking"), codes and
 * abbreviations their capitals. A sentence then starts with a capital.
 */
function calm(text: string, keep: Map<string, string>): string {
  const words = text.split(" ");
  const out = [...words];
  let run: number[] = [];
  const flush = () => {
    if (run.length >= 3) {
      for (const i of run) {
        const w = words[i];
        if (/\d/.test(w) || KEEP_CAPS.test(w.replace(/[^\p{L}]/gu, ""))) continue;
        // The letters only: the punctuation stuck to the word stays.
        out[i] = w.replace(/[\p{L}\p{N}'’.-]*[\p{L}\p{N}]/u, (core) => keep.get(squash(core)) ?? core.toLocaleLowerCase("tr"));
      }
    }
    run = [];
  };
  words.forEach((w, i) => {
    if (shouted(w)) run.push(i);
    else if (!/^[\d\p{P}\p{S}]*$/u.test(w)) flush();
  });
  flush();
  return out.join(" ").replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, lead: string, letter: string) => lead + letter.toLocaleUpperCase("tr"));
}

/** A heading, paragraph or list item's end marked in the editor's HTML, so it survives as a sentence break once the tags are gone. */
export function blockBreaks(html: string | null | undefined): string {
  return (html ?? "").replace(/<\/(?:h[1-6]|li|p)>|<br\s*\/?>/gi, (tag) => `${BREAK}${tag}`);
}

/**
 * The description as one plain line to quote from (`text`: the plain text of
 * `blockBreaks(html)`): a heading or list item ends a sentence rather than
 * running into the next paragraph; quotes and "Ürün kodu: …" are dropped;
 * shouting is calmed.
 */
export function leadText(text: string, name: string, brand: string | null): string {
  const keep = new Map<string, string>();
  for (const w of `${tidyName(name)} ${tidyBrand(brand) ?? ""}`.split(/\s+/)) {
    // Brand and model words, not the trade's own (written in lower case mid-sentence).
    if (w && !/[çşğüöıİ]/i.test(w) && !GENERIC.has(squash(w))) keep.set(squash(w), w);
  }
  const plain = text
    .replace(/["“”‘’]|''/g, "")
    .replace(/(?<!\p{L})(?:ürün kodu|stok kodu|model kodu)\s*:\s*\S+/giu, "")
    .replace(/[#*_`>]+/g, " ")
    // "ahududu,BÖĞÜRTLEN": a word after a comma is a word of its own.
    .replace(/,(?=\p{L})/gu, ", ")
    // Each break: a full stop where the block did not end on one.
    .split(BREAK)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((block) => (/[.!?…]$/.test(block) ? block : `${block.replace(/[\s,;:–—-]+$/, "")}.`))
    .join(" ");
  return calm(plain, keep);
}

/**
 * A text's sentences, each with its closing mark: a full stop ends one only
 * before a space or the end — never inside "3.000 TL" or "1.5 kg".
 */
export function sentencesOf(text: string): string[] {
  return (text.match(/[^]*?(?:[.!?…]+(?=\s|$)|$)/g) ?? []).map((x) => x.trim()).filter(Boolean);
}

/** A sub-heading the editor's text carried ("Öne Çıkan Özellikler.", "Kutu İçeriği."): a few capitalised words, nothing said. */
const isHeading = (sentence: string) => {
  const words = sentence.replace(/[.!?…:]+$/, "").split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 5 && words.every((w) => /^[\p{Lu}\d&(]/u.test(w) || /^(?:ve|ile|and|of|the|için)$/i.test(w));
};

/**
 * Where a sentence may be cut short and still read whole: at a comma, a
 * semicolon, a colon or a dash — never at a conjunction, which can turn a
 * phrase around ("tobacco and nicotine free" cut at "and" reads "tobacco").
 */
const CLAUSE = /(?:,(?=\s\D)|;|:|،|؛|\s[–—])\s/gu;
/** A cut must not end on what a product is free of (law 4207: never "tütün" left standing alone). */
const NEGATED_AT_END = /(?:t[üu]t[üu]n|tobacco|nikotin|nicotine|تبغ|التبغ|نيكوتين|النيكوتين)\p{L}*$/iu;

/**
 * `text` in at most `budget` characters, never cut mid-word nor ended on "…"
 * (until 2026-12-21, 102 descriptions broke off mid-sentence): whole
 * sentences where they fit; else the first sentence up to its last clause
 * that fits; else up to the last whole word — each ended with a full stop.
 */
export function fit(text: string, budget: number): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  const ended = /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  if (ended.length <= budget) return ended;
  const sentences = sentencesOf(trimmed).filter((x) => /[.!?…]$/.test(x));
  let out = "";
  for (const sentence of sentences) {
    const joined = out ? `${out} ${sentence}` : sentence;
    if (joined.length > budget) break;
    out = joined;
  }
  // Whole sentences, unless they leave most of the room empty.
  if (out.trim().length >= budget * 0.6) return out.trim();
  const room = budget - 1;
  const head = (out.trim() ? `${out.trim()} ` : "") ;
  const rest = trimmed.slice(out.length).trim();
  const left = room - head.length;
  const clauses = [...rest.matchAll(CLAUSE)].map((m) => m.index ?? 0).filter((i) => i > 0 && i <= left && i >= left * 0.5);
  // Not ended on a word that leads on to the next ("ya da", "ile", "with", "the").
  const tidy = (t: string) => {
    let out = t;
    for (let prev = ""; prev !== out; ) {
      prev = out;
      out = out
        .replace(/\s+(?:ya da|ve|ile|veya|ya|için|gibi|olarak|bir|da|de|ki|en|daha|çok|her|bu|and|or|with|for|of|the|a|an|to|in|on|by|from|و|مع|من|في)$/iu, "")
        .replace(/[\s,;:–—(-]+$/u, "");
    }
    return out;
  };
  // The last clause boundary that fits, else the last word; stepping back
  // while the cut would end on what the product is free of.
  const stops = [...clauses].reverse();
  for (const at of stops) {
    const cut = tidy(rest.slice(0, at));
    if (!NEGATED_AT_END.test(cut)) return `${head}${cut}.`;
  }
  let cut = rest.slice(0, left + 1);
  for (;;) {
    const space = cut.lastIndexOf(" ");
    cut = tidy(space > 0 ? cut.slice(0, space) : cut.slice(0, left));
    if (!NEGATED_AT_END.test(cut) || space <= 0) break;
  }
  if (NEGATED_AT_END.test(cut)) return out.trim() || `${head}${tidy(cut.replace(NEGATED_AT_END, ""))}.`;
  return `${head}${cut}.`;
}

/**
 * The product's own sentences that fit `budget` whole, in their order, a
 * sentence too long for the room passed over; then, if none fits, the first
 * one up to a comma or dash that leaves at least half the room used; else "".
 * For a description led by the product's name, where a fragment ("…: Nargile
 * takımınızın hava tahliye.") reads worse than the name and the shop's promise.
 */
export function wholeSentences(text: string, budget: number, later = false): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const sentences = sentencesOf(trimmed)
    .filter((x) => !isHeading(x))
    .map((x) => (/[.!?…]$/.test(x) ? x : `${x}.`));
  const join = (a: string, b: string) => (a ? `${a} ${b}` : b);
  // 1. The opening sentences, in order, while they fit.
  let out = "";
  let next = 0;
  while (next < sentences.length && join(out, sentences[next]).length <= budget) out = join(out, sentences[next++]);
  if (out.length >= budget * 0.5 || next >= sentences.length) return out;
  // 2. The next sentence up to a comma or dash, where that fills the room.
  const sentence = sentences[next];
  const room = budget - (out ? out.length + 1 : 0);
  const stops = [...sentence.matchAll(CLAUSE)].map((m) => m.index ?? 0).filter((i) => i < room && join(out, "x".repeat(i)).length >= budget * 0.5);
  for (const at of stops.reverse()) {
    const cut = sentence.slice(0, at).replace(/[\s,;:–—(-]+$/u, "");
    if (!NEGATED_AT_END.test(cut)) return join(out, `${cut}.`);
  }
  if (out || !later) return out;
  // 3. Else (when asked) the later sentences that fit whole, the long ones passed over.
  for (const later of sentences.slice(next + 1)) if (join(out, later).length <= budget) out = join(out, later);
  return out.length >= 30 ? out : "";
}

/**
 * How a description names its product so no sibling reads the same (506
 * Turkish, 243 English and 234 Arabic product pages shared one with another
 * until 2026-12-21: colours and sizes of one model share their text): its
 * name, its one colour where the name does not say it, and its code when
 * another product of its shelf has the same name (`code`, given only then).
 */
export function productLabel({ name, colour, code }: { name: string; colour?: string | null; code?: string | null }): string {
  const n = tidyName(name);
  const c = colour?.trim();
  const withColour = c && !squash(n).includes(squash(c)) ? `${n} - ${c.charAt(0).toLocaleUpperCase("tr")}${c.slice(1)}` : n;
  return code && !squash(withColour).includes(squash(code)) ? `${withColour} (${code})` : withColour;
}

/** Whether `text` already names the product as `label` does (case, spacing and Turkish letters aside). */
const names = (text: string, label: string) => squash(text).includes(squash(label));

/**
 * A description (any language) that says which product it is: as it stands
 * when it names the product already, else led by `label` — the text's first
 * sentence dropped when it only names the model the label says — within
 * `max` characters, cut as `fit` cuts.
 */
export function distinctDescription(text: string, label: string, max = DESCRIPTION_MAX, tail = ""): string {
  const plain = text.replace(/\s+/g, " ").trim();
  const closing = (head: string) => {
    const t = tail.trim();
    // Not when the text already says it ("Genuine products." twice).
    const said = t && names(head, t.split(/[,،.]/)[0]);
    return t && !said && `${head} ${t}`.length <= max ? `${head} ${t}` : head;
  };
  if (!plain) return closing(fit(label, max));
  if (names(plain, label)) return fit(plain, max);
  const model = label.split(" - ")[0].replace(/\s*\([^)]*\)$/, "");
  const sentences = sentencesOf(plain).length > 0 ? sentencesOf(plain) : [plain];
  const rest = sentences.slice(1).join(" ").trim();
  const body = sentences.length > 1 && names(sentences[0], model) && rest.length >= 60 ? rest : plain;
  const room = max - label.length - 2;
  const said = room >= 30 ? wholeSentences(body, room, true) : "";
  // Nothing of its own fits whole beside the name: the name and the shop's promise.
  return said ? closing(`${label}: ${said}`) : closing(fit(label, max));
}

export type ShippingPromise = "free" | "threshold" | "none";

/** Turkish letters to their ASCII bases, lower case: for matching words however they were typed. */
const fold = (text: string) =>
  text
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" })[c] ?? c);

/** A replica ("Quasar Raas 2 (Replika)"): never promised as an original. */
export const isReplica = (name: string) => /replika|muadil|imitasyon/i.test(name);

/** A heading made only of the product's own words and the trade's ("Caos Lüle Seti.", "Quasar Raas 2 Nargile Lülesi."). */
function onlyNames(sentence: string, naming: Set<string>): boolean {
  const words = fold(sentence).split(/[^a-z0-9]+/).filter(Boolean);
  return words.length > 0 && words.length <= 8 && words.every((w) => naming.has(w) || GENERIC.has(w));
}

/**
 * "<what it is, from its own text>. Orijinal <marka> ürün güvencesi ve <kargo>
 * fırsatıyla hemen satın alın.", within about 150–158 characters when the
 * product's text is long enough to fill them.
 * A replica says so instead ("Replika model, <kargo> fırsatıyla hemen satın alın.").
 * The shipping line is checkout's: free on this product alone (`free`), free
 * from the threshold (`threshold`, any non-coal product), or only fast
 * shipping for coal, whose carts the %50 rule can send karşı ödemeli.
 */
export function productDescription({
  lead,
  name,
  brand,
  type,
  shipping,
  threshold,
  label,
}: {
  /** The product's own text, plain (`leadText` of its description). */
  lead: string;
  /** How the description names the product (`productLabel`); the name when not given. */
  label?: string;
  name: string;
  brand: string | null;
  type: string | null;
  shipping: ShippingPromise;
  /** The free-shipping threshold as written ("3.000 TL"). */
  threshold: string;
}): string {
  const b = tidyBrand(brand);
  const promise =
    shipping === "free" ? "ücretsiz kargo" : shipping === "threshold" ? `${threshold} üzeri ücretsiz kargo` : "hızlı kargo";
  // The same promise leading into the call to action ("…fırsatıyla hemen satın alın.").
  const promiseWith = shipping === "none" ? "hızlı kargoyla" : `${promise} fırsatıyla`;
  const replica = isReplica(name);
  // Leading sentences that only name the product (headings: "Copper Balance
  // Klasik.", "Panada Hookah. Bobby Robot Nargile Takımı.") say nothing the title does not.
  const sentences = sentencesOf(lead.trim());
  const naming = new Set(fold(`${brand ?? ""} ${name}`).split(/[^a-z0-9]+/).filter(Boolean));
  let first = 0;
  while (first < sentences.length - 1 && onlyNames(sentences[first] ?? "", naming)) first++;
  const own = sentences.slice(first).join(" ").trim();
  // A line that only repeats the name says nothing: say what it is instead.
  const body =
    own.length >= 40 && squash(own) !== squash(name)
      ? own
      : `${label ?? tidyName(name)}${type ? `, ${type.toLocaleLowerCase("tr")}` : ""}`;
  // The closing line ends on a call to action. Longest first, a shorter one
  // where the product's own text needs the room: its words are what sets the
  // page apart, so they keep at least BODY_MIN characters, or all of it.
  const tails = replica
    ? [`Replika model, ${promiseWith} hemen satın alın.`, `Replika model, ${promise}. Hemen satın alın.`]
    : [
        ...(b ? [`Orijinal ${b} ürün güvencesi ve ${promiseWith} hemen satın alın.`] : []),
        `Orijinal ürün güvencesi ve ${promiseWith} hemen satın alın.`,
        `Orijinal ürün, ${promise}. Hemen satın alın.`,
      ];
  // The product named first ("<ad> - <renk>: …") unless its text already
  // does, so no colour or size of one model reads like another.
  const lead_ = label && body === own && !names(body, label) ? `${label}: ` : "";
  const ended = /[.!?…]$/.test(body) ? body : `${body}.`;
  if (label && body === own) {
    // Whole sentences of its own only (led by the name unless they name it),
    // the closing line as long as the room allows; none fits whole — the
    // name, its kind, the promise. Never a sentence cut short.
    for (const t of tails) {
      const said = wholeSentences(body, DESCRIPTION_MAX - t.length - 1 - lead_.length);
      if (said.length >= 30) return `${lead_}${said} ${t}`;
    }
    const plainName = `${label}${type ? `, ${type.toLocaleLowerCase("tr")}` : ""}.`;
    const t = tails.find((x) => `${plainName} ${x}`.length <= DESCRIPTION_MAX) ?? tails[tails.length - 1];
    return `${plainName} ${t}`;
  }
  const tail =
    tails.find((t) => {
      const budget = DESCRIPTION_MAX - t.length - 1;
      return ended.length <= budget || budget >= BODY_MIN;
    }) ?? tails[tails.length - 1];
  return `${fit(body, DESCRIPTION_MAX - tail.length - 1)} ${tail}`;
}

/** The fewest characters of the product's own text a description keeps before its closing line is shortened. */
const BODY_MIN = 50;
