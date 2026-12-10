import { ArrowRight } from "lucide-react";

import Link from "@/components/i18n/Link";
import { GUIDE_COPY } from "@/lib/guides";

/**
 * One plain link from a shelf to the buying guide written for it, at the very
 * foot of the page, under its texts: in the server's HTML (a crawler follows it
 * as a reader does), and nothing above it moves when it is drawn (no CLS).
 */
export function CategoryGuideLink({ href, title }: { href: string; title: string }) {
  return (
    <p className="mx-auto w-full max-w-4xl pb-12 text-center text-sm text-gray-600 dark:text-zinc-400">
      {GUIDE_COPY.categoryLead}{" "}
      <Link
        href={href}
        className="inline-flex items-center gap-1 font-semibold text-red-700 underline-offset-4 hover:underline dark:text-red-400"
      >
        {title}
        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
      </Link>
    </p>
  );
}
