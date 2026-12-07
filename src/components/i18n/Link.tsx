"use client";

import type { ComponentProps } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { localePath } from "@/lib/i18n/config";
import { prefetchByDefault, prefetchOnIntent } from "@/lib/prefetch";

/**
 * next/link that stays in the page's language: a site path ("/catalog/x")
 * gets the language's prefix on an English or Arabic page, so the storefront's
 * components write their links once, unprefixed, as they always have. External
 * links, anchors and the admin and API paths go through untouched.
 *
 * Utility pages (sign-in, cargo tracking, contracts…) are not fetched ahead
 * unless the caller asks, the homepage and the catalogue only once the
 * shopper heads for the link (lib/prefetch); everything else keeps
 * next/link's default.
 */
export default function Link({
  href,
  prefetch,
  onPointerEnter,
  onTouchStart,
  onFocus,
  ...props
}: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const router = useRouter();
  const target =
    typeof href === "string"
      ? localePath(locale, href)
      : href.pathname
        ? { ...href, pathname: localePath(locale, href.pathname) }
        : href;
  const path = typeof href === "string" ? href : (href.pathname ?? "");
  const internal = path.startsWith("/");
  const onIntent = prefetch === undefined && internal && prefetchOnIntent(path);
  const ahead = prefetch !== undefined ? prefetch : onIntent || (internal && !prefetchByDefault(path)) ? false : undefined;
  if (!onIntent) {
    return (
      <NextLink href={target} prefetch={ahead} onPointerEnter={onPointerEnter} onTouchStart={onTouchStart} onFocus={onFocus} {...props} />
    );
  }
  // prefetch={false} also stops next/link's own hover prefetch: done here instead.
  const warm = () => router.prefetch(typeof target === "string" ? target : localePath(locale, path));
  return (
    <NextLink
      href={target}
      prefetch={false}
      onPointerEnter={(e) => {
        warm();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      {...props}
    />
  );
}
