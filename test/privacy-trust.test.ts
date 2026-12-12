// Privacy & Trust: the floating panel on home.geoatm.app, and the Analytics
// opt-out that stops both the Pulsus visit counter and Vercel Web Analytics.
//  - public/privacy-widget.js is the same file as in Pulsus-about,
//    tumblehill-holdings and GEOATM (apps/ev-home); see the SYNC NOTE at its
//    top. All four repos pin the same SHA-256 below; set
//    PRIVACY_TRUST_OTHER=<path to another copy> to compare two files directly.
//  - The choice is the cookie pz_analytics=off for all of geoatm.app.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { COUNTER_LOADER, PRIVACY_TRUST_SITE, PRIVACY_TRUST_SRC, analyticsOn } from "../lib/privacyTrust.ts";

const PRIVACY_TRUST_SHA256 = "9f28d4980de852ba225841e8f0b836dc4d8b2fb06bc2be15b4e358eb33e4b16d";
// Byte for byte the loader in Pulsus-about (tests/privacy-trust.test.mjs) and tumblehill-holdings (src/lib/privacyTrust.ts).
const SHARED_LOADER =
  '/* Pulsus visit counter (executive.pulsus.tech/t.js). Not loaded if Analytics was turned off in the Privacy & Trust panel: cookie pz_analytics=off, see privacy-widget.js. */(function(d){if(/(?:^|;\\s*)pz_analytics=off(?:;|$)/.test(d.cookie))return;var s=d.createElement("script");s.src="https://executive.pulsus.tech/t.js";s.async=true;d.head.appendChild(s)})(document);';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const widgetFile = readFileSync(new URL("../public/privacy-widget.js", import.meta.url));
const widgetSrc = widgetFile.toString("utf8");

type Added = { src?: string; async?: boolean };
function runLoader(cookie: string, navigator: Record<string, unknown> = {}): Added[] {
  const added: Added[] = [];
  const document = { cookie, createElement: () => ({}), head: { appendChild: (s: Added) => added.push(s) } };
  vm.runInNewContext(COUNTER_LOADER, { document, navigator, window: { navigator } });
  return added;
}
type Api = {
  cookieName: string;
  cookieDomain(h: string): string;
  cookieString(h: string, off: boolean, secure: boolean): string;
  analyticsOff(c: string): boolean;
  statusLine(j: unknown, site: string): string;
};
function loadWidget(): Api {
  const window: Record<string, unknown> = { location: { hostname: "home.geoatm.app", protocol: "https:" }, navigator: {} };
  window.window = window;
  vm.runInNewContext(widgetSrc, { window, document: { currentScript: null, cookie: "", readyState: "complete" }, navigator: window.navigator, setTimeout, clearTimeout });
  return window.PrivacyTrust as Api;
}
/** The geoatm entry of SITES in the widget, as text. */
function siteConfig(name: string): string {
  const m = widgetSrc.match(new RegExp(`\\n    ${name}: \\{\\n([\\s\\S]*?)\\n    \\}`));
  assert.ok(m, name);
  return m[1];
}

// A browser's cookie rules, enough for Domain, Max-Age and Secure.
function jar() {
  const list: { name: string; value: string; domain: string; hostOnly: boolean }[] = [];
  return {
    set(url: string, header: string) {
      const u = new URL(url);
      const [nv, ...attrs] = header.split(/;\s*/);
      const name = nv.slice(0, nv.indexOf("=")), value = nv.slice(nv.indexOf("=") + 1);
      const a = Object.fromEntries(attrs.map((x) => [x.split("=")[0].toLowerCase(), x.split("=")[1] ?? "true"]));
      const domain = a.domain ? a.domain.replace(/^\./, "") : null;
      if (domain && u.hostname !== domain && !u.hostname.endsWith("." + domain)) return;
      if (a.secure && u.protocol !== "https:") return;
      const i = list.findIndex((c) => c.name === name && c.domain === (domain ?? u.hostname));
      if (i >= 0) list.splice(i, 1);
      if (Number(a["max-age"]) > 0) list.push({ name, value, domain: domain ?? u.hostname, hostOnly: !domain });
    },
    header(url: string) {
      const h = new URL(url).hostname;
      return list.filter((c) => (c.hostOnly ? h === c.domain : h === c.domain || h.endsWith("." + c.domain))).map((c) => `${c.name}=${c.value}`).join("; ");
    },
  };
}

// ── The shared file ─────────────────────────────────────────────────────────
// The status answer's real shape (groups and component ids as /api/public/status sends them).
const STATUS_IDS: [string, string][] = [
  ...["platform", "panorama", "risk", "quality", "tech", "accord", "talent", "cash", "recon", "communique", "cx", "connect", "track", "explore"].map((id): [string, string] => [id, "pulsus"]),
  ["geoatm", "geo"], ["geoev", "geo"],
  ...["corporate", "pulsus-site", "geoatm-home", "geoev-home", "astrum"].map((id): [string, string] => [id, "websites"]),
];
const answer = (down: string[] = [], stale = false) => ({
  groups: [{ id: "pulsus", name: "Pulsus apps" }, { id: "geo", name: "Geo apps" }, { id: "websites", name: "Websites" }],
  components: STATUS_IDS.map(([id, group]) => ({ id, group, state: down.includes(id) ? "down" : "operational" })),
  stale,
});

test("privacy-widget.js matches the pinned copy shared with Pulsus-about, tumblehill-holdings and GEOATM", () => {
  const sha = createHash("sha256").update(widgetFile).digest("hex");
  assert.equal(sha, PRIVACY_TRUST_SHA256, "changed? copy it to the other three repos (see its SYNC NOTE) and update the pin in all four");
  assert.match(widgetSrc, /SYNC NOTE/);
  for (const r of ["kemar2019/tumblehill-holdings", "n1kk1andie/Pulsus-about", "n1kk1andie/HomeGeoATM", "n1kk1andie/GEOATM"]) assert.ok(widgetSrc.includes(r), r);
  const other = process.env.PRIVACY_TRUST_OTHER;
  if (other) assert.equal(readFileSync(other, "utf8"), widgetSrc);
});

test("GeoATM's panel: its privacy policy, the Trust Center, Status and the live status line", () => {
  const cfg = siteConfig("geoatm");
  assert.match(cfg, /privacy: "https:\/\/www\.geoatm\.app\/privacy"/);
  assert.match(cfg, /liveStatus: true/);
  assert.match(cfg, /analytics: COUNTER_AND_VERCEL/);
  assert.match(widgetSrc, /COUNTER_AND_VERCEL = "Our own visit counter and Vercel Web Analytics count page views/);
  assert.ok(!/Pulsus/.test(cfg) && !/Pulsus visit counter/.test(widgetSrc), "no Pulsus in what the Geo home page shows");
  assert.ok(widgetSrc.includes('TRUST = "https://www.tumblehillholdings.com/trust"'));
  assert.ok(widgetSrc.includes('STATUS_PAGE = TRUST + "/status"'));
  assert.ok(widgetSrc.includes(":host([data-site=geoatm]){--bg:#fff;--tx:#122036;"), "navy and red");
  assert.equal(PRIVACY_TRUST_SITE, "geoatm");
});

test("GeoATM's panel lists the site's real storage, and nothing about Nexus or other services", () => {
  const cfg = siteConfig("geoatm");
  const names = [...cfg.matchAll(/\["([^"]+)", "(Cookie|Local storage|Cookie and local storage)"/g)].map((m) => m[1]);
  assert.deepEqual(names, ["pz_analytics", "tl-lang"]);
  assert.doesNotMatch(cfg, /services:|Nexus|Stripe|Lemon/);
  assert.doesNotMatch(widgetSrc, /Services we use/);
});

// ── The page ────────────────────────────────────────────────────────────────
test("the layout loads the counter through the shared loader, Vercel Analytics through the gate, and the button", () => {
  const layout = read("app/layout.tsx");
  assert.equal(COUNTER_LOADER, SHARED_LOADER);
  assert.ok(layout.includes("<script dangerouslySetInnerHTML={{ __html: COUNTER_LOADER }} />"));
  assert.ok(layout.includes("<script src={PRIVACY_TRUST_SRC} data-site={PRIVACY_TRUST_SITE} defer />"));
  assert.equal(PRIVACY_TRUST_SRC, "/privacy-widget.js");
  assert.ok(layout.includes("<SiteAnalytics />"));
  assert.doesNotMatch(layout, /<Analytics\b|@vercel\/analytics/, "Vercel Analytics only through SiteAnalytics");
  assert.doesNotMatch(layout, /src="https:\/\/executive\.pulsus\.tech\/t\.js"/, "no bare t.js tag");
  const gate = read("components/SiteAnalytics.tsx");
  assert.ok(gate.includes("useEffect(() => setOn(analyticsOn(document.cookie)), []);"));
  assert.ok(gate.includes("if (!on) return null;"));
  assert.ok(gate.includes("beforeSend={(e) => (analyticsOn(document.cookie) ? e : null)}"));
});

// ── The opt-out ─────────────────────────────────────────────────────────────
test("by default the visit counter and Vercel Analytics load", () => {
  assert.deepEqual(runLoader(""), [{ src: "https://executive.pulsus.tech/t.js", async: true }]);
  assert.equal(analyticsOn(""), true);
  for (const c of ["tl-lang=es", "pz_analytics=on", "my_pz_analytics=off"]) {
    assert.equal(runLoader(c).length, 1, c);
    assert.equal(analyticsOn(c), true, c);
  }
});

test("neither loads after Analytics is turned off", () => {
  for (const c of ["pz_analytics=off", "tl-lang=es; pz_analytics=off", "pz_analytics=off; tl-lang=es", "a=1;pz_analytics=off;b=2"]) {
    assert.equal(runLoader(c).length, 0, c);
    assert.equal(analyticsOn(c), false, c);
  }
});

test("Do Not Track and Global Privacy Control work as before: left to t.js", () => {
  assert.equal(runLoader("", { globalPrivacyControl: true, doNotTrack: "1" }).length, 1);
  assert.doesNotMatch(COUNTER_LOADER, /doNotTrack|globalPrivacyControl/);
});

test("the widget, the loader and the Vercel gate read the cookie the same way", () => {
  const pt = loadWidget();
  for (const c of ["", "pz_analytics=off", "x=1; pz_analytics=off", "pz_analytics=on", "my_pz_analytics=off"]) {
    assert.equal(pt.analyticsOff(c), runLoader(c).length === 0, c);
    assert.equal(pt.analyticsOff(c), !analyticsOn(c), c);
  }
});

test("the choice is one cookie for all of geoatm.app (.geoatm.app), not for other sites", () => {
  const pt = loadWidget();
  assert.equal(pt.cookieDomain("home.geoatm.app"), "geoatm.app");
  assert.equal(pt.cookieDomain("www.geoatm.app"), "geoatm.app");
  assert.equal(pt.cookieDomain("geoatm.app.example.com"), "");
  assert.equal(pt.cookieDomain("localhost"), "");
  const off = pt.cookieString("home.geoatm.app", true, true);
  assert.equal(off, "pz_analytics=off; Path=/; Max-Age=31536000; Domain=geoatm.app; SameSite=Lax; Secure");
  assert.doesNotMatch(off, /HttpOnly/, "the loader and the gate must be able to read it");

  const j = jar();
  j.set("https://home.geoatm.app/", off);
  for (const u of ["https://home.geoatm.app/operators", "https://www.geoatm.app/", "https://geoatm.app/", "https://admin.geoatm.app/"]) {
    assert.equal(runLoader(j.header(u)).length, 0, u);
    assert.equal(analyticsOn(j.header(u)), false, u);
  }
  for (const u of ["https://home.geoev.app/", "https://pulsus.tech/", "https://geoatm.app.example.com/"]) assert.equal(j.header(u), "", u);

  j.set("https://home.geoatm.app/", pt.cookieString("home.geoatm.app", false, true));
  assert.equal(j.header("https://www.geoatm.app/"), "");
  assert.equal(runLoader(j.header("https://home.geoatm.app/")).length, 1);
});

test("the status line reads the public status answer", () => {
  const pt = loadWidget();
  const L = (site: string, down: string[] = [], stale = false) => pt.statusLine(answer(down, stale), site);
  // pulsus.tech: the Pulsus apps and the Pulsus website.
  assert.equal(L("pulsus"), "All Pulsus services operational");
  assert.equal(L("pulsus", ["risk", "cx"]), "2 Pulsus services have issues");
  assert.equal(L("pulsus", ["pulsus-site"]), "1 Pulsus service has issues");
  assert.equal(L("pulsus", ["geoatm", "corporate"]), "All Pulsus services operational");
  // home.geoatm.app and home.geoev.app: their app and their website.
  assert.equal(L("geoatm"), "GeoATM is operational");
  assert.equal(L("geoatm", ["geoatm-home"]), "GeoATM has issues");
  assert.equal(L("geoatm", ["geoev", "risk"]), "GeoATM is operational");
  assert.equal(L("geoev"), "GeoEV is operational");
  assert.equal(L("geoev", ["geoev"]), "GeoEV has issues");
  assert.equal(L("geoev", ["geoatm", "geoatm-home"]), "GeoEV is operational");
  // www.tumblehillholdings.com: by brand, no number.
  assert.equal(L("tumblehill"), "Pulsus \u00b7 Geo \u00b7 Websites: all operational");
  assert.equal(L("tumblehill", ["geoev"]), "Issues: Geo");
  assert.equal(L("tumblehill", ["risk", "astrum"]), "Issues: Pulsus, Websites");
  for (const site of ["pulsus", "geoatm", "geoev", "tumblehill"]) {
    assert.doesNotMatch(L(site), /\d/, site);
    assert.equal(L(site, [], true), "Status may be out of date", site);
    assert.equal(pt.statusLine({ nope: 1 }, site), "", site);
    assert.equal(pt.statusLine(null, site), "", site);
  }
  assert.equal(L("nope"), "");
  // Each brand's panel links its own site's Trust Center and status pages (same site, same tab);
  // the Tumblehill website (none set) links the Tumblehill Trust Center and its whole status page.
  const block = (name: string) => widgetSrc.match(new RegExp(`\\n    ${name}: \\{\\n([\\s\\S]*?)\\n    \\}`))?.[1] ?? "";
  for (const [name, trust, status] of [["pulsus", "/trust/", "/status/"], ["geoatm", "/trust", "/status"], ["geoev", "/trust", "/status"]]) {
    assert.ok(block(name).includes(`trust: "${trust}",`), name);
    assert.ok(block(name).includes(`statusPage: "${status}",`), name);
  }
  assert.doesNotMatch(block("tumblehill"), /trust:|statusPage:|link:/);
  assert.doesNotMatch(widgetSrc, /link: "\?for=/);
  assert.ok(widgetSrc.includes(`'<a class="go" href="' + esc(cfg.trust || TRUST) + '">Visit the Trust Center</a>`));
  assert.ok(widgetSrc.includes(`'<a class="go" href="' + esc(cfg.statusPage || STATUS_PAGE) + '">See system status</a>`));
});

test("the page's Content-Security-Policy lets the panel fetch the status and run", () => {
  const cfg = read("next.config.mjs");
  assert.match(cfg, /"connect-src[^"]*https:\/\/executive\.pulsus\.tech/);
  assert.match(cfg, /"script-src[^"]*'self'/);
});
