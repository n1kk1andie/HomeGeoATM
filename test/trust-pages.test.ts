// /trust and /status: this site's own Trust Center and service status, fed
// from the one central source (lib/trustFeed.ts). The answers are read field
// by field, so only what the page expects, with safe links, gets through;
// the status page shows GeoATM's and GeoEV's services only.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BRAND, STATUS_IDS, feedUrl, parseFeed, parseStatus, safeHref, statusUrl } from "../lib/trustFeed.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// The feed's shape, as /api/trust/content?for=geo sends it (tumblehill-holdings src/lib/trust/feed.ts).
const feed = (over: Record<string, unknown> = {}) => ({
  version: 1,
  brand: "geo",
  name: "GeoATM & GeoEV",
  title: "GeoATM & GeoEV Trust Center",
  intro: "How GeoATM and GeoEV protect the people and organisations who use them.",
  reviewed: { text: "1 December 2026", iso: "2026-12-01" },
  verificationNote: "Nothing on this page is independently verified yet.",
  legend: { intro: "Every statement carries one of three labels:", internal: "a", independent: "b", planned: "c" },
  assuranceLabels: { internal: "Internally assessed", independent: "Independently verified", planned: "Not yet verified" },
  parts: [
    {
      id: "corporate-governance",
      entity: "Tumblehill Holdings",
      title: "Corporate governance",
      heading: "Tumblehill Holdings: corporate governance",
      intro: "x",
      sections: [
        {
          id: "data-privacy",
          number: 2,
          title: "Data privacy",
          blocks: [
            { type: "claims", claims: [{ text: "Customer data is used only to provide the service.", assurance: "internal" }, { text: "bad", assurance: "certified" }] },
            { type: "text", text: ["Questions: ", { text: "privacy@pulsus.tech", href: "mailto:privacy@pulsus.tech" }, { text: "evil", href: "javascript:alert(1)" }, { text: "request", to: "request-access" }, { text: "x", to: "/admin" }] },
            { type: "legal", products: [{ name: "GeoATM", links: [{ label: "Privacy Policy", href: "https://www.geoatm.app/privacy" }, { label: "Bad", href: "http://insecure.example" }] }] },
            { type: "script", html: "<script>alert(1)</script>" },
          ],
        },
      ],
    },
  ],
  requestAccess: { method: "email", email: "nexus@tumblehillholdings.com", href: "mailto:nexus@tumblehillholdings.com?subject=Trust%20Center%20document%20request", heading: "Email us", howTo: "h", review: "r", documents: [{ title: "Detailed QA report", description: "d" }] },
  status: { for: "geo", maintenance: [], noMaintenance: "No maintenance is scheduled.", serviceLevels: null },
  links: { trustCenter: "https://www.tumblehillholdings.com/trust", status: "https://www.tumblehillholdings.com/trust/status" },
  ...over,
});

const IDS: [string, string][] = [
  ...["platform", "risk", "cx", "explore"].map((id): [string, string] => [id, "pulsus"]),
  ["geoatm", "geo"], ["geoev", "geo"],
  ...["corporate", "pulsus-site", "geoatm-home", "geoev-home", "astrum"].map((id): [string, string] => [id, "websites"]),
];
const status = (down: string[] = [], stale = false) => ({
  version: 1,
  checkedAt: "2026-12-02T19:30:14.998Z",
  stale,
  intervalMinutes: 15,
  dates: ["2026-12-01", "2026-12-02"],
  overall: down.length ? "down" : "operational",
  groups: [{ id: "pulsus", name: "Pulsus apps" }, { id: "geo", name: "Geo apps" }, { id: "websites", name: "Websites" }],
  components: IDS.map(([id, group]) => ({ id, name: id, group, state: down.includes(id) ? "down" : "operational", uptime: { h24: 100, d7: 99.5, d90: 99.9 }, daily: { uptime: [100, 98], state: ["operational", down.includes(id) ? "down" : "operational"] } })),
  incidents: [
    { component: "cx", name: "Pulsus CX", state: "degraded", start: "2026-12-02T12:00:17.396Z", end: "2026-12-02T12:30:15.613Z", minutes: 30 },
    { component: "geoev", name: "GeoEV", state: "down", start: "2026-12-02T13:00:00.000Z", end: null, minutes: 45 },
  ],
});

test("the feed is the Geo view, rebuilt from known fields with safe links only", () => {
  const f = parseFeed(feed());
  assert.ok(f);
  assert.equal(BRAND, "geo");
  assert.equal(f.title, "GeoATM & GeoEV Trust Center");
  const blocks = f.parts[0].sections[0].blocks;
  assert.equal(blocks.length, 3, "the unknown block is dropped");
  assert.deepEqual(blocks[0], { type: "claims", claims: [{ text: "Customer data is used only to provide the service.", assurance: "internal" }] });
  assert.deepEqual(blocks[1], { type: "text", text: ["Questions: ", { text: "privacy@pulsus.tech", href: "mailto:privacy@pulsus.tech" }, "evil", { text: "request", to: "request-access" }, "x"], assurance: undefined });
  assert.deepEqual(blocks[2], { type: "legal", products: [{ name: "GeoATM", links: [{ label: "Privacy Policy", href: "https://www.geoatm.app/privacy" }] }] });
  assert.doesNotMatch(JSON.stringify(f), /javascript:|<script|http:\/\//);
});

test("a feed for another brand, another version or without its request route is not shown", () => {
  assert.equal(parseFeed(feed({ brand: "pulsus" })), null);
  assert.equal(parseFeed(feed({ version: 2 })), null);
  assert.equal(parseFeed(feed({ requestAccess: { email: "x@y.z", href: "https://evil.example" } })), null);
  assert.equal(parseFeed(null), null);
  assert.equal(parseFeed("<html>"), null);
});

test("links: https, mailto or a place on the page", () => {
  for (const ok of ["https://www.geoatm.app/privacy", "mailto:security@pulsus.tech", "#data-privacy"]) assert.ok(safeHref(ok), ok);
  for (const bad of ["javascript:alert(1)", "http://x.example", "data:text/html,1", "//evil.example", "/admin", "https://u:p@x.example", "#a b", ""]) assert.equal(safeHref(bad), null, bad);
});

test("the status page shows GeoATM's and GeoEV's services only, with their incidents", () => {
  assert.deepEqual(STATUS_IDS, ["geoatm", "geoatm-home", "geoev", "geoev-home"]);
  const v = parseStatus(status(["risk"]));
  assert.ok(v);
  assert.deepEqual(v.components.map((c) => c.id).sort(), ["geoatm", "geoatm-home", "geoev", "geoev-home"]);
  assert.deepEqual(v.groups.map((g) => g.name), ["Geo apps", "Websites"]);
  assert.equal(v.overall, "operational", "a Pulsus outage is not GeoATM's");
  assert.deepEqual(v.incidents.map((i) => i.component), ["geoev"]);
  assert.equal(v.incidents[0].ongoing, true);
  assert.equal(parseStatus(status(["geoev-home"]))!.overall, "down");
  assert.equal(parseStatus(status([], true))!.overall, "unknown");
  assert.deepEqual(v.components[0].daily, { uptime: [100, 98], state: ["operational", "operational"] });
});

test("a status answer that doesn't read is not shown", () => {
  assert.equal(parseStatus({ version: 2 }), null);
  assert.equal(parseStatus({ ...status(), components: status().components.filter((c) => c.group === "pulsus") }), null);
  assert.equal(parseStatus(null), null);
});

test("both are read from the central source; a local stand-in only on this machine", () => {
  const saved = { ...process.env };
  try {
    delete process.env.TRUST_FEED_URL;
    delete process.env.STATUS_FEED_URL;
    assert.equal(feedUrl(), "https://www.tumblehillholdings.com/api/trust/content?for=geo&rev=2");
    assert.equal(statusUrl(), "https://executive.pulsus.tech/api/public/status?for=geo");
    process.env.TRUST_FEED_URL = "http://localhost:3100/api/trust/content?for=geo";
    assert.equal(feedUrl(), "http://localhost:3100/api/trust/content?for=geo");
    process.env.VERCEL = "1";
    assert.equal(feedUrl(), "https://www.tumblehillholdings.com/api/trust/content?for=geo&rev=2");
    process.env.STATUS_FEED_URL = "http://evil.example/status";
    assert.equal(statusUrl(), "https://executive.pulsus.tech/api/public/status?for=geo");
  } finally {
    process.env = saved;
  }
});

test("the pages: canonical to themselves, in the sitemap, with the site's header and footer", () => {
  for (const [path, comp] of [["trust", "TrustCenter"], ["status", "StatusBoard"]]) {
    const page = read(`app/${path}/page.tsx`);
    assert.ok(page.includes(`canonical: "/${path}"`), path);
    for (const s of ["<SiteHeader", "<SiteFooter />", `<${comp} `]) assert.ok(page.includes(s), `${path}: ${s}`);
    assert.ok(read("app/sitemap.ts").includes("`${BASE}/" + path + "`"), `${path} in the sitemap`);
  }
  const trust = read("components/trust/TrustCenter.tsx");
  assert.ok(trust.includes('{t("partOf")} · <a href={FULL_TRUST_CENTER}>{t("fullTrustCenter")}'));
  assert.ok(read("components/trust/StatusBoard.tsx").includes("<a href={ALL_SERVICES}>"));
  const en = JSON.parse(read("messages/en.json"));
  assert.equal(en.trustCenter.partOf, "Part of Tumblehill Holdings");
  assert.equal(en.trustCenter.fullTrustCenter, "Full Trust Center");
  assert.equal(en.statusPage.allServices, "View all Tumblehill services");
  assert.equal(en.trustCenter.title, "GeoATM & GeoEV Trust Center");
});
