import type { Metadata } from "next";

import { AdminGuidesView } from "@/components/admin/AdminGuidesView";

export const metadata: Metadata = { title: "Rehberler" };

export default function Page() {
  return <AdminGuidesView />;
}
