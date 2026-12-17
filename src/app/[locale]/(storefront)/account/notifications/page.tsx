import type { Metadata } from "next";

import { NotificationsView } from "@/components/notifications/NotificationsView";
import { notificationsMessages } from "@/lib/i18n/messages/notifications";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages(notificationsMessages);
  return { title: m.metaTitle, description: m.metaDescription, robots: PRIVATE_ROBOTS };
}

export default function NotificationsPage() {
  return <NotificationsView />;
}
