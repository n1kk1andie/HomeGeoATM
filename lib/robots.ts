// Who may crawl home.geoatm.app. It is a public marketing site, so search
// engines and the AI assistants that fetch a page to answer someone's question
// are welcome on every page, so they can read and describe GeoATM correctly.
// AI training crawlers and bulk scrapers are refused everywhere (owner, 13 Dec
// 2026: no training on our sites; the firewall refuses them as well), and the
// API (the newsletter sign-up) is not for crawling by anyone.
export const WELCOME = [
  "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User", "Applebot", "DuckAssistBot", "*",
];

export const AI_TRAINING_CRAWLERS = [
  "GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended",
  "Bytespider", "meta-externalagent", "Amazonbot", "cohere-ai", "Diffbot", "omgili",
];

export function robotsRules() {
  return [
    { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" },
    { userAgent: WELCOME, allow: "/", disallow: "/api/" },
  ];
}
