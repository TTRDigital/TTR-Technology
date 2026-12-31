/**
 * Photo and word swaps (TTR-6226 for TTR Technology; the same reader as Alpha's TTR-6111, Capital's, Diamond's and Pro Wildlife's): the client
 * replaces a photo, or changes body words, on a page from the editing bar in TTR OS. One photoSwaps document per page path
 * (sanity/schemaTypes/documents.ts) keeps:
 *   swaps:     { from: the built-in photo's address (/images/...), image: the photo shown instead }
 *   textSwaps: { from: a run of body words exactly as the page has it, text: the words shown instead }
 * Only what the page shows changes. Headings, buttons, links, counters, questions and answers (nested accordions), testimonials, forms and embeds
 * keep their copy, and so does every SEO field (the JSON-LD is built from the route before swaps apply). A swap whose photo or words aren't on the page
 * any more changes nothing. Each swapped photo carries its place in the document (data-ttr-field, components/eb/Img.tsx) so the editing bar's next
 * replace lands on that entry and nowhere else. TTR OS seeds each page's document from content/photo-swaps-plan.json (scripts/photo-swaps-plan.ts).
 * Pages here are Elementor-style element trees (lib/types.ts EbNode): body words live in Portable Text (textEditor body, spans) and in the
 * description and text of boxes and lists.
 * Pure (no fetch, no server-only, no env) so the tests run the exact code the pages use.
 */
import type { Img } from "./types";

export type PhotoSwap = { key: string; from: string; image: Img };
export type TextSwap = { key: string; from: string; text: string };
export type Swaps = { photos: PhotoSwap[]; words: TextSwap[] };
export const NO_SWAPS: Swaps = { photos: [], words: [] };

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === "object" && v !== null && !Array.isArray(v);
export const TEXT_MAX = 4000;
/** A run is swappable when it has at least this many words: shorter ones ("and", "Call") are too easily the same words somewhere else. */
const MIN_WORDS = 3;
export const swappableText = (t: unknown): t is string =>
  typeof t === "string" && t.length <= TEXT_MAX && !/@/.test(t) && t.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length >= MIN_WORDS;
const cleanText = (t: unknown): string | null => {
  if (typeof t !== "string") return null;
  const s = t.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return s && s.length <= TEXT_MAX ? s : null;
};

/** Pure: the photoSwaps document as the page reads it (Sanity's raw document; toImg turns a Sanity image into an Img; anything unusable is left out). */
export function swapsFromCms(raw: unknown, toImg: (v: Loose) => Img | null): Swaps {
  if (!isObj(raw)) return NO_SWAPS;
  const photos: PhotoSwap[] = [], words: TextSwap[] = [];
  for (const s of Array.isArray(raw.swaps) ? raw.swaps : []) {
    if (!isObj(s) || typeof s.from !== "string" || !s.from || typeof s._key !== "string" || !isObj(s.image)) continue;
    const image = toImg(s.image);
    if (image?.src) photos.push({ key: s._key, from: s.from, image });
  }
  for (const s of Array.isArray(raw.textSwaps) ? raw.textSwaps : []) {
    if (!isObj(s) || typeof s._key !== "string" || !swappableText(s.from)) continue;
    const text = cleanText(s.text);
    if (text) words.push({ key: s._key, from: s.from, text });
  }
  return { photos, words };
}

// a photo here has a src and alt text; its size is optional (lib/types.ts Img)
const isImg = (v: unknown): v is Img => isObj(v) && typeof v.src === "string" && typeof v.alt === "string" && !("_type" in v);
/** Keys never walked, for photos or words: SEO (and so the share image) and widget settings. */
const NEVER = new Set(["seo", "settings", "config"]);
/** Element types never walked: questions and answers, testimonials, forms and code, embeds, tables, shared templates, post listings, search. */
const NEVER_TYPES = new Set(["nestedAccordion", "faqBlock", "ekitTestimonial", "html", "embedBlock", "tableBlock", "template", "posts", "search", "style"]);

/** Pure: every photo whose address a swap names shows the swap's photo instead (its own size; the built-in alt text unless the swap has its own). */
export function applyPhotoSwaps<T>(value: T, photos: PhotoSwap[]): T {
  if (!photos.length) return value;
  const by = new Map(photos.map((p) => [p.from, p]));
  const walk = (v: unknown, key: string | null): unknown => {
    if (key && NEVER.has(key)) return v;
    if (Array.isArray(v)) return v.map((x) => walk(x, null));
    if (!isObj(v)) return v;
    if (typeof v._type === "string" && NEVER_TYPES.has(v._type)) return v;
    if (isImg(v)) {
      const s = by.get(v.src);
      if (!s) return v;
      // Same shown width as the built-in photo (the layout depends on it); the height follows the new photo's own shape.
      const { width: w, height: h } = s.image;
      const dh = v.dw && w && h ? Math.round((v.dw * h) / w) : undefined;
      const out: Loose = { ...v, src: s.image.src, width: w, height: h, alt: s.image.alt || v.alt, ttrField: `swaps[_key=="${s.key}"].image` };
      if (dh) out.dh = dh; else delete out.dh;
      return out;
    }
    const out: Loose = {};
    for (const [k, x] of Object.entries(v)) out[k] = walk(x, k);
    return out;
  };
  return walk(value, null) as T;
}

/** Element types whose words are never swapped: headings, buttons, counters, links, icons (and everything in NEVER_TYPES). */
const KEEP_TYPES = new Set([...NEVER_TYPES, "heading", "button", "creativeButton", "counter", "link", "icon", "divider"]);
/** Keys whose words are never swapped: titles, labels, links, classes, alt text, quotes, captions. */
const KEEP = new Set([...NEVER, "title", "titleTag", "tag", "label", "href", "link", "links", "name", "alt", "cls", "style", "quote", "caption", "icon",
  "placeholder", "code", "boxCls", "listCls", "btnCls", "sliderCls", "marks", "markDefs", "path", "slug"]);
/** Keys that hold body words: Portable Text (body, children[].text), box and flip-box descriptions, list items' text. A heading block stays. */
const BODY = new Set(["text", "body", "children", "description", "items"]);

/** Pure: body words that hold a swap's run exactly show the swap's words. */
export function applyTextSwaps<T>(value: T, words: TextSwap[]): T {
  if (!words.length) return value;
  const swap = (p: string) => { let out = p; for (const w of words) if (out.includes(w.from)) out = out.split(w.from).join(w.text); return out; };
  const walk = (v: unknown, key: string | null): unknown => {
    if (key && KEEP.has(key)) return v;
    if (typeof v === "string") return key && BODY.has(key) ? swap(v) : v;
    if (Array.isArray(v)) return v.map((x) => walk(x, null));
    if (!isObj(v)) return v;
    if (typeof v._type === "string" && KEEP_TYPES.has(v._type)) {
      // a container-like element still has children to walk (a heading widget has none)
      return Array.isArray(v.children) && v._type !== "heading" && !NEVER_TYPES.has(v._type) ? { ...v, children: walk(v.children, "children") } : v;
    }
    if (typeof v.style === "string" && /^h\d$/.test(v.style)) return v; // a heading block inside rich text
    const out: Loose = {};
    for (const [k, x] of Object.entries(v)) out[k] = walk(x, k);
    return out;
  };
  return walk(value, null) as T;
}

/** Pure: both, in one go (photos first). */
export const applySwaps = <T>(value: T, s: Swaps): T => applyTextSwaps(applyPhotoSwaps(value, s.photos), s.words);

/** Pure: the built-in photos a page's content shows, for TTR OS's seed (content/photo-swaps-plan.json): each distinct /images/ file, in order. */
export function photosOn(...values: unknown[]): string[] {
  const seen = new Set<string>();
  const walk = (v: unknown, key: string | null): void => {
    if (key && NEVER.has(key)) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x, null)); return; }
    if (!isObj(v)) return;
    if (typeof v._type === "string" && NEVER_TYPES.has(v._type)) return;
    if (isImg(v)) { if (v.src.startsWith("/images/")) seen.add(v.src); return; }
    for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  for (const v of values) walk(v, null);
  return [...seen];
}

/** The attribute a swapped photo carries for the editing bar (spread onto <img>); nothing on a photo that isn't swapped. */
export const ttrAttr = (img: object | null | undefined): Record<string, string> => {
  const f = (img as { ttrField?: unknown } | null | undefined)?.ttrField;
  return typeof f === "string" && f ? { "data-ttr-field": f } : {};
};
