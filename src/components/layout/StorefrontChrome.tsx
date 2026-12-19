import type { ReactNode } from "react";

import { B2BWelcome } from "@/components/auth/B2BWelcome";
import { ExportNotice } from "@/components/auth/ExportNotice";
import { CartToast } from "@/components/cart/CartToast";
import { AnnouncementPopup } from "@/components/banner/AnnouncementPopup";
import { FloatingWhatsApp } from "@/components/layout/FloatingWhatsApp";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SearchSheet } from "@/components/search/SearchSheet";
import { Navbar } from "@/components/layout/Navbar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SnowEffect } from "@/components/layout/SnowEffect";
import { TopBanner } from "@/components/layout/TopBanner";
import { getBrands, getCategories } from "@/lib/server/catalog";
import { getHomepage } from "@/lib/server/homepage";
import { shelvesOf } from "@/lib/sidebar";
import { resolveNav } from "@/lib/storefrontNav";

/**
 * The shop around a storefront page: the welcome strip, the landing popup,
 * the header with its menus, the footer, and the phone's bottom bar. Used by the (storefront) route
 * group's layout and by the site-wide 404, never by the admin panel.
 */
export async function StorefrontChrome({ children }: { children: ReactNode }) {
  // Cached for CATALOG_REVALIDATE like the catalog, so pages stay static/ISR.
  const [categories, brands, home] = await Promise.all([getCategories(), getBrands(), getHomepage()]);
  // The two menus from "Ana Sayfa Düzenleme", pointed at the catalog as it
  // stands (see lib/storefrontNav).
  const menu = resolveNav(home.navigation.top, categories ?? [], brands ?? []);
  const sidebar = resolveNav(home.navigation.sidebar, categories ?? [], brands ?? []);

  return (
    <>
      {/* Shown to an export account on its first page after signing in, and
          not dismissable any other way. Renders nothing for everyone else. */}
      <ExportNotice />
      {/* Module 1: the welcome / special-day strip, above everything. */}
      <TopBanner />
      {/* "Açılış duyurusu": once per visitor while the admin has it on. */}
      <AnnouncementPopup />
      {/* A kafe, toptan or bayi account's welcome: once per browser session.
          Renders nothing for guests and retail customers. */}
      <B2BWelcome />
      <Navbar categories={sidebar} links={menu} shelves={shelvesOf(categories ?? [], brands ?? [])} />
      {children}
      {home.sections.footer && <SiteFooter footer={home.footer} />}
      {/* The phone's bottom bar, with the room it takes kept free under the
          page so the footer's last line scrolls clear of it; and the search
          sheet its "Ara" opens. */}
      <MobileTabBar />
      <SearchSheet />
      {/* "… sepete eklendi · Sepete Git", for whatever added it. */}
      <CartToast />
      {/* WhatsApp, in the bottom corner of every page but the basket and checkout. */}
      <FloatingWhatsApp />
      {/* "Yılbaşı Kar Efekti" (Parametreler): renders nothing while switched
          off, with reduced motion, and on the basket and payment steps. */}
      <SnowEffect />
    </>
  );
}
