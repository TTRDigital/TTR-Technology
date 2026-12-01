import { existsSync } from "node:fs";
import path from "node:path";
import { Fragment, type ReactNode } from "react";
import type {
  EbDoc,
  EbNode,
  Img as ImgT,
  Link,
  RenderCtx,
  Rich as RichT,
} from "@/lib/types";
import { Img } from "@/components/eb/Img";
import { Icon, type IconValue } from "@/components/eb/Icon";
import { Rich } from "@/components/eb/Rich";
import { aProps } from "@/components/eb/Render";
import {
  PostContent,
  PostImage,
  PostInfo,
  PostNav,
  PostTitle,
} from "@/components/eb/PostWidgets";
import { FluentForm } from "@/components/eb/FluentForm";
import { SearchWidget } from "@/components/eb/Search";
import { cleanHtml } from "@/components/eb/HtmlWidget";
import { isPlaceholder, safeInline } from "@/lib/text";
import { PostsV2 } from "./Posts";
import { Arrow, Phone, phoneParts } from "./ui";
import { ICON_FLAT, ICON_IMAGES, PHOTO_SWAP, PHOTOS } from "@/lib/v2-visuals";
import { BRAND_LINE, TAGLINE } from "@/lib/data/site";

/*
 * The redesign lays every page out from its structure: each section of the page's element
 * tree (the same content the CMS edits) is classified (hero, card grid, image + text, stats,
 * logos, testimonials, FAQ, call to action, …) and drawn with the components below. All text,
 * images, links and forms are kept; phone-only copies of sections are skipped (the redesign
 * is responsive).
 */

const s = (v: unknown) => (typeof v === "string" ? v : undefined);
const html = (v: unknown) => ({ __html: safeInline(s(v)) });
const CARDS = new Set([
  "imageBox",
  "iconBox",
  "ekitIconBox",
  "flipBox",
  "eaelFlipBox",
  "counter",
  "creativeButton",
]);
const phoneOnly = (n: EbNode) =>
  /\belementor-hidden-desktop\b/.test(n.cls ?? "");
/** A local image file that is missing (it was already missing on the live site) is no content. */
const missing = (n: EbNode) => {
  const src = (n.image as ImgT | undefined)?.src;
  return n._type === "image" && (!src || (src.startsWith("/images/") && !existsSync(path.join(process.cwd(), "public", src))));
};
const hasContent = (n: EbNode): boolean =>
  !missing(n) && (!phoneOnly(n) &&
  (n._type !== "container" || (n.children ?? []).some(hasContent)));
const kids = (n: EbNode) => (n.children ?? []).filter(hasContent);
const isBox = (n: EbNode) => n._type === "container";

/** Every widget under a node (containers walked through). */
function widgets(n: EbNode, out: EbNode[] = []): EbNode[] {
  if (phoneOnly(n) || missing(n)) return out;
  if (isBox(n)) kids(n).forEach((c) => widgets(c, out));
  else out.push(n);
  return out;
}
/** A container holding a single thing, walked down to that thing. */
function unwrap(n: EbNode): EbNode {
  let cur = n;
  while (isBox(cur) && kids(cur).length === 1) cur = kids(cur)[0];
  return cur;
}
/** One card: a card widget, or a box holding one card widget plus an image and/or a button
 *  (drawn as the card's picture and link). */
function cardUnit(n: EbNode): EbNode | null {
  if (!isBox(n)) return CARDS.has(n._type) ? n : null;
  const w = widgets(n);
  const cards = w.filter((x) => CARDS.has(x._type));
  if (cards.length !== 1) return null;
  const rest = w.filter((x) => x !== cards[0]);
  if (!rest.every((x) => ["image", "button", "divider"].includes(x._type)))
    return null;
  const imgs = rest.filter((x) => x._type === "image");
  const btns = rest.filter((x) => x._type === "button");
  if (imgs.length > 1 || btns.length > 1) return null;
  return {
    ...cards[0],
    ...(imgs[0] ? { _media: imgs[0].image } : {}),
    ...(btns[0] ? { _cta: btns[0] } : {}),
  };
}
/** The cards a container holds when it is only cards (possibly in nested rows), else null. */
function cardsOf(n: EbNode): EbNode[] | null {
  const one = cardUnit(n);
  if (one) return [one];
  const u = unwrap(n);
  if (!isBox(u)) return null;
  const ks = kids(u);
  if (!ks.length) return null;
  const all = ks.map(cardsOf);
  return all.every(Boolean) ? (all.flat() as EbNode[]) : null;
}
const TEXTY = new Set(["heading", "textEditor", "divider"]);
/** Only headings and text (an intro). */
const texty = (n: EbNode) => {
  const w = widgets(n);
  return w.length > 0 && w.every((x) => TEXTY.has(x._type));
};
const smallImg = (x: EbNode) =>
  x._type === "image" && imgWidth(x) > 0 && imgWidth(x) <= 240;
/** A row of small images (certification badges, logos). */
const badgeRow = (n: EbNode) => {
  const w = widgets(n);
  return isBox(n) && w.length >= 2 && w.every(smallImg);
};
const imgWidth = (n: EbNode) =>
  ((n.image as ImgT | undefined)?.dw ??
    (n.image as ImgT | undefined)?.width ??
    0) as number;
const mediaOnly = (n: EbNode) => {
  const w = widgets(n);
  return (
    w.length > 0 && w.every((x) => x._type === "image" && imgWidth(x) > 240)
  );
};
const levelOf = (n: EbNode) => {
  const m = /^h([1-6])$/.exec(s(n.tag) ?? "h2");
  return m ? +m[1] : 7;
};

/* ------------------------------------------------------------------ text */

const ACRONYMS = new Set("IT TTR SOC MSP MSSP GSA ISO NIST MDR XDR EDR SIEM SASE MFA MDM NOC DR IR CMMC US USA AI IDS IPS VPN DDOS SAAS IAAS PAAS CISO CEO CTO HIPAA GDPR PCI DSS SOX SLA UBA ATT&CK MITRE DC VA NY FL IL MD GA TX CA NGFW UTM ITSM".split(" "));
const SMALL = new Set("a an the of for and or with to in on as at by vs".split(" "));

/** Acronyms typed as words in titles ("Iso 9001", "Managed It Services") back in capitals. */
function fixTitle(htmlText: string): string {
  return htmlText.replace(/(<[^>]+>)|([^<]+)/g, (m, tag: string | undefined, text: string | undefined) =>
    tag
      ? tag
      : (text ?? "")
          .replace(/\b(Iso|Gsa|Soc|Nist|Msp|Mdr|Xdr|Edr|Siem|Sase|Mfa|Mdm|Noc|Cmmc|Hipaa|Gdpr|Sla|Ngfw|Itsm)\b/g, (w) => w.toUpperCase())
          .replace(/\bIt(?= (?:Services?|Support|Solutions?|Consulting|Team|Professionals?|Infrastructure|Management|Helpdesk|Help|Experts?|Provider|Operations|Security|Needs|Partner|Outsourcing|Department|Systems?)\b)/g, "IT"),
  );
}

/** Headings typed in capitals on the old site ("MANAGED FIREWALL AS-A-SERVICE") are shown in
 *  title case; acronyms stay in capitals. Markup inside the heading is kept. */
function calm(htmlText?: string): string | undefined {
  if (!htmlText) return htmlText;
  const plain = htmlText.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "");
  const letters = plain.replace(/[^A-Za-z]/g, "");
  if (letters.length < 6 || letters.replace(/[^A-Z]/g, "").length / letters.length < 0.7) return fixTitle(htmlText);
  let first = true;
  return fixTitle(htmlText.replace(/(<[^>]+>)|([^<]+)/g, (m, tag: string | undefined, text: string | undefined) =>
    tag
      ? tag
      : (text ?? "").replace(/[A-Za-z0-9&]+/g, (w) => {
          const up = w.toUpperCase();
          const out = ACRONYMS.has(up) ? up : !first && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
          first = false;
          return out;
        }),
  ));
}

/* ------------------------------------------------------------------ icons */

/** Decorative shapes the live site used as card pictures: shown as the brand check icon. */
const DECOR = new Set([
  "/images/2024/04/down-arrow.svg",
  "/images/2024/04/3-nested-circle.svg",
  "/images/2024/04/eclipse-circle.svg",
]);

/** The live site's icon fonts (ElementsKit) are not loaded in the redesign: their icons are drawn as SVG. */
function V2Icon({
  value,
  icons,
}: {
  value: IconValue;
  icons: Record<string, string>;
}) {
  if (typeof value === "string" && value.trim().startsWith("<i")) {
    const d = /arrow/.test(value)
      ? "M5 12h14m-6-6 6 6-6 6"
      : /cross/.test(value)
        ? "m6 6 12 12M18 6 6 18"
        : /quote/.test(value)
          ? "M7 17h4v-6H8a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Zm8 0h4v-6h-3a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Z"
          : "m5 12.5 4.5 4.5L19 7.5";
    return (
      <svg
        viewBox="0 0 24 24"
        style={{ fill: "none" }}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
    );
  }
  return <Icon value={value} icons={icons} />;
}

/* ------------------------------------------------------------------ sections */

type Variant = "hero" | "light" | "muted" | "stats" | "cta" | "dark" | "logos";

/** Page sections, with sections that only include a shared section (template) expanded. */
function sectionsOf(children: EbNode[], ctx: RenderCtx): EbNode[] {
  const out: EbNode[] = [];
  for (const c of children) {
    if (phoneOnly(c)) continue;
    const u = unwrap(c);
    if (u._type === "template") {
      const t = ctx.templates[s(u.templateId) ?? ""];
      if (t) out.push(...sectionsOf(t.children, ctx));
    } else out.push(c);
  }
  const secs = out.filter((c) => widgets(c).length > 0);
  // a heading + text section right before a section of content is that section's intro
  const merged: EbNode[] = [];
  for (let i = 0; i < secs.length; i++) {
    const a = secs[i],
      b = secs[i + 1];
    if (i > 0 && b && texty(a) && !texty(b) && widgets(a).length <= 4) {
      merged.push({
        _type: "container",
        _key: `${a._key}-${b._key}`,
        _merged: true,
        children: [a, b],
      });
      i++;
    } else merged.push(a);
  }
  return merged;
}

function variantOf(sec: EbNode, i: number, alt: { n: number }): Variant {
  if (i === 0) return "hero";
  const w = widgets(sec);
  const types = new Set(w.map((x) => x._type));
  if (
    types.has("counter") &&
    w.filter((x) => x._type === "counter").length >= w.length - 2
  )
    return "stats";
  const short = w.every((x) =>
    ["heading", "textEditor", "button", "divider", "creativeButton"].includes(
      x._type,
    ),
  );
  if (short && types.has("button") && w.length <= 5) return "cta";
  if (types.has("ekitTestimonial")) return "dark";
  if (types.has("imageCarousel") && w.length <= 4) return "logos";
  alt.n++;
  return alt.n % 2 ? "light" : "muted";
}

const SECTION: Record<Variant, string> = {
  hero: "v2-dark relative overflow-hidden bg-ink pb-20 pt-36 md:pb-28 md:pt-44",
  light: "v2-sec relative bg-white py-20 md:py-28",
  muted: "v2-sec v2-sec-muted relative bg-mist py-20 md:py-28",
  stats: "v2-dark relative isolate overflow-hidden bg-ink py-20 md:py-24",
  cta: "bg-white py-16 md:py-24",
  dark: "v2-dark relative isolate overflow-hidden bg-ink py-20 md:py-28",
  logos: "v2-sec relative bg-white py-16 md:py-20",
};

export function Sections({
  doc,
  ctx: pageCtx,
}: {
  doc: EbDoc;
  ctx: RenderCtx;
}) {
  const secs = sectionsOf(doc.children, pageCtx);
  // exactly one h1 per page: the page's first h1, else its first heading (a post's title is its h1)
  const all = secs.flatMap((sec) => widgets(sec));
  const heads = all.filter(
    (w) => w._type === "heading" && !isPlaceholder(w.text),
  );
  const h1 = all.some((w) => w._type === "postTitle")
    ? ""
    : (heads.find((w) => s(w.tag) === "h1") ?? heads[0])?._key;
  const ctx: RenderCtx = { ...pageCtx, h1 };
  const alt = { n: 0 };
  return (
    <>
      {secs.map((sec, i) => {
        const v = variantOf(sec, i, alt);
        if (v === "hero")
          return <HeroSection key={sec._key} sec={sec} ctx={ctx} />;
        return (
          <section key={sec._key} className={SECTION[v]} data-section={v}>
            {v === "stats" || v === "dark" ? <HeroBackdrop soft /> : null}
            <div className="relative mx-auto max-w-7xl px-5 lg:px-8">
              {v === "cta" ? (
                <div
                  className="v2-cta v2-dark relative isolate overflow-hidden rounded-[1.5rem] bg-ink px-6 py-14 text-center md:px-16 md:py-20"
                  data-reveal
                >
                  <HeroBackdrop soft />
                  <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 [&_.v2-btnrow]:justify-center">
                    <Block node={sec} ctx={ctx} hero={false} top />
                    {ctx.phone ? <PhoneLink raw={ctx.phone} /> : null}
                  </div>
                </div>
              ) : splitText(sec) ? (
                <SplitText node={sec} ctx={ctx} />
              ) : (
                <Block node={sec} ctx={ctx} hero={false} top />
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ text sections */

const PROSE = new Set(["heading", "textEditor", "iconList", "divider", "button"]);

/** A section of only headings, text and lists that opens with a heading and has enough text
 *  to fill a column: drawn as heading on the left (sticky), text on the right. */
function splitText(sec: EbNode) {
  if (sec._merged) return false;
  const top = unwrap(sec);
  if (isBox(top) && kids(top).length >= 2 && kids(top).every(isBox)) return false;
  const w = widgets(sec);
  if (w.length < 3 || !w.every((x) => PROSE.has(x._type)) || w[0]._type !== "heading") return false;
  if (w.filter((x) => x._type === "heading").length > 3) return false;
  const body = w.filter((x) => x._type === "textEditor" || x._type === "iconList").length;
  return body >= 1 && JSON.stringify(w).length > 900;
}

function SplitText({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const w = widgets(node);
  let n = 1;
  while (n < w.length && (w[n]._type === "divider" || (w[n]._type === "heading" && n < 2 && levelOf(w[n]) >= levelOf(w[0])))) n++;
  return (
    <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
      <div className="lg:sticky lg:top-28 lg:self-start" data-reveal>
        <div className="flex flex-col gap-5">
          <Stack nodes={w.slice(0, n)} ctx={ctx} hero={false} />
        </div>
      </div>
      <div className="v2-split-body min-w-0" data-reveal>
        <Stack nodes={w.slice(n)} ctx={ctx} hero={false} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

type HeroParts = {
  lead: EbNode[];
  rest: EbNode[];
  media?: EbNode;
  generic: boolean;
};

/** The first section split into its text (lead), its own picture (media) and any rows of
 *  cards that follow inside it (rest). Multi-column heroes without a text column (the blog's
 *  featured + related posts) are drawn as they are (generic). */
function heroParts(node: EbNode): HeroParts {
  let top = node;
  while (isBox(top) && kids(top).length === 1 && isBox(kids(top)[0]))
    top = kids(top)[0];
  let items = isBox(top) ? kids(top) : [top];
  let media: EbNode | undefined;
  const isPic = (c: EbNode) =>
    (isBox(c) && mediaOnly(c)) ||
    (!isBox(c) && c._type === "image" && imgWidth(c) > 240);
  if (items.length === 2 && items.every(isBox) && items.some(isPic)) {
    const mi = items.findIndex(isPic);
    media = items[mi];
    items = kids(items[1 - mi]);
  } else if (items.some(isPic)) {
    media = items.find(isPic);
    items = items.filter((c) => c !== media);
  }
  if (
    !media &&
    items.length >= 2 &&
    items.every(isBox) &&
    !items.some(badgeRow) &&
    !items.some(texty)
  )
    return { lead: [], rest: [], generic: true };
  const split = items.findIndex(
    (c) =>
      isBox(c) &&
      !badgeRow(c) &&
      !texty(c) &&
      (kids(c).length >= 2 || !!cardsOf(c)),
  );
  return {
    lead: split < 0 ? items : items.slice(0, split),
    rest: split < 0 ? [] : items.slice(split),
    media,
    generic: false,
  };
}

/** The site's own key figures (the counters of the shared stats section), for the hero cards. */
function siteStats(ctx: RenderCtx): EbNode[] {
  for (const t of Object.values(ctx.templates)) {
    const c = t.children
      .flatMap((n) => widgets(n))
      .filter((w) => w._type === "counter");
    if (c.length >= 3) return c;
  }
  return [];
}

function Count({ node }: { node: EbNode }) {
  const end = s(node.end) ?? "0";
  const delim = s(node.delimiter);
  return (
    <>
      {s(node.prefix)}
      <span
        className="elementor-counter-number"
        data-duration="1800"
        data-to-value={end}
        data-from-value={s(node.start)}
        data-delimiter={delim}
      >
        {delim ? Number(end).toLocaleString("en-US").replace(/,/g, delim) : end}
      </span>
      <span className="text-brand-2">{s(node.suffix)}</span>
    </>
  );
}

/** The first screen: animated aurora + grid + data lines behind the page's own headline, and a
 *  3D-tilting picture with floating glass cards of the site's real figures. */
function HeroSection({ sec, ctx }: { sec: EbNode; ctx: RenderCtx }) {
  const parts = heroParts(sec);
  const home = ctx.path === "/";
  const stats = ctx.postKind ? [] : siteStats(ctx);
  const mediaImg = parts.media
    ? (widgets(parts.media).find((w) => w._type === "image")?.image as
        ImgT | undefined)
    : undefined;
  const photo = mediaImg?.src ? undefined : heroPhoto(ctx);
  // a hero that is only a title (Contact) stays a compact band
  const short = parts.lead.flatMap((n) => widgets(n)).length < 2;
  const showVisual = !parts.generic && !short && !!(mediaImg?.src || photo);
  return (
    <>
      <section
        className={`v2-hero v2-dark relative isolate overflow-hidden bg-ink ${parts.rest.length ? "pb-40 md:pb-48" : "pb-20 md:pb-28"} ${home ? "lg:min-h-[100svh]" : ""}`}
        data-section="hero"
      >
        <HeroBackdrop />
        <div
          className={`relative mx-auto flex max-w-7xl items-center px-5 pt-32 md:pt-40 lg:px-8 ${home ? "lg:min-h-[calc(100svh-8rem)]" : ""}`}
        >
          {parts.generic ? (
            <div className="w-full">
              <Block node={sec} ctx={ctx} hero />
            </div>
          ) : (
            <div
              className={`grid w-full items-center gap-14 ${showVisual ? "lg:grid-cols-[1.05fr_0.95fr]" : ""}`}
            >
              <div
                className={`v2-hero-copy flex min-w-0 flex-col gap-6 ${showVisual ? "" : "max-w-4xl"}`}
              >
                <p className="v2-hero-pill">
                  <span className="v2-live-dot" aria-hidden="true" />
                  {BRAND_LINE}
                  <span className="hidden sm:inline">
                    <span className="text-white/40">·</span> {TAGLINE}
                  </span>
                </p>
                <Stack nodes={parts.lead} ctx={ctx} hero />
                {stats.length ? (
                  <dl className="mt-2 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6 lg:hidden">
                    {stats.slice(0, 3).map((st) => (
                      <div key={st._key}>
                        <dt className="text-xs text-white/60">{s(st.title)}</dt>
                        <dd className="font-display text-2xl font-bold text-white">
                          <Count node={st} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
              {showVisual ? (
                <HeroVisual img={mediaImg} photo={photo} stats={stats} />
              ) : null}
            </div>
          )}
        </div>
        {home && !parts.rest.length ? (
          <a href="#v2-next" className="v2-scroll-cue" aria-label="Scroll down">
            <span />
          </a>
        ) : null}
      </section>
      {parts.rest.length ? (
        <section
          className="relative z-10 -mt-28 pb-6 md:-mt-36"
          data-section="hero-cards"
          id="v2-next"
        >
          <div className="mx-auto max-w-7xl px-5 lg:px-8 [&_.v2-card]:shadow-[0_30px_60px_-30px_rgba(0,21,46,0.35)]">
            <Stack nodes={parts.rest} ctx={ctx} hero={false} />
          </div>
        </section>
      ) : (
        <span id="v2-next" />
      )}
    </>
  );
}

function HeroBackdrop({ soft }: { soft?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 -z-10 ${soft ? "v2-backdrop-soft" : ""}`}
      aria-hidden="true"
    >
      <div className="v2-aurora">
        <span />
        <span />
        <span />
      </div>
      <div className="v2-hero-grid absolute inset-0" />
      <svg
        className="v2-flow absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        {soft ? null : (
          <defs>
            <linearGradient id="v2flow" x1="0" x2="1">
              <stop offset="0" stopColor="#3cc8f5" stopOpacity="0" />
              <stop offset=".5" stopColor="#3cc8f5" />
              <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        <path d="M760 860 C 900 760 960 700 1100 700 S 1320 640 1500 520" />
        <path d="M700 120 C 860 150 980 90 1120 110 S 1360 170 1500 120" />
        <path d="M-40 870 C 200 840 380 880 600 850 S 900 800 1000 900" />
      </svg>
      {soft ? null : (
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      )}
    </div>
  );
}

/** "Or call (866) 217-7225" under a call to action. */
function PhoneLink({ raw }: { raw: string }) {
  const tel = phoneParts(raw);
  return (
    <a
      href={tel.href}
      className="inline-flex items-center gap-2 text-sm font-medium text-white/70 transition hover:text-white"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/5 [&_svg]:h-3.5 [&_svg]:w-3.5">
        <Phone />
      </span>
      Or call {tel.label}
    </a>
  );
}

function HeroVisual({
  img,
  photo,
  stats,
}: {
  img?: ImgT;
  photo?: string;
  stats: EbNode[];
}) {
  const isPhoto =
    !!photo ||
    (!!img && (!!PHOTO_SWAP[img.src] || /\.(jpe?g)$/i.test(img.src)));
  const pic: ImgT = photo
    ? { src: photo, alt: "", width: 1600, height: 1067 }
    : img!;
  const [a, b, c] = stats;
  return (
    <div className="v2-hero-visual relative hidden lg:block" data-tilt>
      <div className="v2-tilt relative">
        <div
          className="absolute -inset-10 rounded-[2rem] bg-[radial-gradient(closest-side,rgba(37,99,235,0.45),transparent)] blur-2xl"
          aria-hidden="true"
        />
        <div className="v2-frame relative overflow-hidden rounded-[1.25rem] border border-white/15 bg-white/[0.04] shadow-[0_50px_100px_-40px_rgba(0,0,0,0.8)] backdrop-blur">
          <div
            className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5"
            aria-hidden="true"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="ml-3 h-2 w-40 rounded-full bg-white/10" />
          </div>
          <div
            className={`relative aspect-[5/4] ${isPhoto ? "v2-photo [&_img]:h-full [&_img]:w-full" : "grid place-items-center bg-white p-8 [&_img]:max-h-full [&_img]:w-auto [&_img]:object-contain"}`}
          >
            <Img img={{ ...pic, dw: 640, dh: 512, sizes: "600px" }} />
            {isPhoto ? (
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
            ) : null}
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-ink/70 px-3.5 py-2 text-sm font-medium text-white backdrop-blur">
              <span className="v2-live-dot" aria-hidden="true" />
              24/7 SOC monitoring
            </div>
          </div>
        </div>
        {a ? (
          <div
            className="v2-float v2-glass absolute -left-12 top-16 w-56"
            style={{ animationDelay: "0s" }}
          >
            <span
              className="v2-icon-tile v2-icon-solid !h-10 !w-10 text-white"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                style={{ fill: "none" }}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3 5 6v6c0 4.4 3 8.3 7 9 4-.7 7-4.6 7-9V6l-7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <p className="mt-3 font-display text-3xl font-bold text-white">
              <Count node={a} />
            </p>
            <p className="text-sm text-white/65">{s(a.title)}</p>
          </div>
        ) : null}
        {b ? (
          <div
            className="v2-float v2-glass absolute -right-8 -top-8 flex items-center gap-3"
            style={{ animationDelay: "-2s" }}
          >
            <span className="font-display text-3xl font-bold text-white">
              <Count node={b} />
            </span>
            <span className="max-w-[7rem] text-sm leading-tight text-white/65">
              {s(b.title)}
            </span>
          </div>
        ) : null}
        {c ? (
          <div
            className="v2-float v2-glass absolute -bottom-10 right-10 flex items-center gap-3"
            style={{ animationDelay: "-4s" }}
          >
            <span className="flex -space-x-2" aria-hidden="true">
              {["#3cc8f5", "#2563eb", "#21aae1"].map((col) => (
                <span
                  key={col}
                  className="h-8 w-8 rounded-full border-2 border-ink"
                  style={{
                    background: `linear-gradient(135deg, ${col}, #00152e)`,
                  }}
                />
              ))}
            </span>
            <span>
              <span className="block font-display text-2xl font-bold leading-none text-white">
                <Count node={c} />
              </span>
              <span className="text-sm text-white/65">{s(c.title)}</span>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** A photo for the hero of pages that have no picture of their own, by topic (none on blog posts). */
function heroPhoto(ctx: RenderCtx): string | undefined {
  if (ctx.postKind) return undefined;
  const p = ctx.path ?? "/";
  if (/locations|managed-it-services\/[a-z-]+-[a-z]{2}\//.test(p))
    return PHOTOS.city;
  if (/helpdesk|help-desk|contact|onsite/.test(p)) return PHOTOS.support;
  if (/backup|recovery|noc|network-operations|cloud|infrastructure/.test(p))
    return PHOTOS.dc;
  if (
    /cyber|security|soc|mdr|xdr|edr|firewall|penetration|vulnerab|dark-web|phish|forensic|siem|sase|mfa|trust|compliance/.test(
      p,
    )
  )
    return PHOTOS.soc;
  if (/consult|about|partner|industr|case-stud|career/.test(p))
    return PHOTOS.board;
  if (/blog|resources|whitepaper|datasheet|guide/.test(p))
    return PHOTOS.analytics;
  return PHOTOS.dcwoman;
}

/* ------------------------------------------------------------------ layout */

type BP = { node: EbNode; ctx: RenderCtx; hero: boolean; top?: boolean };

function Block({ node, ctx, hero, top }: BP): ReactNode {
  if (phoneOnly(node)) return null;
  if (!isBox(node)) return <Widget node={node} ctx={ctx} hero={hero} />;
  const cards = cardsOf(node);
  if (cards) return <CardGrid cards={cards} ctx={ctx} />;
  if (badgeRow(node))
    return (
      <div className="v2-badges flex flex-wrap items-center gap-5">
        {widgets(node).map((w) => (
          <ImageW key={w._key} node={w} hero={hero} />
        ))}
      </div>
    );
  const ks = kids(node);
  // a widget (FAQ, text, list) next to a large picture: side by side
  if (ks.length === 2 && !ks.some(isBox)) {
    const pi = ks.findIndex((k) => k._type === "image" && imgWidth(k) > 240);
    const other = ks[1 - pi];
    if (pi >= 0 && ["nestedAccordion", "textEditor", "iconList"].includes(other?._type))
      return (
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className={`min-w-0 ${pi === 0 ? "lg:order-2" : ""}`} data-reveal>
            <Widget node={other} ctx={ctx} hero={false} />
          </div>
          <div className="v2-media-col min-w-0" data-reveal>
            <MediaFrame node={ks[pi]} ctx={ctx} hero={false} />
          </div>
        </div>
      );
  }
  if (node._merged) return <Stack nodes={ks} ctx={ctx} hero={false} top />;
  // rows of cards with one intro column among them: the intro on top, then one grid
  if (ks.length && ks.every(isBox)) {
    const flat = ks.flatMap((k) =>
      isBox(k) && !cardsOf(k) && kids(k).length >= 2 && kids(k).every(isBox)
        ? kids(k)
        : [k],
    );
    const grids = flat.map(cardsOf);
    const others = flat.filter((_, i) => !grids[i]);
    const all = grids.filter(Boolean).flat() as EbNode[];
    if (
      all.length >= 2 &&
      others.length === 1 &&
      widgets(others[0]).every(
        (x) => TEXTY.has(x._type) || x._type === "button",
      )
    )
      return (
        <div className="flex flex-col gap-12">
          <IntroRow node={others[0]} ctx={ctx} />
          <CardGrid cards={all} ctx={ctx} />
        </div>
      );
  }
  if (ks.length >= 2 && ks.every(isBox))
    return <Columns nodes={ks} ctx={ctx} hero={hero} />;
  return <Stack nodes={ks} ctx={ctx} hero={hero} top={top} />;
}

/** A section intro: headings and text on the left, its buttons on the right. */
function IntroRow({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const w = widgets(node);
  const text = w.filter((x) => x._type !== "button");
  const btns = w.filter((x) => x._type === "button");
  return (
    <div
      className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end"
      data-reveal
    >
      <div className="flex max-w-3xl flex-col gap-4">
        <Stack nodes={text} ctx={ctx} hero={false} />
      </div>
      {btns.length ? (
        <div className="flex flex-none flex-wrap gap-3">
          {btns.map((b, i) => (
            <ButtonW key={b._key} node={b} ghost={i > 0} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Stack({
  nodes,
  ctx,
  hero,
  top,
}: {
  nodes: EbNode[];
  ctx: RenderCtx;
  hero: boolean;
  top?: boolean;
}) {
  // group: card runs -> one grid, button runs -> one row
  type Item =
    | { kind: "node"; node: EbNode }
    | { kind: "cards"; cards: EbNode[]; key: string }
    | { kind: "buttons"; nodes: EbNode[] };
  const items: Item[] = [];
  for (const n of nodes) {
    if (phoneOnly(n)) continue;
    const c = isBox(n) || CARDS.has(n._type) ? cardsOf(n) : null;
    const last = items[items.length - 1];
    if (c) {
      if (last?.kind === "cards") last.cards.push(...c);
      else items.push({ kind: "cards", cards: [...c], key: n._key });
      continue;
    }
    const u = unwrap(n);
    if (u._type === "button") {
      if (last?.kind === "buttons") last.nodes.push(u);
      else items.push({ kind: "buttons", nodes: [u] });
      continue;
    }
    items.push({ kind: "node", node: n });
  }
  // an intro (headings + text) before a grid/columns is centred above it
  const firstGrid =
    hero || !top
      ? -1
      : items.findIndex(
          (it) =>
            it.kind === "cards" ||
            (it.kind === "node" && isBox(it.node) && !texty(it.node)),
        );
  const introEnd =
    firstGrid > 0 &&
    items
      .slice(0, firstGrid)
      .every((it) => it.kind === "node" && texty(it.node))
      ? firstGrid
      : 0;

  const render = (it: Item, i: number) => {
    if (it.kind === "cards")
      return <CardGrid key={it.key} cards={it.cards} ctx={ctx} />;
    if (it.kind === "buttons")
      return (
        <div
          key={it.nodes[0]._key}
          className="v2-btnrow flex flex-wrap items-center gap-3"
        >
          {it.nodes.map((b, j) => (
            <ButtonW key={b._key} node={b} ghost={j > 0} />
          ))}
        </div>
      );
    const next = items[i + 1];
    const eyebrow =
      unwrap(it.node)._type === "heading" &&
      next?.kind === "node" &&
      unwrap(next.node)._type === "heading" &&
      levelOf(unwrap(next.node)) < levelOf(unwrap(it.node)) &&
      (s(unwrap(it.node).text) ?? "").length < 80;
    return eyebrow ? (
      <Eyebrow key={it.node._key} node={unwrap(it.node)} h1={ctx.h1} />
    ) : (
      <Block key={it.node._key} node={it.node} ctx={ctx} hero={hero} />
    );
  };

  if (introEnd)
    return (
      <div className="flex flex-col gap-12">
        <div
          className="v2-intro mx-auto flex max-w-3xl flex-col items-center gap-5 text-center"
          data-reveal
        >
          {items.slice(0, introEnd).map(render)}
        </div>
        {items.slice(introEnd).map((it, j) => render(it, j + introEnd))}
      </div>
    );
  return <div className="flex min-w-0 flex-col gap-6">{items.map(render)}</div>;
}

function Columns({
  nodes,
  ctx,
  hero,
}: {
  nodes: EbNode[];
  ctx: RenderCtx;
  hero: boolean;
}) {
  const n = nodes.length;
  const media = nodes.map(mediaOnly);
  // an article and its sidebar
  const article =
    n === 2 && widgets(nodes[0]).some((x) => x._type === "postContent");
  if (n === 2 && article)
    return (
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div className="min-w-0">
          <Block node={nodes[0]} ctx={ctx} hero={false} />
        </div>
        <aside className="min-w-0 [&_.v2-h1]:!text-2xl [&_.v2-h2]:!text-2xl">
          <Block node={nodes[1]} ctx={ctx} hero={false} />
        </aside>
      </div>
    );
  if (n === 2) {
    return (
      <div
        className={`grid gap-12 lg:grid-cols-2 lg:gap-16 [&_.v2-h1]:!text-[clamp(1.5rem,2.1vw,2rem)] [&_.v2-h2]:!text-[clamp(1.5rem,2.1vw,2rem)] ${media.some(Boolean) ? "items-center" : "items-start"}`}
      >
        {nodes.map((c, i) => (
          <div
            key={c._key}
            className={`min-w-0 ${media[i] ? "v2-media-col" : ""}`}
            data-reveal
          >
            {media[i] ? (
              <MediaFrame node={c} ctx={ctx} hero={hero} />
            ) : (
              <Block node={c} ctx={ctx} hero={hero && i === 0} />
            )}
          </div>
        ))}
      </div>
    );
  }
  const cols =
    n === 3 ? "lg:grid-cols-3" : n === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  // small columns of heading + text read as feature cards
  const asCard = (c: EbNode) => {
    const w = widgets(c);
    return (
      w.some((x) => x._type === "heading") &&
      w.length <= 6 &&
      !w.some(
        (x) =>
          ["image", "posts", "html", "fluentForm", "nestedAccordion"].includes(
            x._type,
          ) && imgWidth(x) > 240,
      )
    );
  };
  return (
    <div className={`grid gap-6 md:grid-cols-2 ${cols}`}>
      {nodes.map((c) => (
        <div
          key={c._key}
          className={`min-w-0 ${asCard(c) ? "v2-card [&_.v2-h1]:!text-[1.25rem] [&_.v2-h2]:!text-[1.25rem] [&_.v2-h3]:!text-[1.15rem]" : ""}`}
          data-reveal
        >
          <Block node={c} ctx={ctx} hero={false} />
        </div>
      ))}
    </div>
  );
}

function MediaFrame({ node, ctx, hero }: BP) {
  return (
    <div className="v2-media relative">
      {hero ? (
        <div
          className="absolute -inset-6 rounded-[1.6rem] bg-gradient-to-tr from-brand/30 via-electric/20 to-transparent blur-2xl"
          aria-hidden="true"
        />
      ) : null}
      <div className="v2-media-frame relative overflow-hidden rounded-[1.1rem] border border-line/60 shadow-[0_40px_80px_-40px_rgba(0,21,46,0.45)] [&_img]:h-auto [&_img]:w-full">
        <Block node={node} ctx={ctx} hero={hero} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ cards */

function CardGrid({ cards, ctx }: { cards: EbNode[]; ctx: RenderCtx }) {
  if (cards.every((c) => c._type === "creativeButton"))
    return (
      <div className="flex flex-wrap justify-center gap-3" data-reveal>
        {cards.map((c) => (
          <Chip key={c._key} node={c} ctx={ctx} />
        ))}
      </div>
    );
  if (cards.every((c) => c._type === "counter"))
    return (
      <div
        className={`grid grid-cols-2 gap-6 ${cards.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
      >
        {cards.map((c) => (
          <Stat key={c._key} node={c} />
        ))}
      </div>
    );
  const n = cards.length;
  const cols =
    n === 2
      ? "@xl:grid-cols-2"
      : n === 4 || n === 8
        ? "@xl:grid-cols-2 @5xl:grid-cols-4"
        : "@xl:grid-cols-2 @4xl:grid-cols-3";
  return (
    <div className="@container">
      <div className={`grid gap-6 ${cols}`}>
        {cards.map((c, i) => (
          <div
            key={c._key}
            data-reveal
            style={{ transitionDelay: `${(i % 4) * 70}ms` }}
          >
            <Card node={c} ctx={ctx} />
          </div>
        ))}
      </div>
    </div>
  );
}

type FlipSide = {
  image?: ImgT;
  icon?: IconValue;
  title?: string;
  body?: RichT;
  description?: string;
  button?: Link & { text: string };
};

function Card({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  let media: ReactNode = null;
  let title: string | undefined;
  let text: ReactNode = null;
  let link = node.link as Link | undefined;
  let button: (Link & { text: string }) | undefined;
  const iconTile = (v?: IconValue) =>
    v ? (
      <span className="v2-icon-tile">
        {<V2Icon value={v} icons={ctx.icons} />}
      </span>
    ) : null;
  const imgTile = (img?: ImgT) =>
    img?.src ? (
      DECOR.has(img.src) ? (
        <span className="v2-icon-tile v2-icon-solid text-white">
          <V2Icon
            value='<i class="icon icon-checkmark"></i>'
            icons={ctx.icons}
          />
        </span>
      ) : PHOTO_SWAP[img.src] ? (
        <div className="v2-photo -mx-[1.6rem] -mt-[1.6rem] mb-2 aspect-[16/10] overflow-hidden rounded-t-[0.9rem] [&_img]:h-full [&_img]:w-full">
          <Img img={img} />
        </div>
      ) : ICON_IMAGES.has(img.src) ? (
        <span className="v2-icon-tile v2-icon-solid v2-icon-white">
          <Img img={img} />
        </span>
      ) : ICON_FLAT.has(img.src) ? (
        <span className="v2-icon-tile v2-icon-flat">
          <Img img={img} />
        </span>
      ) : (img.dw ?? img.width ?? 0) <= 240 ? (
        <span className="v2-icon-tile">
          <Img img={img} />
        </span>
      ) : (
        <div className="mb-1 flex aspect-[16/10] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-mist to-[#e9f3fb] p-5 [&_img]:h-full [&_img]:max-h-full [&_img]:w-auto [&_img]:max-w-full [&_img]:object-contain [.v2-dark_&]:from-white/5 [.v2-dark_&]:to-white/[0.02]">
          <Img img={img} />
        </div>
      )
    ) : null;
  switch (node._type) {
    case "imageBox":
      media = imgTile(node.image as ImgT);
      title = s(node.title);
      text = node.description ? (
        <p
          className="text-[0.97rem] leading-relaxed"
          dangerouslySetInnerHTML={html(node.description)}
        />
      ) : null;
      break;
    case "iconBox":
    case "ekitIconBox":
      media = iconTile(node.icon as IconValue);
      title = s(node.title);
      text = node.description ? (
        <p
          className="text-[0.97rem] leading-relaxed"
          dangerouslySetInnerHTML={html(node.description)}
        />
      ) : null;
      button = node.button as (Link & { text: string }) | undefined;
      break;
    case "eaelFlipBox":
    case "flipBox": {
      const f = (node.front ?? {}) as FlipSide;
      const b = (node.back ?? {}) as FlipSide;
      media =
        f.image?.src &&
        (ICON_FLAT.has(f.image.src) || PHOTO_SWAP[f.image.src]) ? (
          imgTile(f.image)
        ) : f.image?.src ? (
          <span className="v2-icon-tile v2-icon-solid v2-icon-white">
            <Img img={f.image} />
          </span>
        ) : (
          iconTile(f.icon)
        );
      title = f.title || b.title;
      const body = b.body?.length ? b.body : f.body;
      text = body?.length ? (
        <div className="v2-prose !text-[0.97rem]">
          <Rich value={body} />
        </div>
      ) : b.description || f.description ? (
        <p
          className="text-[0.97rem] leading-relaxed"
          dangerouslySetInnerHTML={html(b.description || f.description)}
        />
      ) : null;
      button = b.button ?? f.button;
      break;
    }
  }
  const extraImg = node._media as ImgT | undefined;
  if (extraImg?.src && !media) media = imgTile(extraImg);
  else if (extraImg?.src)
    media = (
      <>
        {imgTile(extraImg)}
        {media}
      </>
    );
  const cta = node._cta as EbNode | undefined;
  if (cta && !button)
    button = {
      ...((cta.link as Link) ?? { href: "" }),
      text: s(cta.text) ?? "",
    };
  if (button?.href && !link?.href) link = button;
  const H = "h3";
  return (
    <div className="v2-card group">
      {media}
      {title ? (
        <H className="v2-h3 !text-[1.15rem]">
          {link?.href ? (
            <a
              {...aProps(link)}
              className="after:absolute after:inset-0 after:rounded-[1.25rem]"
              dangerouslySetInnerHTML={html(calm(title))}
            />
          ) : (
            <span dangerouslySetInnerHTML={html(calm(title))} />
          )}
        </H>
      ) : null}
      {text}
      {button?.text || link?.href ? (
        <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-electric">
          {button?.text || "Learn more"}
          <Arrow />
        </span>
      ) : null}
    </div>
  );
}

function Chip({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const link = node.link as Link | undefined;
  return (
    <a
      {...aProps(link)}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[0.95rem] font-medium text-navy shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:text-electric [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:fill-brand"
    >
      {node.iconLeft ? (
        <V2Icon value={node.iconLeft as IconValue} icons={ctx.icons} />
      ) : null}
      {s(node.text)}
    </a>
  );
}

function Stat({ node }: { node: EbNode }) {
  const end = s(node.end) ?? "0";
  const delim = s(node.delimiter);
  const shown = delim
    ? Number(end).toLocaleString("en-US").replace(/,/g, delim)
    : end;
  return (
    <div
      className="v2-stat relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur"
      data-reveal
    >
      <p className="font-display text-5xl font-extrabold tracking-tight text-white md:text-6xl">
        {s(node.prefix)}
        <span
          className="elementor-counter-number"
          data-duration={s(node.duration)}
          data-to-value={end}
          data-from-value={s(node.start)}
          data-delimiter={delim}
        >
          {shown}
        </span>
        <span className="bg-gradient-to-r from-brand-2 to-electric bg-clip-text text-transparent">
          {s(node.suffix)}
        </span>
      </p>
      {node.title ? (
        <p className="mt-2 text-sm font-medium text-white/70">
          {s(node.title)}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ widgets */

function Eyebrow({ node, h1 }: { node: EbNode; h1?: string }) {
  const own = s(node.tag) && /^h[1-6]$/.test(s(node.tag)!) ? s(node.tag)! : "p";
  const P = (
    h1 === undefined ? own : node._key === h1 ? "h1" : own === "h1" ? "h2" : own
  ) as "p";
  return <P className="v2-eyebrow" dangerouslySetInnerHTML={html(node.text)} />;
}

function HeadingW({
  node,
  hero,
  h1,
}: {
  node: EbNode;
  hero: boolean;
  h1?: string;
}) {
  if (isPlaceholder(node.text)) return null;
  const own = s(node.tag) ?? "h2";
  const tag =
    h1 === undefined
      ? own
      : node._key === h1
        ? "h1"
        : own === "h1"
          ? "h2"
          : own;
  const T = (/^(h[1-6]|p|div|span)$/.test(tag) ? tag : "h2") as "h2";
  const lvl = levelOf(node);
  const cls =
    lvl === 1
      ? "v2-h1"
      : lvl === 2
        ? hero
          ? "v2-h1 !text-[clamp(2.1rem,4.4vw,3.6rem)]"
          : "v2-h2"
        : lvl === 3
          ? "v2-h3"
          : lvl <= 6
            ? "v2-h4"
            : "text-lg font-medium text-navy";
  const link = node.link as Link | undefined;
  return (
    <T className={cls}>
      {link?.href ? (
        <a {...aProps(link)} dangerouslySetInnerHTML={html(calm(s(node.text)))} />
      ) : (
        <span dangerouslySetInnerHTML={html(calm(s(node.text)))} />
      )}
    </T>
  );
}

function ButtonW({ node, ghost }: { node: EbNode; ghost?: boolean }) {
  const link = node.link as Link | undefined;
  const text = s(node.text);
  if (!text) return null;
  return (
    <a
      {...aProps(link)}
      className={`v2-btn ${ghost ? "v2-btn-ghost" : "v2-btn-primary"}`}
      id={s(node.id)}
    >
      {text}
      <Arrow />
    </a>
  );
}

type ListItem = {
  _key: string;
  text: string;
  link?: Link;
  icon?: IconValue;
  dynamic?: "title";
};

function ListW({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const items = (node.items as ListItem[]) ?? [];
  const label = (it: ListItem) =>
    it.dynamic === "title" ? (
      <span>{ctx.post?.title}</span>
    ) : (
      <span dangerouslySetInnerHTML={html(it.text)} />
    );
  if (/layout-inline/.test(node.cls ?? ""))
    return (
      <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70 [.v2-dark_&]:text-white/70">
        {items.map((it) => (
          <li key={it._key} className="[&_a]:transition hover:[&_a]:text-white">
            {it.link?.href ? (
              <a {...aProps(it.link)}>{label(it)}</a>
            ) : (
              label(it)
            )}
          </li>
        ))}
      </ul>
    );
  const twoCols = items.length >= 6 && !items.some((it) => (it.text ?? "").length > 90);
  return (
    <ul className={`v2-list ${twoCols ? "@2xl:columns-2 @2xl:gap-x-12" : ""}`}>
      {items.map((it) => (
        <li key={it._key}>
          <svg viewBox="0 0 20 20" className="v2-check" aria-hidden="true">
            <path d="m4.5 10.5 3.5 3.5 7.5-8" />
          </svg>
          {it.link?.href ? (
            <a {...aProps(it.link)} className="hover:text-electric">
              {label(it)}
            </a>
          ) : (
            label(it)
          )}
        </li>
      ))}
    </ul>
  );
}

type AccItem = {
  _key: string;
  title: string;
  open?: boolean;
  content: EbNode[];
};

function AccordionW({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  const items = (node.items as AccItem[]) ?? [];
  return (
    <div className="flex flex-col gap-3">
      {items.map((it, i) => (
        <details key={it._key} className="v2-acc" open={it.open}>
          <summary>
            <span className="v2-acc-num" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex-1" dangerouslySetInnerHTML={html(it.title)} />
            <span className="v2-plus" aria-hidden="true">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M10 4v12M4 10h12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </summary>
          <div className="v2-acc-body">
            <Stack nodes={it.content ?? []} ctx={ctx} hero={false} />
          </div>
        </details>
      ))}
    </div>
  );
}

type Slide = { _key: string; image: ImgT; link?: Link };

function LogosW({ node }: { node: EbNode }) {
  const slides = ((node.slides as Slide[]) ?? []).filter((sl) => sl.image?.src);
  const row = (dup: boolean) =>
    slides.map((sl) => (
      <div
        key={(dup ? "d" : "") + sl._key}
        className="flex h-20 w-44 flex-none items-center justify-center px-6 grayscale transition hover:grayscale-0 [&_img]:max-h-14 [&_img]:w-auto [&_img]:object-contain"
        aria-hidden={dup || undefined}
      >
        <Img img={sl.image} />
      </div>
    ));
  // logo sheets (several logos in one wide image): shown whole, one under the other
  if (slides.every((sl) => (sl.image.width ?? 0) > 3 * (sl.image.height ?? 1)))
    return (
      <div className="flex flex-col gap-4" data-reveal>
        {slides.map((sl) => (
          <div key={sl._key} className="rounded-2xl border border-line bg-white px-6 py-5 shadow-sm [&_img]:h-auto [&_img]:w-full">
            <Img img={{ ...sl.image, dw: 1200, dh: Math.round((1200 * (sl.image.height ?? 180)) / (sl.image.width ?? 1536)), sizes: "(max-width: 1280px) 100vw, 1200px" }} />
          </div>
        ))}
      </div>
    );
  if (slides.length >= 10) {
    const half = Math.ceil(slides.length / 2);
    const part = (list: Slide[], dup: boolean) =>
      list.map((sl) => (
        <div
          key={(dup ? "d" : "") + sl._key}
          className="v2-logo"
          aria-hidden={dup || undefined}
        >
          <Img img={sl.image} />
        </div>
      ));
    return (
      <div className="flex flex-col gap-4" data-reveal>
        {[slides.slice(0, half), slides.slice(half)].map((list, r) => (
          <div key={r} className="v2-marquee overflow-hidden">
            <div className={`v2-marquee-track ${r ? "v2-reverse" : ""}`}>
              {part(list, false)}
              {part(list, true)}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="v2-marquee overflow-hidden" data-reveal>
      <div className="v2-marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

type Testimonial = {
  _key: string;
  image?: ImgT;
  name: string;
  designation: string;
  quote: string;
  stars: number;
};

function TestimonialsW({ node }: { node: EbNode }) {
  const items = ((node.items as Testimonial[]) ?? []).filter(
    (t) => !isPlaceholder(t.quote),
  );
  const avg = items.length
    ? items.reduce((a, t) => a + (t.stars || 5), 0) / items.length
    : 0;
  return (
    <div className="flex flex-col gap-10">
      {items.length ? (
        <p
          className="flex flex-wrap items-center gap-3 text-sm text-white/70"
          data-reveal
        >
          <span className="font-display text-3xl font-bold text-white">
            {avg.toFixed(1)}
          </span>
          <span className="text-amber-400" aria-hidden="true">
            ★★★★★
          </span>
          <span>average rating from {items.length} client reviews</span>
        </p>
      ) : null}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((t) => (
          <figure
            key={t._key}
            className="v2-card v2-quote"
            data-reveal
          >
            <div
              className="text-amber-400"
              aria-label={`${t.stars} out of 5 stars`}
            >
              {"★".repeat(t.stars || 5)}
            </div>
            <blockquote className="text-[1.02rem] leading-relaxed text-navy [.v2-dark_&]:text-white/85">
              “{t.quote}”
            </blockquote>
            <figcaption className="mt-auto flex items-center gap-3 pt-3">
              {t.image?.src ? (
                <span className="h-11 w-11 overflow-hidden rounded-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                  <Img img={t.image} />
                </span>
              ) : null}
              <span>
                <span className="block font-semibold text-navy [.v2-dark_&]:text-white">
                  {t.name}
                </span>
                <span className="block text-sm">{t.designation}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function ImageW({ node, hero }: { node: EbNode; hero: boolean }) {
  const img = node.image as ImgT | undefined;
  if (!img) return null;
  if (ICON_IMAGES.has(img.src) || ICON_FLAT.has(img.src))
    return (
      <span
        className={`v2-icon-tile ${ICON_FLAT.has(img.src) ? "v2-icon-flat" : "v2-icon-solid v2-icon-white"}`}
      >
        <Img img={img} />
      </span>
    );
  const small = imgWidth(node) > 0 && imgWidth(node) <= 240;
  const link = node.link as Link | undefined;
  const pic = (
    <Img
      img={img}
      swapKey={node._key}
      priority={hero}
      className={
        small
          ? "h-auto max-h-28 w-auto"
          : PHOTO_SWAP[img.src] || /\.jpe?g$/i.test(img.src)
            ? "v2-wide-photo w-full rounded-[1.1rem] object-cover"
            : "mx-auto h-auto max-h-[620px] w-auto max-w-full rounded-[1.1rem] object-contain"
      }
    />
  );
  const body = link?.href ? <a {...aProps(link)}>{pic}</a> : pic;
  return small ? (
    <span className="inline-flex">{body}</span>
  ) : (
    <figure className="m-0">
      {body}
      {node.caption ? (
        <figcaption className="mt-2 text-center text-sm">
          {s(node.caption)}
        </figcaption>
      ) : null}
    </figure>
  );
}

function Widget({ node, ctx, hero }: BP): ReactNode {
  switch (node._type) {
    case "heading":
      return <HeadingW node={node} hero={hero} h1={ctx.h1} />;
    case "textEditor":
      return (
        <div className="v2-prose max-w-none">
          <Rich value={node.body as RichT} />
        </div>
      );
    case "image":
      return <ImageW node={node} hero={hero} />;
    case "button":
      return <ButtonW node={node} />;
    case "icon":
      return (
        <span className="v2-icon-tile">
          <V2Icon value={node.icon as IconValue} icons={ctx.icons} />
        </span>
      );
    case "iconList":
      return (
        <div className="@container">
          <ListW node={node} ctx={ctx} />
        </div>
      );
    case "divider":
      // decorative lines are left out; a divider with words keeps them
      return node.inner && /[a-z]/i.test(String(node.inner).replace(/<[^>]+>/g, "")) ? (
        <span className="text-sm" dangerouslySetInnerHTML={{ __html: s(node.inner)! }} />
      ) : null;
    case "imageBox":
    case "iconBox":
    case "ekitIconBox":
    case "eaelFlipBox":
    case "flipBox":
      return <Card node={node} ctx={ctx} />;
    case "counter":
      return <Stat node={node} />;
    case "creativeButton":
      return <Chip node={node} ctx={ctx} />;
    case "nestedAccordion":
      return <AccordionW node={node} ctx={ctx} />;
    case "imageCarousel":
      return <LogosW node={node} />;
    case "mediaCarousel":
      return null; // phone-only duplicate of the testimonials on the live site
    case "ekitTestimonial":
      return <TestimonialsW node={node} />;
    case "template": {
      const t = ctx.templates[s(node.templateId) ?? ""];
      return t ? <Stack nodes={t.children} ctx={ctx} hero={hero} /> : null;
    }
    case "posts":
      return <PostsV2 node={node} ctx={ctx} />;
    case "search":
      return (
        <div className="elementor-widget-wpr-search v2-search">
          <SearchWidget
            placeholder={s(node.placeholder) ?? "Search..."}
            icon={<V2Icon value={node.icon as IconValue} icons={ctx.icons} />}
            posts={ctx.posts.map((p) => ({ title: p.title, path: p.path }))}
          />
        </div>
      );
    case "html":
      return (
        <div
          className="v2-form min-w-0 rounded-[1.1rem] border border-line bg-white p-6 text-navy shadow-sm md:p-8"
          dangerouslySetInnerHTML={{ __html: cleanHtml(s(node.code) ?? "") }}
        />
      );
    case "fluentForm":
      return (
        <div className="v2-form rounded-[1.1rem] border border-line bg-white p-6 text-navy shadow-sm md:p-8">
          <FluentForm
            formHtml={s(node.formHtml) ?? ""}
            pdf={ctx.post && "pdf" in ctx.post ? ctx.post.pdf : undefined}
          />
        </div>
      );
    case "postTitle":
      return (
        <div className="[&_h1]:v2-h1 [&_.elementor-heading-title]:font-display [&_.elementor-heading-title]:text-[clamp(2rem,4vw,3.2rem)] [&_.elementor-heading-title]:font-extrabold [&_.elementor-heading-title]:leading-tight [&_.elementor-heading-title]:tracking-tight [&_.elementor-heading-title]:text-white">
          <PostTitle node={node} ctx={ctx} />
        </div>
      );
    case "postImage":
      return (
        <div className="overflow-hidden rounded-[1.1rem] [&_img]:h-auto [&_img]:w-full">
          <PostImage ctx={ctx} />
        </div>
      );
    case "postInfo":
      return (
        <div className="text-sm [&_a]:hover:text-brand [&_li]:inline-flex [&_li]:items-center [&_li]:gap-1.5 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:fill-brand [&_ul]:flex [&_ul]:flex-wrap [&_ul]:gap-x-5 [&_ul]:gap-y-1">
          <PostInfo node={node} ctx={ctx} />
        </div>
      );
    case "postContent":
      return (
        <div className="v2-prose">
          <PostContent ctx={ctx} />
        </div>
      );
    case "postNav":
      return (
        <div className="grid gap-4 text-sm [&_a]:font-semibold [&_a]:text-navy hover:[&_a]:text-electric [&_svg]:hidden sm:[&>div]:grid sm:[&>div]:grid-cols-2">
          <PostNav ctx={ctx} />
        </div>
      );
    case "rating":
      return (
        <span className="text-amber-400" aria-label="5 out of 5 stars">
          ★★★★★
        </span>
      );
    case "socialIcons":
    case "siteLogo":
    case "navMenu":
    case "spacer":
      return null;
    default:
      return <Fragment />;
  }
}
