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
import { Arrow } from "./ui";
import { ICON_FLAT, ICON_IMAGES, PHOTO_SWAP, PHOTOS } from "@/lib/v2-visuals";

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
const hasContent = (n: EbNode): boolean => !phoneOnly(n) && (n._type !== "container" || (n.children ?? []).some(hasContent));
const kids = (n: EbNode) => (n.children ?? []).filter(hasContent);
const isBox = (n: EbNode) => n._type === "container";

/** Every widget under a node (containers walked through). */
function widgets(n: EbNode, out: EbNode[] = []): EbNode[] {
  if (phoneOnly(n)) return out;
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

/* ------------------------------------------------------------------ icons */

/** Decorative shapes the live site used as card pictures: shown as the brand check icon. */
const DECOR = new Set(["/images/2024/04/down-arrow.svg", "/images/2024/04/3-nested-circle.svg", "/images/2024/04/eclipse-circle.svg"]);

/** The live site's icon fonts (ElementsKit) are not loaded in the redesign: their icons are drawn as SVG. */
function V2Icon({ value, icons }: { value: IconValue; icons: Record<string, string> }) {
  if (typeof value === "string" && value.trim().startsWith("<i")) {
    const d = /arrow/.test(value) ? "M5 12h14m-6-6 6 6-6 6" : /cross/.test(value) ? "m6 6 12 12M18 6 6 18" : /quote/.test(value) ? "M7 17h4v-6H8a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Zm8 0h4v-6h-3a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Z" : "m5 12.5 4.5 4.5L19 7.5";
    return (
      <svg viewBox="0 0 24 24" style={{ fill: "none" }} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    );
  }
  return <Icon value={value} icons={icons} />;
}

/* ------------------------------------------------------------------ sections */

type Variant = "hero" | "light" | "muted" | "stats" | "cta" | "dark";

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
  alt.n++;
  return alt.n % 2 ? "light" : "muted";
}

const SECTION: Record<Variant, string> = {
  hero: "v2-dark relative overflow-hidden bg-ink pb-20 pt-36 md:pb-28 md:pt-44",
  light: "bg-white py-20 md:py-28",
  muted: "bg-mist py-20 md:py-28",
  stats: "v2-dark relative overflow-hidden bg-navy py-16 md:py-20",
  cta: "bg-white py-16 md:py-20",
  dark: "v2-dark bg-ink py-20 md:py-28",
};

export function Sections({ doc, ctx: pageCtx }: { doc: EbDoc; ctx: RenderCtx }) {
  const secs = sectionsOf(doc.children, pageCtx);
  // exactly one h1 per page: the page's first h1, else its first heading (a post's title is its h1)
  const all = secs.flatMap((sec) => widgets(sec));
  const heads = all.filter((w) => w._type === "heading" && !isPlaceholder(w.text));
  const h1 = all.some((w) => w._type === "postTitle") ? "" : (heads.find((w) => s(w.tag) === "h1") ?? heads[0])?._key;
  const ctx: RenderCtx = { ...pageCtx, h1 };
  const alt = { n: 0 };
  return (
    <>
      {secs.map((sec, i) => {
        const v = variantOf(sec, i, alt);
        return (
          <section key={sec._key} className={SECTION[v]} data-section={v}>
            {v === "hero" || v === "stats" ? (
              <>
                <div
                  className="v2-glow pointer-events-none absolute inset-0"
                  aria-hidden="true"
                />
                <div
                  className="v2-grid-bg pointer-events-none absolute inset-0"
                  aria-hidden="true"
                />
              </>
            ) : null}
            <div className="relative mx-auto max-w-7xl px-5 lg:px-8">
              {v === "cta" ? (
                <div
                  className="v2-dark relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-navy-2 via-navy to-ink px-6 py-12 text-center md:px-16"
                  data-reveal
                >
                  <div
                    className="v2-glow pointer-events-none absolute inset-0 opacity-70"
                    aria-hidden="true"
                  />
                  <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 [&_.v2-btnrow]:justify-center">
                    <Block node={sec} ctx={ctx} hero={false} top />
                  </div>
                </div>
              ) : v === "hero" ? (
                <Hero node={sec} ctx={ctx} />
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

/* ------------------------------------------------------------------ hero */

/** The first section: its text (left) with its own picture, or a graphic, on the right; any
 *  rows of cards that follow inside it run full width underneath. */
function Hero({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  let top = node;
  while (isBox(top) && kids(top).length === 1 && isBox(kids(top)[0]))
    top = kids(top)[0];
  const items = isBox(top) ? kids(top) : [top];
  const media =
    items.some((c) => isBox(c) && mediaOnly(c)) ||
    items.some((c) => !isBox(c) && c._type === "image" && imgWidth(c) > 240);
  if (
    media ||
    (items.length >= 2 && items.every(isBox) && !items.some(badgeRow))
  )
    return <Block node={node} ctx={ctx} hero />;
  const split = items.findIndex(
    (c) => isBox(c) && !badgeRow(c) && (kids(c).length >= 2 || !!cardsOf(c)),
  );
  const lead = split < 0 ? items : items.slice(0, split);
  const rest = split < 0 ? [] : items.slice(split);
  return (
    <>
      <div className="grid items-center gap-12 lg:grid-cols-[1.12fr_0.88fr]">
        <div className="flex min-w-0 flex-col gap-6" data-reveal>
          <Stack nodes={lead} ctx={ctx} hero />
        </div>
        {heroPhoto(ctx) ? <HeroPhoto src={heroPhoto(ctx)!} /> : null}
      </div>
      {rest.length ? (
        <div className="mt-16 md:mt-24">
          <Stack nodes={rest} ctx={ctx} hero={false} />
        </div>
      ) : null}
    </>
  );
}

/** A photo for the hero of pages that have no picture of their own, by topic (none on blog posts). */
function heroPhoto(ctx: RenderCtx): string | undefined {
  if (ctx.postKind) return undefined;
  const p = ctx.path ?? "/";
  if (/locations|managed-it-services\/[a-z-]+-[a-z]{2}\//.test(p)) return PHOTOS.city;
  if (/helpdesk|help-desk|contact|onsite/.test(p)) return PHOTOS.support;
  if (/backup|recovery|noc|network-operations|cloud|infrastructure/.test(p)) return PHOTOS.dc;
  if (/cyber|security|soc|mdr|xdr|edr|firewall|penetration|vulnerab|dark-web|phish|forensic|siem|sase|mfa|trust|compliance/.test(p)) return PHOTOS.soc;
  if (/consult|about|partner|industr|case-stud|career/.test(p)) return PHOTOS.board;
  if (/blog|resources|whitepaper|datasheet|guide/.test(p)) return PHOTOS.analytics;
  return PHOTOS.dcwoman;
}

function HeroPhoto({ src }: { src: string }) {
  return (
    <div className="relative hidden lg:block" aria-hidden="true">
      <div className="absolute -inset-4 rounded-[1.6rem] bg-gradient-to-tr from-brand/25 via-electric/15 to-transparent blur-2xl" />
      <div className="v2-photo relative aspect-[4/3] overflow-hidden rounded-[1.1rem] border border-white/15 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] [&_img]:h-full [&_img]:w-full">
        <Img img={{ src, alt: "", width: 1600, height: 1067, dw: 640, dh: 427, sizes: "560px" }} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
      </div>
    </div>
  );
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
      <div className="flex flex-wrap items-center gap-5">
        {widgets(node).map((w) => (
          <ImageW key={w._key} node={w} hero={hero} />
        ))}
      </div>
    );
  const ks = kids(node);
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
          className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center"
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
  const article = n === 2 && widgets(nodes[0]).some((x) => x._type === "postContent");
  if (n === 2 && article)
    return (
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div className="min-w-0">
          <Block node={nodes[0]} ctx={ctx} hero={false} />
        </div>
        <aside className="min-w-0">
          <Block node={nodes[1]} ctx={ctx} hero={false} />
        </aside>
      </div>
    );
  if (n === 2) {
    return (
      <div
        className={`grid gap-12 lg:grid-cols-2 lg:gap-16 [&_.v2-h2]:!text-[clamp(1.7rem,2.8vw,2.5rem)] ${media.some(Boolean) ? "items-center" : "items-start"}`}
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
          className={`min-w-0 ${asCard(c) ? "v2-card [&_.v2-h1]:!text-[1.7rem] [&_.v2-h2]:!text-[1.7rem]" : ""}`}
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
    <div className="relative">
      {hero ? (
        <div
          className="absolute -inset-6 rounded-[1.6rem] bg-gradient-to-tr from-brand/30 via-electric/20 to-transparent blur-2xl"
          aria-hidden="true"
        />
      ) : null}
      <div className="relative overflow-hidden rounded-[1.1rem] border border-line/60 shadow-[0_40px_80px_-40px_rgba(0,21,46,0.45)] [&_img]:h-auto [&_img]:w-full">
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
          <V2Icon value='<i class="icon icon-checkmark"></i>' icons={ctx.icons} />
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
      media = f.image?.src && (ICON_FLAT.has(f.image.src) || PHOTO_SWAP[f.image.src]) ? (
        imgTile(f.image)
      ) : f.image?.src ? (
        <span className="v2-icon-tile v2-icon-solid">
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
              dangerouslySetInnerHTML={html(title)}
            />
          ) : (
            <span dangerouslySetInnerHTML={html(title)} />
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
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur"
      data-reveal
    >
      <p className="font-display text-4xl font-extrabold tracking-tight text-white md:text-5xl">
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
  const P = (h1 === undefined ? own : node._key === h1 ? "h1" : own === "h1" ? "h2" : own) as "p";
  return <P className="v2-eyebrow" dangerouslySetInnerHTML={html(node.text)} />;
}

function HeadingW({ node, hero, h1 }: { node: EbNode; hero: boolean; h1?: string }) {
  if (isPlaceholder(node.text)) return null;
  const own = s(node.tag) ?? "h2";
  const tag = h1 === undefined ? own : node._key === h1 ? "h1" : own === "h1" ? "h2" : own;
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
        <a {...aProps(link)} dangerouslySetInnerHTML={html(node.text)} />
      ) : (
        <span dangerouslySetInnerHTML={html(node.text)} />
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
  return (
    <ul className={`grid gap-3 ${items.some((it) => (it.text ?? "").length > 110) ? "" : "@lg:grid-cols-2"}`}>
      {items.map((it) => (
        <li
          key={it._key}
          className="flex items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 text-[0.97rem] text-navy [.v2-dark_&]:border-white/10 [.v2-dark_&]:bg-white/5 [.v2-dark_&]:text-white/85"
        >
          <span className="mt-1 grid h-5 w-5 flex-none place-items-center rounded-full bg-gradient-to-br from-brand to-electric text-white">
            <svg
              viewBox="0 0 20 20"
              className="h-3 w-3"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m5 10 3 3 7-7"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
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
      {items.map((it) => (
        <details key={it._key} className="v2-acc" open={it.open}>
          <summary>
            <span dangerouslySetInnerHTML={html(it.title)} />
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
  return (
    <div className="gap-6 md:columns-2 lg:columns-3">
      {items.map((t) => (
        <figure
          key={t._key}
          className="v2-card mb-6 !h-auto break-inside-avoid"
          data-reveal
        >
          <div
            className="text-amber-400"
            aria-label={`${t.stars} out of 5 stars`}
          >
            {"★".repeat(t.stars || 5)}
          </div>
          <blockquote className="text-[1.02rem] leading-relaxed text-navy">
            “{t.quote}”
          </blockquote>
          <figcaption className="mt-auto flex items-center gap-3 pt-3">
            {t.image?.src ? (
              <span className="h-11 w-11 overflow-hidden rounded-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                <Img img={t.image} />
              </span>
            ) : null}
            <span>
              <span className="block font-semibold text-navy">{t.name}</span>
              <span className="block text-sm">{t.designation}</span>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function ImageW({ node, hero }: { node: EbNode; hero: boolean }) {
  const img = node.image as ImgT | undefined;
  if (!img) return null;
  if (ICON_IMAGES.has(img.src) || ICON_FLAT.has(img.src))
    return (
      <span className={`v2-icon-tile ${ICON_FLAT.has(img.src) ? "v2-icon-flat" : "v2-icon-solid v2-icon-white"}`}>
        <Img img={img} />
      </span>
    );
  const small = imgWidth(node) > 0 && imgWidth(node) <= 240;
  const link = node.link as Link | undefined;
  const pic = (
    <Img
      img={img}
      priority={hero}
      className={
        small ? "h-auto max-h-28 w-auto" : "h-auto w-full rounded-[1.1rem]"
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
      return node.inner ? (
        <span
          className="text-sm"
          dangerouslySetInnerHTML={{ __html: s(node.inner)! }}
        />
      ) : (
        <span
          className="block h-1 w-14 rounded-full bg-gradient-to-r from-brand to-electric"
          aria-hidden="true"
        />
      );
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
