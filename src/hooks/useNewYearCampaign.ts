"use client";

import { useEffect, useState } from "react";

import { newYearCampaignOpen, nextCampaignChange } from "@/lib/newYearCampaign";

/**
 * Whether the Yılbaşı 2027 gift is on, turning over by itself at both ends on a
 * page left open. False with the HTML (every page is built ahead), so nothing a
 * search engine reads changes.
 */
export function useNewYearCampaign(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const now = Date.now();
      setOpen(newYearCampaignOpen(now));
      const next = nextCampaignChange(now);
      // A day at most, as a timer cannot hold weeks.
      if (next !== null) timer = setTimeout(look, Math.min(next - now + 50, 86_400_000));
    };
    timer = setTimeout(look, 0);
    return () => clearTimeout(timer);
  }, []);

  return open;
}
