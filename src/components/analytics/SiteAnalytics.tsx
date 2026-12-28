"use client";

import { useEffect } from "react";

import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { MicrosoftClarity } from "@/components/analytics/MicrosoftClarity";
import { usePagePath } from "@/components/i18n/navigation";
import { isPrivateLink, leaveWithFullLoad } from "@/lib/privateLink";

/**
 * Google Analytics and Microsoft Clarity, on every page but those a one-time
 * link opens, whose address is a key (lib/privateLink). The ids come from the
 * layout: which deployment measures is read on the server (lib/analytics).
 */
export function SiteAnalytics({ gaId, clarityId }: { gaId: string | null; clarityId: string | null }) {
  const privateLink = isPrivateLink(usePagePath());
  useEffect(() => (privateLink ? leaveWithFullLoad() : undefined), [privateLink]);
  if (privateLink) return null;
  return (
    <>
      {gaId && <GoogleAnalytics id={gaId} />}
      {clarityId && <MicrosoftClarity projectId={clarityId} />}
    </>
  );
}
