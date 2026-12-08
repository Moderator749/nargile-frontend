import type { Metadata } from "next";

import { AdminWholesaleView } from "@/components/admin/AdminWholesaleView";

export const metadata: Metadata = { title: "Toptan Başvurular" };

export default function Page() {
  return <AdminWholesaleView />;
}
