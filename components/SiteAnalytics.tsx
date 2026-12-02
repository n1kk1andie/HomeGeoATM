"use client";

import { Analytics } from "@vercel/analytics/react";
import { useEffect, useState } from "react";
import { analyticsOn } from "@/lib/privacyTrust";

/**
 * Vercel Web Analytics, unless the visitor turned Analytics off in the
 * Privacy & Trust panel (cookie pz_analytics=off, lib/privacyTrust.ts): then
 * its script is not loaded at all. If they turn it off on this page, what it
 * would still send is dropped.
 */
export default function SiteAnalytics() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(analyticsOn(document.cookie)), []);
  if (!on) return null;
  return <Analytics beforeSend={(e) => (analyticsOn(document.cookie) ? e : null)} />;
}
