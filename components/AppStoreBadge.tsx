import { getTranslations } from "next-intl/server";

// "Download on the App Store", styled like PlayBadge (the site's rounded
// button) with Apple's logo, linking to the GeoATM listing. The same button
// as GeoEV's home site.
export const APP_STORE_URL = "https://apps.apple.com/app/id6840096942";

export default async function AppStoreBadge({ small = false, className }: { small?: boolean; className?: string }) {
  const t = await getTranslations("footer");
  return (
    <a
      className={`btn btn-outline play-btn${small ? " play-btn-sm" : ""}${className ? ` ${className}` : ""}`}
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {/* Named by its visible text ("Download on the App Store"). */}
      <img src="/apple-logo.svg" alt="" aria-hidden="true" />
      <span className="play-txt">
        <small>{t("appStoreTop")}</small>
        <b>App Store</b>
      </span>
    </a>
  );
}
