import { getTranslations } from "next-intl/server";

// Apple's official "Download on the App Store" badge (the preferred black
// badge, unaltered, from Apple's App Store marketing guidelines), linking to
// the GeoATM listing. Placed before the Google Play badge, as Apple asks.
export const APP_STORE_URL = "https://apps.apple.com/app/id6840096942";

export default async function AppStoreBadge({ small = false, className }: { small?: boolean; className?: string }) {
  const t = await getTranslations("footer");
  return (
    <a
      className={`store-badge${small ? " store-badge-sm" : ""}${className ? ` ${className}` : ""}`}
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img src="/app-store-badge.svg" alt={t("appStoreAlt")} width={120} height={40} />
    </a>
  );
}
