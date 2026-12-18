import { Suspense } from "react";
import type { Metadata } from "next";

import { CariPaymentView } from "@/components/cari/CariPaymentView";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages(cariPaymentMessages);
  return { title: m.metaTitle, description: m.metaDescription, robots: PRIVATE_ROBOTS };
}

export default function CariPaymentPage() {
  // `?payment=…&ref=…` (PayTR's way back) is read from the URL (useSearchParams).
  return (
    <Suspense>
      <CariPaymentView />
    </Suspense>
  );
}
