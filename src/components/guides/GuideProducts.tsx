"use client";

import { useEffect, useState } from "react";

import { ProductShelf } from "@/components/product/ProductShelf";
import { fetchProductsByIds } from "@/lib/catalogApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import type { CatalogProduct, Category } from "@/types";

/**
 * A guide's live product cards: the server's (anonymous, retail) prices and
 * stock in the HTML; a signed-in account's own prices once it is known, as
 * the product page's shelves do.
 */
export function GuideProducts({ title, products, categories }: { title: string; products: CatalogProduct[]; categories: Category[] }) {
  const hydrated = useAuthHydrated();
  const token = useAuthStore((s) => s.token);
  const [own, setOwn] = useState<{ token: string; products: CatalogProduct[] } | null>(null);

  useEffect(() => {
    if (!hydrated || !token || products.length === 0) return;
    const controller = new AbortController();
    fetchProductsByIds(products.map((p) => p.id), controller.signal)
      .then((priced) => {
        const byId = new Map(priced.map((p) => [p.id, p]));
        setOwn({ token, products: products.flatMap((p) => byId.get(p.id) ?? []) });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [hydrated, token, products]);

  const shown = own && own.token === token ? own.products : products;
  return (
    <ProductShelf
      id="rehber-urunleri"
      title={title}
      products={shown}
      categories={categories}
      isLoggedIn={hydrated && !!token}
      pricesPending={hydrated && !!token && own?.token !== token}
      listName="guide"
    />
  );
}
