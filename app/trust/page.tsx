/* GeoATM & GeoEV Trust Center — home.geoatm.app/trust
 * The part of the Tumblehill Trust Center that applies to GeoATM and GeoEV,
 * in GeoATM's look. The content is edited once, on the Tumblehill website,
 * and read here on the server (lib/trustFeed.ts); nothing is written here. */
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import TrustCenter from "@/components/trust/TrustCenter";
import { getTrustFeed } from "@/lib/trustFeed";
import "@/components/trust/trust.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("trustCenter");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: { canonical: "/trust" },
    openGraph: {
      title: `${t("title")} · GeoATM`, description: t("metaDescription"), siteName: "GeoATM", url: "/trust", type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "GeoATM — Know where cash is, before you go" }],
    },
  };
}

export default async function TrustPage() {
  const feed = await getTrustFeed();
  return (
    <>
      <SiteHeader current="trust" />
      <TrustCenter feed={feed} />
      <SiteFooter />
    </>
  );
}
