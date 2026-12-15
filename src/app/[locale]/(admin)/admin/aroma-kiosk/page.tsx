import type { Metadata } from "next";

import { AdminAromaKioskView } from "@/components/admin/AdminAromaKioskView";

export const metadata: Metadata = {
  title: "Aroma Kiosk",
  description: "Mağaza tabletlerindeki aroma menüsünün şube ve gramaj stok durumu.",
};

export default function Page() {
  return <AdminAromaKioskView />;
}
