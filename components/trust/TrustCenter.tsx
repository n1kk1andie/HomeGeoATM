import { getTranslations } from "next-intl/server";
import type { Assurance, Block, Inline, TrustFeed } from "@/lib/trustFeed";
import { FULL_TRUST_CENTER } from "@/lib/trustFeed";

// The brand Trust Center (/trust): the content of the Tumblehill Trust Center
// that applies to this brand (lib/trustFeed.ts), in this site's look. The
// words are the central source's, in English; only the frame around them
// (headings such as "On this page") comes from this site's messages.
// The same file is in HomeGeoATM and GEOATM (apps/ev-home); keep them the same.

const HREF = { "request-access": "#request-access", status: "/status" } as const;

function Rich({ text }: { text: Inline[] }) {
  return (
    <>
      {text.map((t, i) =>
        typeof t === "string" ? (
          <span key={i}>{t}</span>
        ) : (
          <a key={i} href={"to" in t ? HREF[t.to] : t.href}>
            {t.text}
          </a>
        )
      )}
    </>
  );
}

function Badge({ a, labels }: { a: Assurance; labels: TrustFeed["assuranceLabels"] }) {
  return (
    <span className={`tc-badge tc-badge-${a}`}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        {a === "internal" ? (
          <path d="M2 7.5 8 2.5l6 5V14H2Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
        ) : a === "independent" ? (
          <>
            <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m5.2 8.2 2 2 3.8-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </>
        ) : (
          <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.4 2.2" />
        )}
      </svg>
      {labels[a]}
    </span>
  );
}

function Blocks({ blocks, feed }: { blocks: Block[]; feed: TrustFeed }) {
  const L = feed.assuranceLabels;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "text":
            return (
              <p key={i} className="tc-p">
                <Rich text={b.text} />
                {b.assurance ? (
                  <>
                    {" "}
                    <Badge a={b.assurance} labels={L} />
                  </>
                ) : null}
              </p>
            );
          case "heading":
            return (
              <h4 key={i} className="tc-h4">
                {b.text}
              </h4>
            );
          case "claims":
            return (
              <ul key={i} className="tc-claims">
                {b.claims.map((c) => (
                  <li key={c.text}>
                    <span>{c.text}</span>
                    <Badge a={c.assurance} labels={L} />
                  </li>
                ))}
              </ul>
            );
          case "cards":
            return (
              <ul key={i} className="tc-cards">
                {b.cards.map((c) => (
                  <li key={c.title} className="tc-card">
                    {c.meta ? <span className="tc-meta">{c.meta}</span> : null}
                    <span className="tc-card-title">{c.title}</span>
                    {c.text ? <p>{c.text}</p> : null}
                    {c.assurance ? <Badge a={c.assurance} labels={L} /> : null}
                  </li>
                ))}
              </ul>
            );
          case "table": {
            const withBadge = b.rows.some((r) => r.assurance) && b.columns.length > (b.rows[0]?.cells.length ?? 0);
            return (
              <div key={i} className="tc-table-wrap" role="region" aria-label={b.caption} tabIndex={0}>
                {/* A hidden caption is left out rather than visually hidden: Safari ignores
                    positioning on <caption>, so it would show beside the feed's own heading.
                    Screen readers still get the name from aria-label. */}
                <table className="tc-table" aria-label={b.showCaption ? undefined : b.caption}>
                  {b.showCaption && <caption>{b.caption}</caption>}
                  <thead>
                    <tr>
                      {b.columns.map((c) => (
                        <th key={c} scope="col">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r) => (
                      <tr key={r.cells[0]}>
                        <th scope="row">{r.cells[0]}</th>
                        {r.cells.slice(1).map((c, j) => (
                          <td key={j}>
                            {c}
                            {!withBadge && r.assurance && j === r.cells.length - 2 ? (
                              <>
                                {" "}
                                <Badge a={r.assurance} labels={L} />
                              </>
                            ) : null}
                          </td>
                        ))}
                        {withBadge ? <td>{r.assurance ? <Badge a={r.assurance} labels={L} /> : null}</td> : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          case "legal":
            return (
              <ul key={i} className="tc-legal">
                {b.products.map((p) => (
                  <li key={p.name}>
                    <span className="tc-legal-name">{p.name}</span>
                    <span className="tc-legal-links">
                      {p.links.map((l) => (
                        <a key={l.href} href={l.href}>
                          {l.label}
                          <span className="tc-sr"> for {p.name}</span>
                        </a>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "list":
            return (
              <ul key={i} className="tc-list">
                {b.items.map((x) => (
                  <li key={x.title}>
                    <strong>{x.title}.</strong> {x.text}
                  </li>
                ))}
              </ul>
            );
          case "callout":
            return (
              <div key={i} className="tc-callout">
                <p>
                  <Rich text={b.text} />
                </p>
              </div>
            );
          case "button":
            return (
              <p key={i} className="tc-p">
                <a className="tc-button" href={HREF[b.to]}>
                  {b.text}
                </a>
              </p>
            );
        }
      })}
    </>
  );
}

export default async function TrustCenter({ feed }: { feed: TrustFeed | null }) {
  const t = await getTranslations("trustCenter");
  const partOf = (
    <p className="tc-partof">
      {t("partOf")} · <a href={FULL_TRUST_CENTER}>{t("fullTrustCenter")} <span aria-hidden="true">→</span></a>
    </p>
  );

  if (!feed) {
    return (
      <main id="main" className="tc">
        <section className="tc-hero" aria-labelledby="tc-title">
          <div className="wrap">
            <p className="tc-eyebrow">{t("eyebrow")}</p>
            <h1 id="tc-title">{t("title")}</h1>
            {partOf}
          </div>
        </section>
        <div className="wrap tc-body">
          <div className="tc-notice" role="status">
            <h2>{t("unavailableTitle")}</h2>
            <p>{t("unavailableBody")}</p>
            <p>
              <a className="tc-button" href={FULL_TRUST_CENTER}>
                {t("unavailableLink")}
              </a>
            </p>
          </div>
        </div>
      </main>
    );
  }

  const L = feed.assuranceLabels;
  return (
    <main id="main" className="tc">
      <section className="tc-hero" aria-labelledby="tc-title">
        <div className="wrap">
          <p className="tc-eyebrow">{t("eyebrow")}</p>
          <h1 id="tc-title" lang="en">
            {feed.title}
          </h1>
          <p className="tc-lede" lang="en">
            {feed.intro}
          </p>
          <div className="tc-legend" role="note" aria-label={t("legendLabel")} lang="en">
            <span>{feed.legend.intro}</span>
            <span>
              <Badge a="internal" labels={L} /> {feed.legend.internal}
            </span>
            <span>
              <Badge a="independent" labels={L} /> {feed.legend.independent}
            </span>
            {feed.legend.planned ? (
              <span>
                <Badge a="planned" labels={L} /> {feed.legend.planned}
              </span>
            ) : null}
          </div>
          <p className="tc-small" lang="en">
            {feed.verificationNote ? `${feed.verificationNote} ` : ""}Last reviewed {feed.reviewed.iso ? <time dateTime={feed.reviewed.iso}>{feed.reviewed.text}</time> : feed.reviewed.text}.
          </p>
          {partOf}
        </div>
      </section>

      <div className="wrap tc-layout">
        <nav className="tc-toc" aria-label={t("onThisPage")}>
          <p className="tc-toc-title">{t("onThisPage")}</p>
          {feed.parts.map((p) => (
            <div key={p.id} className="tc-toc-part" lang="en">
              <a className="tc-toc-head" href={`#${p.id}`}>
                {p.entity}
                <span>{p.title}</span>
              </a>
              <ol>
                {p.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <a className="tc-toc-req" href="#request-access">
            {t("requestAccess")}
          </a>
        </nav>

        <div className="tc-content" lang="en">
          {feed.parts.map((p, pi) => (
            <section key={p.id} id={p.id} className="tc-part" aria-labelledby={`${p.id}-title`}>
              <header className="tc-part-head">
                <p className="tc-kicker">{t("part", { letter: String.fromCharCode(65 + pi) })}</p>
                <h2 id={`${p.id}-title`}>{p.heading}</h2>
                {p.intro ? <p className="tc-p">{p.intro}</p> : null}
              </header>
              {p.sections.map((s) => (
                <section key={s.id} id={s.id} className="tc-section" aria-labelledby={`${s.id}-title`}>
                  <p className="tc-kicker">{String(s.number).padStart(2, "0")}</p>
                  <h3 id={`${s.id}-title`}>{s.title}</h3>
                  <Blocks blocks={s.blocks} feed={feed} />
                </section>
              ))}
            </section>
          ))}

          <section id="request-access" className="tc-section tc-request" aria-labelledby="request-access-title">
            <h2 id="request-access-title">{feed.requestAccess.heading}</h2>
            <p className="tc-p">
              Email <a href={feed.requestAccess.href}>{feed.requestAccess.email}</a> to request these documents. {feed.requestAccess.howTo}
            </p>
            <ul className="tc-list">
              {feed.requestAccess.documents.map((d) => (
                <li key={d.title}>
                  <strong>{d.title}.</strong> {d.description}
                </li>
              ))}
            </ul>
            <p className="tc-p">{feed.requestAccess.review}</p>
            <p className="tc-p">
              <a className="tc-button" href={feed.requestAccess.href}>
                {t("emailRequest")}
              </a>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
