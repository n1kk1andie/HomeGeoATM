// /operators#claim: where an invitation to claim a free listing lands
// (GeoATM's admin drafts link to https://home.geoatm.app/operators#claim).
// The section says what claiming is and what the Monitor trial shows, and
// its button opens sign-up on the Free plan.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/operators/page.tsx", import.meta.url), "utf8");
const en = JSON.parse(readFileSync(new URL("../messages/en.json", import.meta.url), "utf8")).operators;

test("the operators page has a #claim section, with sign-up on Free and sign-in", () => {
  const start = page.indexOf('id="claim"');
  assert.ok(start > 0, "no #claim section");
  const section = page.slice(start, page.indexOf("</section>", start));
  assert.ok(section.includes("href={`${REGISTER_URL}?plan=free`}"));
  assert.ok(section.includes("href={SIGN_IN_URL}"));
  for (const key of ["claim.title", "claim.body", "claim.reports", "claim.cta"]) assert.ok(section.includes(`t("${key}")`), key);
  assert.equal(page.match(/id="claim"/g)?.length, 1);
});

test("the claim text is in English, says claiming is free and when the trial starts", () => {
  assert.equal(en.claim.title, "Claim your free listing");
  assert.match(en.claim.body, /free/);
  assert.match(en.claim.reports, /verified/);
  assert.match(en.claim.reports, /14 days/);
  assert.equal(en.claim.cta, "Claim your free listing");
});
