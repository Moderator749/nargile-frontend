import type { Metadata } from "next";

import { InfoPage } from "@/components/info/InfoPage";
import { GuestPaymentInfo } from "@/components/orders/GuestPaymentInfo";
import { ordersMessages } from "@/lib/i18n/messages/orders";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

// A guest's havale summary, opened from the signed link in the reminder; never indexed.
export async function generateMetadata(): Promise<Metadata> {
  const { paymentInfo } = await getMessages(ordersMessages);
  return { title: paymentInfo.title, description: paymentInfo.description, robots: PRIVATE_ROBOTS };
}

export default async function PaymentInfoPage(props: PageProps<"/[locale]/order/payment-info">) {
  const { token } = await props.searchParams;
  const { paymentInfo } = await getMessages(ordersMessages);
  return (
    <InfoPage title={paymentInfo.title} href="/order/payment-info">
      <GuestPaymentInfo token={typeof token === "string" ? token : ""} />
    </InfoPage>
  );
}
