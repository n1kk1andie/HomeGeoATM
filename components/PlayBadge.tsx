import { getTranslations } from "next-intl/server";

// Google's official "Get it on Google Play" badge (unaltered, clear space
// built in), linking to the GeoATM listing.
export const PLAY_URL = "https://play.google.com/store/apps/details?id=app.GeoATM";

export default async function PlayBadge({ small = false, className }: { small?: boolean; className?: string }) {
  const t = await getTranslations("footer");
  return (
    <a
      className={`play-badge${small ? " play-badge-sm" : ""}${className ? ` ${className}` : ""}`}
      href={PLAY_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img src="/google-play-badge.png" alt={t("playAlt")} width={646} height={250} />
    </a>
  );
}
