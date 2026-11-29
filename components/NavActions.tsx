import { getTranslations } from "next-intl/server";
import { IconExternal } from "@/components/icons";
import LanguagePicker from "@/components/LanguagePicker";

// The actions in every GeoATM page header: the language picker, the public ATM
// finder for everyone (not on the operators page), and the operator portal's sign-in.
// All stay visible on phones.
export const APP_URL = "https://geoatm.app";
export const SIGN_IN_URL = "https://admin.geoatm.app/signin";

/**
 * On the operators page the public finder isn't offered: operator sign-in is
 * the one action. Elsewhere the finder leads and the sign-in is labelled as the
 * operators', so nobody takes it for a consumer login.
 */
export default async function NavActions({ operators = false }: { operators?: boolean }) {
  const t = await getTranslations("nav");
  return (
    <div className="nav-actions">
      <LanguagePicker compact className="nav-lang" label={t("language")} />
      {!operators && (
        <a className="btn btn-red nav-cta" href={APP_URL} target="_blank" rel="noopener noreferrer">
          {t("open")} <IconExternal />
        </a>
      )}
      <a className={`btn ${operators ? "btn-red" : "btn-outline"} nav-cta`} href={SIGN_IN_URL} target="_blank" rel="noopener noreferrer">
        {t("operatorSignIn")}
      </a>
    </div>
  );
}
