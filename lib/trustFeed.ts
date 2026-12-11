// The Trust Center and service status this site shows at /trust and /status,
// in its own look, from the one central source:
//  - the Trust Center's content: www.tumblehillholdings.com/api/trust/content?for=geo
//    (kemar2019/tumblehill-holdings, src/lib/trust/feed.ts), edited once there;
//  - the service status: executive.pulsus.tech/api/public/status?for=geo, the
//    monitor the Tumblehill status page reads.
// Both are read on the server and cached (the page never asks the browser to
// connect anywhere else). What comes back is read field by field and rebuilt:
// only known fields of the right type pass, and every link must be https,
// mailto or a place on the page, so nothing else in an answer can reach the
// page. If either can't be read, the page says so and links the Tumblehill
// Trust Center instead.
//
// GeoATM and GeoEV share this view (?for=geo): both products, never Pulsus.
// The same file is in n1kk1andie/HomeGeoATM (lib/trustFeed.ts) and
// n1kk1andie/GEOATM (apps/ev-home/lib/trustFeed.ts); keep them the same.

export const BRAND = "geo";
export const TRUST_ORIGIN = "https://www.tumblehillholdings.com/trust";
export const FULL_TRUST_CENTER = TRUST_ORIGIN;
export const ALL_SERVICES = `${TRUST_ORIGIN}/status`;
export const BRAND_STATUS = `${TRUST_ORIGIN}/status?for=${BRAND}`;
// &rev= names the content edition: bumping it makes the site read the new
// content at once instead of waiting for its cached copy to expire.
const FEED_URL = `https://www.tumblehillholdings.com/api/trust/content?for=${BRAND}&rev=2`;
const STATUS_URL = `https://executive.pulsus.tech/api/public/status?for=${BRAND}`;
/** The services this site's status page shows (the monitor's component ids). */
export const STATUS_IDS = ["geoatm", "geoatm-home", "geoev", "geoev-home"];
const STATUS_GROUPS: string[] = [];
const TIMEOUT_MS = 4000;

// ── Types ───────────────────────────────────────────────────────────────────

export type Assurance = "internal" | "independent" | "planned";
export type Inline = string | { text: string; href: string } | { text: string; to: "request-access" | "status" };
export type Block =
  | { type: "text"; text: Inline[]; assurance?: Assurance }
  | { type: "heading"; text: string }
  | { type: "claims"; claims: { text: string; assurance: Assurance }[] }
  | { type: "cards"; cards: { meta: string; title: string; text: string; assurance?: Assurance }[] }
  | { type: "table"; caption: string; showCaption: boolean; columns: string[]; rows: { cells: string[]; assurance?: Assurance }[] }
  | { type: "legal"; products: { name: string; links: { label: string; href: string }[] }[] }
  | { type: "list"; items: { title: string; text: string }[] }
  | { type: "callout"; text: Inline[] }
  | { type: "button"; text: string; to: "request-access" | "status" };

export interface TrustFeed {
  title: string;
  intro: string;
  reviewed: { text: string; iso: string };
  verificationNote: string;
  legend: { intro: string; internal: string; independent: string; planned: string };
  assuranceLabels: Record<Assurance, string>;
  parts: { id: string; entity: string; title: string; heading: string; intro: string; sections: { id: string; number: number; title: string; blocks: Block[] }[] }[];
  requestAccess: { email: string; href: string; heading: string; howTo: string; review: string; documents: { title: string; description: string }[] };
  status: { maintenance: { title: string; window: string; products: string; detail: string }[]; noMaintenance: string; serviceLevels: string | null };
}

export type ServiceState = "operational" | "degraded" | "down";
export type HistoryState = ServiceState | "unknown";
export interface StatusComponent {
  id: string;
  name: string;
  group: string;
  state: HistoryState;
  uptime: { h24: number | null; d7: number | null; d90: number | null };
  daily: { uptime: (number | null)[]; state: (ServiceState | null)[] };
}
export interface StatusView {
  checkedAt: string | null;
  stale: boolean;
  intervalMinutes: number;
  overall: HistoryState;
  dates: string[];
  groups: { id: string; name: string }[];
  components: StatusComponent[];
  incidents: { component: string; name: string; state: "degraded" | "down"; start: string; end: string | null; ongoing: boolean; minutes: number }[];
}

// ── Reading an answer ───────────────────────────────────────────────────────

type O = Record<string, unknown>;
const obj = (v: unknown): O | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as O) : null);
const arr = (v: unknown, max = 200): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const str = (v: unknown, n = 2000): string | null =>
  typeof v === "string" && v.trim() ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, n) : null;
const ASSURANCE = new Set(["internal", "independent", "planned"]);
const assurance = (v: unknown): Assurance | undefined => (typeof v === "string" && ASSURANCE.has(v) ? (v as Assurance) : undefined);
const TO = new Set(["request-access", "status"]);

/** https, mailto or a place on the page; anything else is dropped. */
export function safeHref(v: unknown): string | null {
  const s = str(v, 500);
  if (!s) return null;
  if (/^#[a-z0-9-]{1,60}$/.test(s)) return s;
  if (/^mailto:[^\s<>"]+$/i.test(s)) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

function inline(v: unknown): Inline[] {
  const out: Inline[] = [];
  for (const x of arr(v, 40)) {
    if (typeof x === "string") {
      if (x) out.push(x.slice(0, 2000));
      continue;
    }
    const o = obj(x);
    const text = o && str(o.text, 200);
    if (!o || !text) continue;
    if (typeof o.to === "string" && TO.has(o.to)) out.push({ text, to: o.to as "request-access" | "status" });
    else {
      const href = safeHref(o.href);
      out.push(href ? { text, href } : text);
    }
  }
  return out;
}

function block(v: unknown): Block | null {
  const o = obj(v);
  if (!o) return null;
  switch (o.type) {
    case "text": {
      const text = inline(o.text);
      return text.length ? { type: "text", text, assurance: assurance(o.assurance) } : null;
    }
    case "callout": {
      const text = inline(o.text);
      return text.length ? { type: "callout", text } : null;
    }
    case "heading": {
      const text = str(o.text, 200);
      return text ? { type: "heading", text } : null;
    }
    case "claims": {
      const claims = arr(o.claims)
        .map(obj)
        .map((c) => (c && str(c.text) && assurance(c.assurance) ? { text: str(c.text)!, assurance: assurance(c.assurance)! } : null))
        .filter((c): c is { text: string; assurance: Assurance } => !!c);
      return claims.length ? { type: "claims", claims } : null;
    }
    case "cards": {
      const cards = arr(o.cards, 20)
        .map(obj)
        .map((c) => (c && str(c.title, 200) ? { meta: str(c.meta, 100) ?? "", title: str(c.title, 200)!, text: str(c.text) ?? "", assurance: assurance(c.assurance) } : null))
        .filter((c): c is NonNullable<typeof c> => !!c);
      return cards.length ? { type: "cards", cards } : null;
    }
    case "table": {
      const columns = arr(o.columns, 8).map((c) => str(c, 100)).filter((c): c is string => !!c);
      const caption = str(o.caption, 200);
      const rows = arr(o.rows)
        .map(obj)
        .map((r) => {
          const cells = r ? arr(r.cells, 8).map((c) => str(c) ?? "") : [];
          return r && cells.length && cells[0] ? { cells, assurance: assurance(r.assurance) } : null;
        })
        .filter((r): r is NonNullable<typeof r> => !!r);
      return caption && columns.length && rows.length ? { type: "table", caption, showCaption: o.showCaption === true, columns, rows } : null;
    }
    case "legal": {
      const products = arr(o.products, 40)
        .map(obj)
        .map((p) => {
          const name = p && str(p.name, 100);
          const links = p
            ? arr(p.links, 10)
                .map(obj)
                .map((l) => (l && str(l.label, 100) && safeHref(l.href) ? { label: str(l.label, 100)!, href: safeHref(l.href)! } : null))
                .filter((l): l is { label: string; href: string } => !!l)
            : [];
          return name && links.length ? { name, links } : null;
        })
        .filter((p): p is NonNullable<typeof p> => !!p);
      return products.length ? { type: "legal", products } : null;
    }
    case "list": {
      const items = arr(o.items, 20)
        .map(obj)
        .map((i) => (i && str(i.title, 200) ? { title: str(i.title, 200)!, text: str(i.text) ?? "" } : null))
        .filter((i): i is NonNullable<typeof i> => !!i);
      return items.length ? { type: "list", items } : null;
    }
    case "button": {
      const text = str(o.text, 100);
      return text && typeof o.to === "string" && TO.has(o.to) ? { type: "button", text, to: o.to as "request-access" | "status" } : null;
    }
    default:
      return null;
  }
}

/** The feed, rebuilt from known fields only; null if it doesn't read as one. */
export function parseFeed(raw: unknown): TrustFeed | null {
  const o = obj(raw);
  if (!o || o.version !== 1 || o.brand !== BRAND) return null;
  const legend = obj(o.legend) ?? {};
  const labels = obj(o.assuranceLabels) ?? {};
  const reviewed = obj(o.reviewed) ?? {};
  const ra = obj(o.requestAccess) ?? {};
  const st = obj(o.status) ?? {};
  const parts = arr(o.parts, 4)
    .map(obj)
    .map((p) => {
      if (!p) return null;
      const sections = arr(p.sections, 20)
        .map(obj)
        .map((s) => {
          const id = s && typeof s.id === "string" && /^[a-z0-9-]{1,40}$/.test(s.id) ? s.id : null;
          const title = s && str(s.title, 100);
          const blocks = s ? arr(s.blocks, 40).map(block).filter((b): b is Block => !!b) : [];
          return s && id && title && blocks.length ? { id, number: typeof s.number === "number" ? Math.max(0, Math.min(99, Math.round(s.number))) : 0, title, blocks } : null;
        })
        .filter((s): s is NonNullable<typeof s> => !!s);
      const id = typeof p.id === "string" && /^[a-z0-9-]{1,40}$/.test(p.id) ? p.id : null;
      const heading = str(p.heading, 200);
      return id && heading && sections.length
        ? { id, entity: str(p.entity, 100) ?? "", title: str(p.title, 100) ?? heading, heading, intro: str(p.intro) ?? "", sections }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => !!p);
  const title = str(o.title, 100);
  const email = str(ra.email, 200);
  const raHref = safeHref(ra.href);
  if (!title || !parts.length || !email || !raHref?.startsWith("mailto:")) return null;
  return {
    title,
    intro: str(o.intro) ?? "",
    reviewed: { text: str(reviewed.text, 40) ?? "", iso: typeof reviewed.iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(reviewed.iso) ? reviewed.iso : "" },
    verificationNote: str(o.verificationNote, 300) ?? "",
    legend: {
      intro: str(legend.intro, 200) ?? "",
      internal: str(legend.internal, 200) ?? "",
      independent: str(legend.independent, 200) ?? "",
      planned: str(legend.planned, 200) ?? "",
    },
    assuranceLabels: {
      internal: str(labels.internal, 60) ?? "Internally assessed",
      independent: str(labels.independent, 60) ?? "Independently verified",
      planned: str(labels.planned, 60) ?? "Not yet verified",
    },
    parts,
    requestAccess: {
      email,
      href: raHref,
      heading: str(ra.heading, 200) ?? "",
      howTo: str(ra.howTo, 500) ?? "",
      review: str(ra.review, 500) ?? "",
      documents: arr(ra.documents, 20)
        .map(obj)
        .map((d) => (d && str(d.title, 200) ? { title: str(d.title, 200)!, description: str(d.description, 500) ?? "" } : null))
        .filter((d): d is NonNullable<typeof d> => !!d),
    },
    status: {
      maintenance: arr(st.maintenance, 20)
        .map(obj)
        .map((m) => (m && str(m.title, 200) ? { title: str(m.title, 200)!, window: str(m.window, 200) ?? "", products: str(m.products, 300) ?? "", detail: str(m.detail, 1000) ?? "" } : null))
        .filter((m): m is NonNullable<typeof m> => !!m),
      noMaintenance: str(st.noMaintenance, 300) ?? "",
      serviceLevels: str(st.serviceLevels, 1000),
    },
  };
}

const STATES = new Set(["operational", "degraded", "down"]);
const sid = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);
const iso = (v: unknown): string | null =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v) && !Number.isNaN(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : null;
const pct = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100 ? Math.floor(v * 100) / 100 : null);
const sstate = (v: unknown): ServiceState | null => (typeof v === "string" && STATES.has(v) ? (v as ServiceState) : null);

function worst(states: HistoryState[]): HistoryState {
  if (states.includes("down")) return "down";
  if (states.includes("degraded")) return "degraded";
  if (states.includes("unknown")) return "unknown";
  return "operational";
}

/**
 * The monitor's answer, rebuilt from known fields, with this site's services
 * only (the same rule as the Tumblehill status page's ?for=geo view); null if
 * it doesn't read as one or has none of them.
 */
export function parseStatus(raw: unknown): StatusView | null {
  const o = obj(raw);
  if (!o || o.version !== 1 || !Array.isArray(o.components) || !Array.isArray(o.dates)) return null;
  const dates = o.dates.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-90);
  if (dates.length !== o.dates.length) return null;
  const allGroups = arr(o.groups, 10)
    .map(obj)
    .map((g) => (g && sid(g.id) && str(g.name, 40) ? { id: sid(g.id)!, name: str(g.name, 40)! } : null))
    .filter((g): g is { id: string; name: string } => !!g);
  const components: StatusComponent[] = [];
  for (const c of arr(o.components, 60)) {
    const x = obj(c);
    const id = x && sid(x.id);
    const group = x && sid(x.group);
    if (!x || !id || !group || !str(x.name, 60) || !allGroups.some((g) => g.id === group)) continue;
    if (!STATUS_IDS.includes(id) && !STATUS_GROUPS.includes(group)) continue;
    const u = obj(x.uptime) ?? {};
    const d = obj(x.daily) ?? {};
    const du = arr(d.uptime, 90);
    const ds = arr(d.state, 90);
    components.push({
      id,
      name: str(x.name, 60)!,
      group,
      state: sstate(x.state) ?? "unknown",
      uptime: { h24: pct(u.h24), d7: pct(u.d7), d90: pct(u.d90) },
      daily: { uptime: dates.map((_, i) => pct(du[i])), state: dates.map((_, i) => sstate(ds[i])) },
    });
  }
  if (!components.length) return null;
  const names = new Map(components.map((c) => [c.id, c.name]));
  const incidents: StatusView["incidents"] = [];
  for (const i of arr(o.incidents, 50)) {
    const x = obj(i);
    const comp = x && sid(x.component);
    const st = x && sstate(x.state);
    const start = x && iso(x.start);
    if (!x || !comp || !names.has(comp) || (st !== "degraded" && st !== "down") || !start) continue;
    const end = x.end === null ? null : iso(x.end);
    if (x.end !== null && !end) continue;
    const minutes = typeof x.minutes === "number" && Number.isFinite(x.minutes) && x.minutes >= 0 ? Math.round(x.minutes) : 0;
    incidents.push({ component: comp, name: names.get(comp)!, state: st, start, end, ongoing: end === null, minutes });
  }
  const interval = typeof o.intervalMinutes === "number" && o.intervalMinutes > 0 && o.intervalMinutes <= 1440 ? Math.round(o.intervalMinutes) : 15;
  return {
    checkedAt: iso(o.checkedAt),
    stale: o.stale === true,
    intervalMinutes: interval,
    overall: o.stale === true ? "unknown" : worst(components.map((c) => c.state)),
    dates,
    groups: allGroups.filter((g) => components.some((c) => c.group === g.id)),
    components,
    incidents,
  };
}

// ── Fetching ────────────────────────────────────────────────────────────────

/** An address from the environment: https, or plain http to this machine for a local stand-in (never on Vercel). */
function override(name: string, fallback: string): string {
  const v = (process.env[name] || "").trim();
  if (/^https:\/\/[^\s]+$/.test(v)) return v;
  if (/^http:\/\/(?:localhost|127\.0\.0\.1)[:/]/.test(v) && !process.env.VERCEL) return v;
  return fallback;
}
export const feedUrl = () => override("TRUST_FEED_URL", FEED_URL);
export const statusUrl = () => override("STATUS_FEED_URL", STATUS_URL);

async function getJson(url: string, revalidate: number): Promise<unknown> {
  try {
    const res = await fetch(url, {
      headers: { accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // 0 means "ask every time" (the status): this site's own copy of the
      // status stopped refreshing and showed the check from its last build,
      // hours old, while the feed itself was current. The feed is cached at
      // its own edge for up to five minutes, so asking it each time is cheap.
      ...(revalidate === 0 ? { cache: "no-store" as const } : { next: { revalidate } }),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** The Trust Center content, cached for five minutes; null if it can't be read. */
export async function getTrustFeed(): Promise<TrustFeed | null> {
  const feed = parseFeed(await getJson(feedUrl(), 300));
  return feed ? ownAddresses(feed) : null;
}

/** GeoATM's own address. The shared Geo feed names other addresses (the
 *  other Geo product's, Tumblehill's for document requests); on this site
 *  every address shown, and every mailto, is GeoATM's own (owner, Dec 2026). */
export const OWN_EMAIL = "info@geoatm.app";
const OTHER_ADDRESS = /[A-Za-z0-9._%+-]+@(?:geoatm\.app|geoev\.app|tumblehillholdings\.com|pulsus\.tech)/g;
export function ownAddresses<T>(value: T): T {
  if (typeof value === "string") return value.replace(OTHER_ADDRESS, OWN_EMAIL) as T;
  if (Array.isArray(value)) return value.map((v) => ownAddresses(v)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = ownAddresses(v);
    return out as T;
  }
  return value;
}

/** This site's services' status, asked fresh each time; null if it can't be read. */
export async function getStatus(): Promise<StatusView | null> {
  return parseStatus(await getJson(statusUrl(), 0));
}
