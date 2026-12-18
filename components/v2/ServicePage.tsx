import { createElement, type ReactNode } from "react";
import pages from "@/lib/data/service-pages.json";
import { Arrow } from "./ui";
import { LineIcon } from "./icons";

/*
 * The seven service pages the client wrote and designed (Dec 18 2026): AI Solutions, Application
 * Services, Cloud Services, Compliance Services, Intelligent Information Management, Unified
 * Communications and Video Security Solutions. They share one layout: the first screen (the name,
 * one sentence, the client's picture), six capabilities, the three delivery steps, what the client
 * gets, the questions and, on some, a closing line with a link to the contact page. All text and
 * the small icons are the client's (lib/data/service-pages.json, made from the client's files).
 * The pages carry no phone number or assessment button of their own (client, Dec 17 2026).
 */

type Shape = [string, Record<string, string>];
type Item = { icon?: Shape[] | null; title: string; text: string; featured?: boolean; tag?: string };
type HeadT = { eyebrow?: string; title: string; accent?: string; text?: string };
type Note = { lead: string; text: string };
type Step = { icon?: Shape[] | null; label: string; title: string; text: string; points: string[] };
type Page = {
  hero: { title: string; lead: string; tagline: string; image?: { webp: string; jpg: string; width: number; height: number; alt: string } };
  capabilities: HeadT & { items: Item[]; note?: Note };
  useAreas?: HeadT & { items: Item[] };
  delivery: HeadT & { steps: Step[]; note?: Note };
  program: HeadT & { items: Item[] };
  faq: HeadT & { items: { q: string; a: string }[] };
  closing?: { title: string; text: string; link?: { href: string; label: string } };
};
const PAGES = pages as unknown as Record<string, Page>;

export const isServicePage = (path?: string) => !!path && path in PAGES;

/** One of the client's line icons: plain shapes (path, circle, rect, ellipse) drawn with the text colour. */
function Ico({ shapes }: { shapes?: Shape[] | null }) {
  if (!shapes?.length) return null;
  return (
    <span className="v2-fs-ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {shapes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
      </svg>
    </span>
  );
}

/** A section title with its last words in the accent colour, as the client marked them. */
function Accent({ title, accent }: { title: string; accent?: string }) {
  if (!accent || !title.endsWith(accent)) return <>{title}</>;
  return (
    <>
      {title.slice(0, title.length - accent.length)}
      <em>{accent}</em>
    </>
  );
}

function Head({ head, label }: { head: HeadT; label: string }) {
  return (
    <div className="grid grid-cols-12 items-end gap-x-6 gap-y-5" data-reveal>
      <div className="col-span-12 lg:col-span-7">
        <p className="v2-eyebrow">{head.eyebrow ?? label}</p>
        <h2 className="display-m mt-5 max-w-[22ch]">
          <Accent title={head.title} accent={head.accent} />
        </h2>
      </div>
      {head.text ? <p className="lead col-span-12 text-fg-muted lg:col-span-5">{head.text}</p> : null}
    </div>
  );
}

const NoteLine = ({ note }: { note?: Note }) =>
  note ? (
    <p className="v2-sp-note" data-reveal>
      <strong>{note.lead}</strong> {note.text}
    </p>
  ) : null;

export function ServicePage({ path, crumbs }: { path: string; crumbs?: ReactNode }) {
  const p = PAGES[path];
  if (!p) return null;
  const label = p.hero.title;
  const img = p.hero.image;
  return (
    <>
      {/* first screen */}
      <section className="v2-hero-dark dark-section relative overflow-hidden" data-section="hero" data-hero="dark">
        {img ? null : (
          // a page without a picture: the drawn figure of the site's other first screens
          <div className="v2-hero-art" aria-hidden="true">
            <span className="v2-art-rings">
              <i />
              <i />
              <i />
            </span>
            <span className="v2-art-tile">
              <LineIcon name="shieldCheck" />
            </span>
          </div>
        )}
        <div className="v2-hero-in container-x relative pb-14 pt-[calc(var(--header-h)+3rem)] md:pb-20 md:pt-[calc(var(--header-h)+5rem)]">
          <div className="grid grid-cols-12 items-center gap-x-6 gap-y-10">
            <div className={`v2-hero-copy col-span-12 flex flex-col items-start ${img ? "lg:col-span-7" : "max-w-[44rem]"}`}>
              {crumbs}
              <h1 className="display-l mt-6 max-w-[18ch]">{p.hero.title}</h1>
              <p className="lead mt-7 max-w-[52ch]">{p.hero.lead}</p>
              <p className="v2-sp-tagline mt-5">{p.hero.tagline}</p>
            </div>
            {img ? (
              <div className="col-span-12 lg:col-span-5">
                <picture className="v2-sp-photo">
                  <source srcSet={img.webp} type="image/webp" />
                  <img src={img.jpg} width={img.width} height={img.height} alt={img.alt} fetchPriority="high" decoding="async" />
                </picture>
              </div>
            ) : null}
          </div>
        </div>
      </section>
      <span id="v2-next" />

      {/* capabilities */}
      <section className="py-section" data-section="capabilities" data-tone="white" id="capabilities">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head head={p.capabilities} label={label} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-reveal>
            {p.capabilities.items.map((it) => (
              <article key={it.title} className={`v2-fs-card v2-sp-cap ${it.featured ? "v2-fs-card-dark dark-section" : ""}`}>
                <Ico shapes={it.icon} />
                <div>
                  <h3 className="v2-h4">
                    {it.title}
                    {it.tag ? <span className="v2-sp-tag">{it.tag}</span> : null}
                  </h3>
                  <p>{it.text}</p>
                </div>
              </article>
            ))}
          </div>
          <NoteLine note={p.capabilities.note} />
        </div>
      </section>

      {/* where it is used (AI Solutions) */}
      {p.useAreas ? (
        <section className="bg-bone-deep py-section" data-section="use-areas" data-tone="mist" id="use-areas">
          <div className="container-x flex flex-col gap-10 md:gap-12">
            <Head head={p.useAreas} label={label} />
            <div className="v2-sp-uses" data-reveal>
              {p.useAreas.items.map((it) => (
                <article key={it.title} className="v2-fs-card">
                  <Ico shapes={it.icon} />
                  <h3 className="v2-h4">{it.title}</h3>
                  <p>{it.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* delivery model */}
      <section className={`py-section ${p.useAreas ? "" : "bg-bone-deep"}`} data-section="delivery" data-tone={p.useAreas ? "white" : "mist"} id="delivery">
        <div className="container-x flex flex-col gap-10 md:gap-12">
          <Head head={p.delivery} label={label} />
          <ol className="v2-sp-steps" data-reveal>
            {p.delivery.steps.map((st) => (
              <li key={st.title} className="v2-fs-card">
                <div className="flex items-center gap-4">
                  <Ico shapes={st.icon} />
                  <div>
                    <p className="v2-sp-step">{st.label}</p>
                    <h3 className="v2-h4">{st.title}</h3>
                  </div>
                </div>
                <p className="v2-sp-outcome">{st.text}</p>
                <ul>
                  {st.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <NoteLine note={p.delivery.note} />
        </div>
      </section>

      {/* what you get */}
      <section className="v2-hero-dark dark-section relative overflow-hidden py-section" data-section="program" id="program">
        <div className="container-x relative flex flex-col gap-10 md:gap-12">
          <Head head={p.program} label={label} />
          <ul className="v2-fs-comps v2-sp-gets" data-reveal>
            {p.program.items.map((it) => (
              <li key={it.title}>
                <Ico shapes={it.icon} />
                <h3>{it.title}</h3>
                <p>{it.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* questions */}
      <section className="bg-bone-deep py-section" data-section="faq" data-tone="mist" id="faq">
        <div className="container-x grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 lg:col-span-4" data-reveal>
            <p className="v2-eyebrow">{p.faq.eyebrow}</p>
            <h2 className="display-m mt-5">
              <Accent title={p.faq.title} accent={p.faq.accent} />
            </h2>
            <p className="mt-5 text-fg-muted">{p.faq.text}</p>
          </div>
          <div className="col-span-12 lg:col-span-7 lg:col-start-6" data-reveal>
            {p.faq.items.map((it) => (
              <details key={it.q} className="v2-acc" name="service-faq">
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

      {/* closing line */}
      {p.closing ? (
        <section className="v2-hero-dark dark-section relative overflow-hidden py-section" data-section="cta">
          <div className="container-x relative grid grid-cols-12 items-end gap-x-6 gap-y-10" data-reveal>
            <div className="col-span-12 lg:col-span-8">
              <p className="v2-eyebrow">{label}</p>
              <h2 className="display-m mt-5 max-w-[22ch]">{p.closing.title}</h2>
              <p className="lead mt-5 max-w-[50ch] text-fg-muted">{p.closing.text}</p>
            </div>
            {p.closing.link ? (
              <div className="col-span-12 flex lg:col-span-4 lg:justify-end">
                <a href={p.closing.link.href} className="v2-btn v2-btn-primary">
                  {p.closing.link.label}
                  <Arrow />
                </a>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
