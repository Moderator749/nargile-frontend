"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  Calculator,
  ClipboardList,
  EyeOff,
  FileSpreadsheet,
  FileText,
  House,
  Languages,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  NotebookPen,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Landmark,
  RotateCcw,
  Tablet,
  type LucideIcon, Handshake, MessageSquareText, BookOpenText, Bell } from "lucide-react";

import { OrderAlerts } from "@/components/admin/OrderAlerts";
import { SortableList } from "@/components/admin/SortableList";
import { StaffHome } from "@/components/admin/team/StaffHome";
import { TeamChannel } from "@/components/admin/team/TeamChannel";
import { fetchMe } from "@/lib/authApi";
import { PENDING_CHANGED_EVENT, adminNotificationCounts } from "@/lib/notificationsApi";
import { applySavedOrder, isDefaultOrder } from "@/lib/savedOrder";
import { markInternalTraffic } from "@/lib/consent";
import { isAdminRole, isTeamRole } from "@/lib/roles";
import { useAuthStore } from "@/store/useAuthStore";
import { useTeamChannel } from "@/store/useTeamChannel";
import { useAuthHydrated } from "@/store/useHasHydrated";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Other pages that light this entry up. */
  also?: readonly string[];
  children?: NavItem[];
  /** Offered to the Sistem Yöneticisi only (the server holds the same line). */
  superadmin?: true;
  /** A count beside the label: "Bildirimler"' automatic drafts waiting for approval. */
  badge?: "notifications";
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Genel Bakış", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Siparişler", icon: ClipboardList },
  // Sales and profitability, every table exportable to Excel.
  { href: "/admin/reports", label: "Raporlar", icon: BarChart3 },
  {
    href: "/admin/products",
    label: "Ürünler & Stok",
    icon: Boxes,
    // A category page's own order and the brands are tabs of it
    // ("Kategori Vitrin Sıralaması", "Markalar").
  },
  // The in-store tablet menu (menu.sultannargile.com): BHS / ESN × 25/50/250 GR Var/Yok.
  { href: "/admin/aroma-kiosk", label: "Aroma Kiosk", icon: Tablet },
  // Claude's English and Arabic drafts, waiting to be read and approved.
  // The homepage's English and Arabic texts and Claude's drafts awaiting approval, as two tabs.
  { href: "/admin/translations?sekme=ceviriler", label: "Çeviriler", icon: Languages, also: ["/admin/translations"] },
  { href: "/admin/customers", label: "Müşteriler", icon: Users },
  // The /toptan-satis page's applications (cafés, shops, dealers), by status.
  { href: "/admin/wholesale", label: "Toptan Başvurular", icon: Handshake },
  // Customer reviews: approve before they reach the product page and its stars.
  { href: "/admin/reviews", label: "Yorumlar", icon: MessageSquareText },
  // /rehber: the buying guides.
  { href: "/admin/guides", label: "Rehberler", icon: BookOpenText },
  // The hub; its editors that keep pages of their own light it up too.
  {
    href: "/admin/homepage",
    label: "Ana Sayfa Düzenleme",
    icon: House,
    also: ["/admin/hero", "/admin/promos", "/admin/flash-sales"],
  },
  // The special-day strip and the landing popup.
  { href: "/admin/banner", label: "Duyurular", icon: Megaphone },
  { href: "/admin/bildirimler", label: "Bildirimler", icon: Bell, badge: "notifications" },
  // Bulk SMS / e-mail and the log of everything sent.
  { href: "/admin/communications", label: "SMS & Mail", icon: MessagesSquare },
  // Every threshold the checkout applies, the İstanbul delivery limit included
  // (the old "Teslimat Ayarları" page, /admin/settings, redirects here).
  { href: "/admin/parameters", label: "Parametreler", icon: SlidersHorizontal },
  // Which customer groups may not see which categories, brands and pages.
  { href: "/admin/access-rules", label: "Grup Erişim Kısıtlamaları", icon: EyeOff },
  { href: "/admin/bank-accounts", label: "Banka Hesapları", icon: Landmark },
  { href: "/admin/settings/legal", label: "Sözleşmeler", icon: FileText },
  { href: "/admin/pricing-calculator", label: "Fiyat Hesaplama Cetveli", icon: Calculator },
  // Personal: each admin sees only their own notes.
  { href: "/admin/notes", label: "Not Defteri", icon: NotebookPen },
  { href: "/admin/pricing", label: "Excel Dosya Aktarımı", icon: FileSpreadsheet },
  // Last, so an account it is hidden from keeps the default order (reorder keeps hidden entries at the end).
  { href: "/admin/users", label: "Yöneticiler", icon: ShieldCheck, superadmin: true },
];

/** The menu's order as this admin arranged it, in their browser (no account setting: it is a convenience). */
const NAV_ORDER_KEY = "admin_sidebar_order";
const DEFAULT_NAV_ORDER = NAV.map((item) => item.href);
const NAV_BY_HREF = new Map(NAV.map((item) => [item.href, item]));

function readNavOrder(): string[] {
  try {
    const raw = localStorage.getItem(NAV_ORDER_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    return applySavedOrder(DEFAULT_NAV_ORDER, Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string") : null);
  } catch {
    // Storage blocked or the value garbled: the default order.
    return DEFAULT_NAV_ORDER;
  }
}

function writeNavOrder(order: string[] | null) {
  try {
    if (order) localStorage.setItem(NAV_ORDER_KEY, JSON.stringify(order));
    else localStorage.removeItem(NAV_ORDER_KEY);
  } catch {
    // Kept for this visit only.
  }
}

const NAV_LINK =
  "group flex min-w-0 flex-1 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500";

/**
 * "Kontrol Merkezi": the panel's menu, in the order this admin dragged it
 * into (each row's handle, from `lg`, shown on hover or focus; the keyboard
 * moves a row too). The order lives in this browser (`admin_sidebar_order`)
 * and is applied to the menu as it is today (lib/savedOrder): an entry added
 * in an update takes its default place, one removed is gone. "Sırayı sıfırla"
 * puts the default back. On a phone the menu is a row swiped sideways, in the
 * same order, without handles.
 */
function AdminNav({
  isActive,
  superadmin,
}: {
  isActive: (href: string, exact?: boolean, also?: readonly string[]) => boolean;
  superadmin: boolean;
}) {
  // Rendered only once the page is live in the browser (AdminShell waits for
  // the session), so the saved order is read from the first render.
  const [order, setOrder] = useState<string[]>(() => (typeof window === "undefined" ? DEFAULT_NAV_ORDER : readNavOrder()));
  const items = order.flatMap((href) => NAV_BY_HREF.get(href) ?? []).filter((item) => superadmin || !item.superadmin);
  // "Bildirimler": this admin's own unread (another admin reading one never
  // lowers it). Asked on opening the panel, every two minutes while it is
  // open (a new notification is unread for every admin), and whenever the
  // page changes a read state — taken straight from the answer it carries.
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      adminNotificationCounts()
        .then(({ unread }) => alive && setUnreadNotifications(unread))
        .catch(() => undefined);
    const onChange = (event: Event) => {
      const given = (event as CustomEvent<number | undefined>).detail;
      if (typeof given === "number") setUnreadNotifications(Math.max(0, given));
      else void load();
    };
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 120_000);
    window.addEventListener(PENDING_CHANGED_EVENT, onChange);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener(PENDING_CHANGED_EVENT, onChange);
    };
  }, []);

  function reorder(next: NavItem[]) {
    // An entry this account is not offered keeps its place in the saved order.
    const hidden = order.filter((href) => !next.some((item) => item.href === href));
    const hrefs = [...next.map((item) => item.href), ...hidden];
    setOrder(hrefs);
    writeNavOrder(isDefaultOrder(DEFAULT_NAV_ORDER, hrefs) ? null : hrefs);
  }

  function reset() {
    setOrder(DEFAULT_NAV_ORDER);
    writeNavOrder(null);
  }

  const link = (item: NavItem, sub: boolean) => {
    const { href, label, icon: Icon, exact, also, badge } = item;
    const count = badge === "notifications" ? unreadNotifications : 0;
    const active = isActive(href, exact, also);
    return (
      <Link
        href={href}
        draggable={false}
        aria-current={active ? "page" : undefined}
        className={`${NAV_LINK} ${sub ? "py-2 text-[13px] lg:ps-9" : "py-2.5 text-sm"} ${
          active
            ? "bg-red-50 font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-400"
            : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
        }`}
      >
        <Icon
          className={`${sub ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0 transition-colors ${
            active
              ? "text-red-600 dark:text-red-400"
              : "text-slate-400 group-hover:text-slate-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
          }`}
          aria-hidden
        />
        {label}
        {count > 0 && (
          <span className="ms-auto rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums" aria-label={`${count} okunmamış bildirim`}>
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav aria-label="Yönetim menüsü" className="lg:mt-4">
      <SortableList
        items={items}
        getId={(item) => item.href}
        getLabel={(item) => item.label}
        onReorder={reorder}
        className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:overflow-visible [&::-webkit-scrollbar]:hidden"
        renderItem={(item, handle) => (
          <>
            <div className="group/row flex items-center">
              {link(item, false)}
              {/* The handle, from lg only (the phone's row is swiped, not sorted). */}
              <span className="hidden opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 lg:flex">{handle}</span>
            </div>
            {item.children?.map((child) => (
              <div key={child.href} className="flex">
                {link(child, true)}
              </div>
            ))}
          </>
        )}
      />
      {!isDefaultOrder(DEFAULT_NAV_ORDER, order) && (
        <button
          type="button"
          onClick={reset}
          className="mt-3 hidden w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-red-500 lg:flex dark:text-zinc-500 dark:hover:text-zinc-200"
        >
          <RotateCcw className="h-3 w-3" aria-hidden /> Sırayı sıfırla
        </button>
      )}
    </nav>
  );
}

function Gate({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="max-w-sm text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-red-600 dark:text-red-500" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{body}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </main>
  );
}

/** A staff account's menu: the channel, nothing it would be refused. */
function StaffNav() {
  const setOpen = useTeamChannel((s) => s.setOpen);
  return (
    <nav aria-label="Yönetim menüsü" className="lg:mt-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${NAV_LINK} h-10 w-full bg-red-50 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400`}
      >
        <MessagesSquare className="h-4 w-4 shrink-0" aria-hidden />
        Ekip Kanalı
      </button>
    </nav>
  );
}

/**
 * Client-side gate + chrome for /admin. Real protection is server-side: every
 * admin API call is checked by get_current_admin_user and fails with 401/403.
 *
 * The panel team comes in: the admins to the whole panel, staff to Ekip
 * Kanalı only — the rest of the panel's API is the admins', so a staff
 * account sees the channel's way in on whatever panel page it opens.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  // The persisted profile may be stale (e.g. role changed): refresh it.
  useEffect(() => {
    if (!token) return;
    fetchMe()
      .then((u) => useAuthStore.getState().setUser(u))
      .catch(() => {
        // A 401 logs out via the interceptor; other errors keep the cached profile.
      });
  }, [token]);

  // A browser the team uses the panel in: its storefront visits are tagged as
  // the shop's own traffic for GA4 from now on (lib/consent).
  const team = !!user && isTeamRole(user.role);
  useEffect(() => {
    if (team) markInternalTraffic();
  }, [team]);

  if (!hydrated) return <main className="flex-1" aria-busy />;

  if (!user) {
    return (
      <Gate
        title="Yönetim paneli"
        body="Devam etmek için yönetici hesabınızla giriş yapın."
        action={
          <Link
            href="/login?next=/admin"
            className="inline-flex h-11 items-center rounded-lg bg-red-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-red-500"
          >
            Giriş yap
          </Link>
        }
      />
    );
  }

  if (!isTeamRole(user.role)) {
    return <Gate title="Erişim yetkiniz yok" body="Bu sayfa yalnızca panel ekibine açıktır." />;
  }
  const admin = isAdminRole(user.role);

  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isActive = (href: string, exact?: boolean, also: readonly string[] = []) =>
    (exact ? pathname === href : under(href)) || also.some(under);

  return (
    // Raporlar' wide tables take the desktop's whole width (up to 1680px); the
    // other pages keep the narrower column they were laid out for.
    <div
      className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:py-10 ${
        under("/admin/reports") ? "max-w-[1680px] lg:gap-6" : "max-w-7xl lg:gap-10"
      }`}
    >
      {/* The same card the content area is made of, so navigation sits in the
          layout rather than on top of it: white, a hairline border, soft shadow.
          On a desktop it stays put under the header and, being longer than
          most screens, scrolls on its own inside the window's height (thin
          scrollbar; `overscroll-contain` so reaching its end never scrolls the
          page behind it) — every entry in reach however long the page. */}
      <aside className="scroll-sidebar h-fit rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:max-h-[calc(100dvh-var(--header-height)-3rem)] lg:w-64 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:p-3 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none">
        <p className="hidden px-3 pt-2 pb-2 text-xs font-bold uppercase tracking-wider text-red-600 lg:block dark:text-red-500">
          Kontrol Merkezi
        </p>
        {admin ? <AdminNav isActive={isActive} superadmin={!!user.is_superadmin} /> : <StaffNav />}
      </aside>
      <main className="min-w-0 flex-1">{admin ? children : <StaffHome />}</main>
      <TeamChannel user={user} />
      {admin && <OrderAlerts />}
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export const panelClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:shadow-none";
