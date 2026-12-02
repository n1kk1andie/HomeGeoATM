// The footer links GeoATM's own Privacy Policy and Terms of Use, the
// Tumblehill Trust Center and its service Status page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const footer = readFileSync(new URL("../components/SiteFooter.tsx", import.meta.url), "utf8");
const en = JSON.parse(readFileSync(new URL("../messages/en.json", import.meta.url), "utf8")).footer;

test("footer: Privacy, Terms, Trust Center and Status, to the right places", () => {
  for (const [key, label, href] of [
    ["privacy", "Privacy Policy", "https://geoatm.app/legal/GeoATM-Privacy-Policy.pdf"],
    ["terms", "Terms of Use", "https://geoatm.app/legal/GeoATM-Terms-of-Use.pdf"],
    ["trustCenter", "Trust Center", "https://www.tumblehillholdings.com/trust"],
    ["serviceStatus", "Status", "https://www.tumblehillholdings.com/trust/status"],
  ]) {
    assert.ok(footer.includes(`{ label: t("${key}"), href: "${href}" }`), key);
    assert.equal(en[key], label);
  }
});
