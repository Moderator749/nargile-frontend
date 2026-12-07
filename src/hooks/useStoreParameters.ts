"use client";

import { useEffect, useState } from "react";

import { DEFAULT_STORE_PARAMETERS, fetchStoreParameters } from "@/lib/settingsApi";
import type { StoreParameters } from "@/types";

/** How long one read serves every component that asks (the banner, the dock, the cart…). */
const SHARED_FOR_MS = 60_000;

let shared: { at: number; read: Promise<StoreParameters> } | null = null;
/** The last answer, so a component mounted later starts on it, not on the defaults. */
let latest: StoreParameters | null = null;

/**
 * One read of /settings/parameters for every caller within SHARED_FOR_MS: a
 * page that mounts the top banner, the perks and the cart asked three times
 * (2026-12-07). A failed read is forgotten at once, so the next caller tries again.
 */
export function readStoreParameters(): Promise<StoreParameters> {
  const now = Date.now();
  if (!shared || now - shared.at > SHARED_FOR_MS) {
    const read = fetchStoreParameters().then((params) => (latest = params));
    shared = { at: now, read };
    read.catch(() => {
      if (shared?.read === read) shared = null;
    });
  }
  return shared.read;
}

/**
 * The shop's commercial rules ("Parametreler"), as currently set in the panel.
 *
 * Like `useIstanbulFreeMinimum`, it starts on the defaults the server falls
 * back to (or the answer already read), so whatever quotes a figure renders at
 * its final size straight away, and a failed read leaves the defaults in
 * place. Read at most once a minute however many components ask, so a change
 * in the panel shows within a minute; the server applies the live rules to the
 * cart either way.
 */
export function useStoreParameters(): StoreParameters {
  const [params, setParams] = useState(latest ?? DEFAULT_STORE_PARAMETERS);

  useEffect(() => {
    let live = true;
    readStoreParameters()
      .then((p) => {
        if (live) setParams(p);
      })
      .catch(() => {
        // Non-critical: the defaults stand, and the server enforces the real rules.
      });
    return () => {
      live = false;
    };
  }, []);

  return params;
}
