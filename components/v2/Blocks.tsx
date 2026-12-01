import { existsSync } from "node:fs";
import path from "node:path";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { EbDoc, EbNode, Img as ImgT, Link, RenderCtx, Rich as RichT } from "@/lib/types";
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
import { ICON_FLAT, ICON_IMAGES, PHOTO_SWAP, PHOTOS, photoFor } from "@/lib/v2-visuals";
import { PostsV2 } from "./Posts";
import { Arrow, Phone, phoneParts } from "./ui";
import { LineIcon, TitleIcon } from "./icons";

/*
 * The redesign lays every page out from its structure. Each section of the page's element tree
 * (the same content the CMS edits) is recognised (first screen, figures, card grid, picture +
 * text, lists, logos, testimonials, FAQs, call to action, text) and drawn with the layout made
 * for that kind of section. All text, images, links and forms are kept; phone-only copies of
 * sections are skipped (the redesign is responsive).
 */

const WRAP = "mx-auto w-full max-w-[84rem] px-5 lg:px-8";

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
/** A local image file that is missing (it was already missing on the live site) is no content. */
const missing = (n: EbNode) => {
  const src = (n.image as ImgT | undefined)?.src;
  return n._type === "image" && (!src || (src.startsWith("/images/") && !existsSync(path.join(process.cwd(), "public", src))));
};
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
const smallImg = (x: EbNode) => x._type === "image" && imgWidth(x) > 0 && imgWidth(x) <= 240 && !PHOTO_SWAP[imgOf(x)?.src ?? ""];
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
const isPhotoSrc = (src?: string) => !!src && !ICON_FLAT.has(src) && !ICON_IMAGES.has(src) && (!!PHOTO_SWAP[src] || /\.jpe?g$/i.test(src));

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
  const m = /^([\s\S]*\s)([A-Za-z][A-Za-z'’-]{3,})([.!?]*)\s*$/.exec(htmlText);
  if (!m || /[<>&]/.test(m[2]) || m[1].lastIndexOf("<") > m[1].lastIndexOf(">")) return htmlText;
  const w = m[2];
  if (w === w.toUpperCase() || ACRONYMS.has(w.toUpperCase()) || PLAIN_END.has(w.toLowerCase())) return htmlText;
  return `${m[1]}<em class="v2-it">${w}</em>${m[3]}`;
}
const pad = (n: number) => String(n).padStart(2, "0");
const photoImg = (src: string, w = 900): ImgT => ({ src, alt: "", width: 1600, height: 1067, dw: w, dh: Math.round((w * 1067) / 1600) });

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
  if (!d.image?.src) d.image = undefined;
  d.chars = d.rich ? richText(d.rich).length : plain(d.desc).length;
  return d;
}

/** Decorative shapes the live site used as card pictures (drawn as the card's own icon). */
const DECOR = new Set(["/images/2024/04/down-arrow.svg", "/images/2024/04/3-nested-circle.svg", "/images/2024/04/eclipse-circle.svg"]);
type ImgKind = "none" | "icon" | "photo" | "thumb" | "cover";
function imgKind(img?: ImgT): ImgKind {
  if (!img?.src) return "none";
  if (PHOTO_SWAP[img.src]) return "photo";
  if (DECOR.has(img.src) || ICON_IMAGES.has(img.src) || ICON_FLAT.has(img.src)) return "icon";
  const w = img.dw ?? img.width ?? 0;
  if (w > 0 && w <= 240) return "thumb";
  return /\.jpe?g$/i.test(img.src) ? "photo" : "cover";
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
  return d.link?.href ? (
    <span className="v2-more mt-auto pt-2">
      {d.cta || "Learn more"}
      <Arrow />
    </span>
  ) : null;
}
function CardIcon({ d }: { d: CardD }) {
  if (imgKind(d.image) === "thumb")
    return (
      <span className="flex h-11 items-center [&_img]:h-11 [&_img]:w-auto">
        <Img img={d.image} />
      </span>
    );
  return <TitleIcon title={plain(d.title)} />;
}

function CardGrid({ cards, ctx }: { cards: EbNode[]; ctx: RenderCtx }) {
  if (cards.every((c) => c._type === "creativeButton")) return <Chips cards={cards} ctx={ctx} />;
  if (cards.every((c) => c._type === "counter"))
    return (
      <div className="v2-dark v2-navy rounded-[1.25rem] p-8 lg:p-12">
        <Stats cards={cards} />
      </div>
    );
  const data = cards.filter((c) => c._type !== "counter" && c._type !== "creativeButton").map(cardData);
  const n = data.length;
  const kinds = data.map((d) => imgKind(d.image));
  const avg = data.reduce((a, d) => a + d.chars, 0) / Math.max(n, 1);
  const linked = data.every((d) => d.link?.href);
  const noPhoto = kinds.every((k) => k !== "photo" && k !== "cover");

  // their own photos: a tall picture, then title, text and link
  if (kinds.every((k) => k === "photo")) {
    const sp = spans(n, 4);
    return (
      <div className="@container">
        <div className="v2-bal v2-bal-gap gap-x-5 gap-y-12">
          {data.map((d, i) => (
            <article key={d.key} className="v2-pcard group" style={span(sp[i])} data-reveal>
              <div className="v2-media v2-photo">
                <Img img={{ ...d.image!, dw: 640, dh: 427, sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px" }} />
              </div>
              <div className="v2-pcard-body">
                <CardTitle d={d} cls="v2-h3 !text-[1.3125rem]" />
                <CardBody d={d} />
                <CardMore d={d} />
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }
  // covers (datasheets, whitepapers): framed cards
  if (kinds.every((k) => k === "cover")) {
    return (
      <div className="@container">
        <div className="grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3">
          {data.map((d) => (
            <article key={d.key} className="v2-card group" data-reveal>
              <div className="aspect-[16/10] overflow-hidden border-b border-line bg-mist [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:object-top [&_img]:transition [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]">
                <Img img={{ ...d.image!, dw: 640, sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" }} />
              </div>
              <div className="v2-card-body">
                <CardTitle d={d} />
                <CardBody d={d} clamp />
                <CardMore d={d} />
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }
  // a few linked services: photo tiles, the first one large
  if (linked && noPhoto && n >= 2 && n <= 6) return <Bento data={data} />;
  // three or four longer points: photo panels that open one at a time
  if (noPhoto && (n === 3 || n === 4) && avg > 110 && avg <= 470 && !data.some((d) => d.link?.href)) return <Panels data={data} />;
  // long descriptions: numbered steps, with a picture that follows the step being read
  if (avg > 260) return <Showcase data={data} />;
  // features: cards
  const sp = spans(n, avg > 150 ? 3 : 4);
  return (
    <div className="@container">
      <div className="v2-bal v2-bal-gap gap-4">
        {data.map((d, i) => (
          <article key={d.key} className="v2-cell" style={span(sp[i])} data-reveal>
            <CardIcon d={d} />
            <div className="mt-3">
              <CardTitle d={d} />
            </div>
            <CardBody d={d} />
            <CardMore d={d} />
          </article>
        ))}
      </div>
    </div>
  );
}

/** Linked services as photo tiles (each gets a topic photo); with three or more, the first is large. */
function Bento({ data }: { data: CardD[] }) {
  const n = data.length;
  const lead = n >= 3;
  const rest = lead ? n - 3 : n;
  const used = new Set<string>();
  return (
    <div className={`v2-bento ${lead ? "v2-bento-lead" : ""}`}>
      {data.map((d, i) => (
        <article
          key={d.key}
          className="v2-ptile v2-dark v2-ontile group"
          style={lead && i < 3 ? undefined : ({ "--c": 12 / Math.min(Math.max(rest, 1), 3) } as CSSProperties)}
          data-reveal
        >
          <div className="v2-ptile-bg" aria-hidden="true">
            <Img img={{ ...photoImg(photoFor(plain(d.title), i, used), i === 0 && lead ? 1200 : 800), sizes: "(max-width: 768px) 100vw, 60vw" }} />
          </div>
          <span className="v2-ptile-go" aria-hidden="true">
            <Arrow />
          </span>
          <div className="v2-ptile-cap">
            <span className="v2-num">{pad(i + 1)}</span>
            <CardTitle d={d} cls="v2-h3" />
            {d.desc ? <p className="line-clamp-3" dangerouslySetInnerHTML={html(d.desc)} /> : <CardBody d={d} clamp />}
          </div>
        </article>
      ))}
    </div>
  );
}

/** Three or four points as photo panels: one is open (picture, title and text), the others show
 *  their number and title and open when chosen (the runtime moves .is-on). */
function Panels({ data }: { data: CardD[] }) {
  const used = new Set<string>();
  return (
    <div className="v2-panels" data-v2-panels data-reveal>
      {data.map((d, i) => (
        <article key={d.key} className={`v2-pan v2-dark ${i === 0 ? "is-on" : ""}`} data-v2-pan>
          <div className="v2-pan-bg" aria-hidden="true">
            <Img img={{ ...photoImg(photoFor(plain(d.title), i, used), 1200), sizes: "(max-width: 900px) 100vw, 70vw" }} />
          </div>
          <button type="button" className="v2-pan-tab" data-title={plain(calm(d.title))} aria-label={plain(calm(d.title))} aria-expanded={i === 0}>
            <span className="v2-num">{pad(i + 1)}</span>
          </button>
          <div className="v2-pan-body">
            <p className="v2-pan-step">
              <b>{pad(i + 1)}</b>
              {pad(i + 1)} of {pad(data.length)}
            </p>
            <CardTitle d={d} cls="v2-h3" />
            <CardBody d={d} />
            <CardMore d={d} />
          </div>
        </article>
      ))}
    </div>
  );
}

/** Long points as numbered steps; on wide screens a picture stays beside them and changes with
 *  the step being read (the runtime moves .is-on). */
function Showcase({ data }: { data: CardD[] }) {
  const used = new Set<string>();
  return (
    <div className="v2-show" data-v2-show>
      <div className="v2-show-media" aria-hidden="true">
        <div className="v2-show-frame">
          {data.map((d, i) => (
            <div key={d.key} className={`v2-show-img ${i === 0 ? "is-on" : ""}`}>
              <Img img={{ ...photoImg(photoFor(plain(d.title), i, used), 800), sizes: "480px" }} />
            </div>
          ))}
          <span className="v2-show-count" data-v2-count>
            01 / {pad(data.length)}
          </span>
        </div>
      </div>
      <ol className="v2-show-list" data-reveal>
        {data.map((d, i) => (
          <li key={d.key} className={`v2-step ${i === 0 ? "is-on" : ""}`} data-v2-step>
            <span className="v2-num">{pad(i + 1)}</span>
            <div>
              <CardTitle d={d} cls="v2-h3" />
              <CardBody d={d} />
              <CardMore d={d} />
            </div>
          </li>
        ))}
      </ol>
    </div>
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
              <LineIcon name="pin" className="h-[1.125rem] w-[1.125rem] flex-none text-electric" />
            ) : c.iconLeft ? (
              <span className="flex-none text-electric [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current">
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
    <dl className={`v2-stats ${cards.length === 3 ? "lg:!grid-cols-3" : cards.length === 2 ? "lg:!grid-cols-2" : ""}`}>
      {cards.map((c) => {
        const end = s(c.end) ?? "0";
        const delim = s(c.delimiter);
        return (
          <div key={c._key} className="v2-stat">
            <dd className="v2-stat-num">
              {s(c.prefix)}
              <span className="elementor-counter-number" data-duration="1600" data-to-value={end} data-from-value={s(c.start)} data-delimiter={delim}>
                {delim ? Number(end).toLocaleString("en-US").replace(/,/g, delim) : end}
              </span>
              <i>{s(c.suffix)}</i>
            </dd>
            {c.title ? <dt className="v2-stat-label">{s(c.title)}</dt> : null}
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

type Kind = "stats" | "cta" | "quotes" | "logos" | "faq" | "split" | "prose" | "chips" | "other";
type Sec = { key: string; kind: Kind; head: EbNode[]; body: EbNode[]; rows?: EbNode[] };

/** Page sections, with sections that only include a shared section (template) expanded. */
function expand(children: EbNode[], ctx: RenderCtx): EbNode[] {
  const out: EbNode[] = [];
  for (const c of children) {
    if (phoneOnly(c)) continue;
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

/** The section's own title (leading headings and text) and the content under it. */
function describe(node: EbNode): Sec {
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
  else if (types.has("ekitTestimonial")) kind = "quotes";
  else if (!head.length && w.length && w.every((x) => x._type === "creativeButton")) kind = "chips";
  else if (w.length && w.every((x) => is(x, "nestedAccordion"))) kind = "faq";
  else if (types.has("imageCarousel") && w.length <= 2) kind = "logos";
  else if (inner.length === 2 && splitPair(inner[0], inner[1])) kind = "split";
  else if (all.every((x) => is(x, "heading", "textEditor", "button", "divider")) && items.filter(isBox).length < 2 && !items.some((x) => isBox(x) && cardsOf(x))) kind = all.some((x) => x._type === "button") && textLen(all) <= 420 && all.length <= 6 ? "cta" : "prose";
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
    if (b && !own && texty(a) && widgets(a).length <= 4 && (!texty(b) || bk === "other") && bk !== "stats" && bk !== "quotes" && bk !== "cta" && bk !== "prose") {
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
  // only the page's closing section is a call-to-action band; elsewhere it is text with buttons
  secs.forEach((sec, i) => {
    if (sec.kind === "cta" && (i === 0 || i < secs.length - 1)) sec.kind = "prose";
  });
  return { hero, parts, secs };
}

export function Sections({ doc, ctx: pageCtx }: { doc: EbDoc; ctx: RenderCtx }) {
  const built = buildSections(doc.children, pageCtx);
  if (!built) return null;
  const { hero, parts, secs } = built;
  // exactly one h1 per page: the page's first h1, else its first heading (a post's title is its h1)
  const all = [...widgets(hero), ...secs.flatMap((x) => [...x.head, ...x.body, ...(x.rows ?? [])].flatMap((n) => widgets(n)))];
  const heads = all.filter((w) => w._type === "heading" && !isPlaceholder(w.text));
  const h1 = all.some((w) => w._type === "postTitle") ? "" : (heads.find((w) => s(w.tag) === "h1") ?? heads[0])?._key;
  const ctx: RenderCtx = { ...pageCtx, h1 };
  // backgrounds: white and pale alternate; a dark band starts the rhythm again on white
  const tones: ("white" | "mist" | "dark")[] = [];
  for (const sec of secs) {
    const prev = tones[tones.length - 1] ?? "dark";
    tones.push(sec.kind === "stats" || sec.kind === "cta" ? "dark" : sec.kind === "chips" && prev !== "dark" ? prev : prev === "white" ? "mist" : "white");
  }
  return (
    <>
      <Hero sec={hero} parts={parts} ctx={ctx} />
      <span id="v2-next" />
      {secs.map((sec, i) => {
        if (sec.kind === "stats") return <StatsBand key={sec.key} sec={sec} ctx={ctx} first={i === 0} />;
        if (sec.kind === "cta") return <CtaBand key={sec.key} sec={sec} ctx={ctx} />;
        const tone = tones[i];
        const last = i === secs.length - 1;
        const ends = last && [...sec.head, ...sec.body].flatMap((n) => widgets(n)).some((w) => w._type === "button");
        return (
          <section key={sec.key} className={`v2-sec ${tone === "mist" ? "bg-mist" : "bg-paper"} ${sec.kind === "chips" && i > 0 && tones[i - 1] === tone ? "!pt-0" : ""}`} data-section={ends ? "cta" : sec.kind} data-tone={tone}>
            <div className={WRAP}>
              {sec.kind === "quotes" ? (
                <Quotes sec={sec} ctx={ctx} />
              ) : sec.kind === "faq" ? (
                <Faq sec={sec} ctx={ctx} />
              ) : sec.kind === "split" ? (
                <ZigZag sec={sec} ctx={ctx} />
              ) : sec.kind === "prose" ? (
                <ProseSection sec={sec} ctx={ctx} />
              ) : (
                <div className="flex flex-col gap-12 lg:gap-14">
                  {sec.head.length ? <SecHead nodes={sec.head} ctx={ctx} /> : null}
                  <div className={sec.head.some((h) => h._type === "heading") ? "v2-sub" : undefined}>
                    {sec.body.length > 1 && (sec.body.every(isBox) || (sec.body.length === 2 && sec.body.some(bigImg) && !sec.body.some(isBox))) ? <Block node={box(sec.body, `${sec.key}-b`)} ctx={ctx} /> : <Stack nodes={sec.body} ctx={ctx} roomy />}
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
function SecHead({ nodes, ctx, sticky, label }: { nodes: EbNode[]; ctx: RenderCtx; sticky?: boolean; label?: string }) {
  const { eyebrow, title, subs, texts, buttons, rest } = splitTitle(nodes);
  const wide = texts.length > 0 && !!title && textLen(texts) > 180;
  const big = !!title && (levelOf(title) <= 2 || wide);
  const heading = (
    <>
      {eyebrow ? <Title node={eyebrow} ctx={ctx} cls="v2-eyebrow" /> : label && big ? <p className="v2-eyebrow">{label}</p> : null}
      {title ? <Title node={title} ctx={ctx} cls={big ? "v2-h2" : "v2-h3"} accent={big} /> : null}
      {subs.map((h) => (
        <Title key={h._key} node={h} ctx={ctx} cls="v2-h3 !font-medium text-muted" />
      ))}
    </>
  );
  const body = (
    <>
      {texts.map((t) => (
        <div key={t._key} className="v2-prose max-w-none">
          <Rich value={t.body as RichT} />
        </div>
      ))}
      {rest.map((r) => (
        <Widget key={r._key} node={r} ctx={ctx} />
      ))}
      <Buttons nodes={buttons} />
    </>
  );
  if (wide)
    return (
      <div className="grid gap-x-16 gap-y-7 lg:grid-cols-12" data-reveal>
        <div className="lg:col-span-6">
          <div className={`flex flex-col gap-5 ${sticky ? "lg:sticky lg:top-28" : ""}`}>{heading}</div>
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5 lg:col-start-8 lg:pt-3">{body}</div>
      </div>
    );
  return (
    <div className="flex max-w-4xl flex-col gap-5" data-reveal>
      {heading}
      {body}
    </div>
  );
}

/** A section of only text: the heading stays in view on the left while the text is read. */
function ProseSection({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const heads = sec.head.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  // several headed passages: a plain reading column
  if (heads.length > 2)
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6" data-reveal>
        <Stack nodes={sec.head} ctx={ctx} />
      </div>
    );
  return <SecHead nodes={sec.head} ctx={ctx} sticky />;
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

/** A photo for the first screen of pages that have no picture of their own, by topic. */
function heroPhoto(ctx: RenderCtx): string {
  const p = ctx.path ?? "/";
  if (p === "/") return PHOTOS.dcwoman;
  if (/locations|managed-it-services\/[a-z-]+-[a-z]{2}\/|schaumburg/.test(p)) return PHOTOS.city;
  if (/helpdesk|help-desk|contact|onsite/.test(p)) return PHOTOS.support;
  if (/backup|recovery|noc|network-operations|cloud|infrastructure/.test(p)) return PHOTOS.dc;
  if (/cyber|security|soc|mdr|xdr|edr|firewall|penetration|vulnerab|dark-web|phish|forensic|siem|sase|mfa|trust|compliance|filter/.test(p)) return PHOTOS.soc;
  if (/consult|about|partner|industr|case-stud|career/.test(p)) return PHOTOS.board;
  if (/blog|resources|whitepaper|datasheet|guide/.test(p)) return PHOTOS.analytics;
  return PHOTOS.dcwoman;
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

/** The first screen: the page's own headline on navy, a photo fading in from the right. */
function Hero({ sec, parts, ctx }: { sec: EbNode; parts: HeroParts; ctx: RenderCtx }) {
  const home = ctx.path === "/";
  if (parts.generic)
    return (
      <section className="v2-hero v2-hero-plain v2-dark" data-section="hero">
        <div className={`${WRAP} relative flex flex-col gap-8 pb-16 pt-36 lg:pt-44`}>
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
  const ownCrumbs = others.some(isCrumbList);
  const short = !texts.length && !buttons.length && !certs.length && !others.some((x) => !is(x, "iconList", "postTitle"));
  const own = parts.media ? widgets(parts.media).find((w) => w._type === "image") : undefined;
  const ownPhoto = own && isPhotoSrc(imgOf(own)?.src) ? imgOf(own) : undefined;
  const ownArt = own && !ownPhoto ? own : undefined;
  const photo: ImgT | undefined = ctx.postKind === "post" ? undefined : (ownPhoto ?? { src: heroPhoto(ctx), alt: "", width: 1600, height: 1067 });
  const lead = home && !texts.length ? ctx.lead : undefined;
  return (
    <section className={`v2-hero v2-dark ${!photo || ownArt ? "v2-hero-plain" : home ? "v2-hero-home" : short ? "v2-hero-short" : ""}`} data-section="hero">
      {photo && !ownArt ? (
        <div className="v2-hero-photo" aria-hidden="true">
          <Img img={{ ...photo, alt: "", dw: 1600, dh: 1067, sizes: "100vw" }} swapKey={own?._key} priority />
        </div>
      ) : null}
      <div className={`${WRAP} v2-hero-in`}>
        <div className={`grid items-end gap-12 ${ownArt ? "lg:grid-cols-[1.1fr_0.9fr]" : ""}`}>
          <div className={`v2-hero-copy flex flex-col items-start gap-6 ${ownArt ? "" : "max-w-[70rem]"}`}>
            {ownCrumbs ? (
              others.filter(isCrumbList).map((o) => <Widget key={o._key} node={o} ctx={ctx} hero />)
            ) : (
              <Crumbs ctx={ctx} />
            )}
            {eyebrow ? <Title node={eyebrow} ctx={ctx} cls="v2-eyebrow" /> : null}
            {title ? <Title node={title} ctx={ctx} cls={home ? "v2-display" : "v2-h1"} strip accent /> : null}
            {subs.map((h) => (
              <Title key={h._key} node={h} ctx={ctx} cls="v2-h3 !font-medium !text-white/90" />
            ))}
            {texts.map((t) => (
              <div key={t._key} className="v2-prose v2-lead max-w-[36rem]">
                <Rich value={t.body as RichT} />
              </div>
            ))}
            {lead ? <p className="v2-lead max-w-[38rem] !text-white/90">{lead}</p> : null}
            {others.filter((o) => !isCrumbList(o)).map((o) => (
              <div key={o._key} className="w-full">
                <Widget node={o} ctx={ctx} hero />
              </div>
            ))}
            {buttons.length ? (
              <div className="pt-2">
                <Buttons nodes={buttons} phone={ctx.phone} />
              </div>
            ) : null}
            {certs.map((c) => (
              <div key={c._key} className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/70">Certifications</p>
                <div className="v2-certs">
                  {widgets(c).map((w) => (
                    <Img key={w._key} img={imgOf(w)} priority />
                  ))}
                </div>
              </div>
            ))}
          </div>
          {ownArt ? (
            <div className="hidden lg:block">
              <div className="v2-figure">
                <Img img={{ ...imgOf(ownArt)!, sizes: "(max-width: 1024px) 100vw, 540px" }} priority />
              </div>
            </div>
          ) : null}
        </div>
        {home ? (
          <a href="#v2-next" className="v2-scroll">
            Scroll
          </a>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ bands */

function StatsBand({ sec, ctx }: { sec: Sec; ctx: RenderCtx; first?: boolean }) {
  const cards = sec.body.flatMap((n) => widgets(n)).filter((w) => w._type === "counter");
  const { eyebrow, title, subs, texts } = splitTitle(sec.head);
  return (
    <section className="v2-dark v2-navy py-16 lg:py-24" data-section="stats">
      <div className={`${WRAP} flex flex-col gap-12 lg:gap-16`}>
        {title ? (
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12" data-reveal>
            <div className="flex flex-col gap-5 lg:col-span-6">
              {eyebrow ? <Title node={eyebrow} ctx={ctx} cls="v2-eyebrow" /> : <p className="v2-eyebrow">In numbers</p>}
              <Title node={title} ctx={ctx} cls="v2-h2" accent />
              {subs.map((h) => (
                <Title key={h._key} node={h} ctx={ctx} cls="v2-h3" />
              ))}
            </div>
            <div className="flex flex-col gap-5 lg:col-span-5 lg:col-start-8 lg:pt-3">
              {texts.map((t) => (
                <div key={t._key} className="v2-prose">
                  <Rich value={t.body as RichT} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div data-reveal>
          <Stats cards={cards} />
        </div>
      </div>
    </section>
  );
}

/** The page's closing call to action: a photo band with the headline and the actions centred. */
function CtaBand({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const heads = sec.head.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  const big = heads.filter((h) => levelOf(h) <= 6);
  const notes = heads.filter((h) => levelOf(h) > 6);
  const title = big[0] ?? notes.find((h) => !(h.link as Link | undefined)?.href);
  const label = big.find((h) => h !== title && plain(h.text).length <= 40);
  const texts = sec.head.filter((x) => x._type === "textEditor");
  const buttons = sec.head.filter((x) => x._type === "button");
  const hasTel = [...buttons, ...notes].some((b) => /^tel:/.test((b.link as Link | undefined)?.href ?? ""));
  const tel = ctx.phone && !hasTel ? phoneParts(ctx.phone) : undefined;
  const photo = heroPhoto(ctx) === PHOTOS.city ? PHOTOS.space : PHOTOS.city;
  return (
    <section className="v2-cta v2-dark" data-section="cta">
      <div className="v2-cta-photo" aria-hidden="true">
        <Img img={{ ...photoImg(photo, 1600), sizes: "100vw" }} />
      </div>
      <div className={`${WRAP} flex flex-col items-center gap-6`} data-reveal>
        {label ? <Title node={label} ctx={ctx} cls="v2-eyebrow v2-eyebrow-plain" /> : null}
        {title ? <Title node={title} ctx={ctx} cls="v2-h2 max-w-4xl" accent /> : null}
        {big
          .filter((h) => h !== title && h !== label)
          .map((h) => (
            <Title key={h._key} node={h} ctx={ctx} cls="v2-h3" />
          ))}
        {texts.map((t) => (
          <div key={t._key} className="v2-prose v2-lead max-w-2xl !text-white/90">
            <Rich value={t.body as RichT} />
          </div>
        ))}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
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
          {notes
            .filter((h) => (h.link as Link | undefined)?.href)
            .map((h) => (
              <a key={h._key} {...aProps(h.link as Link)} className="v2-btn v2-btn-ghost">
                <Phone />
                {plain(h.text)}
              </a>
            ))}
        </div>
        {notes
          .filter((h) => h !== title && !(h.link as Link | undefined)?.href)
          .map((h) => (
            <p key={h._key} className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
              {plain(h.text)}
            </p>
          ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ picture + text */

function Media({ node, ratio = "4 / 3" }: { node: EbNode; ratio?: string }) {
  const img = imgOf(node);
  if (!img?.src) return null;
  const link = node.link as Link | undefined;
  const wrap = (el: ReactNode) => (link?.href ? <a {...aProps(link)}>{el}</a> : el);
  if (isPhotoSrc(img.src))
    return wrap(
      <div className="v2-media v2-photo" style={{ aspectRatio: ratio }}>
        <Img img={{ ...img, dw: 800, dh: 600, sizes: "(max-width: 1024px) 100vw, 600px" }} swapKey={node._key} />
      </div>,
    );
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
    <div className="flex flex-col gap-14 lg:gap-24">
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

function Faq({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const accs = sec.body.flatMap((n) => widgets(n));
  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      {sec.head.length ? <SecHead nodes={sec.head} ctx={ctx} label="FAQs" /> : null}
      <div className="w-full max-w-4xl" data-reveal>
        <Accordion nodes={accs} ctx={ctx} />
      </div>
    </div>
  );
}

type Testimonial = { _key: string; image?: ImgT; name: string; designation: string; quote: string; stars: number };

function Quotes({ sec, ctx }: { sec: Sec; ctx: RenderCtx }) {
  const w = [...sec.head, ...sec.body].flatMap((n) => widgets(n));
  const items = w.filter((x) => x._type === "ekitTestimonial").flatMap((x) => ((x.items as Testimonial[]) ?? []).filter((t) => !isPlaceholder(t.quote)));
  const heads = w.filter((x) => x._type === "heading" && !isPlaceholder(x.text));
  const avg = items.length ? items.reduce((a, t) => a + (t.stars || 5), 0) / items.length : 0;
  return (
    <div className="flex flex-col gap-10" data-v2-carousel>
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
        <div className="flex flex-col gap-4">
          <p className="v2-eyebrow">Client reviews</p>
          {heads.map((h) => (
            <Title key={h._key} node={h} ctx={ctx} cls="v2-h2" accent />
          ))}
          {items.length ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9688rem]">
              <span className="text-xl font-semibold text-navy">{avg.toFixed(1)}</span>
              <span className="v2-stars" aria-hidden="true">
                ★★★★★
              </span>
              <span>average from {items.length} client reviews</span>
            </p>
          ) : null}
        </div>
        {items.length > 1 ? (
          <div className="flex gap-2">
            <button type="button" className="v2-nav-btn" aria-label="Previous reviews" data-v2-prev>
              <Arrow className="rotate-180" />
            </button>
            <button type="button" className="v2-nav-btn" aria-label="Next reviews" data-v2-next>
              <Arrow />
            </button>
          </div>
        ) : null}
      </div>
      <div className="v2-scroller" tabIndex={0} role="region" aria-label="Client reviews" data-v2-track data-reveal>
        {items.map((t) => (
          <figure key={t._key} className="v2-quote">
            <div className="v2-stars" role="img" aria-label={`${t.stars || 5} out of 5 stars`}>
              {"★".repeat(t.stars || 5)}
            </div>
            <blockquote>“{t.quote}”</blockquote>
            <figcaption className="mt-auto flex items-center gap-3 border-t border-line pt-5">
              {t.image?.src ? (
                <span className="h-11 w-11 flex-none overflow-hidden rounded-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                  <Img img={{ ...t.image, sizes: "44px" }} />
                </span>
              ) : null}
              <span className="min-w-0">
                <span className="block font-semibold text-navy">{t.name}</span>
                <span className="block text-sm text-muted">{t.designation}</span>
              </span>
            </figcaption>
          </figure>
        ))}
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
        <div className="flex flex-col gap-12 lg:gap-14">
          <SecHead nodes={widgets(others[0])} ctx={ctx} />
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
          <div className="v2-sub min-w-0 lg:col-span-6" data-reveal>
            <div className="v2-panel v2-form-panel @container flex flex-col gap-6 shadow-[0_30px_70px_-40px_rgba(10,26,48,0.45)]">
              <Stack nodes={kids(nodes[fi])} ctx={ctx} />
            </div>
          </div>
        </div>
      );
  }
  // titled lists side by side: panels
  if (n <= 3 && ws.every((x) => x.some((y) => y._type === "iconList") && x.every((y) => is(y, "heading", "iconList", "textEditor", "divider"))))
    return (
      <div className={`grid gap-6 ${n === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {nodes.map((c) => (
          <div key={c._key} className="v2-sub min-w-0" data-reveal>
            <div className="v2-panel flex flex-col gap-6">
              <Stack nodes={kids(c)} ctx={ctx} />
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
        <div key={c._key} className="v2-sub v2-flow flex min-w-0 flex-col gap-5" data-reveal>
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
  const cls = lvl <= 2 ? "v2-h2" : lvl === 3 ? "v2-h3" : lvl <= 6 ? "v2-h4" : "text-lg font-medium text-navy [.v2-dark_&]:text-white";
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
          const cls = "grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-navy transition hover:border-navy hover:bg-navy hover:text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current";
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
      <div className="v2-prose max-w-[46rem]">
        <p>{items[0].link?.href ? <a {...aProps(items[0].link)}>{label(items[0])}</a> : label(items[0])}</p>
      </div>
    );
  const short = !items.some((it) => plain(it.text).length > 110);
  const tight = items.length >= 6 && !items.some((it) => plain(it.text).length > 44);
  const auto = cols ?? (items.length >= 6 && short ? 2 : 1);
  return (
    <ul className={`v2-list w-full ${auto >= 3 ? "v2-list-2 v2-list-3" : auto === 2 ? "v2-list-2" : ""} ${tight ? "v2-list-tight" : ""}`}>
      {items.map((it) => (
        <li key={it._key}>
          <svg viewBox="0 0 20 20" className="v2-check" aria-hidden="true">
            <path d="m5 10.5 3.2 3.2L15 6.5" />
          </svg>
          {it.link?.href ? (
            <a {...aProps(it.link)} className="underline decoration-line underline-offset-4 hover:text-electric">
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
      <Media node={node} ratio="21 / 9" />
    </div>
  );
}

function Widget({ node, ctx, hero }: { node: EbNode; ctx: RenderCtx; hero?: boolean }): ReactNode {
  switch (node._type) {
    case "heading":
      return <HeadingW node={node} ctx={ctx} />;
    case "textEditor":
      return (
        <div className="v2-prose max-w-[46rem]">
          <Rich value={node.body as RichT} />
        </div>
      );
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
        <div className="v2-dark v2-navy rounded-[1.25rem] p-8">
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
      return <Quotes sec={{ key: node._key, kind: "quotes", head: [], body: [node] }} ctx={ctx} />;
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
