import type { NextConfig } from "next";

import { TOKEN_PARAM } from "./src/lib/privateLink";

const FALLBACK_API_URL = "http://127.0.0.1:8000/api/v1";

/**
 * Where browsers load uploaded media from: beside /api/v1 under the API's
 * public address (NEXT_PUBLIC_API_URL) — /media on the API itself, or
 * /api/backend/media through this site's proxy (the backend's PUBLIC_MEDIA_URL).
 */
function mediaUrl(): URL {
  let api: URL;
  try {
    api = new URL(process.env.NEXT_PUBLIC_API_URL ?? FALLBACK_API_URL);
  } catch {
    api = new URL(FALLBACK_API_URL);
  }
  return new URL(`${api.pathname.replace(/\/api\/v1\/?$/, "")}/media/`, api.origin);
}

const MEDIA = mediaUrl();
/** The API is on this machine, so uploads are served from a loopback address. */
const MEDIA_IS_LOCAL = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(MEDIA.hostname);

/**
 * The API's own address (origin, no path), as src/lib/config.ts reads it. The
 * browser never sees it: it reaches the API through /api/backend (below).
 */
const BACKEND_URL = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

/**
 * A build for the shop's own server (NEXT_OUTPUT=standalone, set by
 * scripts/migrate-to-turhost.sh): .next/standalone holds a server.js with only
 * the node_modules it needs, run by systemd behind Caddy. Off by default, so
 * `next start` and Vercel builds stay as they were.
 *
 * Run it with HOSTNAME=localhost (or 0.0.0.0), never 127.0.0.1: src/proxy.ts
 * rewrites every Turkish page (/x → /tr/x) to a URL on "localhost", and a
 * server bound under another name takes that for a foreign host and proxies
 * the page to itself — over https, so every such page is a 500.
 */
const STANDALONE = process.env.NEXT_OUTPUT === "standalone";

// Rewrites are fixed at build time: a deployment built without the variable
// would forward every API call to its own loopback. Fail the build instead.
// (On the shop's own server the API is on that loopback, but saying so is
// still required: the env file states where it is.)
if ((process.env.VERCEL || STANDALONE) && !process.env.BACKEND_URL) {
  throw new Error("BACKEND_URL is not set (e.g. http://127.0.0.1:8000): the /api/backend proxy has nowhere to go.");
}

/**
 * Blog addresses that moved: the lüle guide (one article) became four
 * (src/lib/blog), and its address goes to the first, in every language.
 */
const RETIRED_ARTICLES: Record<string, string> = { "nargile-lule-rehberi": "nargile-lulesi-nedir" };

/**
 * Where PayTR sends the buyer back after a card payment (the backend's
 * merchant_ok_url / merchant_fail_url), in every language. Nearly always in
 * the top window; now and then in PayTR's own frame, where the page opens for
 * a moment and steps out (OrderConfirmation, CariPaymentView). It must be
 * able to open there, so these two alone may be framed by PayTR as well.
 */
const PAYTR_RETURNS = "(?:en/|ar/)?(?:orders/[^/]+/confirmation|account/cari-payment)";

const nextConfig: NextConfig = {
  ...(STANDALONE ? { output: "standalone" as const } : {}),

  /*
- Metadata (title, description, canonical, Open Graph) always in <head>.
- By default Next streams it into <body> for ordinary browsers and blocks
- only for a list of known bots; crawlers outside that list (AI crawlers,
- SEO tools, smaller search engines) would then find no <title> in the first
- HTML they read. Every page's metadata comes from cached catalog reads, so
- waiting for it costs little.
   */
  htmlLimitedBots: /.*/,

  /*
   * No 308 of Next's own for a trailing slash (/kozlukler/ → /kozlukler):
   * src/proxy.ts answers it with one 301 to wherever the address without it
   * leads, so an old or capitalised address with a slash takes one hop, not
   * two. The API proxy (/api/backend/…) is outside the proxy and serves both
   * forms (the backend's app/core/trailing_slash.py).
   */
  skipTrailingSlashRedirect: true,

  /*
   * No gzip of Next's own: Caddy compresses in front of it (`encode zstd
   * gzip`), and offers zstd — but a response Next had already gzipped went
   * out as gzip to every browser that also accepts gzip, which is all of
   * them (2026-12-21 audit: "only gzip"). Caddy does it once, closer to the
   * wire, and Node is spared the work.
   */
  compress: false,


  /*
   * The browser's one way to the API (API_PROXY_PATH in src/lib/config.ts):
   * the page's own origin, so HTTPS whenever the page is, forwarded from here
   * to the API's plain-http address. The API's answer comes back as it is, so
   * the API must never redirect: a Location would name BACKEND_URL itself —
   * which is why it serves `/path/` and `/path` alike (the backend's
   * app/core/trailing_slash.py), Next having already dropped the slash.
   */
  async rewrites() {
    return [{ source: "/api/backend/:path*", destination: `${BACKEND_URL}/:path*` }];
  },

  /*
   * Which sites may show a page of ours inside theirs (clickjacking): none.
   * Our own may — the admin's slide preview is a frame. `X-Frame-Options` is
   * the same said to browsers that predate `frame-ancestors`; it cannot name
   * PayTR, so the pages PayTR returns to go without it.
   *
   * The policy says nothing about scripts, images or the frames we open.
   * Files under /_next and the API are not pages.
   */
  async headers() {
    return [
      {
        source: `/((?!_next/|api/|${PAYTR_RETURNS}(?:/|$)).*)`,
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
      {
        source: `/(${PAYTR_RETURNS})`,
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.paytr.com" }],
      },
      // The page after a one-time link's hears which site the visitor came
      // from, not the address with its key (src/lib/privateLink).
      {
        source: "/:path*",
        has: [{ type: "query", key: TOKEN_PARAM }],
        headers: [{ key: "Referrer-Policy", value: "strict-origin" }],
      },
    ];
  },

  // The dashboard ("Genel Bakış") lives at /admin; keep /admin/overview working too.
  async redirects() {
    return [
      { source: "/admin/overview", destination: "/admin", permanent: false },
      // "Teslimat Ayarları" moved into Parametreler with every other threshold.
      // Exact path only: /admin/settings/legal (Sözleşmeler) stays where it is.
      { source: "/admin/settings", destination: "/admin/parameters", permanent: true },
      // Old category and page addresses (retired slugs, the old store's
      // shelves and pages) are answered by src/proxy.ts from
      // src/lib/legacy/categories, in one 301 that leaves the old store's
      // listing parameters behind — a redirect here would carry them along.
      // 301 rather than Next's default 308 for `permanent`: the code every
      // crawler and old client has treated as "moved for good" the longest.
      // The old store's sitemap files (sitemap-product-1.xml…), which search
      // engines still hold: ours lists every language.
      { source: "/sitemap-:file", destination: "/sitemap.xml", statusCode: 301 as const },
      // In every language: the Sultan Nargile brand page, whose authority
      // goes to its category (see BRAND_CATEGORY in src/lib/seo).
      ...["", "/en", "/ar"].flatMap((prefix) =>
        [
          ["marka/sultan-nargile", "sultan"],
          ["marka/sultan", "sultan"],
          // Meduse is a category here; its brand is "Meduse Experience".
          ["marka/meduse", "meduse"],
        ].map(([from, to]) => ({ source: `${prefix}/${from}`, destination: `${prefix}/${to}`, statusCode: 301 as const })),
      ),
      // The lüle guide, split into four articles (see RETIRED_ARTICLES).
      ...Object.entries(RETIRED_ARTICLES).flatMap(([from, to]) =>
        ["", "/en", "/ar"].map((prefix) => ({
          source: `${prefix}/blog/${from}`,
          destination: `${prefix}/blog/${to}`,
          statusCode: 301 as const,
        })),
      ),
      // Category management moved into Ana Sayfa Düzenleme.
      { source: "/admin/categories", destination: "/admin/homepage?tab=katalog-kategorileri", permanent: true },
      // `/catalog?category=<slug>`, how other shops (and old links) name a
      // category, is answered by src/proxy.ts: ours live at /<slug>.
    ];
  },
  images: {
    // AVIF where the browser takes it (a third smaller than WebP for these
    // photos), else WebP; the original JPEG only for a browser with neither.
    formats: ["image/avif", "image/webp"],
    // A transformed photo is kept a month (the default is 4 hours), unless
    // its source says longer (uploads: a year, immutable). Photos are not
    // replaced in place, and every re-transformation is billed.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      // Product photos imported from the supplier catalog.
      new URL("https://www.nargilemalzemesi.com/image/**"),
      // A product video's poster frame (gallery thumbnails).
      new URL("https://i.ytimg.com/vi/**"),
      // Photos the admin uploads, served by the API at /media (here at
      // /api/backend/media, through the proxy). Both loopback
      // spellings, since the stored URL carries whichever host the admin used.
      ...(MEDIA_IS_LOCAL
        ? [new URL(`${MEDIA.protocol}//localhost:${MEDIA.port}${MEDIA.pathname}**`), new URL(`${MEDIA.protocol}//127.0.0.1:${MEDIA.port}${MEDIA.pathname}**`)]
        : [new URL(`${MEDIA.href}**`)]),
      // The same uploads under the live domain (the backend's PUBLIC_MEDIA_URL
      // since go-live), whichever address the API above is reached at.
      new URL("https://www.nargilemalzemesi.com/api/backend/media/**"),
      new URL("https://nargilemalzemesi.com/api/backend/media/**"),
    ],
    /*
- Next 16 refuses to optimise an image whose host resolves to a private or
- loopback address (an SSRF guard), which blocks every uploaded photo while
- the API runs on this machine — whatever the patterns above say.
     *
- So it is allowed exactly when the media host *is* local, which is a
- developer's setup; point NEXT_PUBLIC_API_URL at a real host and the guard
- goes back to doing its job.
     */
    dangerouslyAllowLocalIP: MEDIA_IS_LOCAL,
  },
};

export default nextConfig;