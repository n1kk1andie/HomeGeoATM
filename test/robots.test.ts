import { test } from "node:test";
import assert from "node:assert/strict";
import { AI_TRAINING_CRAWLERS, WELCOME, robotsRules } from "../lib/robots.ts";

test("AI training crawlers and bulk scrapers are refused everywhere", () => {
  const [training] = robotsRules();
  assert.deepEqual(training, { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" });
  for (const ua of ["GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended", "Bytespider", "meta-externalagent", "Amazonbot", "cohere-ai", "Diffbot", "omgili"]) {
    assert.ok(AI_TRAINING_CRAWLERS.includes(ua), ua);
    assert.ok(!WELCOME.includes(ua), ua);
  }
});

test("search engines and AI search assistants may read every page; only the API is kept out", () => {
  const [, everyone] = robotsRules();
  assert.deepEqual(everyone, { userAgent: WELCOME, allow: "/", disallow: "/api/" });
  for (const ua of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Applebot", "DuckAssistBot", "*"]) {
    assert.ok(WELCOME.includes(ua), ua);
    assert.ok(!AI_TRAINING_CRAWLERS.includes(ua), ua);
  }
});
