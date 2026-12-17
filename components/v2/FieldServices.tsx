import type { ReactNode } from "react";
import content from "@/lib/data/field-services.json";
import map from "@/lib/data/field-map.json";
import { Arrow, Phone, phoneParts } from "./ui";
import { LineIcon, type IconName } from "./icons";

/*
 * Field Services (client, Dec 17 2026: the page the client designed, in place of Onsite IT Support).
 * The sections under the first screen: the coverage map, why TTR, the sixteen competencies, project
 * work, the four steps, who it is for, the questions and the closing band. The text is the client's
 * (lib/data/field-services.json); the map is lib/data/field-map.json (state outlines from the U.S.
 * Census Bureau's boundary files, public domain; the number of techs per state as the client
 * supplied it). The orange dots only illustrate density: they are not real locations. A state
 * links to the contact page with ?state=XX, which starts the message there (lib/runtime-script.ts).
 */

type MapState = { id: string; name: string; techs: number | null; d?: string; fill: string; dot?: number[] };
const STATES = map.states as MapState[];

/** "[text](/href/)" in the content file becomes a link. */
function rich(text: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return m ? (
      <a key={i} href={m[2]} className="v2-fs-link">
        {m[1]}
      </a>
    ) : (
      part
    );
  });
}

function Head({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="grid grid-cols-12 items-end gap-x-6 gap-y-5" data-reveal>
      <div className="col-span-12 lg:col-span-7">
        <p className="v2-eyebrow">{eyebrow}</p>
        <h2 className="display-m mt-5 max-w-[22ch]">{title}</h2>
      </div>
      {text ? <p className="lead col-span-12 text-fg-muted lg:col-span-5">{rich(text)}</p> : null}
    </div>
  );
}

const Ico = ({ name }: { name: string }) => (
  <span className="v2-fs-ico" aria-hidden="true">
    <LineIcon name={name as IconName} />
  </span>
);

function CoverageMap() {
  const detail = (st: MapState) => (st.techs ? `${st.techs} active field techs` : "Coverage available");
  return (
    <div className="v2-fs-mapcard" data-fs-map data-reveal>
      <h2 className="v2-h3">{content.coverage.title}</h2>
      <p className="mt-1 text-fg-muted">{content.coverage.text}</p>
      <svg className="v2-fs-map" viewBox={map.viewBox} role="group" aria-label="Map of the United States showing field tech coverage by state">
        {STATES.map((st) => (
          <a
            key={st.id}
            href={`/contact/?state=${st.id}`}
            className="v2-fs-state"
            data-name={st.name}
            data-detail={detail(st)}
            aria-label={`${st.name}: ${detail(st).toLowerCase()}. Request a tech in ${st.name}`}
          >
            {st.d ? <path d={st.d} fill={st.fill} /> : st.dot ? <circle cx={st.dot[0]} cy={st.dot[1]} r={st.dot[2]} fill={st.fill} /> : null}
          </a>
        ))}
        <g className="v2-fs-dots" aria-hidden="true">
          {map.dots.map((c, i) => (
            <circle key={i} cx={c[0]} cy={c[1]} r={c[2]} />
          ))}
        </g>
        {(map.labels as [number, number, string][]).map(([x, y, t]) => (
          <text key={t} className="v2-fs-inset" x={x} y={y}>
            {t}
          </text>
        ))}
      </svg>
      <div className="v2-fs-legend" aria-label="Map legend">
        <span>
          <i style={{ background: "#b3d0ea" }} />
          {content.coverage.legend[0]}
        </span>
        <span>
          <i style={{ background: "#093863" }} />
          {content.coverage.legend[1]}
        </span>
        <span>
          <i className="is-dot" />
          {content.coverage.legend[2]}
        </span>
      </div>
      <div className="v2-fs-tip" data-fs-tip aria-hidden="true" />
    </div>
  );
}

export function FieldServices({ phone }: { phone?: string }) {
  const c = content;
  const tel = phone ? phoneParts(phone) : undefined;
  return (
    <div className="v2-fs">
      {/* coverage */}
      <section className="bg-bone-deep py-section" data-section="coverage" data-tone="mist" id="coverage">
        <div className="container-x flex flex-col gap-5">
          <CoverageMap />
          <dl className="v2-fs-tiles" data-reveal>
            {c.coverage.stats.map((st) => (
              <div key={st.label} className="v2-fs-tile">
                <dt>{st.label}</dt>
                <dd>
                  {st.value}
                  {"suffix" in st && st.suffix ? <i>{st.suffix}</i> : null}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-5 md:grid-cols-2" data-reveal>
            {c.coverage.features.map((f) => (
              <article key={f.title} className="v2-fs-card">
                <Ico name={f.icon} />
                <h3 className="v2-h4">{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* why TTR */}
      <section className="py-section" data-section="value" data-tone="white" id="value">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head eyebrow={c.value.eyebrow} title={c.value.title} text={c.value.text} />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" data-reveal>
            {c.value.cards.map((card, i) => (
              <article key={card.title} className={`v2-fs-card ${"featured" in card && card.featured ? "v2-fs-card-dark dark-section" : ""}`}>
                <span className="v2-fs-num">{String(i + 1).padStart(2, "0")}</span>
                <Ico name={card.icon} />
                <h3 className="v2-h4">{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* competencies */}
      <section className="v2-hero-dark dark-section relative overflow-hidden py-section" data-section="competencies" id="competencies">
        <div className="container-x relative flex flex-col gap-10 md:gap-12">
          <Head eyebrow={c.competencies.eyebrow} title={c.competencies.title} text={c.competencies.text} />
          <ol className="v2-fs-comps" data-reveal>
            {c.competencies.items.map((it, i) => (
              <li key={it.title}>
                <span className="v2-fs-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{it.title}</h3>
                <p>{it.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* projects */}
      <section className="py-section" data-section="projects" data-tone="white" id="projects">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head eyebrow={c.projects.eyebrow} title={c.projects.title} />
          <picture className="v2-fs-photo" data-reveal>
            <source srcSet={c.projects.image.webp} type="image/webp" />
            <img src={c.projects.image.jpg} width={c.projects.image.width} height={c.projects.image.height} loading="lazy" decoding="async" alt={c.projects.image.alt} />
          </picture>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" data-reveal>
            {c.projects.cards.map((card) => (
              <article key={card.title} className="v2-fs-card">
                <Ico name={card.icon} />
                <h3 className="v2-h4">{card.title}</h3>
                <p>{rich(card.text)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section className="bg-bone-deep py-section" data-section="process" data-tone="mist" id="process">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head eyebrow={c.process.eyebrow} title={c.process.title} text={c.process.text} />
          <ol className="v2-fs-steps" data-reveal>
            {c.process.steps.map((st, i) => (
              <li key={st.title}>
                <span className="v2-fs-step" aria-hidden="true">
                  {i + 1}
                  <i>.</i>
                </span>
                <h3 className="v2-h4">{st.title}</h3>
                <p>{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* who it is for */}
      <section className="py-section" data-section="who" data-tone="white" id="who">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head eyebrow={c.who.eyebrow} title={c.who.title} />
          <div className="v2-fs-who" data-reveal>
            {c.who.items.map((it) => (
              <div key={it.title}>
                <h3 className="v2-h4">{it.title}</h3>
                <p>{rich(it.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* questions */}
      <section className="bg-bone-deep py-section" data-section="faq" data-tone="mist" id="faq">
        <div className="container-x grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 lg:col-span-4" data-reveal>
            <p className="v2-eyebrow">{c.faq.eyebrow}</p>
            <h2 className="display-m mt-5">{c.faq.title}</h2>
            <p className="mt-5 text-fg-muted">{rich(c.faq.text)}</p>
          </div>
          <div className="col-span-12 lg:col-span-7 lg:col-start-6" data-reveal>
            {c.faq.items.map((it, i) => (
              <details key={it.q} className="v2-acc" name="field-faq" open={i === 0}>
                <summary>
                  <span className="flex-1">{it.q}</span>
                  <span className="v2-plus" aria-hidden="true">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <div className="v2-acc-body">
                  <p className="v2-prose">{it.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* closing band */}
      <section className="v2-hero-dark dark-section relative overflow-hidden py-section" data-section="cta">
        <div className="container-x relative grid grid-cols-12 items-end gap-x-6 gap-y-10" data-reveal>
          <div className="col-span-12 lg:col-span-7">
            <p className="v2-eyebrow">{c.cta.eyebrow}</p>
            <h2 className="display-m mt-5 max-w-[20ch]">{c.cta.title}</h2>
            <p className="lead mt-5 max-w-[46ch] text-fg-muted">{c.cta.text}</p>
          </div>
          <div className="col-span-12 flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
            <a href={c.cta.button.href} className="v2-btn v2-btn-primary">
              {c.cta.button.label}
              <Arrow />
            </a>
            {tel ? (
              <a href={tel.href} className="v2-btn v2-btn-ghost">
                <Phone />
                {tel.label}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
