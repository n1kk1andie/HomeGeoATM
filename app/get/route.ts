export const dynamic = "force-dynamic";

// home.geoatm.app/get forwards to www.geoatm.app/get, which picks the store
// (App Store, Google Play or the download page) and counts the hit. The query
// is kept; a link with no utm_source is credited to this site.
export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!q.get("utm_source")) q.set("utm_source", "home.geoatm.app");
  return new Response(null, {
    status: 302,
    headers: { Location: `https://www.geoatm.app/get?${q.toString()}`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
