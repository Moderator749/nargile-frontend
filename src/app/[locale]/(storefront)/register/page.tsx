import type { Metadata } from "next";
import { ArrowRight, Gift } from "lucide-react";

import { AuthCard } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { authPageMessages } from "@/lib/i18n/messages/auth";
import { getMessages } from "@/lib/i18n/server";
import { newYearCampaignOpen } from "@/lib/newYearCampaign";
import { PRIVATE_ROBOTS } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { register } = await getMessages(authPageMessages);
  return { title: register.metaTitle, description: register.metaDescription, robots: PRIVATE_ROBOTS };
}

/** Only same-site relative paths, as on the sign-in page. */
function safeNext(next: string | string[] | undefined): string | null {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  return next;
}

/** The Yılbaşı 2027 gift. The page is drawn per request, so the server's clock decides and nothing moves. */
function NewYearGift({ title, text }: { title: string; text: string }) {
  return (
    <aside className="mb-6 flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/25">
      <Gift className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
      <div className="text-amber-950 dark:text-amber-100">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-amber-900/85 dark:text-amber-100/80">{text}</p>
      </div>
    </aside>
  );
}

export default async function RegisterPage(props: PageProps<"/[locale]/register">) {
  const { next } = await props.searchParams;
  const back = safeNext(next);
  const { register: m } = await getMessages(authPageMessages);
  const giftOn = newYearCampaignOpen(new Date().getTime());
  return (
    <AuthCard
      size="lg"
      title={m.title}
      subtitle={m.subtitle}
      footer={
        /* A button, not a link in a sentence: somebody who already has an
           account should not have to read their way out of a long form. */
        <>
          <span className="block">{m.haveAccount}</span>
          <LinkButton href={back ? `/login?next=${encodeURIComponent(back)}` : "/login"} variant="secondary" className="mt-3">
            {m.signIn}
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:motion-safe:group-hover:-translate-x-0.5"
              aria-hidden
            />
          </LinkButton>
        </>
      }
    >
      {giftOn && <NewYearGift title={m.newYearTitle} text={m.newYearText} />}
      <RegisterForm next={back} />
    </AuthCard>
  );
}
