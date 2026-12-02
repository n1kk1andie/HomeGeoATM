// The floating Privacy & Trust panel and the Analytics opt-out.
//
// public/privacy-widget.js is shared, byte for byte, with n1kk1andie/Pulsus-about,
// kemar2019/tumblehill-holdings and n1kk1andie/GEOATM (home.geoev.app); see the
// SYNC NOTE at its top. It draws the panel (data-site="geoatm": GeoATM's
// colours, its privacy policy) and, when a visitor switches Analytics off,
// sets the cookie pz_analytics=off for all of geoatm.app.
//
// With that cookie set, neither analytics loads on this site:
//  - COUNTER_LOADER replaces the old <script src=".../t.js" async> tag: it
//    loads the Pulsus visit counter unless the cookie is set. It is the same
//    code the Pulsus and Tumblehill pages use.
//  - components/SiteAnalytics.tsx renders Vercel Web Analytics only when
//    analyticsOn(), and drops anything it would still send after a switch-off.
// Do Not Track and Global Privacy Control are still handled by t.js itself.

export const PRIVACY_TRUST_SRC = "/privacy-widget.js";
export const PRIVACY_TRUST_SITE = "geoatm";

export const COUNTER_LOADER =
  '/* Pulsus visit counter (executive.pulsus.tech/t.js). Not loaded if Analytics was turned off in the Privacy & Trust panel: cookie pz_analytics=off, see privacy-widget.js. */(function(d){if(/(?:^|;\\s*)pz_analytics=off(?:;|$)/.test(d.cookie))return;var s=d.createElement("script");s.src="https://executive.pulsus.tech/t.js";s.async=true;d.head.appendChild(s)})(document);';

/** False when the cookie header says Analytics was turned off (the same test as the loader and the panel). */
export function analyticsOn(cookie: string | null | undefined): boolean {
  return !/(?:^|;\s*)pz_analytics=off(?:;|$)/.test(String(cookie ?? ""));
}
