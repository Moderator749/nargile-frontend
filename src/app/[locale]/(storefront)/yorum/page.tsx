import type { Metadata } from "next";

import { InfoPage } from "@/components/info/InfoPage";
import { OrderReviews } from "@/components/reviews/OrderReviews";
import { reviewMessages } from "@/lib/i18n/messages/reviews";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

// A delivered order's review page, opened from its signed link; never indexed.
export async function generateMetadata(): Promise<Metadata> {
  const { link } = await getMessages(reviewMessages);
  return { title: link.title, robots: PRIVATE_ROBOTS };
}

export default async function ReviewLinkPage(props: PageProps<"/[locale]/yorum">) {
  const { token } = await props.searchParams;
  const { link } = await getMessages(reviewMessages);
  return (
    <InfoPage title={link.title} href="/yorum">
      <OrderReviews token={typeof token === "string" ? token : ""} />
    </InfoPage>
  );
}
