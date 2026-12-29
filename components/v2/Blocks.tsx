import { existsSync } from "node:fs";
import path from "node:path";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { EbDoc, EbNode, Img as ImgT, Link, RenderCtx, Rich as RichT, TextBlock } from "@/lib/types";
import { Img } from "@/components/eb/Img";
import { Icon, type IconValue } from "@/components/eb/Icon";
import { Rich, richText } from "@/components/eb/Rich";
import { aProps } from "@/components/eb/Render";
import { PostContent, PostImage, PostInfo, PostNav, PostTitle } from "@/components/eb/PostWidgets";
import { FluentForm } from "@/components/eb/FluentForm";
import { SearchWidget } from "@/components/eb/Search";
import { cleanHtml } from "@/components/eb/HtmlWidget";
import { isPlaceholder, safeInline } from "@/lib/text";
import pagesJson from "@/lib/data/pages.json";
import { absoluteUrl } from "@/lib/site";
import { BRAND_LINE, TAGLINE } from "@/lib/data/site";
import { HIDDEN_IMAGES, ICON_FLAT, ICON_IMAGES } from "@/lib/v2-visuals";
import { CLEAN } from "@/lib/design";
import { PostsV2 } from "./Posts";
import { Arrow, Phone, phoneParts } from "./ui";
import { LineIcon, TitleIcon, iconFor, type IconName } from "./icons";
import { FieldServices } from "./FieldServices";
import { ServicePage, isServicePage } from "./ServicePage";

/*
 * The redesign lays every page out from its structure. Each section of the page's element tree
 * (the same content the CMS edits) is recognised (first screen, figures, card grid, picture +
 * text, lists, logos, testimonials, FAQs, call to action, text) and drawn with the layout made
 * for that kind of section. All text, images, links and forms are kept; phone-only copies of
 * sections are skipped (the redesign is responsive).
 */

const WRAP = "container-x";

const s = (v: unknown) => (typeof v === "string" ? v : undefined);
const html = (v: unknown) => ({ __html: safeInline(s(v)) });
const plain = (v: unknown) =>
  (s(v) ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const CARDS = new Set(["imageBox", "iconBox", "ekitIconBox", "flipBox", "eaelFlipBox", "counter", "creativeButton"]);
const phoneOnly = (n: EbNode) => /\belementor-hidden-desktop\b/.test(n.cls ?? "");
/** No content: an image whose file is missing (it was already missing on the live site), and the
 *  decorative pictures the redesign leaves out (cartoon illustrations, stock photos). */
const missing = (n: EbNode) => {
  const src = (n.image as ImgT | undefined)?.src;
  return n._type === "image" && (!src || HIDDEN_IMAGES.has(src) || (src.startsWith("/images/") && !existsSync(path.join(process.cwd(), "public", src))));
};
/** Testimonials are left out of the redesign (client, Dec 4 2026). */
const hasTestimonial = (n: EbNode): boolean => n._type === "ekitTestimonial" || n._type === "mediaCarousel" || (n.children ?? []).some(hasTestimonial);
const hasContent = (n: EbNode): boolean => !missing(n) && !phoneOnly(n) && (n._type !== "container" || (n.children ?? []).some(hasContent));
const kids = (n: EbNode) => (n.children ?? []).filter(hasContent);
const isBox = (n: EbNode) => n._type === "container";
const is = (n: EbNode | undefined, ...types: string[]) => !!n && types.includes(n._type);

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
/** A container holding a single container, walked down to the one with the content. */
function descend(n: EbNode): EbNode {
  let cur = n;
  while (isBox(cur) && kids(cur).length === 1 && isBox(kids(cur)[0])) cur = kids(cur)[0];
  return cur;
}
const box = (children: EbNode[], key: string, extra: Record<string, unknown> = {}): EbNode => ({ _type: "container", _key: key, children, ...extra });

const imgOf = (n: EbNode) => n.image as ImgT | undefined;
const imgWidth = (n: EbNode) => (imgOf(n)?.dw ?? imgOf(n)?.width ?? 0) as number;
const smallImg = (x: EbNode) => x._type === "image" && imgWidth(x) > 0 && imgWidth(x) <= 240;
const bigImg = (x: EbNode) => x._type === "image" && !smallImg(x);
const levelOf = (n: EbNode) => {
  const m = /^h([1-6])$/.exec(s(n.tag) ?? "h2");
  return m ? +m[1] : 7;
};
const TEXTY = new Set(["heading", "textEditor", "divider"]);
/** Only headings and text (an intro). */
const texty = (n: EbNode) => {
  const w = widgets(n);
  return w.length > 0 && w.every((x) => TEXTY.has(x._type));
};
/** A row of small images (certification badges). */
const badgeRow = (n: EbNode) => {
  const w = widgets(n);
  return isBox(n) && w.length >= 2 && w.every(smallImg);
};
/** Only pictures (one or more large images). */
const mediaOnly = (n: EbNode) => {
  const w = widgets(n);
  return w.length > 0 && w.every(bigImg);
};
/** The amount of text under a node, in characters. */
function textLen(nodes: EbNode[]): number {
  let n = 0;
  for (const w of nodes.flatMap((x) => widgets(x))) {
    if (w._type === "heading") n += plain(w.text).length;
    else if (w._type === "textEditor") n += richText(w.body as RichT).length;
    else if (w._type === "iconList") n += ((w.items as { text?: string }[]) ?? []).reduce((a, it) => a + plain(it.text).length, 0);
  }
  return n;
}


/* ------------------------------------------------------------------ text */

const ACRONYMS = new Set(
  "IT TTR SOC MSP MSSP GSA ISO NIST MDR XDR EDR SIEM SASE MFA MDM NOC DR IR CMMC US USA AI IDS IPS VPN DDOS SAAS IAAS PAAS CISO CEO CTO HIPAA GDPR PCI DSS SOX SLA UBA ATT&CK MITRE DC VA NY FL IL MD GA TX CA PA MA NGFW UTM ITSM FAQ FAQS".split(
    " ",
  ),
);
const STATES = new Set("DC VA NY FL IL MD GA TX CA PA MA".split(" "));
const SMALL = new Set("a an the of for and or with to in on as at by vs".split(" "));

/** Acronyms typed as words in titles ("Iso 9001", "Managed It Services") back in capitals. */
function fixTitle(htmlText: string): string {
  return htmlText.replace(/(<[^>]+>)|([^<]+)/g, (m, tag: string | undefined, text: string | undefined) =>
    tag
      ? tag
      : (text ?? "")
          .replace(/\b(Iso|Gsa|Soc|Nist|Msp|Mdr|Xdr|Edr|Siem|Sase|Mfa|Mdm|Noc|Cmmc|Hipaa|Gdpr|Sla|Ngfw|Itsm|Dc)\b/g, (w) => w.toUpperCase())
          .replace(
            /\bIt(?= (?:Services?|Support|Solutions?|Consulting|Team|Professionals?|Infrastructure|Management|Helpdesk|Help|Experts?|Provider|Operations|Security|Needs|Partner|Outsourcing|Department|Systems?)\b)/g,
            "IT",
          ),
  );
}

/** Headings typed in capitals on the old site ("MANAGED FIREWALL AS-A-SERVICE") are shown in
 *  title case; acronyms stay in capitals. Markup inside the heading is kept. */
function calm(htmlText?: string): string | undefined {
  if (!htmlText) return htmlText;
  const text = htmlText.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "");
  const letters = text.replace(/[^A-Za-z]/g, "");
  const caps = letters.replace(/[^A-Z]/g, "").length;
  if (letters.length < 6 || (caps > 0 && caps / letters.length < 0.7)) return fixTitle(htmlText);
  let first = true;
  return fixTitle(
    htmlText.replace(/(<[^>]+>)|([^<]+)/g, (m, tag: string | undefined, t: string | undefined) =>
      tag
        ? tag
        : (t ?? "").replace(/[A-Za-z0-9&]+/g, (w) => {
            const up = w.toUpperCase();
            const out = ACRONYMS.has(up) ? up : !first && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
            first = false;
            return out;
          }),
    ),
  );
}
const PLAIN_END = new Set("with from your that this them they have will more most also each when then than into over only very".split(" "));
/** The headline's accent word (drawn in italic serif): the words the live heading colours, else
 *  its last word when that is a real word (not an acronym, a number or a little word). */
function accentWord(htmlText?: string): string | undefined {
  if (!htmlText || /style="[^"]*color|<(em|i)\b/.test(htmlText)) return htmlText;
  const m = /^([\s\S]*\s)([A-Za-z][A-Za-z'’]{3,})([.!?]*)\s*$/.exec(htmlText);
  if (!m || /[<>&]/.test(m[2]) || m[1].lastIndexOf("<") > m[1].lastIndexOf(">")) return htmlText;
  const w = m[2];
  if (w === w.toUpperCase() || ACRONYMS.has(w.toUpperCase()) || PLAIN_END.has(w.toLowerCase())) return htmlText;
  return `${m[1]}<em>${w}</em>${m[3]}`;
}
const pad = (n: number) => String(n).padStart(2, "0");


/** "managed-it-services" -> "Managed IT Services", "new-york-ny" -> "New York, NY". */
function slugTitle(slug: string): string {
  const words = slug.split("-").filter(Boolean);
  return words
    .map((w, i) => {
      const up = w.toUpperCase();
      if (i === words.length - 1 && i > 0 && STATES.has(up)) return `, ${up}`;
      if (ACRONYMS.has(up) && up !== "US" && !(SMALL.has(w) && i > 0)) return ` ${up}`;
      if (i > 0 && SMALL.has(w)) return ` ${w}`;
      return ` ${w.charAt(0).toUpperCase()}${w.slice(1)}`;
    })
    .join("")
    .trim();
}

/* ------------------------------------------------------------------ cards: one shape for every source */

type FlipSide = { image?: ImgT; icon?: IconValue; title?: string; body?: RichT; description?: string; button?: Link & { text: string } };
type CardD = {
  key: string;
  title?: string;
  desc?: string;
  rich?: RichT;
  image?: ImgT;
  link?: Link;
  cta?: string;
  chars: number;
};

/** One card: a card widget; a box holding one card widget plus a picture and/or a button; or a
 *  small box of heading + text (+ icon, picture, button), which reads as a card too. */
function cardUnit(n: EbNode): EbNode | null {
  if (!isBox(n)) return CARDS.has(n._type) ? n : null;
  const w = widgets(n);
  const cards = w.filter((x) => CARDS.has(x._type));
  if (cards.length === 1) {
    const rest = w.filter((x) => x !== cards[0]);
    if (!rest.every((x) => is(x, "image", "button", "divider"))) return null;
    const imgs = rest.filter((x) => x._type === "image");
    const btns = rest.filter((x) => x._type === "button");
    if (imgs.length > 1 || btns.length > 1) return null;
    return { ...cards[0], ...(imgs[0] ? { _media: imgs[0].image } : {}), ...(btns[0] ? { _cta: btns[0] } : {}) };
  }
  if (cards.length) return null;
  const by = (t: string) => w.filter((x) => x._type === t);
  const heads = by("heading").filter((h) => !isPlaceholder(h.text));
  const [texts, btns, imgs, icons] = [by("textEditor"), by("button"), by("image"), by("icon")];
  if (w.length !== heads.length + texts.length + btns.length + imgs.length + icons.length + by("divider").length) return null;
  if (heads.length !== 1 || texts.length > 1 || btns.length > 1 || imgs.length > 1 || icons.length > 1) return null;
  if (!(texts.length || btns.length || imgs.length || icons.length)) return null;
  if (levelOf(heads[0]) < 3 && !icons.length && !(imgs.length && smallImg(imgs[0]))) return null;
  return { _type: "_box", _key: n._key, _head: heads[0], _text: texts[0], _media: imgs[0]?.image, _cta: btns[0] };
}
function cardsDeep(n: EbNode): EbNode[] | null {
  const one = cardUnit(n);
  if (one) return [one];
  const u = unwrap(n);
  if (!isBox(u)) return null;
  const ks = kids(u);
  if (!ks.length) return null;
  const all = ks.map(cardsDeep);
  return all.every(Boolean) ? (all.flat() as EbNode[]) : null;
}
/** The cards a node holds when it is only cards (possibly in nested rows), else null. A lone
 *  heading + text box is text, not a card. */
function cardsOf(n: EbNode): EbNode[] | null {
  const c = cardsDeep(n);
  if (!c) return null;
  if (c.length < 2 && c.every((x) => x._type === "_box")) return null;
  return c;
}

function cardData(node: EbNode): CardD {
  const d: CardD = { key: node._key, chars: 0 };
  let button: (Link & { text: string }) | undefined;
  switch (node._type) {
    case "imageBox":
      d.image = imgOf(node);
      d.title = s(node.title);
      d.desc = s(node.description);
      d.link = node.link as Link | undefined;
      break;
    case "iconBox":
    case "ekitIconBox":
      d.title = s(node.title);
      d.desc = s(node.description);
      d.link = node.link as Link | undefined;
      button = node.button as (Link & { text: string }) | undefined;
      break;
    case "eaelFlipBox":
    case "flipBox": {
      const f = (node.front ?? {}) as FlipSide;
      const b = (node.back ?? {}) as FlipSide;
      d.image = f.image ?? undefined;
      d.title = f.title || b.title;
      const body = b.body?.length ? b.body : f.body;
      if (body?.length) d.rich = body;
      else d.desc = b.description || f.description;
      button = b.button ?? f.button;
      break;
    }
    case "_box": {
      const head = node._head as EbNode;
      d.title = s(head.text);
      d.link = head.link as Link | undefined;
      const text = node._text as EbNode | undefined;
      if (text) d.rich = text.body as RichT;
      break;
    }
  }
  const extra = node._media as ImgT | undefined;
  if (extra?.src) d.image = extra;
  const cta = node._cta as EbNode | undefined;
  if (cta && !button) button = { ...((cta.link as Link) ?? { href: "" }), text: s(cta.text) ?? "" };
  if (button?.href && !d.link?.href) d.link = button;
  if (button?.text) d.cta = /learn more/i.test(button.text) ? "Learn more" : button.text;
  if (!d.image?.src || HIDDEN_IMAGES.has(d.image.src)) d.image = undefined;
  // a heading pasted inside a card title (one live card) would break out of the card's own heading
  if (d.title) d.title = d.title.replace(/<\/?h[1-6][^>]*>/gi, "");
  d.chars = d.rich ? richText(d.rich).length : plain(d.desc).length;
  return d;
}

/** Decorative shapes the live site used as card pictures (drawn as the card's own icon). */
const DECOR = new Set(["/images/2024/04/down-arrow.svg", "/images/2024/04/3-nested-circle.svg", "/images/2024/04/eclipse-circle.svg"]);
type ImgKind = "none" | "icon" | "thumb" | "cover";
function imgKind(img?: ImgT): ImgKind {
  if (!img?.src || HIDDEN_IMAGES.has(img.src)) return "none";
  if (DECOR.has(img.src) || ICON_IMAGES.has(img.src) || ICON_FLAT.has(img.src)) return "icon";
  const w = img.dw ?? img.width ?? 0;
  if (w > 0 && w <= 240) return "thumb";
  return "cover";
}

/** Items per row so that no row is left with a single card: 5 -> 3 + 2, 7 -> 4 + 3. */
function spans(n: number, max: number): number[] {
  if (n <= max) return Array(n).fill(60 / Math.max(n, 1));
  const rows = Math.ceil(n / max);
  const base = Math.floor(n / rows);
  const extra = n % rows;
  const out: number[] = [];
  for (let r = 0; r < rows; r++) {
    const size = r < extra ? base + 1 : base;
    for (let i = 0; i < size; i++) out.push(60 / size);
  }
  return out;
}
const span = (n: number) => ({ "--s": n, "--g": Math.round(n / 5) }) as CSSProperties;

function CardTitle({ d, cls = "v2-h4" }: { d: CardD; cls?: string }) {
  if (!d.title) return null;
  return (
    <h3 className={cls}>
      {d.link?.href ? (
        <a {...aProps(d.link)} className="after:absolute after:inset-0" dangerouslySetInnerHTML={html(calm(d.title))} />
      ) : (
        <span dangerouslySetInnerHTML={html(calm(d.title))} />
      )}
    </h3>
  );
}
function CardBody({ d, clamp }: { d: CardD; clamp?: boolean }) {
  if (d.rich?.length)
    return (
      <div className={`v2-prose v2-prose-sm ${clamp ? "line-clamp-4" : ""}`}>
        <Rich value={d.rich} />
      </div>
    );
  return d.desc ? <p className={clamp ? "line-clamp-4" : ""} dangerouslySetInnerHTML={html(d.desc)} /> : null;
}
function CardMore({ d }: { d: CardD }) {
  // a datasheet or whitepaper opens on its page with no download form (client, Dec 9 2026)
  const cta = /^download$/i.test(d.cta?.trim() ?? "") && /^\/(?:whitepaper|datasheet)\//.test(d.link?.href ?? "") ? "View" : d.cta;
  return d.link?.href ? (
    <span className="v2-more mt-auto pt-2">
      {cta || "Learn more"}
      <Arrow />
    </span>
  ) : null;
}
/** Five to ten short points (no pictures of their own): drawn as the flow. */
function flowCards(nodes: EbNode[]): EbNode[] | null {
  // (the flow is for points that quote figures: at least half of them must)
  const cards = nodes.length ? cardsDeep(box(nodes, "f")) : null;
  if (!cards || cards.length < 5 || cards.length > 10 || cards.some((c) => c._type === "counter" || c._type === "creativeButton")) return null;
  const data = cards.map(cardData);
  const avg = data.reduce((a, d) => a + d.chars, 0) / data.length;
  if (avg > 260 || data.some((d) => imgKind(d.image) === "cover")) return null;
  if (data.every((d) => d.link?.href) && data.length <= 6) return null; // linked services: the photo grid
  if (data.filter((d) => statOf(d)).length * 2 < data.length) return null;
  return cards;
}
/** The figure a point quotes ("68%", "$10.5 trillion"), shown large on its card. */
function statOf(d: CardD): { num: string; unit?: string } | null {
  const m = /(\$\s?\d[\d,.]*|\d[\d,.]*\s?%)(?:\s?(billion|trillion|million))?/i.exec(d.rich ? richText(d.rich) : plain(d.desc));
  return m ? { num: m[1].replace(/\s/g, "").replace(/[.,]$/, ""), unit: m[2]?.toLowerCase() } : null;
}

function CardGrid({ cards, ctx }: { cards: EbNode[]; ctx: RenderCtx }) {
  if (cards.every((c) => c._type === "creativeButton")) return <Chips cards={cards} ctx={ctx} />;
  // the cleaner version shows no figures
  if (CLEAN && cards.every((c) => c._type === "counter")) return null;
  if (cards.every((c) => c._type === "counter"))
    return (
      <div className="dark-section rounded-xl p-8 lg:p-12">
        <Stats cards={cards} />
      </div>
    );
  const data = cards.filter((c) => c._type !== "counter" && c._type !== "creativeButton").map(cardData);
  const n = data.length;
  const kinds = data.map((d) => imgKind(d.image));
  // covers (datasheets, whitepapers)
  if (kinds.every((k) => k === "cover"))
    return (
      <ul className="grid w-full gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((d) => (
          <li key={d.key} className="v2-card group" data-reveal>
            <figure className="v2-media [&_img]:object-top">
              <Img img={{ ...d.image!, dw: 640, sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 440px" }} />
            </figure>
            <div className="v2-card-body">
              <CardTitle d={d} cls="display-s" />
              <CardBody d={d} clamp />
              <CardMore d={d} />
            </div>
          </li>
        ))}
      </ul>
    );
  // linked services: service cards (icon, title, text, link)
  if (n >= 2 && data.every((d) => d.link?.href)) return <Services data={data} />;
  // the cleaner version: icon cards, numbered rows or a tab panel (see pickLook)
  if (CLEAN) {
    const items = cardItems(data);
    return <Items items={items} look={ctx.look ?? pickLook(items)} narrow={ctx.narrow} />;
  }
  // everything else: flash cards (the title on the front, the details on the back)
  return <Flash data={data} />;
}

/** Linked services as cards: an icon by the title, the title (the whole card is the link), the
 *  text and "Learn more". */
function Services({ data }: { data: CardD[] }) {
  const n = data.length;
  const sp = spans(n, n > 6 ? 4 : 3);
  return (
    <div className="@container w-full">
      <ul className={`v2-bal v2-bal-gap gap-5 ${n === 5 ? "v2-bal-five" : ""}`}>
        {data.map((d, i) => (
          <li key={d.key} className="v2-svc group" style={span(sp[i])} data-reveal>
            <LineIcon name={iconFor(plain(d.title), "shieldCheck")} className="v2-svc-icon" />
            <CardTitle d={d} cls="display-s" />
            {CLEAN && d.rich?.length ? (
              <div className="v2-prose v2-prose-sm">
                <Rich value={briefRich(d.rich, 130)[0].slice(0, 1)} />
              </div>
            ) : (
              <CardBody d={d} clamp />
            )}
            <CardMore d={d} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Flash cards: the front shows the card's number, an icon (or the figure its text quotes) and
 *  the title; the card turns over to show the details. It turns on hover, on a tap (the runtime
 *  toggles .is-flipped) and on keyboard focus. Front and back share one grid cell, so a card is
 *  as tall as its longer side. */
function Flash({ data }: { data: CardD[] }) {
  const n = data.length;
  const avg = data.reduce((a, d) => a + d.chars, 0) / Math.max(n, 1);
  const sp = spans(n, avg > 300 ? 3 : 4);
  return (
    <div className="@container w-full">
      <ul className="v2-bal v2-bal-gap gap-5">
        {data.map((d, i) => {
          const stat = statOf(d);
          const hasBack = d.chars > 0 || !!d.link?.href;
          return (
            <li key={d.key} className="v2-flash" style={span(sp[i])} tabIndex={hasBack ? 0 : undefined} data-v2-flash={hasBack || undefined} data-reveal>
              <div className="v2-flash-inner">
                <div className="v2-flash-front">
                  <span className="v2-flash-num tnum" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  {stat ? (
                    <p className="v2-fstat" aria-hidden="true">
                      {stat.num}
                      {stat.unit ? <small>{stat.unit}</small> : null}
                    </p>
                  ) : imgKind(d.image) === "thumb" ? (
                    <span className="flex h-11 items-center [&_img]:h-11 [&_img]:w-auto">
                      <Img img={d.image} />
                    </span>
                  ) : (
                    <LineIcon name={iconFor(plain(d.title), "shieldCheck")} className="v2-flash-icon" />
                  )}
                  {d.title ? <h3 className="display-s" dangerouslySetInnerHTML={html(calm(d.title))} /> : null}
                  {hasBack ? (
                    <span className="v2-flash-hint" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
                        <path d="M20 4v4.5h-4.5" />
                        <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
                        <path d="M4 20v-4.5h4.5" />
                      </svg>
                    </span>
                  ) : null}
                </div>
                {hasBack ? (
                  <div className="v2-flash-back">
                    <p className="eyebrow v2-flash-label" aria-hidden="true">
                      {pad(i + 1)} · {plain(calm(d.title))}
                    </p>
                    <CardBody d={d} />
                    {d.link?.href ? (
                      <a {...aProps(d.link)} className="v2-more">
                        {d.cta || "Learn more"}
                        <Arrow />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Short points as stat cards: a grid from tablets up (four across on wide screens), a swiped row
 *  on phones. Each card leads with the figure its text quotes, else an icon. (Until Dec 2026 the
 *  section stayed pinned while the cards glided sideways; the pinned screen was mostly empty.) */
function Flow({ data, head, ctx, label }: { data: CardD[]; head: EbNode[]; ctx: RenderCtx; label?: string }) {
  const n = data.length;
  const title = head.find((x) => x._type === "heading" && !isPlaceholder(x.text));
  const cols = n <= 4 ? n : n % 3 === 0 && n % 4 !== 0 ? 3 : 4;
  return (
    <>
      {head.length ? (
        <div className="container-x pb-8 pt-[var(--section-y)] md:pb-10">
          <SecHead nodes={head} ctx={ctx} label={label} />
        </div>
      ) : (
        <div className="pt-12" />
      )}
      <div className="v2-flow-view" tabIndex={0} role="region" aria-label={title ? plain(title.text) : (label ?? "Overview")}>
        <ol className="v2-flow-track" style={{ "--cols": cols } as CSSProperties}>
          {data.map((d, i) => {
            const stat = statOf(d);
            return (
              <li key={d.key} className="v2-fcard">
                <span className="v2-fnum eyebrow tnum" aria-hidden="true">
                  {pad(i + 1)}
                </span>
                {stat ? (
                  <p className="v2-fstat !mt-0" aria-hidden="true">
                    {stat.num}
                    {stat.unit ? <small>{stat.unit}</small> : null}
                  </p>
                ) : (
                  <LineIcon name={iconFor(plain(d.title), "shieldCheck")} className="v2-ficon" />
                )}
                <CardTitle d={d} cls="display-s" />
                <CardBody d={d} />
                <CardMore d={d} />
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

/** Link buttons (the service areas of a page): pills. */
function Chips({ cards, ctx }: { cards: EbNode[]; ctx: RenderCtx }) {
  return (
    <div className="v2-pills" data-reveal>
      {cards.map((c) => {
        const pin = /map|marker|location/.test(String(c.iconLeft ?? ""));
        return (
          <a key={c._key} {...aProps(c.link as Link | undefined)} className="v2-pill">
            {pin ? (
              <LineIcon name="pin" className="h-4 w-4 flex-none text-accent-ink" />
            ) : c.iconLeft ? (
              <span className="flex-none text-accent-ink [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current">
                <V2Icon value={c.iconLeft as IconValue} icons={ctx.icons} />
              </span>
            ) : null}
            {s(c.text)}
          </a>
        );
      })}
    </div>
  );
}

function Stats({ cards }: { cards: EbNode[] }) {
  return (
    <dl className="v2-stats" style={{ "--n": Math.min(cards.length, 4) } as CSSProperties}>
      {cards.map((c) => {
        const end = s(c.end) ?? "0";
        const delim = s(c.delimiter);
        return (
          <div key={c._key} className="v2-stat" data-reveal>
            <dt className="eyebrow">{s(c.title)}</dt>
            <dd className="stat">
              {s(c.prefix)}
              <span className="elementor-counter-number" data-duration="1600" data-to-value={end} data-from-value={s(c.start)} data-delimiter={delim}>
                {delim ? Number(end).toLocaleString("en-US").replace(/,/g, delim) : end}
              </span>
              <i>{s(c.suffix)}</i>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/* ------------------------------------------------------------------ icons from the icon fonts */

/** The live site's icon fonts (ElementsKit) are not loaded in the redesign: their icons are drawn as SVG. */
function V2Icon({ value, icons }: { value: IconValue; icons: Record<string, string> }) {
  if (typeof value === "string" && value.trim().startsWith("<i")) {
    const d = /arrow/.test(value)
      ? "M5 12h14m-6-6 6 6-6 6"
      : /cross/.test(value)
        ? "m6 6 12 12M18 6 6 18"
        : /quote/.test(value)
          ? "M7 17h4v-6H8a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Zm8 0h4v-6h-3a3 3 0 0 1 3-3V6a5 5 0 0 0-5 5v6Z"
          : "m5 12.5 4.5 4.5L19 7.5";
    return (
      <svg viewBox="0 0 24 24" style={{ fill: "none" }} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    );
  }
  return <Icon value={value} icons={icons} />;
}

/* ------------------------------------------------------------------ page sections */

type Kind = "stats" | "cta" | "logos" | "faq" | "split" | "prose" | "chips" | "flow" | "points" | "pillars" | "field" | "other";
type Sec = { key: string; kind: Kind; head: EbNode[]; body: EbNode[]; rows?: EbNode[]; groups?: EbNode[][] };

/** Page sections, with sections that only include a shared section (template) expanded. */
function expand(children: EbNode[], ctx: RenderCtx): EbNode[] {
  const out: EbNode[] = [];
  for (const c of children) {
    if (phoneOnly(c) || hasTestimonial(c)) continue;
    const u = unwrap(c);
    if (u._type === "template") {
      const t = ctx.templates[s(u.templateId) ?? ""];
      if (t) out.push(...expand(t.children, ctx));
    } else out.push(c);
  }
  return out.filter((c) => widgets(c).length > 0);
}

/** A picture column beside a column of text (no cards, forms or listings). */
function splitPair(a?: EbNode, b?: EbNode): boolean {
  if (!a || !b || !isBox(a) || !isBox(b)) return false;
  const [m, t] = mediaOnly(a) ? [a, b] : [b, a];
  if (!mediaOnly(m) || widgets(m).length !== 1) return false;
  const w = widgets(t);
  return w.length > 0 && w.every((x) => is(x, "heading", "textEditor", "button", "iconList", "divider", "nestedAccordion"));
}

/** A text section that is a run of short titled passages ("Who We Are": three headings, each
 *  with its text): the passages as points, led by the section's own title when it has one. */
function pointGroups(all: EbNode[]): { head: EbNode[]; groups: EbNode[][] } | null {
  const gs: EbNode[][] = [];
  for (const x of all) {
    if (x._type === "divider") continue;
    if (x._type === "heading" && !isPlaceholder(x.text)) gs.push([x]);
    else if (gs.length) gs[gs.length - 1].push(x);
    else return null; // text before the first heading
  }
  const hasText = (g: EbNode[]) => g.some((x) => is(x, "textEditor", "iconList"));
  let head: EbNode[] = [];
  if (gs.length >= 3 && (!hasText(gs[0]) || gs.slice(1).every((g) => levelOf(g[0]) > levelOf(gs[0][0])))) head = gs.shift()!;
  if (gs.length < 2 || !gs.every((g) => hasText(g) && textLen(g) <= 900)) return null;
  if (new Set(gs.map((g) => levelOf(g[0]))).size > 1) return null;
  return { head, groups: gs };
}

/** The section's own title (leading headings and text) and the content under it. */
function describe(node: EbNode): Sec {
  // a section marked "v2-pillars": its boxes are the page's content, shown open (see Pillars)
  // a section marked "v2-field": the Field Services page's own sections (components/v2/FieldServices.tsx)
  if (/\bv2-field\b/.test(node.cls ?? "")) return { key: node._key, kind: "field", head: [], body: [] };
  if (/\bv2-pillars\b/.test(node.cls ?? "")) return { key: node._key, kind: "pillars", head: [], body: kids(node).filter(isBox) };
  let head: EbNode[] = [];
  let base = node;
  if (node._merged) {
    const [a, b] = node.children as EbNode[];
    head = widgets(a);
    base = b;
  }
  const top = descend(base);
  let items = isBox(top) ? kids(top) : [top];
  if (!head.length) {
    let i = 0;
    while (i < items.length && !isBox(items[i]) && TEXTY.has(items[i]._type)) i++;
    // a leading box of only headings and text, followed by more: the title too
    if (
      i === 0 &&
      items.length > 1 &&
      isBox(items[0]) &&
      texty(items[0]) &&
      widgets(items[0]).length <= 4 &&
      widgets(items[0]).some((x) => x._type === "heading" && levelOf(x) <= 2) &&
      textLen([items[0]]) <= 520 &&
      !items.slice(1).every(mediaOnly) &&
      !items.slice(1).every(texty)
    ) {
      head = widgets(items[0]);
      items = items.slice(1);
    } else {
      head = items.slice(0, i);
      items = items.slice(i);
    }
  }
  const w = items.flatMap((x) => widgets(x));
  const all = [...head, ...w];
  const types = new Set(w.map((x) => x._type));
  let kind: Kind = "other";
  const counters = w.filter((x) => x._type === "counter").length;
  const inner = items.length === 1 && isBox(items[0]) ? kids(descend(items[0])) : items;
  if (counters >= 2 && counters === w.length) kind = "stats";
  else if (!head.length && w.length && w.every((x) => x._type === "creativeButton")) kind = "chips";
  else if (w.length && w.every((x) => is(x, "nestedAccordion"))) kind = "faq";
  else if (types.has("imageCarousel") && w.length <= 2) kind = "logos";
  else if (inner.length === 2 && splitPair(inner[0], inner[1])) kind = "split";
  else if (all.every((x) => is(x, "heading", "textEditor", "button", "divider")) && items.filter(isBox).length < 2 && !items.some((x) => isBox(x) && cardsOf(x))) kind = all.some((x) => x._type === "button") && textLen(all) <= 420 && all.length <= 6 ? "cta" : "prose";
  if (kind === "other" && flowCards(items)) kind = "flow";
  if (kind === "prose") {
    const pg = pointGroups(all);
    if (pg) return { key: node._key, kind: "points", head: pg.head, body: [], groups: pg.groups };
  }
  if (kind === "cta" || kind === "prose") return { key: node._key, kind, head: all, body: [] };
  return { key: node._key, kind, head, body: items };
}

function buildSections(children: EbNode[], ctx: RenderCtx): { hero: EbNode; parts: HeroParts; secs: Sec[] } | null {
  const raw = expand(children, ctx);
  if (!raw.length) return null;
  const hero = raw[0];
  const parts = heroParts(hero);
  const list = [...(parts.rest.length ? [box(parts.rest, `${hero._key}-more`)] : []), ...raw.slice(1)];
  // a heading + text section right before a section of content is that section's intro
  const merged: EbNode[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const b = list[i + 1];
    const bd = b ? describe(b) : undefined;
    const bk = bd?.kind;
    const own = !!bd?.head.some((h) => h._type === "heading") && bk !== "split";
    if (b && !own && texty(a) && widgets(a).length <= 4 && (!texty(b) || bk === "other") && bk !== "stats" && bk !== "cta" && bk !== "prose") {
      merged.push(box([a, b], `${a._key}-${b._key}`, { _merged: true }));
      i++;
    } else merged.push(a);
  }
  // picture + text sections in a row: one section, sides alternating
  const secs: Sec[] = [];
  for (const m of merged) {
    const d = describe(m);
    const last = secs[secs.length - 1];
    if (d.kind === "split" && last?.kind === "split" && !d.head.length) (last.rows ??= [box(last.body, `${last.key}-r`)]).push(box(d.body, `${d.key}-r`));
    else secs.push(d);
  }
  // the pinned flow is for the home page; on every other page the same cards are flash cards
  if (ctx.path !== "/")
    secs.forEach((sec) => {
      if (sec.kind === "flow") sec.kind = "other";
    });
  // only the page's closing section is a call-to-action band; elsewhere it is text with buttons
  secs.forEach((sec, i) => {
    if (sec.kind === "cta" && (i === 0 || i < secs.length - 1)) sec.kind = "prose";
  });
  // short text sections with a small heading that follow each other are one section of points
  // (side by side under a rule), led by the short titled section before them when there is one
  const title = (sec: Sec) => sec.head.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  const point = (sec: Sec) => sec.kind === "prose" && title(sec).length === 1 && levelOf(title(sec)[0]) >= 3 && textLen(sec.head) <= 900;
  const intro = (sec?: Sec) => !!sec && sec.kind === "prose" && title(sec).length >= 1 && levelOf(title(sec)[0]) <= 2 && textLen(sec.head) <= 520 && !sec.head.some((x) => x._type === "button");
  const grouped: Sec[] = [];
  for (const sec of secs) {
    const last = grouped[grouped.length - 1];
    if (!point(sec)) grouped.push(sec);
    else if (last?.kind === "points") last.groups!.push(sec.head);
    else if (intro(last)) {
      last.kind = "points";
      last.groups = [sec.head];
    } else grouped.push({ key: sec.key, kind: "points", head: [], body: [], groups: [sec.head] });
  }
  for (const sec of grouped)
    if (sec.kind === "points" && sec.groups!.length === 1) {
      // one point alone: plain text sections again
      if (sec.head.length) grouped.splice(grouped.indexOf(sec) + 1, 0, { key: `${sec.key}-p`, kind: "prose", head: sec.groups![0], body: [] });
      else sec.head = sec.groups![0];
      sec.kind = "prose";
      sec.groups = undefined;
    }
  return { hero, parts, secs: grouped };
}

export function Sections({ doc, ctx: pageCtx }: { doc: EbDoc; ctx: RenderCtx }) {
  // a page whose one section is marked "v2-service": one of the client's own service pages (components/v2/ServicePage.tsx)
  if (/\bv2-service\b/.test(doc.children[0]?.cls ?? "") && isServicePage(pageCtx.path)) return <ServicePage path={pageCtx.path!} crumbs={<Crumbs ctx={pageCtx} />} />;
  const built = buildSections(doc.children, pageCtx);
  if (!built) return null;
  const { hero, parts, secs } = built;
  // exactly one h1 per page: the page's first h1, else its first heading (a post's title is its h1)
  const all = [...widgets(hero), ...secs.flatMap((x) => [...x.head, ...x.body, ...(x.rows ?? []), ...(x.groups ?? []).flat()].flatMap((n) => widgets(n)))];
  const heads = all.filter((w) => w._type === "heading" && !isPlaceholder(w.text));
  const h1 = all.some((w) => w._type === "postTitle") ? "" : (heads.find((w) => s(w.tag) === "h1") ?? heads[0])?._key;
  const ctx: RenderCtx = { ...pageCtx, h1 };
  // the label over section titles: the page's name
  const first = heads.find((w) => w._key === h1);
  const label = pageCtx.path === "/" ? "TTR Technology" : first && plain(first.text).length <= 34 ? plain(calm(s(first.text))) : slugTitle((pageCtx.path ?? "").split("/").filter(Boolean).pop() ?? "");
  // backgrounds: the two light tones alternate; a dark band starts the rhythm again
  const dark = (k: Kind) => (CLEAN ? k === "cta" : k === "stats" || k === "cta" || k === "flow");
  const tones: ("white" | "mist" | "dark")[] = [];
  for (const sec of secs) {
    const prev = tones[tones.length - 1] ?? "dark";
    // the figures band right after a dark band is a light one: two dark bands never follow each other
    const isDark = dark(sec.kind) && !(sec.kind === "stats" && tones.length > 0 && prev === "dark");
    tones.push(isDark ? "dark" : sec.kind === "chips" && prev !== "dark" ? prev : prev === "white" ? "mist" : "white");
  }
  // the cleaner version: how each section's points and checklists are drawn, varied down the page
  const looks: (Look | undefined)[] = [];
  const lists: RenderCtx["list"][] = [];
  if (CLEAN) {
    let prev: Look | undefined;
    let nth = 0;
    secs.forEach((sec, i) => {
      const stats = sec.kind === "points" ? (sec.groups ?? []).map((g) => ({ chars: textLen(g.slice(1)) })) : sec.kind === "flow" ? flowCards(sec.body)!.map(cardData) : sec.kind === "faq" ? accPoints(sec)?.map((it) => ({ chars: textLen(it.content ?? []) })) : sec.kind === "other" && !listGroups(sec) ? sectionCards(sec) : null;
      if (stats?.length) looks[i] = prev = pickLook(stats, prev);
      else if ((sec.kind === "other" && checklistSec(sec)) || (sec.kind === "prose" && bulletGroups(sec)?.length === 1)) {
        const k = nth++ % 3;
        lists[i] = k === 0 ? "tiles" : k === 1 && secs[i + 1] && secs[i + 1].kind !== "cta" ? "panel" : undefined;
      }
    });
  }
  return (
    <>
      <Hero sec={hero} parts={parts} ctx={ctx} />
      <span id="v2-next" />
      {secs.map((sec, i) => {
        // the cleaner version: no figures strip; the points that quote figures become a folded list
        if (CLEAN && sec.kind === "stats") return null;
        if (CLEAN && sec.kind === "flow")
          return (
            <section key={sec.key} className={`py-section ${tones[i] === "mist" ? "bg-bone-deep" : ""}`} data-section="points" data-tone={tones[i]}>
              <div className={WRAP}>
                <ItemSection head={sec.head} items={cardItems(flowCards(sec.body)!.map(cardData))} look={looks[i]!} ctx={ctx} label={label} />
              </div>
            </section>
          );
        if (sec.kind === "stats") return <StatsBand key={sec.key} sec={sec} ctx={ctx} label={label} light={tones[i] !== "dark"} />;
        if (sec.kind === "cta") return <CtaBand key={sec.key} sec={sec} ctx={ctx} />;
        if (sec.kind === "pillars") return <Pillars key={sec.key} sec={sec} ctx={ctx} />;
        if (sec.kind === "field") return <FieldServices key={sec.key} phone={ctx.phone} />;
        if (sec.kind === "flow")
          return (
            <section key={sec.key} className="dark-section relative" data-section="flow">
              <Flow data={flowCards(sec.body)!.map(cardData)} head={sec.head} ctx={ctx} label={label} />
            </section>
          );
        const tone = tones[i];
        const last = i === secs.length - 1;
        const ends = last && [...sec.head, ...sec.body, ...(sec.groups ?? []).flat()].flatMap((n) => widgets(n)).some((w) => w._type === "button");
        return (
          <section
            key={sec.key}
            className={`py-section ${tone === "mist" ? "bg-bone-deep" : ""} ${sec.kind === "chips" && i > 0 && tones[i - 1] === tone ? "!pt-0" : ""}`}
            data-section={ends ? "cta" : sec.kind}
            data-tone={tone}
          >
            <div className={WRAP}>
              {sec.kind === "faq" && CLEAN && looks[i] ? (
                <ItemSection head={sec.head} items={accItems(accPoints(sec)!, ctx)} look={looks[i]!} ctx={ctx} label={label} />
              ) : sec.kind === "faq" ? (
                <Faq sec={sec} ctx={ctx} label={label} />
              ) : sec.kind === "split" ? (
                <ZigZag sec={sec} ctx={ctx} />
              ) : sec.kind === "points" ? (
                <Points sec={sec} ctx={{ ...ctx, look: looks[i] }} label={label} />
              ) : CLEAN && (sec.kind === "other" || sec.kind === "prose") && listGroups(sec) ? (
                // the cleaner version: titled checklists side by side, each in its panel
                <div className={`grid gap-6 ${listGroups(sec)!.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
                  {listGroups(sec)!.map((g) => (
                    <div key={g.head._key} className="v2-panel flex flex-col gap-6" data-reveal>
                      <Title node={g.head} ctx={ctx} cls="v2-h3" />
                      <Stack nodes={g.rest} ctx={{ ...ctx, narrow: true }} />
                    </div>
                  ))}
                </div>
              ) : sec.kind === "prose" ? (
                <ProseSection sec={sec} ctx={{ ...ctx, list: lists[i] }} label={label} />
              ) : CLEAN && looks[i] ? (
                // the cleaner version: the section's cards as icon cards, numbered rows or a tab panel
                <ItemSection head={sec.head} items={cardItems(sectionCards(sec)!)} look={looks[i]!} ctx={ctx} label={label} />
              ) : CLEAN && checklistSec(sec) ? (
                // the cleaner version: the title on the left, its checklist on the right (plain, as
                // tiles, or light on a navy panel)
                <div className={`grid grid-cols-12 gap-x-6 gap-y-10 ${lists[i] === "panel" ? "v2-cpanel v2-hero-dark dark-section" : ""}`} data-reveal={lists[i] === "panel" ? "" : undefined}>
                  <div className="col-span-12 lg:col-span-5">
                    <div className={lists[i] === "panel" ? "" : "lg:sticky lg:top-[calc(var(--header-h)+2rem)]"}>
                      <SecHead nodes={sec.head} ctx={ctx} label={label} stack />
                    </div>
                  </div>
                  <div className="col-span-12 lg:col-span-7">
                    <Stack nodes={sec.body} ctx={{ ...ctx, narrow: true, list: lists[i] }} roomy />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-8 md:gap-9">
                  {sec.head.length ? <SecHead nodes={sec.head} ctx={ctx} label={label} /> : null}
                  <div className={sec.head.some((h) => h._type === "heading") ? "v2-sub" : undefined}>
                    {sec.body.length > 1 && (sec.body.every(isBox) || (sec.body.length === 2 && sec.body.some(bigImg) && !sec.body.some(isBox))) ? (
                      <Block node={box(sec.body, `${sec.key}-b`)} ctx={ctx} />
                    ) : (
                      <Stack nodes={sec.body} ctx={ctx} roomy />
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}

/** A section marked "v2-pillars" (Trust & Compliance; client, Dec 15 2026: these sections are the
 *  page). Each box is shown open: an icon, its title, then its text or checklist. A box marked
 *  "v2-featured" leads the section, full width on navy, with its button. */
function Pillars({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const items = sec.body.map((b) => {
    const w = widgets(b);
    return {
      key: b._key,
      title: w.find((x) => x._type === "heading" && !isPlaceholder(x.text)),
      texts: w.filter((x) => x._type === "textEditor"),
      buttons: w.filter((x) => x._type === "button"),
      lead: /\bv2-featured\b/.test(b.cls ?? ""),
    };
  });
  type Item = (typeof items)[number];
  const lead = items.filter((it) => it.lead);
  const rest = items.filter((it) => !it.lead);
  const icon = (it: Item) => (
    <span className="v2-pillar-icon" aria-hidden="true">
      <LineIcon name={iconFor(plain(it.title?.text), "shieldCheck")} />
    </span>
  );
  const text = (it: Item, cls: string) =>
    it.texts.map((t) => (
      <div key={t._key} className={cls}>
        <Rich value={t.body as RichT} />
      </div>
    ));
  return (
    <section className="py-section" data-section="pillars" data-tone="white">
      <div className={`${WRAP} flex flex-col gap-6`}>
        {lead.map((it) => (
          <article key={it.key} className="v2-pillar v2-pillar-lead dark-section" data-reveal>
            <div className="v2-pillar-head">
              {icon(it)}
              {it.title ? <Title node={it.title} ctx={ctx} cls="display-m" /> : null}
            </div>
            <div className="flex flex-col items-start gap-7">
              {text(it, "v2-prose lead")}
              <Buttons nodes={it.buttons} />
            </div>
          </article>
        ))}
        {rest.length ? (
          <div className={`grid gap-6 ${rest.length % 3 === 0 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
            {rest.map((it) => (
              <article key={it.key} className="v2-pillar" data-reveal>
                <div className="v2-pillar-head">
                  {icon(it)}
                  {it.title ? <Title node={it.title} ctx={ctx} cls="v2-h3" /> : null}
                </div>
                {text(it, "v2-prose")}
                <Buttons nodes={it.buttons} />
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ section titles */

function tagOf(node: EbNode, h1?: string): string {
  const own = s(node.tag) ?? "h2";
  const tag = h1 === undefined ? own : node._key === h1 ? "h1" : own === "h1" ? "h2" : own;
  return /^(h[1-6]|p|div|span)$/.test(tag) ? tag : "h2";
}
function Title({ node, ctx, cls, strip, accent }: { node: EbNode; ctx: RenderCtx; cls: string; strip?: boolean; accent?: boolean }) {
  const T = tagOf(node, ctx.h1) as "h2";
  let text = calm(s(node.text));
  // quotation marks around a whole headline are dropped
  if (strip && text) text = text.replace(/^\s*[“"]\s*/, "").replace(/\s*[”"]\s*$/, "");
  // a coloured part that starts in the middle of a word (a slip on the live site) keeps the text colour
  if (text) text = text.replace(/([A-Za-z0-9])(<(?:span|font)\b[^>]*?)\sstyle="[^"]*"/g, "$1$2");
  if (accent) text = accentWord(text);
  const link = node.link as Link | undefined;
  return <T className={cls}>{link?.href ? <a {...aProps(link)} dangerouslySetInnerHTML={html(text)} /> : <span dangerouslySetInnerHTML={html(text)} />}</T>;
}
/** A short heading right before a bigger heading reads as its label. */
function splitTitle(nodes: EbNode[]) {
  const heads = nodes.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  let eyebrow: EbNode | undefined;
  let title = heads[0];
  if (heads.length >= 2 && levelOf(heads[1]) < levelOf(heads[0]) && plain(heads[0].text).length < 60) {
    eyebrow = heads[0];
    title = heads[1];
  }
  const subs = heads.filter((h) => h !== eyebrow && h !== title);
  const texts = nodes.filter((x) => x._type === "textEditor");
  const buttons = nodes.filter((x) => x._type === "button");
  const rest = nodes.filter((x) => !is(x, "heading", "textEditor", "button", "divider"));
  return { eyebrow, title, subs, texts, buttons, rest };
}

function Buttons({ nodes, phone }: { nodes: EbNode[]; phone?: string }) {
  const hasTel = nodes.some((b) => /^tel:/.test((b.link as Link | undefined)?.href ?? ""));
  const tel = phone && !hasTel && nodes.length === 1 ? phoneParts(phone) : undefined;
  if (!nodes.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {nodes.map((b, i) => (
        <ButtonW key={b._key} node={b} ghost={i > 0} />
      ))}
      {tel ? (
        <a href={tel.href} className="v2-btn v2-btn-ghost">
          <Phone />
          {tel.label}
        </a>
      ) : null}
    </div>
  );
}

/** A section's title block: heading on the left and its text on the right when there is enough
 *  text to fill a column, else stacked. */
/** Rich text cut after the block that takes it past `limit` characters: [opening, rest]. */
function splitRich(value: RichT, limit: number): [RichT, RichT] {
  let n = 0;
  for (let i = 0; i < value.length - 1; i++) {
    n += richText([value[i]]).length;
    if (n >= limit) return [value.slice(0, i + 1), value.slice(i + 1)];
  }
  return [value, []];
}

/** Long text shown short: the first lines, and a "Read more" that opens the rest (a checkbox and
 *  its label, so it works without the script; all the text stays in the page). */
function Clamp({ id, lines, children }: { id: string; lines: number; children: ReactNode }) {
  return (
    <div className="v2-clamp w-full">
      <input type="checkbox" id={`more-${id}`} className="v2-clamp-toggle sr-only" aria-label="Show the full text" />
      <div className="v2-clamp-body" style={{ "--lines": lines } as CSSProperties}>
        {children}
      </div>
      <label htmlFor={`more-${id}`} className="v2-more v2-clamp-label">
        <span className="v2-clamp-more">Read more</span>
        <span className="v2-clamp-less">Show less</span>
      </label>
    </div>
  );
}

/* ---------- the cleaner version (lib/design.ts, CLEAN): short text and folded lists ---------- */

/** Rich text as a short summary and the rest: the opening sentences of the first paragraph (up to
 *  about `max` characters, cut only where a sentence ends) and everything after them. Nothing is
 *  rewritten: the words are the page's own. */
function briefRich(value: RichT, max = 230): [RichT, RichT] {
  const total = richText(value).length;
  if (total <= max + 110) return [value, []];
  const first = value[0] as TextBlock | undefined;
  if (!first || first._type !== "block" || first.listItem || !/^(normal|p)?$/.test(first.style ?? "")) return splitRich(value, max);
  const text = (first.children ?? []).map((c) => c.text ?? "").join("");
  const ends: number[] = [];
  for (const m of text.matchAll(/[.!?]["”’)]?(?=\s+["“(]?[A-Z0-9]|\s*$)/g)) {
    // not after an abbreviation or an initial ("U.S.", "e.g.", "Inc.")
    if (/(?:\b[A-Za-z]|\b(?:e\.g|i\.e|vs|etc|Inc|Ltd|Co|Dr|Mr|Ms|No))$/.test(text.slice(0, m.index))) continue;
    ends.push(m.index + m[0].length);
  }
  const cut = [...ends].reverse().find((e) => e <= max) ?? ends[0];
  if (!cut || cut >= text.trimEnd().length) return value.length > 1 ? [[first], value.slice(1)] : [value, []];
  const head: TextBlock["children"] = [];
  const tail: TextBlock["children"] = [];
  let at = 0;
  for (const c of first.children ?? []) {
    const t = c.text ?? "";
    if (at + t.length <= cut) head.push(c);
    else if (at >= cut) tail.push(c);
    else {
      head.push({ ...c, _key: `${c._key}a`, text: t.slice(0, cut - at) });
      tail.push({ ...c, _key: `${c._key}b`, text: t.slice(cut - at) });
    }
    at += t.length;
  }
  if (tail.length) tail[0] = { ...tail[0], text: tail[0].text.replace(/^\s+/, "") };
  return [[{ ...first, _key: `${first._key}-a`, children: head }], [{ ...first, _key: `${first._key}-b`, children: tail }, ...value.slice(1)]];
}

/** Text shown as its summary, with "Read more" opening the rest (a checkbox and its label, so it
 *  works without the script; all the text stays in the page). */
function Brief({ id, value, cls = "v2-prose", max }: { id: string; value: RichT; cls?: string; max?: number }) {
  const [head, tail] = briefRich(value, max);
  if (!tail.length)
    return (
      <div className={cls}>
        <Rich value={value} />
      </div>
    );
  return (
    <div className="v2-brief w-full">
      <input type="checkbox" id={`brief-${id}`} className="v2-brief-toggle sr-only" aria-label="Show the full text" />
      <div className={cls}>
        <Rich value={head} />
      </div>
      <div className={`v2-brief-rest ${cls.replace(/\blead\b/, "")}`}>
        <Rich value={tail} />
      </div>
      <label htmlFor={`brief-${id}`} className="v2-more v2-brief-label">
        <span className="v2-brief-more">Read more</span>
        <span className="v2-brief-less">Show less</span>
      </label>
    </div>
  );
}
const bodies = (texts: EbNode[]): RichT => texts.flatMap((t) => (t.body as RichT) ?? []);

const PlusIcon = () => (
  <span className="v2-plus" aria-hidden="true">
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  </span>
);
type FoldItem = { key: string; title: ReactNode; body?: ReactNode };
/** Titled points as a folded list: the titles show, each opens to its text. More than five run in
 *  two columns (two separate lists, so opening one never moves the other). */
function FoldList({ items, open }: { items: FoldItem[]; open?: boolean }) {
  const two = items.length > 5;
  const half = Math.ceil(items.length / 2);
  const cols = two ? [items.slice(0, half), items.slice(half)] : [items];
  return (
    <div className={`v2-fold w-full ${two ? "grid gap-x-14 md:grid-cols-2" : ""}`} data-reveal>
      {cols.map((col, c) => (
        <div key={c}>
          {col.map((it, i) =>
            it.body ? (
              <details key={it.key} className="v2-acc" open={open && c === 0 && i === 0}>
                <summary>
                  <span className="flex-1">{it.title}</span>
                  <PlusIcon />
                </summary>
                <div className="v2-acc-body flex flex-col items-start gap-4">{it.body}</div>
              </details>
            ) : (
              <div key={it.key} className="v2-acc v2-acc-static">
                <p>{it.title}</p>
              </div>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
type Look = NonNullable<RenderCtx["look"]>;
type Item = { key: string; title?: string; body?: ReactNode; more?: ReactNode; chars: number };
const FAMILY: Record<Look, string> = { tiles: "grid", cards: "grid", rows: "rows", tabs: "tabs", fold: "fold" };
/** How a group of titled points is drawn in the cleaner version. Short points: icon cards or
 *  numbered rows. Longer ones: a tab panel (the titles on the left, one text at a time) or cards
 *  that show their first lines. Only a very long group folds. A section never repeats the kind
 *  of layout of the group before it (`prev`), so a page does not read as one list of drop-downs
 *  (client, Dec 8 2026). */
function pickLook(items: { chars: number }[], prev?: Look): Look {
  const n = items.length;
  const max = Math.max(0, ...items.map((i) => i.chars));
  const options: Look[] = max <= 280 ? (n > 8 ? ["tiles"] : ["tiles", "rows"]) : n >= 2 && n <= 7 ? ["tabs", "cards"] : n > 12 ? ["fold"] : ["cards"];
  return options.find((o) => !prev || FAMILY[o] !== FAMILY[prev]) ?? options[0];
}
const cardItems = (data: CardD[]): Item[] =>
  data.map((d) => ({
    key: d.key,
    title: d.title,
    chars: d.chars,
    body: d.chars > 0 ? <CardBody d={d} /> : undefined,
    more: d.link?.href ? (
      <a {...aProps(d.link)} className="v2-more">
        {d.cta || "Learn more"}
        <Arrow />
      </a>
    ) : undefined,
  }));

function Items({ items, look, narrow }: { items: Item[]; look: Look; narrow?: boolean }) {
  const n = items.length;
  const title = (it: Item) => <span dangerouslySetInnerHTML={html(calm(it.title))} />;
  // every point's own icon when each title names one, else the points are numbered
  const names = items.map((it) => iconFor(plain(it.title), "check"));
  const icons = names.every((x) => x !== "check") && new Set(names).size > 1;
  const mark = (i: number) => <span className="v2-tile-mark">{icons ? <LineIcon name={names[i]} /> : pad(i + 1)}</span>;
  if (look === "tabs" && narrow) look = "cards";
  if (look === "fold")
    return <FoldList items={items.map((it) => ({ key: it.key, title: title(it), body: it.body || it.more ? <>{it.body}{it.more}</> : undefined }))} />;
  if (look === "tabs") {
    const group = `tabs-${items[0].key}`;
    return (
      <div className="v2-tabs w-full" data-reveal>
        {items.map((it, i) => (
          <input key={it.key} type="radio" name={group} id={`tab-${it.key}`} className="v2-tab-radio sr-only" defaultChecked={i === 0} aria-label={plain(it.title)} />
        ))}
        <div className="v2-tabs-nav">
          {items.map((it, i) => (
            <label key={it.key} htmlFor={`tab-${it.key}`} className="v2-tab">
              <span className="v2-tab-num">{pad(i + 1)}</span>
              <span className="flex-1">{title(it)}</span>
              <Arrow />
            </label>
          ))}
        </div>
        <div className="v2-tabs-panels">
          {items.map((it, i) => (
            <div key={it.key} className="v2-tab-panel">
              {mark(i)}
              <h3 className="display-s">{title(it)}</h3>
              {it.body}
              {it.more}
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (look === "rows")
    return (
      <ol className="v2-rows w-full">
        {items.map((it, i) => (
          <li key={it.key} className="v2-row" data-reveal>
            <span className="v2-row-num">{pad(i + 1)}</span>
            <div className="flex min-w-0 flex-col items-start gap-3">
              <h3 className="v2-row-title">{title(it)}</h3>
              {it.body}
              {it.more}
            </div>
          </li>
        ))}
      </ol>
    );
  const wide = look === "cards";
  const max = Math.max(0, ...items.map((it) => it.chars));
  const cols = narrow ? (n > 1 && max <= 200 ? "sm:grid-cols-2" : "") : n === 3 ? "md:grid-cols-3" : wide || n === 2 || (n === 4 && max > 120) ? "md:grid-cols-2" : n === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <ul className={`v2-tiles grid w-full gap-5 ${cols}`}>
      {items.map((it, i) => (
        <li key={it.key} className={`v2-tile ${wide ? "v2-tile-wide" : ""}`} data-reveal>
          {mark(i)}
          <h3 className="v2-tile-title">{title(it)}</h3>
          {it.body ? (
            wide && it.chars > 240 ? (
              <Clamp id={it.key} lines={4}>
                {it.body}
              </Clamp>
            ) : (
              it.body
            )
          ) : null}
          {it.more}
        </li>
      ))}
    </ul>
  );
}
/** A section of titled points: numbered rows sit beside the section's title, the other layouts
 *  under it. */
function ItemSection({ head, items, look, ctx, label }: { head: EbNode[]; items: Item[]; look: Look; ctx: RenderCtx; label?: string }) {
  if (look === "rows" && head.length)
    return (
      <div className="grid grid-cols-12 gap-x-6 gap-y-10">
        <div className="col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <SecHead nodes={head} ctx={ctx} label={label} stack />
          </div>
        </div>
        <div className="col-span-12 lg:col-span-7">
          <Items items={items} look={look} narrow />
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-10 md:gap-14">
      {head.length ? <SecHead nodes={head} ctx={ctx} label={label} /> : null}
      <Items items={items} look={look} />
    </div>
  );
}
/** The cards a section's body is made of, when the cleaner version draws them as titled points. */
function sectionCards(sec: Sec): CardD[] | null {
  if (!sec.body.length) return null;
  const cards = cardsOf(box(sec.body, `${sec.key}-side`));
  if (!cards || cards.some((c) => c._type === "counter" || c._type === "creativeButton")) return null;
  const data = cards.map(cardData);
  return data.some((d) => imgKind(d.image) === "cover") || (data.length >= 2 && data.every((d) => d.link?.href)) ? null : data;
}
const groupItems = (groups: EbNode[][], ctx: RenderCtx): Item[] =>
  groups.map((g, i) => {
    const head = g.find((x) => x._type === "heading" && !isPlaceholder(x.text));
    const more = g.filter((x) => x !== head && x._type !== "divider");
    return { key: head?._key ?? String(i), title: s(head?.text), chars: textLen(more), body: more.length ? <Stack nodes={more} ctx={{ ...ctx, narrow: true }} /> : undefined };
  });
/** A section that is a title and checklists. */
function checklistSec(sec: Sec): boolean {
  if (!sec.head.some((x) => x._type === "heading" && !isPlaceholder(x.text)) || !sec.body.length) return false;
  const w = sec.body.flatMap((n) => widgets(n));
  return w.length > 0 && w.every((x) => x._type === "iconList" && !/layout-inline/.test(x.cls ?? "") && !((x.items as ListItem[]) ?? []).every((it) => it.link?.href));
}

/** Folded items that are not questions (a list of benefits, of services): the cleaner version
 *  draws them as titled points, and keeps the fold for real questions and answers. */
function accPoints(sec: Sec): AccItem[] | null {
  const items = sec.body.flatMap((n) => widgets(n)).flatMap((n) => (n.items as AccItem[]) ?? []);
  const asks = items.filter((it) => /\?\s*$/.test(plain(it.title))).length;
  const faqTitle = sec.head.some((h) => /\bfaqs?\b|frequently|questions/i.test(plain(h.text)));
  return items.length >= 2 && !faqTitle && asks * 2 < items.length ? items : null;
}
const accItems = (items: AccItem[], ctx: RenderCtx): Item[] =>
  items.map((it) => ({ key: it._key, title: it.title, chars: textLen(it.content ?? []), body: (it.content ?? []).length ? <Stack nodes={it.content} ctx={{ ...ctx, narrow: true }} /> : undefined }));
/** A section that is two or three titled lists one under the other (checklists or bulleted
 *  texts, each under its own title): the cleaner version draws them side by side. */
function listGroups(sec: Sec): { head: EbNode; rest: EbNode[] }[] | null {
  const w = [...sec.head, ...sec.body].flatMap((n) => widgets(n)).filter((x) => x._type !== "divider");
  const gs: { head: EbNode; rest: EbNode[] }[] = [];
  for (const x of w) {
    if (x._type === "heading" && !isPlaceholder(x.text)) gs.push({ head: x, rest: [] });
    else if (gs.length && is(x, "iconList", "textEditor")) gs[gs.length - 1].rest.push(x);
    else return null;
  }
  const listed = (x: EbNode) =>
    x._type === "iconList"
      ? !/layout-inline/.test(x.cls ?? "") && !((x.items as ListItem[]) ?? []).every((it) => it.link?.href)
      : ((x.body as RichT | undefined) ?? []).some((b) => b._type === "block" && !!(b as TextBlock).listItem);
  return gs.length >= 2 && gs.length <= 3 && gs.every((g) => g.rest.some(listed) && g.rest.every((x) => x._type !== "iconList" || listed(x))) ? gs : null;
}

/** The line icon that stands for a page: from its address first (the service's name), then its title. */
function pageIcon(pagePath: string | undefined, title: string): IconName {
  const slug = (pagePath ?? "").split("/").filter(Boolean).pop()?.replace(/-/g, " ") ?? "";
  if (/^about|company|who we are/.test(slug)) return "building";
  const tidy = (t: string) => t.replace(/24\s?[x/]\s?7|technolog\w*|solutions?|services?/gi, " ");
  const bySlug = iconFor(tidy(slug), "check");
  return bySlug !== "check" ? bySlug : iconFor(tidy(title), "shieldCheck");
}

/** A section's title block, as on the reference: a label with a short line, the headline with
 *  its accent word, and the intro text in a column on the right (under the headline when there
 *  is no intro). */
function SecHead({ nodes, ctx, label, stack }: { nodes: EbNode[]; ctx: RenderCtx; label?: string; stack?: boolean }) {
  const { eyebrow, title, subs, texts, buttons, rest } = splitTitle(nodes);
  const big = !!title && levelOf(title) <= 2;
  const lead = textLen(texts) <= 340;
  // the cleaner version: the title with a short rule, then the summary of its text
  if (CLEAN)
    return (
      <div className="v2-chead flex w-full flex-col items-start" data-reveal>
        {eyebrow ? <Title node={eyebrow} ctx={ctx} cls="v2-eyebrow" /> : null}
        {title ? <Title node={title} ctx={ctx} cls={`${big ? "display-m max-w-[24ch]" : "display-s"} ${eyebrow ? "mt-5" : ""}`} accent={big} /> : null}
        {title && big ? <span className="v2-title-rule" aria-hidden="true" /> : null}
        {subs.map((h) => (
          <Title key={h._key} node={h} ctx={ctx} cls="display-s mt-4 !font-medium text-fg-muted" />
        ))}
        {texts.length ? (
          <div className={`w-full max-w-[64ch] ${title ? "mt-6" : ""}`}>
            <Brief id={texts[0]._key} value={bodies(texts)} cls="v2-prose" />
          </div>
        ) : null}
        {rest.length ? (
          <div className="mt-6 flex w-full flex-col items-start gap-5">
            {rest.map((r) => (
              <Widget key={r._key} node={r} ctx={ctx} />
            ))}
          </div>
        ) : null}
        {buttons.length ? (
          <div className="mt-7">
            <Buttons nodes={buttons} />
          </div>
        ) : null}
      </div>
    );
  const eb = eyebrow ? <Title node={eyebrow} ctx={ctx} cls="v2-eyebrow" /> : label && big ? <p className="v2-eyebrow">{label}</p> : null;
  const heading = (
    <>
      {eb}
      {title ? <Title node={title} ctx={ctx} cls={`${!big ? "display-s" : plain(title.text).length > 46 ? "display-m max-w-[26ch]" : "display-l max-w-[22ch]"} ${eb ? "mt-6" : ""}`} accent={big} /> : null}
      {subs.map((h) => (
        <Title key={h._key} node={h} ctx={ctx} cls="display-s mt-4 !font-medium text-fg-muted" />
      ))}
    </>
  );
  const body = (
    <>
      {texts.map((t) =>
        textLen([t]) > 420 ? (
          <div key={t._key} className="@container w-full">
            <div className="v2-prose v2-cols">
              <Rich value={t.body as RichT} />
            </div>
          </div>
        ) : (
          <div key={t._key} className={`v2-prose max-w-[60ch] ${lead ? "lead" : ""}`}>
            <Rich value={t.body as RichT} />
          </div>
        ),
      )}
      {rest.map((r) => (
        <Widget key={r._key} node={r} ctx={ctx} />
      ))}
      {buttons.length ? (
        <div className="mt-2">
          <Buttons nodes={buttons} />
        </div>
      ) : null}
    </>
  );
  if (texts.length && title && !stack)
    return (
      <div className="grid grid-cols-12 gap-x-6" data-reveal>
        <div className="col-span-12 md:col-span-6">{heading}</div>
        <div className="col-span-12 mt-6 flex flex-col items-start gap-5 md:col-span-5 md:col-start-8 md:mt-10">
          {textLen(texts) > 420 ? (
            <>
              <Clamp id={texts[0]._key} lines={6}>
                <div className="v2-prose">
                  {texts.map((x) => (
                    <Rich key={x._key} value={x.body as RichT} />
                  ))}
                </div>
              </Clamp>
              {rest.map((r) => (
                <Widget key={r._key} node={r} ctx={ctx} />
              ))}
              {buttons.length ? <Buttons nodes={buttons} /> : null}
            </>
          ) : (
            body
          )}
        </div>
      </div>
    );
  return (
    <div className="flex flex-col items-start" data-reveal>
      {heading}
      {texts.length || rest.length || buttons.length ? <div className="mt-6 flex w-full flex-col items-start gap-5">{body}</div> : null}
    </div>
  );
}

/** Several short titled texts as points side by side, each under a rule. */
function Points({ sec, ctx, label }: { sec: Sec; ctx: RenderCtx; label?: string }) {
  const groups = sec.groups ?? [];
  const n = groups.length;
  // the cleaner version: icon cards, numbered rows or a tab panel
  if (CLEAN) {
    const items = groupItems(groups, ctx);
    return <ItemSection head={sec.head} items={items} look={ctx.look ?? pickLook(items)} ctx={ctx} label={label} />;
  }
  return (
    <div className="flex flex-col gap-8 md:gap-9">
      {sec.head.length ? <SecHead nodes={sec.head} ctx={ctx} label={label} /> : null}
      <ul className={`grid w-full gap-x-10 gap-y-12 md:grid-cols-2 ${n === 2 || n === 4 ? "" : "lg:grid-cols-3"}`}>
        {groups.map((g, i) => {
          const head = g.find((x) => x._type === "heading" && !isPlaceholder(x.text));
          const texts = g.filter((x) => x._type === "textEditor");
          const buttons = g.filter((x) => x._type === "button");
          const rest = g.filter((x) => x !== head && !is(x, "heading", "textEditor", "button", "divider"));
          return (
            <li key={head?._key ?? i} className="v2-rule-item" data-reveal>
              {head ? <Title node={head} ctx={ctx} cls="display-s" /> : null}
              {textLen(texts) > 420 ? (
                <Clamp id={texts[0]._key} lines={7}>
                  <div className="v2-prose">
                    {texts.map((x) => (
                      <Rich key={x._key} value={x.body as RichT} />
                    ))}
                  </div>
                </Clamp>
              ) : (
                texts.map((x) => (
                  <div key={x._key} className="v2-prose">
                    <Rich value={x.body as RichT} />
                  </div>
                ))
              )}
              {rest.map((r) => (
                <Widget key={r._key} node={r} ctx={ctx} />
              ))}
              {buttons.length ? (
                <div className="mt-auto pt-4">
                  <Buttons nodes={buttons} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A section of only text. */
/** A text section that is only titles, each with a bulleted text under it. */
function bulletGroups(sec: Sec): { head: EbNode; lists: EbNode[] }[] | null {
  if (sec.body.length) return null;
  const gs: { head: EbNode; lists: EbNode[] }[] = [];
  for (const x of sec.head) {
    if (x._type === "divider") continue;
    const body = (x.body as RichT | undefined) ?? [];
    if (x._type === "heading" && !isPlaceholder(x.text)) gs.push({ head: x, lists: [] });
    else if (gs.length && x._type === "textEditor" && body.length && body.every((b) => b._type === "block" && !!(b as TextBlock).listItem)) gs[gs.length - 1].lists.push(x);
    else return null;
  }
  return gs.length >= 1 && gs.length <= 3 && gs.every((g) => g.lists.length) ? gs : null;
}

function ProseSection({ sec, ctx, label }: { sec: Sec; ctx: RenderCtx; label?: string }) {
  const heads = sec.head.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  // the cleaner version: a title and its bullets sit side by side (the bullets as tiles, or light
  // on a navy panel)
  const bullets = CLEAN ? bulletGroups(sec) : null;
  if (bullets?.length === 1) {
    const value = bodies(bullets[0].lists);
    const short = !value.some((b) => richText([b]).length > 110);
    const panel = ctx.list === "panel";
    return (
      <div className={`grid grid-cols-12 gap-x-6 gap-y-10 ${panel ? "v2-cpanel v2-hero-dark dark-section" : ""}`} data-reveal={panel ? "" : undefined}>
        <div className="col-span-12 lg:col-span-5">
          <SecHead nodes={[bullets[0].head]} ctx={ctx} label={label} stack />
        </div>
        <div className="col-span-12 lg:col-span-7">
          <div className={`v2-prose ${ctx.list === "tiles" ? `v2-prose-ticks ${short ? "v2-prose-ticks-2" : ""}` : ""}`} data-reveal={panel ? undefined : ""}>
            <Rich value={value} />
          </div>
        </div>
      </div>
    );
  }
  // several headed passages: a plain reading column
  if (heads.length > 2)
    return (
      <div className="v2-flow flex flex-col gap-5" data-reveal>
        <Stack nodes={sec.head} ctx={ctx} />
      </div>
    );
  return <SecHead nodes={sec.head} ctx={ctx} label={label} />;
}

/* ------------------------------------------------------------------ hero */

type HeroParts = { lead: EbNode[]; rest: EbNode[]; media?: EbNode; generic: boolean };

/** The first section split into its text (lead), its own picture (media) and any rows of
 *  cards that follow inside it (rest). Multi-column heroes without a text column (the blog's
 *  featured + related posts) are drawn as they are (generic). */
function heroParts(node: EbNode): HeroParts {
  const top = descend(node);
  let items = isBox(top) ? kids(top) : [top];
  let media: EbNode | undefined;
  const isPic = (c: EbNode) => (isBox(c) && mediaOnly(c)) || bigImg(c);
  if (items.length === 2 && items.every(isBox) && items.some(isPic)) {
    const mi = items.findIndex(isPic);
    media = items[mi];
    items = kids(items[1 - mi]);
  } else if (items.some(isPic)) {
    media = items.find(isPic);
    items = items.filter((c) => c !== media);
  }
  if (!media && items.length >= 2 && items.every(isBox) && !items.some(badgeRow) && !items.some(texty)) return { lead: [], rest: [], generic: true };
  const split = items.findIndex((c) => isBox(c) && !badgeRow(c) && !texty(c) && (kids(c).length >= 2 || !!cardsOf(c)) && !widgets(c).every((x) => is(x, "button")));
  return { lead: split < 0 ? items : items.slice(0, split), rest: split < 0 ? [] : items.slice(split), media, generic: false };
}

const KNOWN = new Set<string>([...(pagesJson as unknown as { path: string }[]).map((p) => p.path), "/blog/", "/resources/"]);
function crumbsOf(ctx: RenderCtx): { label: string; href?: string }[] {
  const p = ctx.path ?? "/";
  if (p === "/") return [];
  const out: { label: string; href?: string }[] = [{ label: "Home", href: "/" }];
  if (ctx.postKind === "post") return [...out, { label: "Blog", href: "/blog/" }];
  if (ctx.postKind) return [...out, { label: "Resources", href: "/resources/" }, { label: ctx.postKind === "datasheet" ? "Datasheets" : "Whitepapers", href: `/resources/${ctx.postKind}s/` }];
  const segs = p.split("/").filter(Boolean);
  segs.forEach((seg, i) => {
    const href = `/${segs.slice(0, i + 1).join("/")}/`;
    out.push(i < segs.length - 1 && KNOWN.has(href) ? { label: slugTitle(seg), href } : { label: slugTitle(seg) });
  });
  return out;
}
function Crumbs({ ctx }: { ctx: RenderCtx }) {
  const items = crumbsOf(ctx);
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="v2-crumbs">
      {items.map((c, i) => (
        <Fragment key={c.label + i}>
          {i ? <span aria-hidden="true">/</span> : null}
          {c.href ? <a href={c.href}>{c.label}</a> : <span aria-current={i === items.length - 1 && !ctx.postKind ? "page" : undefined}>{c.label}</span>}
        </Fragment>
      ))}
      {ctx.postKind ? <span aria-hidden="true">/</span> : null}
    </nav>
  );
}

/* The first screen uses no photos (client, Dec 4 2026: "remove stock photos"; the banner pictures
   of the current site are stock photos too, Dec 7). A page with a banner video (the home page)
   plays it over a frame of the same video; every other page gets a drawn figure in the brand's
   colours with the page's line icon. */
/** a frame of the home page's banner video (made from the video; staging builds only) */
const VIDEO_STILL = "/images/v2/home-banner.webp";
/** Its alt text: TTR OS counts an empty alt as missing (TTR-5612). The box around it stays aria-hidden, so screen readers still skip it. */
const VIDEO_STILL_ALT = "Glowing blue network of connected devices around a globe";

/** The first screen: a dark band (the banner video, or the drawn figure), with the headline on the left,
 *  the intro and the buttons under it, the picture clear on the right. Pages that are only a title, articles, listings and pages
 *  with a figure of their own get the light title band instead. */
function Hero({ sec, parts, ctx }: { sec: EbNode; parts: HeroParts; ctx: RenderCtx }) {
  const home = ctx.path === "/";
  if (parts.generic)
    return (
      <section className="border-b border-line" data-section="hero" data-hero="light">
        <div className="container-x flex flex-col gap-8 pb-12 pt-[calc(var(--header-h)+2.5rem)] md:pb-16">
          <Crumbs ctx={ctx} />
          <Block node={sec} ctx={ctx} />
        </div>
      </section>
    );
  const certs = parts.lead.filter(badgeRow);
  const lw = parts.lead.filter((n) => !badgeRow(n)).flatMap((n) => widgets(n));
  const heads = lw.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  const main = heads.find((h) => h._key === ctx.h1) ?? heads[0];
  let title = main;
  let eyebrow: EbNode | undefined;
  // a short page name followed by a real headline: the headline leads, the name labels it
  const alt = heads.find((h) => h !== main && levelOf(h) <= 2 && plain(h.text).length >= 30);
  if (main && alt && plain(main.text).length <= 24) {
    title = alt;
    eyebrow = main;
  }
  const subs: EbNode[] = [];
  for (const h of heads) {
    if (h === title || h === eyebrow) continue;
    if (!eyebrow && plain(h.text).length <= 34) eyebrow = h;
    else subs.push(h);
  }
  const texts = lw.filter((x) => x._type === "textEditor");
  const buttons = lw.filter((x) => x._type === "button");
  const others = lw.filter((x) => !is(x, "heading", "textEditor", "button", "divider"));
  const isCrumbList = (x: EbNode) => x._type === "iconList" && /layout-inline/.test(x.cls ?? "");
  const short = !texts.length && !buttons.length && !certs.length && !others.some((x) => !is(x, "iconList", "postTitle"));
  const own = parts.media ? widgets(parts.media).find((w) => w._type === "image") : undefined;
  const ownArt = own;
  // pages that open with text: a dark band; a title alone, an article or a page with its own figure: a light one
  const dark = !ctx.postKind && !(short && !home) && !ownArt;
  const trail = crumbsOf(ctx);
  const repeats = !!eyebrow && trail.length === 2 && plain(eyebrow.text).toLowerCase() === trail[1].label.toLowerCase();
  const crumbs = others.some(isCrumbList) ? others.filter(isCrumbList).map((o) => <Widget key={o._key} node={o} ctx={ctx} hero />) : repeats ? null : <Crumbs ctx={ctx} />;
  const copy = (titleCls: string) => (
    <>
      {crumbs}
      {eyebrow ? <Title node={eyebrow} ctx={ctx} cls={`v2-eyebrow ${repeats ? "" : "mt-6"}`} /> : null}
      {title ? <Title node={title} ctx={ctx} cls={`${titleCls} mt-6`} strip accent /> : null}
      {subs.map((h) => (
        <Title key={h._key} node={h} ctx={ctx} cls="display-s mt-5 !font-medium" />
      ))}
      {others
        .filter((o) => !isCrumbList(o))
        .map((o) => (
          <div key={o._key} className="mt-6 w-full">
            <Widget node={o} ctx={ctx} hero />
          </div>
        ))}
    </>
  );
  const introOf = (box: string, line: string) => texts.length ? (
    <div className={box}>
      {textLen(texts) > 320 ? (
        <Clamp id={texts[0]._key} lines={4}>
          <div className="v2-prose lead max-w-[46ch]">
            {texts.map((t) => (
              <Rich key={t._key} value={t.body as RichT} />
            ))}
          </div>
        </Clamp>
      ) : (
        texts.map((t) => (
          <div key={t._key} className="v2-prose lead max-w-[46ch]">
            <Rich value={t.body as RichT} />
          </div>
        ))
      )}
    </div>
  ) : home && ctx.lead ? (
    // the home page has no intro of its own: the site's description (the footer's text)
    <p className={`lead max-w-[46ch] ${line}`}>{ctx.lead}</p>
  ) : null;
  const intro = introOf("col-span-12 flex flex-col gap-4 lg:col-span-5 lg:col-start-8", "col-span-12 text-fg-muted lg:col-span-5 lg:col-start-8");
  const actions = buttons.length ? (
    <div className="mt-7" data-reveal>
      <Buttons nodes={buttons} phone={ctx.phone} />
    </div>
  ) : null;
  // the cleaner version (as the two sites named on Dec 6): the banner alone with the headline, and
  // the page's opening text as a short summary under it
  if (CLEAN && dark) {
    const media = ctx.heroVideo ? (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- one small still under the video */}
        <img src={VIDEO_STILL} alt={VIDEO_STILL_ALT} fetchPriority="high" decoding="async" />
        <div className="v2-hero-video">
          <video className="elementor-background-video-hosted" data-src={ctx.heroVideo} autoPlay muted playsInline loop preload="none" role="presentation" />
        </div>
      </>
    ) : null;
    const summary = texts.length ? (
      <Brief id={texts[0]._key} value={bodies(texts)} cls="v2-prose lead" max={210} />
    ) : home && ctx.lead ? (
      <p className="lead">{ctx.lead}</p>
    ) : null;
    const cta = buttons.length ? (
      <div className="mt-8">
        <Buttons nodes={buttons} />
      </div>
    ) : null;
    const extras = others.filter((o) => !isCrumbList(o));
    if (home)
      return (
        <>
          <section className="v2-chero dark-section relative overflow-hidden" data-section="hero" data-hero="light">
            <div className="v2-hero-bg v2-hero-bg-clean" aria-hidden="true">
              {media}
            </div>
            <div className="v2-chero-in container-x relative flex flex-col justify-end">
              <div className="v2-hero-copy flex flex-col items-start">
                {title ? <Title node={title} ctx={ctx} cls="v2-chero-title" strip accent /> : null}
                <span className="v2-title-rule" aria-hidden="true" />
              </div>
            </div>
          </section>
          <section className="border-b border-line py-section" data-section="intro">
            <div className="container-x flex flex-col items-center text-center" data-reveal>
              <p className="v2-eyebrow v2-eyebrow-center">{eyebrow ? plain(calm(s(eyebrow.text))) : "TTR Technology"}</p>
              {summary ? <div className="mt-8 max-w-[58ch] text-fg [&_.v2-brief-label]:mx-auto">{summary}</div> : null}
              {cta}
              {certs.length ? (
                <div className="v2-certs mt-14 justify-center">
                  {certs.flatMap((c) => widgets(c)).map((w) => (
                    <Img key={w._key} img={imgOf(w)} />
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        </>
      );
    return (
      <section className="border-b border-line" data-section="hero" data-hero="light">
        <div className="container-x grid grid-cols-12 items-center gap-x-6 gap-y-10 pb-12 pt-[calc(var(--header-h)+2.5rem)] md:pb-20 md:pt-[calc(var(--header-h)+4rem)]">
          <div className="v2-hero-copy col-span-12 flex flex-col items-start lg:col-span-6">
            {crumbs}
            {eyebrow ? <Title node={eyebrow} ctx={ctx} cls={`v2-eyebrow ${repeats ? "" : "mt-6"}`} /> : null}
            {title ? <Title node={title} ctx={ctx} cls="display-l mt-6 max-w-[20ch]" strip accent /> : null}
            <span className="v2-title-rule" aria-hidden="true" />
            {subs.map((h) => (
              <Title key={h._key} node={h} ctx={ctx} cls="display-s mt-5 !font-medium" />
            ))}
            {summary ? <div className="mt-7 w-full max-w-[56ch] text-fg-muted">{summary}</div> : null}
            {extras.map((o) => (
              <div key={o._key} className="mt-6 w-full">
                <Widget node={o} ctx={ctx} hero />
              </div>
            ))}
            {cta}
            {certs.length ? (
              <div className="v2-certs mt-10">
                {certs.flatMap((c) => widgets(c)).map((w) => (
                  <Img key={w._key} img={imgOf(w)} />
                ))}
              </div>
            ) : null}
          </div>
          <div className="col-span-12 lg:col-span-6 lg:pl-6">
            {/* no photo here (agency, Dec 7 2026: "not a fan of these stock photos"): a drawn panel in
                the brand's colours with the line icon that fits the page */}
            <div className="v2-art" aria-hidden="true">
              <span className="v2-art-rings">
                <i />
                <i />
                <i />
              </span>
              <span className="v2-art-tile">
                <LineIcon name={pageIcon(ctx.path, plain(title?.text))} />
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (!dark)
    return (
      <section className="border-b border-line" data-section="hero" data-hero="light">
        <div className="container-x pb-12 pt-[calc(var(--header-h)+3rem)] md:pb-16 md:pt-[calc(var(--header-h)+5rem)]">
          <div className="grid grid-cols-12 items-end gap-x-6 gap-y-8">
            <div className={`v2-hero-copy col-span-12 flex flex-col items-start ${intro || ownArt || (short && !ctx.postKind) ? "lg:col-span-7" : ""}`}>
              {copy(short ? "display-xl max-w-[16ch]" : ctx.postKind ? "display-m max-w-[24ch]" : "display-l max-w-[18ch]")}
            </div>
            {ownArt ? (
              <div className="col-span-12 lg:col-span-5">
                <div className="v2-figure">
                  <Img img={{ ...imgOf(ownArt)!, sizes: "(max-width: 1024px) 100vw, 540px" }} priority />
                </div>
              </div>
            ) : (
              (intro ??
              (short && !ctx.postKind ? (
                // a page that is only a title: the brand line beside it (as the reference's title bands)
                <p className="lead col-span-12 max-w-[30ch] text-fg-muted lg:col-span-4 lg:col-start-9 lg:pb-3">
                  {BRAND_LINE}. {TAGLINE}
                </p>
              ) : null))
            )}
          </div>
          {ownArt ? intro : null}
          {actions}
        </div>
      </section>
    );
  return (
    <>
      <section className="v2-hero-dark dark-section relative overflow-hidden" data-section="hero" data-hero="dark">
        {ctx.heroVideo ? (
          <div className="v2-hero-bg" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- one small still under the video */}
            <img src={VIDEO_STILL} alt={VIDEO_STILL_ALT} fetchPriority="high" decoding="async" />
            {/* the shared runtime starts it when it is on screen (not on phones, not with reduced motion) */}
            <div className="v2-hero-video">
              <video className="elementor-background-video-hosted" data-src={ctx.heroVideo} autoPlay muted playsInline loop preload="none" role="presentation" />
            </div>
          </div>
        ) : (
          // no photo (client, Dec 4: "remove stock photos"; agency, Dec 7: the banner photos are stock
          // photos too): the navy band carries a drawn figure in the brand's colours with the page's icon
          <div className="v2-hero-art" aria-hidden="true">
            <span className="v2-art-rings">
              <i />
              <i />
              <i />
            </span>
            <span className="v2-art-tile">
              <LineIcon name={pageIcon(ctx.path, plain(title?.text))} />
            </span>
          </div>
        )}
        <div
          className={`v2-hero-in container-x relative ${home ? "pb-12 pt-[calc(var(--header-h)+2.5rem)] md:pb-16 md:pt-[calc(var(--header-h)+4rem)]" : "pb-10 pt-[calc(var(--header-h)+1.5rem)] md:pb-12 md:pt-[calc(var(--header-h)+2.5rem)]"}`}
        >
          <div className="v2-hero-copy flex max-w-[44rem] flex-col items-start">
            {copy(home ? "display-l max-w-[18ch]" : "display-l max-w-[22ch]")}
            {introOf("mt-5 flex flex-col gap-4", "mt-5")}
            {actions}
            {/* the certifications sit under the headline (client, Dec 21 2026), not in a band of their own */}
            {certs.length ? (
              <div className="v2-certs v2-certs-hero mt-9">
                {certs.flatMap((c) => widgets(c)).map((w) => (
                  <Img key={w._key} img={imgOf(w)} priority />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ bands */

/** The figures, as the reference's strip: a label, then large numbers with captions in capitals,
 *  divided by hairlines. */
function StatsBand({ sec, ctx, label, light }: { sec: Sec; ctx: RenderCtx; label?: string; light?: boolean }) {
  const cards = sec.body.flatMap((n) => widgets(n)).filter((w) => w._type === "counter");
  const titled = sec.head.some((x) => x._type === "heading" && !isPlaceholder(x.text));
  return (
    <section className={light ? "border-t border-line" : "dark-section border-t border-white/10"} data-section="stats" data-tone={light ? "white" : undefined}>
      <div className={`container-x ${titled ? "py-section" : "py-10 md:py-12"}`}>
        {titled ? <SecHead nodes={sec.head} ctx={ctx} label="In numbers" /> : <p className={`eyebrow ${light ? "text-accent-ink" : "text-accent-light"}`}>{label}</p>}
        <div className={titled ? "mt-8 md:mt-10" : "mt-8"}>
          <Stats cards={cards} />
        </div>
      </div>
    </section>
  );
}

/** The page's closing call to action, as the reference's closing section: a photo under a dark
 *  veil, the headline and text on the left and a glass card with the ways to get in touch. */
function CtaBand({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const heads = sec.head.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  const big = heads.filter((h) => levelOf(h) <= 6);
  const notes = heads.filter((h) => levelOf(h) > 6);
  const title = big[0] ?? notes.find((h) => !(h.link as Link | undefined)?.href);
  const label = big.find((h) => h !== title && plain(h.text).length <= 40);
  const texts = sec.head.filter((x) => x._type === "textEditor");
  const buttons = sec.head.filter((x) => x._type === "button");
  const telNote = notes.find((h) => /^tel:/.test((h.link as Link | undefined)?.href ?? ""));
  const tel = telNote ? { href: (telNote.link as Link).href, label: plain(telNote.text) } : ctx.phone ? phoneParts(ctx.phone) : undefined;
  // the cleaner version: one dark rounded panel with the headline, a line of text and the buttons
  if (CLEAN)
    return (
      <section className="py-section" data-section="cta">
        <div className="container-x">
          <div className="v2-cpanel v2-hero-dark dark-section grid grid-cols-12 items-end gap-x-6 gap-y-10" data-reveal>
            <div className="col-span-12 lg:col-span-7">
              {title ? <Title node={title} ctx={ctx} cls="display-m max-w-[20ch]" accent /> : null}
              {texts.length ? (
                <div className="mt-5 max-w-[48ch]">
                  <Brief id={texts[0]._key} value={bodies(texts)} cls="v2-prose" max={170} />
                </div>
              ) : null}
            </div>
            <div className="col-span-12 flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
              {buttons.map((b) => (
                <a key={b._key} {...aProps(b.link as Link | undefined)} className="v2-btn v2-btn-primary">
                  {s(b.text)}
                  <Arrow />
                </a>
              ))}
              {tel ? (
                <a href={tel.href} className="v2-btn v2-btn-ghost">
                  <Phone />
                  {tel.label}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  return (
    <section className="v2-hero-dark dark-section relative overflow-hidden py-section" data-section="cta">
      <div className="container-x relative grid grid-cols-12 items-center gap-x-6 gap-y-12">
        <div className="col-span-12 lg:col-span-6" data-reveal>
          {label ? <Title node={label} ctx={ctx} cls="v2-eyebrow" /> : <p className="v2-eyebrow">Get in touch</p>}
          {title ? <Title node={title} ctx={ctx} cls="display-l mt-6 max-w-[16ch]" accent /> : null}
          {big
            .filter((h) => h !== title && h !== label)
            .map((h) => (
              <Title key={h._key} node={h} ctx={ctx} cls="display-s mt-5" />
            ))}
          {texts.map((t) => (
            <div key={t._key} className="v2-prose lead mt-6 max-w-[40ch]">
              <Rich value={t.body as RichT} />
            </div>
          ))}
        </div>
        <div
          className="col-span-12 rounded-xl border border-white/15 bg-white/[0.04] p-6 md:p-10 lg:col-span-5 lg:col-start-8"
          data-reveal
        >
          <p className="eyebrow text-accent-light">Talk to our team</p>
          {tel ? (
            <a href={tel.href} className="display-m mt-5 block transition-colors hover:text-accent-light">
              {tel.label}
            </a>
          ) : null}
          {notes
            .filter((h) => h !== title && h !== telNote)
            .map((h) => (
              <p key={h._key} className="small mt-3 text-fg-muted">
                {plain(h.text)}
              </p>
            ))}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/15 pt-8">
            {buttons.map((b) => (
              <a key={b._key} {...aProps(b.link as Link | undefined)} className="v2-btn v2-btn-primary">
                {s(b.text)}
              </a>
            ))}
            {tel ? (
              <a href={tel.href} className="v2-btn v2-btn-ghost">
                <Phone />
                Call us
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ picture + text */

function Media({ node }: { node: EbNode }) {
  const img = imgOf(node);
  if (!img?.src) return null;
  const link = node.link as Link | undefined;
  const wrap = (el: ReactNode) => (link?.href ? <a {...aProps(link)}>{el}</a> : el);
  return (
    <figure className={`v2-figure m-0 ${(img.width ?? 0) > 1.8 * (img.height ?? 1) ? "v2-figure-wide" : ""}`}>
      {wrap(<Img img={{ ...img, sizes: "(max-width: 1280px) 100vw, 1180px" }} />)}
      {node.caption ? <figcaption className="mt-3 text-center text-sm text-muted">{s(node.caption)}</figcaption> : null}
    </figure>
  );
}

function SplitRow({ node, ctx, flip }: { node: EbNode; ctx: RenderCtx; flip?: boolean }) {
  const cols = kids(descend(node));
  const mi = cols.findIndex(mediaOnly);
  const media = widgets(cols[mi])[0];
  const text = cols[1 - mi];
  const first = flip === undefined ? mi === 0 : flip;
  const w = widgets(text);
  const many = w.filter((x) => x._type === "heading" && levelOf(x) <= 2).length > 1;
  return (
    <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-2 xl:gap-x-24">
      <div className={`min-w-0 ${first ? "lg:order-2" : ""}`} data-reveal>
        <div className={`v2-flow flex flex-col gap-5 ${many ? "v2-sub" : ""}`}>
          <Stack nodes={kids(text)} ctx={ctx} />
        </div>
      </div>
      <div className="min-w-0" data-reveal>
        <Media node={media} />
      </div>
    </div>
  );
}

function ZigZag({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const rows = sec.rows ?? [box(sec.body, `${sec.key}-r`)];
  const lead = kids(descend(rows[0])).findIndex(mediaOnly) === 0;
  return (
    <div className="flex flex-col gap-12 lg:gap-20">
      {sec.head.length ? <SecHead nodes={sec.head} ctx={ctx} /> : null}
      <div className={`flex flex-col gap-16 lg:gap-24 ${sec.head.some((h) => h._type === "heading") ? "v2-sub" : ""}`}>
        {rows.map((r, i) => (
          <SplitRow key={r._key} node={r} ctx={ctx} flip={rows.length > 1 ? (i % 2 === 0 ? lead : !lead) : undefined} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ FAQs, testimonials, logos */

type AccItem = { _key: string; title: string; open?: boolean; content: EbNode[] };

function Accordion({ nodes, ctx }: { nodes: EbNode[]; ctx: RenderCtx }) {
  const items = nodes.flatMap((n) => (n.items as AccItem[]) ?? []);
  return (
    <div>
      {items.map((it) => (
        <details key={it._key} className="v2-acc" open={it.open && nodes.length === 1}>
          <summary>
            <span className="flex-1" dangerouslySetInnerHTML={html(it.title)} />
            <span className="v2-plus" aria-hidden="true">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
          </summary>
          <div className="v2-acc-body flex flex-col gap-4">
            <Stack nodes={it.content ?? []} ctx={ctx} />
          </div>
        </details>
      ))}
    </div>
  );
}

function Faq({ sec, ctx, label }: { sec: Sec; ctx: RenderCtx; label?: string }) {
  const accs = sec.body.flatMap((n) => widgets(n));
  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-10">
      {sec.head.length ? (
        <div className="col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <SecHead nodes={sec.head} ctx={ctx} label={label} stack />
          </div>
        </div>
      ) : null}
      <div className={`col-span-12 ${sec.head.length ? "lg:col-span-7" : "lg:col-span-8 lg:col-start-3"}`} data-reveal>
        <Accordion nodes={accs} ctx={ctx} />
      </div>
    </div>
  );
}

function LogoWall({ images }: { images: { key: string; image: ImgT; link?: Link }[] }) {
  // the same picture twice (a carousel repeating its slide) is shown once
  const seen = new Set<string>();
  const id = (im: ImgT) => ((im.alt ?? "").length > 24 ? `${im.alt}|${im.width}x${im.height}` : im.src);
  const list = images.filter((x) => x.image?.src && !seen.has(id(x.image)) && seen.add(id(x.image)));
  // logo sheets (several logos in one wide image): shown whole
  if (list.length <= 3 && list.every((x) => (x.image.width ?? 0) > 2.5 * (x.image.height ?? 1)))
    return (
      <div className="flex flex-col gap-5" data-reveal>
        {list.map((x) => (
          <div key={x.key} className="v2-figure v2-figure-wide">
            <Img img={{ ...x.image, dw: 1200, dh: Math.round((1200 * (x.image.height ?? 180)) / (x.image.width ?? 1536)), sizes: "(max-width: 1280px) 100vw, 1180px" }} />
          </div>
        ))}
      </div>
    );
  const sp = spans(list.length, 6);
  return (
    <div className="@container" data-reveal>
      <div className="v2-bal v2-bal-logos v2-cells">
        {list.map((x, i) => {
          const pic = <Img img={{ ...x.image, sizes: "160px" }} />;
          return (
            <div key={x.key} className="v2-logo" style={span(sp[i])}>
              {x.link?.href ? <a {...aProps(x.link)}>{pic}</a> : pic}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ layout of everything else */

type ListItem = { _key: string; text: string; link?: Link; icon?: IconValue; dynamic?: "title" };

function Block({ node, ctx }: { node: EbNode; ctx: RenderCtx }): ReactNode {
  if (phoneOnly(node)) return null;
  if (!isBox(node)) return <Widget node={node} ctx={ctx} />;
  const cards = cardsOf(node);
  if (cards) return <CardGrid cards={cards} ctx={ctx} />;
  const w = widgets(node);
  if (badgeRow(node))
    return (
      <div className="v2-certs">
        {w.map((x) => (
          <Img key={x._key} img={imgOf(x)} />
        ))}
      </div>
    );
  // only pictures: a wall of logos
  if (w.length >= 4 && w.every((x) => x._type === "image")) return <LogoWall images={w.map((x) => ({ key: x._key, image: imgOf(x)!, link: x.link as Link | undefined }))} />;
  // lists side by side: one list in columns
  if (w.length >= 2 && w.every((x) => x._type === "iconList" && !/layout-inline/.test(x.cls ?? "")))
    return (
      <div className="@container">
        <ListW items={w.flatMap((x) => (x.items as ListItem[]) ?? [])} ctx={ctx} cols={w.length >= 3 ? 3 : 2} />
      </div>
    );
  // FAQs split over columns: one list
  if (w.length >= 2 && w.every((x) => x._type === "nestedAccordion")) return <Accordion nodes={w} ctx={ctx} />;
  const ks = kids(node);
  // a widget (FAQ, text, list) next to a large picture: side by side
  if (ks.length === 2 && !ks.some(isBox)) {
    const pi = ks.findIndex(bigImg);
    const other = ks[1 - pi];
    if (pi >= 0 && is(other, "nestedAccordion", "textEditor", "iconList"))
      return (
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-2 xl:gap-x-24">
          <div className={`min-w-0 ${pi === 0 ? "lg:order-2" : ""}`} data-reveal>
            <Widget node={other} ctx={ctx} />
          </div>
          <div className="min-w-0" data-reveal>
            <Media node={ks[pi]} />
          </div>
        </div>
      );
  }
  // rows of cards with one intro column among them
  if (ks.length && ks.every(isBox)) {
    const flat = ks.flatMap((k) => (!cardsOf(k) && kids(k).length >= 2 && kids(k).every(isBox) ? kids(k) : [k]));
    const grids = flat.map(cardsOf);
    const others = flat.filter((_, i) => !grids[i]);
    const all = grids.filter(Boolean).flat() as EbNode[];
    if (all.length >= 2 && others.length === 1 && widgets(others[0]).every((x) => TEXTY.has(x._type) || x._type === "button"))
      return (
        <div className="flex flex-col gap-8 md:gap-9">
          <SecHead nodes={widgets(others[0])} ctx={ctx} label="Services" />
          <CardGrid cards={all} ctx={ctx} />
        </div>
      );
  }
  if (ks.length >= 2 && ks.every(isBox)) return <Columns nodes={ks} ctx={ctx} />;
  // a form with its heading: a panel
  if (w.length <= 3 && w.some((x) => is(x, "html", "fluentForm")) && w.every((x) => is(x, "html", "fluentForm", "heading", "textEditor")))
    return (
      <div className="v2-sub w-full">
        <div className="v2-panel @container flex flex-col gap-5 !p-6">
          <Stack nodes={ks} ctx={ctx} />
        </div>
      </div>
    );
  return (
    <div className="v2-flow flex min-w-0 flex-col gap-5">
      <Stack nodes={ks} ctx={ctx} />
    </div>
  );
}

/** Children in order; runs of cards become one grid, runs of buttons one row, and a picture
 *  column next to a text column one picture + text row. */
function Stack({ nodes, ctx, roomy }: { nodes: EbNode[]; ctx: RenderCtx; roomy?: boolean }) {
  type Item = { kind: "node"; node: EbNode } | { kind: "cards"; cards: EbNode[]; src: EbNode[]; key: string } | { kind: "buttons"; nodes: EbNode[] } | { kind: "split"; node: EbNode };
  const items: Item[] = [];
  const list = nodes.filter((n) => !phoneOnly(n));
  for (let i = 0; i < list.length; i++) {
    const n = list[i];
    const last = items[items.length - 1];
    const c = isBox(n) ? cardsDeep(n) : CARDS.has(n._type) ? [n] : null;
    if (c) {
      if (last?.kind === "cards") {
        last.cards.push(...c);
        last.src.push(n);
      }
      else items.push({ kind: "cards", cards: [...c], src: [n], key: n._key });
      continue;
    }
    const u = unwrap(n);
    if (u._type === "button") {
      if (last?.kind === "buttons") last.nodes.push(u);
      else items.push({ kind: "buttons", nodes: [u] });
      continue;
    }
    if (isBox(n) && widgets(n).every((x) => x._type === "button")) {
      items.push({ kind: "buttons", nodes: widgets(n) });
      continue;
    }
    if (splitPair(n, list[i + 1]) && !splitPair(list[i + 1], list[i + 2])) {
      items.push({ kind: "split", node: box([n, list[i + 1]], `${n._key}-s`) });
      i++;
      continue;
    }
    items.push({ kind: "node", node: n });
  }
  const out = items.map((it, i) => {
    if (it.kind === "cards")
      return it.cards.length < 2 && it.cards.every((c) => c._type === "_box") ? (
        it.src.map((n) => <Block key={n._key} node={n} ctx={ctx} />)
      ) : (
        <CardGrid key={it.key} cards={it.cards} ctx={ctx} />
      );
    if (it.kind === "buttons") return <Buttons key={it.nodes[0]._key} nodes={it.nodes} />;
    if (it.kind === "split") return <SplitRow key={it.node._key} node={it.node} ctx={ctx} />;
    const next = items[i + 1];
    const u = unwrap(it.node);
    const nu = next?.kind === "node" ? unwrap(next.node) : undefined;
    const eyebrow = u._type === "heading" && nu?._type === "heading" && levelOf(nu) < levelOf(u) && plain(u.text).length < 60;
    return eyebrow ? <Title key={u._key} node={u} ctx={ctx} cls="v2-eyebrow" /> : <Block key={it.node._key} node={it.node} ctx={ctx} />;
  });
  if (roomy) return <div className="flex min-w-0 flex-col gap-12 lg:gap-14 [&>*]:min-w-0">{out}</div>;
  return <>{out}</>;
}

/** The cover picture a listing page shows for a datasheet or whitepaper (the picture beside the
 *  button that links to it). */
function coverFor(pagePath?: string, title?: string): ImgT | undefined {
  if (!pagePath) return undefined;
  const name = (title ?? "").trim().toLowerCase();
  const find = (n: EbNode): ImgT | undefined => {
    if (!isBox(n)) return undefined;
    for (const c of n.children ?? []) {
      const hit = find(c);
      if (hit) return hit;
    }
    const w = widgets(n);
    const imgs = w.filter((x) => x._type === "image");
    const linked = w.some((x) => x._type === "button" && ((x.link as Link | undefined)?.href ?? "").split("?")[0] === pagePath) || (!!name && w.some((x) => x._type === "heading" && plain(x.text).toLowerCase() === name));
    return linked && imgs.length === 1 ? imgOf(imgs[0]) : undefined;
  };
  for (const pg of pagesJson as unknown as { doc?: EbDoc }[])
    for (const c of pg.doc?.children ?? []) {
      const hit = find(c);
      if (hit) return hit;
    }
  return undefined;
}

/** The PDF of the datasheet or whitepaper this page is for, when its file is in the site. */
function openPdf(ctx: RenderCtx): string | undefined {
  const pdf = ctx.postKind && ctx.postKind !== "post" && ctx.post && "pdf" in ctx.post ? ctx.post.pdf : undefined;
  if (!pdf || !/\.pdf(?:$|\?)/i.test(pdf)) return undefined;
  const p = pdf.replace(/^https?:\/\/(?:www\.)?ttrtechnology\.com/i, "");
  return p.startsWith("/") && existsSync(path.join(process.cwd(), "public", decodeURI(p.split("?")[0]))) ? p : undefined;
}

function Columns({ nodes, ctx }: { nodes: EbNode[]; ctx: RenderCtx }) {
  const n = nodes.length;
  const ws = nodes.map((c) => widgets(c));
  const has = (i: number, ...t: string[]) => ws[i].some((x) => t.includes(x._type));
  if (n === 2) {
    // an article and its sidebar
    if (has(0, "postContent") && !has(1, "fluentForm"))
      return (
        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <article className="flex min-w-0 flex-col gap-8">
            <Stack nodes={kids(nodes[0])} ctx={ctx} />
          </article>
          <aside className="v2-side v2-flow flex min-w-0 flex-col gap-6">
            <Stack nodes={kids(nodes[1])} ctx={ctx} />
          </aside>
        </div>
      );
    if (splitPair(nodes[0], nodes[1])) return <SplitRow node={box(nodes, `${nodes[0]._key}-s`)} ctx={ctx} />;
    // text beside a form: the form in a panel
    const fi = ws.findIndex((x) => x.some((y) => is(y, "html", "fluentForm")));
    // a datasheet or whitepaper opens straight away, with no form to fill in (client, Dec 9 2026)
    const doc = fi >= 0 && ws[fi].some((y) => y._type === "fluentForm") ? openPdf(ctx) : undefined;
    const docName = ctx.postKind === "datasheet" ? "datasheet" : "whitepaper";
    if (fi >= 0)
      return (
        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className={`v2-flow flex min-w-0 flex-col gap-5 lg:col-span-6 ${fi === 0 ? "lg:order-2" : ""}`} data-reveal>
            <Stack nodes={kids(nodes[1 - fi])} ctx={ctx} />
            {ctx.postKind && ctx.postKind !== "post" && coverFor(ctx.path, ctx.post?.title) ? (
              <div className="v2-media mt-4 max-w-xl [&_img]:h-auto">
                <Img img={{ ...coverFor(ctx.path, ctx.post?.title)!, dw: 780, sizes: "(max-width: 1024px) 100vw, 560px" }} />
              </div>
            ) : null}
          </div>
          <div className={`v2-sub min-w-0 lg:col-span-6 ${doc ? "lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]" : ""}`} data-reveal>
            {doc ? (
              <div className="v2-panel v2-doc-panel flex flex-col items-start gap-5 shadow-[0_30px_70px_-40px_rgba(10,26,48,0.45)]">
                <span className="v2-tile-mark" aria-hidden="true">
                  <LineIcon name="file" />
                </span>
                <h2 className="v2-h3">Read the {docName}</h2>
                <p className="text-fg-muted">The full {docName} opens in a new tab as a PDF.</p>
                <a href={doc} data-doc-open target="_blank" rel="noopener" className="v2-btn v2-btn-primary mt-1">
                  Open the {docName}
                  <Arrow />
                </a>
              </div>
            ) : (
              <div className="v2-panel v2-form-panel @container flex flex-col gap-6 shadow-[0_30px_70px_-40px_rgba(10,26,48,0.45)]">
                <Stack nodes={kids(nodes[fi])} ctx={ctx} />
              </div>
            )}
          </div>
        </div>
      );
  }
  // two columns of text where one is much longer than the other: the short one stays in view
  // while the long one scrolls past (so there is never a tall empty area beside the long one)
  if (n === 2 && ws.every((x) => x.length > 0 && x.every((y) => is(y, "heading", "textEditor", "iconList", "button", "divider")))) {
    const lens = nodes.map((c) => textLen([c]));
    const short = lens[0] <= lens[1] ? 0 : 1;
    if (lens[1 - short] > 1.6 * Math.max(lens[short], 1))
      return (
        <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-2 xl:gap-x-20">
          {nodes.map((c, k) => (
            <div key={c._key} className={`v2-sub v2-flow flex min-w-0 flex-col gap-5 ${k === short ? "lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]" : ""}`} data-reveal>
              <Stack nodes={kids(c)} ctx={ctx} />
            </div>
          ))}
        </div>
      );
  }
  // the cleaner version: up to three titled lists stand side by side as panels (below); more, and
  // titled texts, become a tab panel
  const titled = ws.every((x) => x.filter((y) => y._type === "heading" && !isPlaceholder(y.text)).length === 1 && x.length > 1 && x.every((y) => is(y, "heading", "iconList", "textEditor", "divider", "button")));
  const panels = n <= 3 && ws.every((x) => x.some((y) => y._type === "iconList") && x.every((y) => is(y, "heading", "iconList", "textEditor", "divider")));
  if (CLEAN && !ctx.postKind && titled && !panels) {
    const items: Item[] = nodes.map((c, i) => {
      const head = ws[i].find((y) => y._type === "heading" && !isPlaceholder(y.text))!;
      const more = ws[i].filter((y) => y !== head && y._type !== "divider");
      return { key: c._key, title: s(head.text), chars: textLen(more) + more.filter((y) => y._type === "iconList").length * 300, body: <Stack nodes={more} ctx={{ ...ctx, narrow: true }} /> };
    });
    return <Items items={items} look={ctx.look ?? pickLook(items)} narrow={ctx.narrow} />;
  }
  // titled lists side by side: panels
  if (panels)
    return (
      <div className={`grid gap-6 ${n === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {nodes.map((c) => (
          <div key={c._key} className="v2-sub min-w-0" data-reveal>
            <div className="v2-panel flex flex-col gap-6">
              <Stack nodes={kids(c)} ctx={CLEAN ? { ...ctx, narrow: true } : ctx} />
            </div>
          </div>
        ))}
      </div>
    );
  // a listing beside a search box and a short list of more posts: main column + sidebar
  const si = n === 2 ? ws.findIndex((x) => x.some((y) => y._type === "search")) : -1;
  if (si >= 0 && has(1 - si, "posts")) {
    const side = (node: EbNode): EbNode => (node._type === "posts" ? { ...node, _compact: true } : node.children ? { ...node, children: node.children.map(side) } : node);
    return (
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className={`v2-flow flex min-w-0 flex-col gap-6 ${si === 0 ? "lg:order-2" : ""}`}>
          <Stack nodes={kids(nodes[1 - si])} ctx={ctx} />
        </div>
        <aside className="v2-side v2-flow flex min-w-0 flex-col gap-5">
          <Stack nodes={kids(side(nodes[si]))} ctx={ctx} />
        </aside>
      </div>
    );
  }
  const cols = n === 2 ? "lg:grid-cols-2" : n === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid gap-x-12 gap-y-10 ${cols} ${n === 2 ? "xl:gap-x-20" : ""}`}>
      {nodes.map((c) => (
        <div key={c._key} className={`v2-sub v2-flow flex min-w-0 flex-col gap-5 ${n >= 3 ? "v2-sub-s v2-rule-top" : ""}`} data-reveal>
          <Stack nodes={kids(c)} ctx={ctx} />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ widgets */

function HeadingW({ node, ctx }: { node: EbNode; ctx: RenderCtx }) {
  if (isPlaceholder(node.text)) return null;
  const lvl = levelOf(node);
  const cls = lvl <= 2 ? (plain(node.text).length > 46 ? "v2-h2 !text-[length:var(--text-display-m)] !leading-[1.08] !tracking-[-0.03em]" : "v2-h2") : lvl === 3 ? "v2-h3" : lvl <= 6 ? "v2-h4" : "lead";
  return <Title node={node} ctx={ctx} cls={cls} />;
}

function ButtonW({ node, ghost }: { node: EbNode; ghost?: boolean }) {
  const link = node.link as Link | undefined;
  const text = s(node.text);
  if (!text) return null;
  const tel = /^tel:/.test(link?.href ?? "");
  return (
    <a {...aProps(link)} className={`v2-btn ${ghost ? "v2-btn-ghost" : "v2-btn-primary"}`} id={s(node.id)}>
      {tel ? <Phone /> : null}
      {text}
      {tel ? null : <Arrow />}
    </a>
  );
}

function ListW({ items, ctx, cols, inline }: { items: ListItem[]; ctx: RenderCtx; cols?: number; inline?: boolean }) {
  const label = (it: ListItem) => (it.dynamic === "title" ? <span>{ctx.post?.title}</span> : <span dangerouslySetInnerHTML={html(it.text)} />);
  // icons without words (an article's "Share" row): share links for this page
  if (inline && items.length && items.every((it) => !plain(it.text) && it.icon)) {
    const url = encodeURIComponent(absoluteUrl(ctx.path ?? "/"));
    const title = encodeURIComponent(ctx.post?.title ?? "");
    const share = (icon: string) =>
      /facebook/.test(icon)
        ? { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${url}` }
        : /twitter|x-twitter/.test(icon)
          ? { name: "X", href: `https://twitter.com/intent/tweet?url=${url}&text=${title}` }
          : /linkedin/.test(icon)
            ? { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` }
            : undefined;
    return (
      <ul className="flex flex-wrap gap-2">
        {items.map((it) => {
          const sh = it.link?.href ? { name: "Share", href: it.link.href } : share(String(it.icon));
          const cls = "grid h-10 w-10 place-items-center rounded-full border border-travertine-deep text-charcoal transition hover:border-basalt hover:bg-basalt hover:text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current";
          return (
            <li key={it._key}>
              {sh ? (
                <a href={sh.href} target="_blank" rel="noopener nofollow" aria-label={`Share on ${sh.name}`} className={cls}>
                  <Icon value={it.icon} icons={ctx.icons} />
                </a>
              ) : (
                <span className={cls}>
                  <Icon value={it.icon} icons={ctx.icons} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }
  if (inline)
    return (
      <ul className="v2-crumbs">
        {items.map((it) => (
          <li key={it._key}>{it.link?.href ? <a {...aProps(it.link)}>{label(it)}</a> : label(it)}</li>
        ))}
      </ul>
    );
  // a list of links only (locations, industries): pills
  if (items.length >= 3 && items.every((it) => it.link?.href))
    return (
      <div className="v2-pills v2-pills-lg w-full" data-reveal>
        {items.map((it) => (
          <a key={it._key} {...aProps(it.link)} className="v2-pill">
            {label(it)}
            <Arrow />
          </a>
        ))}
      </div>
    );
  if (items.length === 1 && plain(items[0].text).length > 160)
    return (
      <div className={`v2-prose ${plain(items[0].text).length > 420 ? "v2-cols" : "max-w-[46rem]"}`}>
        <p>{items[0].link?.href ? <a {...aProps(items[0].link)}>{label(items[0])}</a> : label(items[0])}</p>
      </div>
    );
  const short = !items.some((it) => plain(it.text).length > 110);
  const tight = items.length >= 6 && !items.some((it) => plain(it.text).length > 44);
  const auto = ctx.narrow ? 1 : (cols ?? (items.length >= 6 && short ? 2 : 1));
  const row = (it: ListItem) => (
        <li key={it._key}>
          <svg viewBox="0 0 20 20" className="v2-check" aria-hidden="true">
            <path d="m5 10.5 3.2 3.2L15 6.5" />
          </svg>
          {it.link?.href ? (
            <a {...aProps(it.link)} className="link-underline">
              {label(it)}
            </a>
          ) : (
            label(it)
          )}
        </li>
  );
  // the cleaner version can draw a section's checklist as tiles (two across when the lines are short)
  const tiles = CLEAN && ctx.list === "tiles";
  const listCls = tiles
    ? `v2-ticks w-full ${short ? "sm:grid-cols-2" : ""}`
    : `v2-list w-full ${auto >= 3 ? "v2-list-2 v2-list-3" : auto === 2 ? "v2-list-2" : ""} ${tight ? "v2-list-tight" : ""}`;
  // the cleaner version: a long checklist shows its first lines, "Show all" opens the rest
  const keep = auto >= 2 || tiles ? 6 : 5;
  if (CLEAN && !ctx.postKind && items.length > keep + 2)
    return (
      <div className="w-full">
        <ul className={listCls}>{items.slice(0, keep).map(row)}</ul>
        <details className="v2-showall">
          <summary className="v2-more">
            <span className="v2-clamp-more">Show all {items.length}</span>
            <span className="v2-clamp-less">Show less</span>
          </summary>
          <ul className={`${listCls} mt-3`}>{items.slice(keep).map(row)}</ul>
        </details>
      </div>
    );
  return <ul className={listCls}>{items.map(row)}</ul>;
}

type Slide = { _key: string; image: ImgT; link?: Link };

function ImageW({ node }: { node: EbNode }) {
  const img = imgOf(node);
  if (!img) return null;
  if (ICON_IMAGES.has(img.src) || ICON_FLAT.has(img.src) || DECOR.has(img.src)) return <TitleIcon title="" fallback="shieldCheck" />;
  if (smallImg(node)) {
    const link = node.link as Link | undefined;
    const pic = <Img img={img} className="h-auto max-h-24 w-auto" />;
    return <span className="inline-flex">{link?.href ? <a {...aProps(link)}>{pic}</a> : pic}</span>;
  }
  return (
    <div className="w-full" data-reveal>
      <Media node={node} />
    </div>
  );
}

function Widget({ node, ctx, hero }: { node: EbNode; ctx: RenderCtx; hero?: boolean }): ReactNode {
  switch (node._type) {
    case "heading":
      return <HeadingW node={node} ctx={ctx} />;
    case "textEditor": {
      // long text runs in two columns where there is room, so it never leaves half the width empty;
      // very long text shows its opening and keeps the rest behind "Read more"
      // the cleaner version: the summary, the rest behind "Read more" (articles keep their text)
      if (CLEAN && !ctx.postKind && textLen([node]) > 420)
        return (
          <div className="w-full max-w-[46rem]">
            <Brief id={node._key} value={node.body as RichT} max={300} />
          </div>
        );
      const [open, more] = textLen([node]) > 700 ? splitRich(node.body as RichT, 450) : [node.body as RichT, [] as RichT];
      return textLen([node]) > 420 ? (
        <div className="@container w-full">
          <div className="v2-prose v2-cols">
            <Rich value={open} />
          </div>
          {more.length ? (
            <details className="v2-readmore">
              <summary className="v2-more">
                <span className="v2-clamp-more">Read more</span>
                <span className="v2-clamp-less">Show less</span>
              </summary>
              <div className="v2-prose v2-cols mt-6">
                <Rich value={more} />
              </div>
            </details>
          ) : null}
        </div>
      ) : (
        <div className="v2-prose max-w-[46rem]">
          <Rich value={node.body as RichT} />
        </div>
      );
    }
    case "image":
      return <ImageW node={node} />;
    case "button":
      return <ButtonW node={node} />;
    case "icon":
      return (
        <span className="v2-ico [&_svg]:fill-current">
          <V2Icon value={node.icon as IconValue} icons={ctx.icons} />
        </span>
      );
    case "iconList":
      return (
        <div className="@container w-full">
          <ListW items={(node.items as ListItem[]) ?? []} ctx={ctx} inline={/layout-inline/.test(node.cls ?? "")} />
        </div>
      );
    case "divider":
      // decorative lines are left out; a divider with words keeps them
      return node.inner && /[a-z]/i.test(String(node.inner).replace(/<[^>]+>/g, "")) ? <span className="text-sm text-muted" dangerouslySetInnerHTML={{ __html: s(node.inner)! }} /> : null;
    case "imageBox":
    case "iconBox":
    case "ekitIconBox":
    case "eaelFlipBox":
    case "flipBox":
    case "creativeButton":
      return <CardGrid cards={[node]} ctx={ctx} />;
    case "counter":
      return (
        <div className="dark-section rounded-xl p-8">
          <Stats cards={[node]} />
        </div>
      );
    case "nestedAccordion":
      return (
        <div className="w-full">
          <Accordion nodes={[node]} ctx={ctx} />
        </div>
      );
    case "imageCarousel":
      return <LogoWall images={((node.slides as Slide[]) ?? []).map((sl) => ({ key: sl._key, image: sl.image, link: sl.link }))} />;
    case "mediaCarousel":
      return null; // phone-only duplicate of the testimonials on the live site
    case "ekitTestimonial":
      return null; // testimonials are left out of the redesign
    case "template": {
      const t = ctx.templates[s(node.templateId) ?? ""];
      return t ? <Stack nodes={t.children} ctx={ctx} roomy /> : null;
    }
    case "posts":
      return <PostsV2 node={node} ctx={ctx} />;
    case "search":
      return (
        <div className="elementor-widget-wpr-search v2-search w-full">
          <SearchWidget
            placeholder={s(node.placeholder) ?? "Search..."}
            icon={<V2Icon value={node.icon as IconValue} icons={ctx.icons} />}
            posts={ctx.posts.map((p) => ({ title: p.title, path: p.path }))}
          />
        </div>
      );
    case "html":
      return <div className="v2-form w-full min-w-0 text-navy" dangerouslySetInnerHTML={{ __html: cleanHtml(s(node.code) ?? "") }} />;
    case "fluentForm":
      return (
        <div className="v2-form w-full text-navy">
          <FluentForm formHtml={s(node.formHtml) ?? ""} pdf={ctx.post && "pdf" in ctx.post ? ctx.post.pdf : undefined} />
        </div>
      );
    case "postTitle":
      return (
        <div className={`v2-ptitle ${hero ? "max-w-4xl" : ""}`}>
          <PostTitle node={node} ctx={ctx} />
        </div>
      );
    case "postImage":
      return (
        <div className="v2-media [&_img]:h-auto">
          <PostImage ctx={ctx} />
        </div>
      );
    case "postInfo":
      return (
        <div className="v2-meta text-sm text-muted">
          <PostInfo node={node} ctx={ctx} />
        </div>
      );
    case "postContent":
      return (
        <div className="v2-prose v2-article">
          <PostContent ctx={ctx} />
        </div>
      );
    case "postNav":
      return (
        <div className="v2-postnav w-full">
          <PostNav ctx={ctx} />
        </div>
      );
    case "rating":
      return (
        <span className="v2-stars" role="img" aria-label="5 out of 5 stars">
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
