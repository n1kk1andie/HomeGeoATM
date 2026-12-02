import type { MetadataRoute } from "next";

const BASE = "https://home.geoatm.app";

// Single-page marketing site today. When programmatic local pages are added
// (e.g. /atms/[place]), enumerate them here so they're all discoverable.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/operators`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/trust`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/status`, lastModified: new Date(), changeFrequency: "daily", priority: 0.4 },
  ];
}
