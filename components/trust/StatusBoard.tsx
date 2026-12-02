import { getTranslations } from "next-intl/server";
import type { HistoryState, StatusComponent, StatusView, TrustFeed } from "@/lib/trustFeed";
import { ALL_SERVICES, BRAND_STATUS } from "@/lib/trustFeed";

// The brand status page (/status): this site's services from the monitor the
// Tumblehill status page reads (lib/trustFeed.ts), shown the same way: the
// current state, uptime over 24 hours, 7 days and 90 days with a bar for each
// day, and recent incidents; then scheduled maintenance from the Trust Center.
// The same file is in HomeGeoATM and GEOATM (apps/ev-home); keep them the same.

function fmt(iso: string | null, never: string): string {
  if (!iso) return never;
  return `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

const pct = (n: number | null, none: string) => (n === null ? none : `${n.toFixed(2)}%`);

export default async function StatusBoard({ view, feed }: { view: StatusView | null; feed: TrustFeed | null }) {
  const t = await getTranslations("statusPage");
  const word = (s: HistoryState) => t(`state.${s}`);
  const State = ({ s }: { s: HistoryState }) => (
    <span className={`st-state st-${s}`}>
      <span className="st-dot" aria-hidden="true" />
      {word(s)}
    </span>
  );
  const duration = (min: number) => {
    if (min < 60) return t("minutes", { n: min });
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h < 48) return m ? t("hoursMinutes", { h, m }) : t("hours", { h });
    return t("days", { d: Math.round(h / 24) });
  };
  const Bars = ({ c, dates }: { c: StatusComponent; dates: string[] }) => {
    const bad = c.daily.state.filter((x) => x === "down").length;
    const warn = c.daily.state.filter((x) => x === "degraded").length;
    const none = c.daily.state.filter((x) => x === null).length;
    return (
      <div className="st-bars" role="img" aria-label={t("barsSummary", { days: dates.length, uptime: pct(c.uptime.d90, t("noData")), bad, warn, none })}>
        {dates.map((d, i) => {
          const st = c.daily.state[i];
          const u = c.daily.uptime[i];
          return <span key={d} className={`st-bar st-bar-${st ?? "none"}`} title={`${d}: ${u === null ? t("noData") : `${u.toFixed(2)}%`}`} />;
        })}
      </div>
    );
  };

  return (
    <main id="main" className="tc st">
      <section className="tc-hero" aria-labelledby="st-title">
        <div className="wrap">
          <p className="tc-eyebrow">{t("eyebrow")}</p>
          <h1 id="st-title">{t("title")}</h1>
          <p className="tc-lede">{t("lede")}</p>
          <p className="tc-partof">
            <a href={ALL_SERVICES}>
              {t("allServices")} <span aria-hidden="true">→</span>
            </a>
          </p>
        </div>
      </section>

      <div className="wrap tc-body">
        {!view ? (
          <div className="tc-notice" role="status">
            <h2>{t("unavailableTitle")}</h2>
            <p>{t("unavailableBody")}</p>
            <p>
              <a className="tc-button" href={BRAND_STATUS}>
                {t("unavailableLink")}
              </a>
            </p>
          </div>
        ) : (
          <>
            <div className="st-banner">
              <p className="st-overall">
                <State s={view.overall} />
                <span className="tc-sr">: </span>
                <span>{t(`overall.${view.overall}`)}</span>
              </p>
              <p className="tc-small">
                {t("lastCheck")} <time dateTime={view.checkedAt ?? undefined}>{fmt(view.checkedAt, t("notYet"))}</time> ·{" "}
                {t("every", { n: view.intervalMinutes })}
              </p>
            </div>
            {view.stale ? <p className="tc-notice tc-p">{t("stale")}</p> : null}

            {view.groups.map((g) => (
              <section key={g.id} className="st-group" aria-labelledby={`grp-${g.id}`}>
                <h2 id={`grp-${g.id}`} lang="en">
                  {g.name}
                </h2>
                <ul className="st-list">
                  {view.components
                    .filter((c) => c.group === g.id)
                    .map((c) => (
                      <li key={c.id} className="st-item">
                        <div className="st-head">
                          <span className="st-name" lang="en">
                            {c.name}
                          </span>
                          <State s={c.state} />
                        </div>
                        <dl className="st-uptime">
                          <div>
                            <dt>{t("h24")}</dt>
                            <dd>{pct(c.uptime.h24, t("noData"))}</dd>
                          </div>
                          <div>
                            <dt>{t("d7")}</dt>
                            <dd>{pct(c.uptime.d7, t("noData"))}</dd>
                          </div>
                          <div>
                            <dt>{t("d90")}</dt>
                            <dd>{pct(c.uptime.d90, t("noData"))}</dd>
                          </div>
                        </dl>
                        <Bars c={c} dates={view.dates} />
                        <div className="st-axis" aria-hidden="true">
                          <span className="st-from">{view.dates[0]}</span>
                          <span className="st-from30">{t("daysAgo30")}</span>
                          <span>{t("today")}</span>
                        </div>
                      </li>
                    ))}
                </ul>
              </section>
            ))}

            <p className="st-legend">
              <span className="st-key st-bar-operational" aria-hidden="true" /> {t("legendOk")}
              <span className="st-key st-bar-degraded" aria-hidden="true" /> {t("legendWarn")}
              <span className="st-key st-bar-down" aria-hidden="true" /> {t("legendBad")}
              <span className="st-key st-bar-none" aria-hidden="true" /> {t("legendNone")}
            </p>
            <p className="tc-p">{t("uptimeExplained", { first: view.dates[0], last: view.dates[view.dates.length - 1] })}</p>

            <section className="st-group" aria-labelledby="incidents-title">
              <h2 id="incidents-title">{t("incidentsTitle")}</h2>
              {view.incidents.length === 0 ? (
                <p className="tc-p">{t("noIncidents")}</p>
              ) : (
                <ul className="st-incidents">
                  {view.incidents.map((x) => (
                    <li key={`${x.component}-${x.start}`}>
                      <strong lang="en">{x.name}</strong> · <State s={x.state} />
                      <br />
                      <span className="tc-small">
                        {x.ongoing ? (
                          <>
                            {t("since")} <time dateTime={x.start}>{fmt(x.start, "")}</time> · {t("ongoing", { d: duration(x.minutes) })}
                          </>
                        ) : (
                          <>
                            <time dateTime={x.start}>{fmt(x.start, "")}</time> – <time dateTime={x.end!}>{fmt(x.end, "")}</time> · {duration(x.minutes)}
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="tc-p">{t("incidentRule")}</p>
            </section>
          </>
        )}

        {feed ? (
          <>
            <section className="st-group" aria-labelledby="maintenance-title">
              <h2 id="maintenance-title">{t("maintenanceTitle")}</h2>
              {feed.status.maintenance.length === 0 ? (
                <p className="tc-p" lang="en">
                  {feed.status.noMaintenance}
                </p>
              ) : (
                <ul className="tc-list" lang="en">
                  {feed.status.maintenance.map((m) => (
                    <li key={m.title + m.window}>
                      <strong>{m.title}</strong> · {m.window} · {m.products}
                      <br />
                      {m.detail}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {feed.status.serviceLevels ? (
              <section className="st-group" aria-labelledby="sla-title">
                <h2 id="sla-title">{t("serviceLevelsTitle")}</h2>
                <p className="tc-p" lang="en">
                  {feed.status.serviceLevels}
                </p>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </main>
  );
}
