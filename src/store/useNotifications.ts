"use client";

import { create } from "zustand";

import { fetchUnreadCount } from "@/lib/notificationsApi";

/**
 * The signed-in customer's unread notification count, shared by the header's
 * badge, the account menu, the phone's tab bar and the notifications page.
 * `useNotificationPolling` (mounted once, in the header) keeps it fresh;
 * the page sets it straight from its own answers.
 */
interface NotificationsState {
  unread: number;
  setUnread: (n: number) => void;
  refresh: () => Promise<void>;
}

export const useNotifications = create<NotificationsState>((set) => ({
  unread: 0,
  setUnread: (unread) => set({ unread: Math.max(0, unread) }),
  refresh: async () => {
    try {
      set({ unread: await fetchUnreadCount() });
    } catch {
      // A failed count leaves the badge as it was; the next tick tries again.
    }
  },
}));
