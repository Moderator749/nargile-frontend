import type { Metadata } from "next";
import { cookies } from "next/headers";

import { CartView } from "@/components/cart/CartView";
import { CART_COOKIE } from "@/lib/cartHint";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { getMessages } from "@/lib/i18n/server";
import { PRIVATE_ROBOTS } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages(cartMessages);
  return { title: meta.title, description: meta.description, robots: PRIVATE_ROBOTS };
}

export default async function CartPage() {
  // No lines in the visitor's cart (lib/cartHint): the empty cart comes drawn
  // from here, not after the browser has read its copy.
  const empty = (await cookies()).get(CART_COOKIE)?.value !== "1";
  return <CartView serverEmpty={empty} />;
}
