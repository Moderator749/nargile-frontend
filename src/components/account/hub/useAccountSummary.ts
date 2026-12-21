"use client";

import { useEffect, useState } from "react";

import { fetchAddressBook } from "@/lib/accountApi";
import { orderCounts } from "@/lib/accountSections";
import { fetchCommunicationPreferences, fetchMyB2BApplication, fetchMyOrders, type CommunicationPreferences } from "@/lib/ordersApi";
import type { B2BApplication } from "@/types";

/** The hub's figures. `undefined` = still asking; `null` = could not be read (the tile says something general). */
export interface AccountSummary {
  orders: { active: number; total: number } | null | undefined;
  addresses: number | null | undefined;
  prefs: CommunicationPreferences | null | undefined;
  business: B2BApplication | null | undefined;
}

const ASKING: AccountSummary = { orders: undefined, addresses: undefined, prefs: undefined, business: undefined };

/**
 * What the tiles and the menu's one-line summaries show: orders on their way,
 * saved addresses, the two campaign switches and the business application.
 * Asked each time the hub is shown (`active`), so a section just saved — an
 * address added — is counted on the way back. Each answer stands on its own:
 * one that fails leaves only its own tile general.
 */
export function useAccountSummary(active: boolean, withBusiness: boolean): AccountSummary {
  const [summary, setSummary] = useState<AccountSummary>(ASKING);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const { signal } = controller;
    const put = (patch: Partial<AccountSummary>) => {
      if (!signal.aborted) setSummary((s) => ({ ...s, ...patch }));
    };
    fetchMyOrders(signal)
      .then((orders) => put({ orders: orderCounts(orders) }))
      .catch(() => put({ orders: null }));
    fetchAddressBook(signal)
      .then((entries) => put({ addresses: entries.length }))
      .catch(() => put({ addresses: null }));
    fetchCommunicationPreferences(signal)
      .then((prefs) => put({ prefs }))
      .catch(() => put({ prefs: null }));
    if (withBusiness) {
      fetchMyB2BApplication(signal)
        .then((business) => put({ business }))
        .catch(() => put({ business: null }));
    }
    return () => controller.abort();
  }, [active, withBusiness]);

  return summary;
}
