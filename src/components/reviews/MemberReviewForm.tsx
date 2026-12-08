"use client";

import Link from "@/components/i18n/Link";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { reviewMessages } from "@/lib/i18n/messages/reviews";
import { useAuthHydrated } from "@/store/useHasHydrated";
import { useAuthStore } from "@/store/useAuthStore";

import { ReviewForm } from "./ReviewForm";

/**
 * "Yorum Yaz" on a product page: the form for a signed-in member; otherwise a
 * line saying how to write one (sign in, or the link sent after delivery).
 * Server-drawn as that line, so nothing below it moves while the session is read.
 */
export function MemberReviewForm({ productId }: { productId: string }) {
  const m = useMessages(reviewMessages);
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  if (hydrated && user) return <ReviewForm productId={productId} endpoint="/reviews" />;
  return (
    <p className="text-sm text-slate-600 dark:text-zinc-400">
      {m.signIn}{" "}
      <Link href="/login" className="font-semibold text-neutral-900 underline underline-offset-2 dark:text-white">
        {m.signInLink}
      </Link>
    </p>
  );
}
