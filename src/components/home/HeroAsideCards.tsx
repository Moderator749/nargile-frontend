import type { ComponentType, CSSProperties } from "react";
import { ArrowRight } from "lucide-react";

import { AdvantageFeatures } from "@/components/home/AdvantageFeatures";
import { SultanPuanMark } from "@/components/icons/LoyaltyIcons";
import { InstagramIcon, YouTubeIcon } from "@/components/icons/SocialIcons";
import { SmoothAnchor } from "@/components/home/SmoothAnchor";
import { PERKS_PAGE } from "@/lib/bilgi";
import type { PromoBox } from "@/lib/home";
import type { homeMessages } from "@/lib/i18n/messages/home";

/** The words the cards need: the homepage messages of the page's language. */
export type HeroAsideWords = (typeof homeMessages)["tr"];

/**
 * The channels, in order; one without a link in /admin/promos is left out.
 * Each is a compact frosted pill at the card's foot (its brand's small badge
 * and its name), aligned to the start so the picture's right side stays clear;
 * on hover it glows faintly in its brand's colour.
 */
const CHANNELS: {
  key: "instagram" | "youtube";
  Icon: ComponentType<{ className?: string }>;
  badge: string;
  glow: string;
}[] = [
  {
    key: "instagram",
    Icon: InstagramIcon,
    badge: "bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600",
    glow: "hover:border-pink-400/45 hover:shadow-[0_0_20px_-4px_rgb(236_72_153/0.55)]",
  },
  {
    key: "youtube",
    Icon: YouTubeIcon,
    badge: "bg-[#FF0000]",
    glow: "hover:border-red-500/50 hover:shadow-[0_0_20px_-4px_rgb(239_68_68/0.55)]",
  },
];

/**
 * A card on a photograph, rounded as the slider is, dark in either theme.
 * Around it: on the light theme a soft two-layer depth shadow; on the dark
 * theme no shadow (it would not show) but a very fine edge instead — `edge`,
 * neutral glass for the community card, warm gold for the advantages card.
 * A light line runs along its top. Its own height below `lg` (where it stands
 * under the slider), half the slider's from `lg`, in the 264px column beside
 * it, hence the tighter padding there. `@container`: the inside adapts to the
 * card's own width (a wide card under the slider, the narrow column beside it).
 */
const CARD = [
  "@container group/card relative isolate flex min-h-[220px] flex-1 flex-col overflow-hidden rounded-[2rem] bg-[#0b0a0d] p-6 text-white lg:min-h-0 lg:p-5",
  "ring-1 ring-inset ring-white/10 shadow-[0_22px_44px_-24px_rgb(15_23_42/0.6),0_8px_18px_-12px_rgb(15_23_42/0.35)] dark:shadow-none",
  "transition-shadow duration-300 ease-out hover:shadow-[0_28px_56px_-24px_rgb(15_23_42/0.65),0_10px_22px_-12px_rgb(15_23_42/0.4)] dark:hover:shadow-none",
  "before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:z-10 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/45 before:to-transparent",
].join(" ");
const EDGE = {
  channels: "dark:ring-white/15 dark:hover:ring-white/25",
  advantages: "dark:ring-amber-400/20 dark:hover:ring-amber-400/35",
};
/** The picture's layer: it eases in a touch on hover, nothing more. */
const PHOTO_LAYER =
  "pointer-events-none absolute inset-0 -z-20 transition-transform duration-700 ease-out motion-safe:group-hover/card:scale-[1.03]";
/**
 * Each card's own picture (unless /admin/promos gives it another), placed so its subject stays in view — the neon
 * Instagram and YouTube signs between the heading and the tiles; the gift
 * box to the right of the words.
 */
const PHOTO = {
  // The signs are the middle of the picture's upper half (about 24–45% of its
  // height), and the card is near square at every width, so cover could not
  // move them out from under the heading. The picture is the card's width
  // (a square: 100cqw high) and set so the signs' centre (34.5% down) falls
  // 130px from the card's top, between the heading and the tiles; above it,
  // the picture's dark top fades into the card's own (as dark) ground.
  // From `lg` to `xl` the column is short (the slider 392–480px high at 1024–1279px): the signs sit 25px
  // higher there, under the heading.
  channels:
    "bg-[url('/images/promo/sosyal.webp')] bg-[length:100%_auto] bg-no-repeat bg-[position:50%_calc(130px-34.5cqw)] [mask-image:linear-gradient(to_bottom,transparent_calc(130px-34.5cqw),black_calc(154px-34.5cqw))] lg:max-xl:bg-[position:50%_calc(105px-34.5cqw)] lg:max-xl:[mask-image:linear-gradient(to_bottom,transparent_calc(105px-34.5cqw),black_calc(129px-34.5cqw))]",
  advantages: "bg-[url('/images/promo/kazanansizolun.webp')] bg-cover bg-no-repeat bg-[position:72%_62%]",
};
/**
 * Where a freshly uploaded picture is centred across the card. For the usual
 * picture (its subject on the right, the left plain) a little right of centre
 * keeps the subject's right edge in the card without sliding it in under the
 * words: a higher focus shows more of the picture's right side and moves its
 * subject left, a lower one the opposite.
 */
export const PROMO_FOCUS_DEFAULT = 60;
/**
 * An admin's own picture for a card (/admin/promos): it covers the card,
 * centred down it and across it where the admin put its focus. The address is
 * the API's (a site path or an http(s) URL); quoted and escaped here all the same.
 */
function ownPhoto(src: string, focusX = 50): CSSProperties {
  const x = Math.min(100, Math.max(0, Number.isFinite(focusX) ? focusX : 50));
  return { backgroundImage: `url(${JSON.stringify(src)})`, backgroundSize: "cover", backgroundPosition: `${x}% 50%` };
}
/**
 * The veil over an admin's own picture: from the start side across, never
 * from above or below. Dark behind the words on the left (with a little more
 * right at the edge, where the lines begin), easing off past the middle and
 * nearly clear on the right, where the picture's subject is — so the type reads
 * like glass while the objects keep all their light, top to bottom. Mirrored in
 * Arabic, where the words start on the right.
 */
function SideVeil() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(8_8_10/0.32)_0%,transparent_26%),linear-gradient(95deg,rgb(8_8_10/0.86)_0%,rgb(8_8_10/0.58)_48%,rgb(8_8_10/0.12)_100%)] rtl:-scale-x-100"
    />
  );
}
/**
 * The words' own shadow: a tight dark edge that holds each letter against the
 * picture's glints, and a soft halo around it — on the letters only.
 */
const LIFT = "[text-shadow:0_1px_2px_rgb(0_0_0/0.85),0_0_12px_rgb(0_0_0/0.5)]";
const OVERLINE = `text-[10.5px] font-bold uppercase tracking-[0.2em] lg:tracking-[0.14em] ${LIFT}`;
const TITLE = `text-balance text-[1.375rem] font-extrabold leading-[1.12] tracking-tight text-white ${LIFT}`;
/**
 * The column the words keep to: about 62% of a wide card (under the slider),
 * leaving its right side to the picture. The 264px column beside the slider is
 * too narrow to split, so there the words take what they need and the veil
 * carries them.
 */
const WORDS = "max-w-full @min-[19rem]:max-w-[62%]";

/**
 * Where the advantages box leads: its own link, unless that is empty or the
 * homepage's old "#avantajlar" section (the advantages grid, since removed) —
 * then "Ayrıcalıklar ve Avantajlar", which says it all.
 */
function advantagesHref(href: string | null | undefined): string {
  const link = href?.trim();
  return !link || /^\/?#avantajlar$/.test(link) ? PERKS_PAGE.href : link;
}

/** The community card: the heading at the top left, the shop's channels as frosted pills at the foot. */
export function ChannelsCard({ box, t }: { box?: PromoBox; t: HeroAsideWords }) {
  const widget = box?.widget;
  const channels = CHANNELS.flatMap(({ key, ...channel }) => {
    const href = widget?.[`${key}_href`];
    return href ? [{ key, href, label: widget![`${key}_label`] || key, ...channel }] : [];
  });
  return (
    // A phone's card is as high as its words: some more height there keeps the picture in view between them.
    <div data-snow="promo" className={`${CARD} ${EDGE.channels} max-sm:min-h-[290px]`}>
      {/* An admin's own picture covers the card under the side veil; the shop's is placed for its signs (PHOTO). */}
      {box?.topImage ? (
        <>
          <span aria-hidden className={`${PHOTO_LAYER} bg-no-repeat`} style={ownPhoto(box.topImage, box.topFocusX)} />
          <SideVeil />
        </>
      ) : (
        <span aria-hidden className={`${PHOTO_LAYER} ${PHOTO.channels}`} />
      )}
      <div className={WORDS}>
        <p className={`${OVERLINE} text-white/75`}>{box?.text || t.followUs}</p>
        <h2 className={`${TITLE} mt-1.5`}>{box?.topTitle || t.aside.channelsTitle}</h2>
        {/* One short, quiet line where the card is wide enough; the narrow column leaves the space clear.
            The fuller sentence stays for a screen reader. */}
        <p aria-hidden className={`mt-1.5 hidden text-[12.5px] text-white/70 @min-[19rem]:block ${LIFT}`}>{t.aside.channelsLine}</p>
        <p className="sr-only">{t.aside.channelsNote}</p>
      </div>
      {channels.length > 0 && (
        // Stacked at the start in the narrow column, side by side on a wider card: either way the
        // picture's lower right (the phone, the hookah's base) stays in view.
        <ul className="mt-auto flex flex-col items-start gap-1.5 pt-4 @min-[19rem]:flex-row @min-[19rem]:gap-2">
          {channels.map(({ key, href, label, Icon, badge, glow }) => (
            <li key={key}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`group/channel inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-black/45 ps-1.5 pe-3.5 text-[13px] font-semibold text-white backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${glow}`}
              >
                <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-sm shadow-black/40 transition-transform duration-200 motion-safe:group-hover/channel:scale-110 ${badge}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {label}
                <span className="sr-only">{t.newTab}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The advantages card: the whole card is the link to them. */
export function AdvantagesCard({ box, t }: { box?: PromoBox; t: HeroAsideWords }) {
  // The admin types the dots into the eyebrow; the overline has none.
  const eyebrow = box?.eyebrow.replace(/^[•·\s]+|[•·\s]+$/g, "") || t.aside.advantagesEyebrow;
  return (
    <SmoothAnchor
      href={advantagesHref(box?.href)}
      snow="promo"
      className={`${CARD} ${EDGE.advantages} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      {box?.bottomImage ? (
        <>
          <span aria-hidden className={`${PHOTO_LAYER} bg-no-repeat`} style={ownPhoto(box.bottomImage, box.bottomFocusX)} />
          <SideVeil />
        </>
      ) : (
        <span aria-hidden className={`${PHOTO_LAYER} ${PHOTO.advantages}`} />
      )}
      {/* The eyebrow is short and sits above the picture's subject: the card's full width. */}
      <p className={`${OVERLINE} flex items-center gap-2 text-amber-300`}>
        <SultanPuanMark className="h-6 w-6 shrink-0 drop-shadow-[0_2px_4px_rgb(120_53_15/0.45)]" />
        <span className="min-w-0 truncate">{eyebrow}</span>
      </p>
      <div className={WORDS}>
        <h2 className={`${TITLE} mt-2.5`}>{box?.title || t.aside.advantagesTitle}</h2>
        {/* The admin's line, on a card wide enough for it (under the slider), in two lines at most;
            not in the narrow column. */}
        <p className={`mt-1.5 hidden overflow-hidden text-[12.5px] leading-snug text-white/70 [-webkit-box-orient:vertical] [-webkit-line-clamp:2] @min-[19rem]:[display:-webkit-box] ${LIFT}`}>
          {box?.bottomText || t.aside.advantagesText}
        </p>
      </div>
      {/* The lines, straight on the veil: each one line at its own width (never cut), a gold medallion
          before it. Shown at every width: beside the slider the card is 260–310px high. */}
      <div className={`mt-3 lg:mt-2.5 ${LIFT}`}>
        <AdvantageFeatures lines={box?.features} />
      </div>
      {/* A compact 24-karat pill at the foot's start, clear of the coins and the gift on the right, at
          least 16px under the lines; the whole card stays the link. */}
      <span className="mt-auto pt-4" />
      <span className="inline-flex h-9 items-center gap-2 self-start rounded-full bg-[linear-gradient(135deg,#FEF3C7_0%,#FCD34D_28%,#E8B53A_58%,#C9921A_82%,#F6D77A_100%)] ps-4 pe-1.5 pt-px text-[13px] font-bold text-amber-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.6),inset_0_-1px_0_rgb(120_53_15/0.25),0_8px_20px_-8px_rgb(217_160_40/0.7)] ring-1 ring-inset ring-amber-200/40 transition-[filter,box-shadow] duration-200 group-hover/card:brightness-105 group-hover/card:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),inset_0_-1px_0_rgb(120_53_15/0.25),0_10px_26px_-8px_rgb(217_160_40/0.85)]">
        {box?.widget?.anchor_label || t.aside.advantagesLink}
        <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-950/90 text-amber-200">
          <ArrowRight className="h-3.5 w-3.5 transition-transform rtl:-scale-x-100 motion-safe:group-hover/card:translate-x-0.5 rtl:motion-safe:group-hover/card:-translate-x-0.5" />
        </span>
      </span>
    </SmoothAnchor>
  );
}

/**
 * The two cards beside the hero: the shop's channels above, the advantages
 * below (ChannelsCard, AdvantagesCard — which /admin/promos previews one by
 * one, each under its own fields). Both read the one promo box: its texts and
 * links; without one they keep their own copy and the channels are left out.
 *
 * Below `lg` they stand under the slider, side by side from `sm` and stacked on
 * a phone, so a small screen keeps the channels and the way to the advantages.
 * From `lg` they are stacked beside it to its height, in the 264px the closed
 * category column leaves, and only while it is closed: opening the column
 * folds this column away (the row's grid takes its width to 0) and the cards
 * fade out with it, while the slider keeps its size (see the homepage).
 *
 * `h-0 min-h-full`: from `lg` the column takes the slider's height and gives
 * the row none of its own — folded to no width, its text would otherwise stand
 * a letter wide and stretch the slider down the page.
 */
export function HeroAsideCards({
  box,
  t,
  className = "",
}: {
  box?: PromoBox;
  t: HeroAsideWords;
  className?: string;
}) {
  return (
    <aside
      aria-label={t.highlights}
      // The floating WhatsApp button steps aside while it would cover these cards.
      data-float-clear=""
      className={`mt-4 grid min-w-0 gap-4 sm:grid-cols-2 lg:invisible lg:mt-0 lg:flex lg:h-0 lg:min-h-full lg:flex-col lg:overflow-hidden lg:opacity-0 lg:transition-[opacity,visibility] lg:duration-300 motion-reduce:transition-none lg:sidebar-closed:visible lg:sidebar-closed:opacity-100 ${className}`}
    >
      <ChannelsCard box={box} t={t} />
      <AdvantagesCard box={box} t={t} />
    </aside>
  );
}
