/* GeoATM & GeoEV service status — home.geoatm.app/status
 * GeoATM's and GeoEV's apps and websites, from the monitor the Tumblehill
 * status page reads, in GeoATM's look (lib/trustFeed.ts). Read on the server
 * and cached for a minute. */
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StatusBoard from "@/components/trust/StatusBoard";
import { getStatus, getTrustFeed } from "@/lib/trustFeed";
import "@/components/trust/trust.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statusPage");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: { canonical: "/status" },
    openGraph: {
      title: `${t("title")} · GeoATM`, description: t("metaDescription"), siteName: "GeoATM", url: "/status", type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "GeoATM — Know where cash is, before you go" }],
    },
  };
}

export default async function StatusPage() {
  const [view, feed] = await Promise.all([getStatus(), getTrustFeed()]);
  return (
    <>
      <SiteHeader current="status" />
      <StatusBoard view={view} feed={feed} />
      <SiteFooter />
    </>
  );
}
