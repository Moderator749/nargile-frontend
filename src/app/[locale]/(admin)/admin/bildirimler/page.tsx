import type { Metadata } from "next";

import { AdminNotificationsView } from "@/components/admin/notifications/AdminNotificationsView";

export const metadata: Metadata = { title: "Bildirimler" };

export default function Page() {
  return <AdminNotificationsView />;
}
