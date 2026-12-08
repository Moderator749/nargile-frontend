import type { Metadata } from "next";

import { AdminReviewsView } from "@/components/admin/AdminReviewsView";

export const metadata: Metadata = { title: "Yorumlar" };

export default function Page() {
  return <AdminReviewsView />;
}
