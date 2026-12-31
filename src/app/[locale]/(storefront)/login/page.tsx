import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm, type RegistrationNotice } from "@/components/auth/LoginForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { authPageMessages } from "@/lib/i18n/messages/auth";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { login } = await getMessages(authPageMessages);
  return { title: login.metaTitle, description: login.metaDescription, robots: PRIVATE_ROBOTS };
}

/** `?registered=` as sign-up leaves it; anything else is nobody arriving from there. */
function notice(registered: string | string[] | undefined): RegistrationNotice | null {
  if (registered === "1") return "account";
  if (registered === "review" || registered === "export") return registered;
  return null;
}

/** Only same-site relative paths, so `?next=` can't be used as an open redirect. */
function safeNext(next: string | string[] | undefined): string | null {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  return next;
}

export default async function LoginPage(props: PageProps<"/[locale]/login">) {
  const { registered, next } = await props.searchParams;
  const { login: m } = await getMessages(authPageMessages);
  // Carried through sign-up too, so a new account lands where sign-in would have.
  const back = safeNext(next);

  return (
    <AuthCard
      title={m.title}
      subtitle={m.subtitle}
      footer={
        /* The way in for somebody new: solid, so it is not missed, but not the crimson of "Giriş yap". */
        <>
          <span className="block font-medium text-neutral-700 dark:text-neutral-200">{m.noAccount}</span>
          <LinkButton href={back ? `/register?next=${encodeURIComponent(back)}` : "/register"} variant="ink" className="mt-3 w-full max-w-xs">
            {m.signUp}
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:motion-safe:group-hover:-translate-x-0.5"
              aria-hidden
            />
          </LinkButton>
        </>
      }
    >
      <LoginForm notice={notice(registered)} redirectTo={back ?? "/catalog"} />
    </AuthCard>
  );
}
