"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/store/useAuthStore";
import { useNotifications } from "@/store/useNotifications";

/** How often the badge asks again while the tab is open and visible. */
const EVERY_MS = 120_000;

/**
 * Keeps the unread count fresh for a signed-in account (not a guest checkout):
 * once on sign-in, every two minutes while the tab is visible, and whenever
 * the tab comes back into view. Signed out, it is 0.
 */
export function useNotificationPolling() {
  const token = useAuthStore((s) => s.token);
  const guest = useAuthStore((s) => !!s.user?.is_guest);
  const refresh = useNotifications((s) => s.refresh);
  const setUnread = useNotifications((s) => s.setUnread);

  useEffect(() => {
    if (!token || guest) {
      setUnread(0);
      return;
    }
    void refresh();
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = window.setInterval(tick, EVERY_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [token, guest, refresh, setUnread]);
}
