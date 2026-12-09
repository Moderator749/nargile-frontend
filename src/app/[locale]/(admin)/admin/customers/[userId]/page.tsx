import type { Metadata } from "next";

import { CustomerDetailView } from "@/components/admin/customers/CustomerDetailView";
import { parseGrant } from "@/lib/b2bGrant";

export const metadata: Metadata = { title: "Müşteri Detayı" };

export default async function Page(props: PageProps<"/[locale]/admin/customers/[userId]">) {
  const { userId } = await props.params;
  // "İncele" in the applications queue carries the segment chosen there.
  const { grant } = await props.searchParams;
  return <CustomerDetailView userId={userId} initialGrant={parseGrant(grant)} />;
}
