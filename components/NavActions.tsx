import { getTranslations } from "next-intl/server";
import { IconExternal } from "@/components/icons";
import LanguagePicker from "@/components/LanguagePicker";
import NavMenu from "@/components/NavMenu";

// The actions in every GeoATM page header: the language picker, the public ATM
// finder for everyone (not on the operators page), and the operator portal's sign-in.
// All stay visible on phones.
export const APP_URL = "https://geoatm.app";
export const SIGN_IN_URL = "https://admin.geoatm.app/signin";

/** On the operators page the public finder isn't offered; sign-in is the one action there. */
/** `links` are the page links, offered in a menu on narrow screens where the link row is hidden. */
export default async function NavActions({ operators = false, links = [] }: { operators?: boolean; links?: { href: string; label: string; on?: boolean }[] }) {
  const t = await getTranslations("nav");
  return (
    <div className="nav-actions">
      {links.length > 0 && <NavMenu items={links} label={t("menu")} />}
      <LanguagePicker compact className="nav-lang" label={t("language")} />
      {!operators && (
        <a className="btn btn-red nav-cta" href={APP_URL} target="_blank" rel="noopener noreferrer">
          {t("open")} <IconExternal />
        </a>
      )}
      <a className="btn btn-outline nav-cta" href={SIGN_IN_URL} target="_blank" rel="noopener noreferrer">
        {t("signIn")}
      </a>
    </div>
  );
}
