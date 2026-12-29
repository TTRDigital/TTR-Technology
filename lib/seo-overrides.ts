/**
 * SEO fields kept in this repo instead of the CMS (seo/overrides.json): title, description, canonical, structured data
 * and missing alt text, by page address. This site's pages are built in its code, so this file is where TTR OS fixes them. It is read on top of lib/data/seo-fixes.json.
 * TTR OS writes the file by pull request (TTR-5955); an empty file changes nothing. Never the words, pictures or layout on a page.
 */
import file from "../seo/overrides.json";

type Node = Record<string, unknown>;
export type SeoOverride = {
  title?: string;
  description?: string;
  canonical?: string;
  /** All of the page's structured data as one JSON text: printed in place of every block the site prints on that page. */
  jsonLd?: string;
  /** Alt text by picture address, as the page prints it (or as the CMS stores it). */
  alt?: Record<string, string>;
};
export type SeoOverrides = { version: number; note?: string; pages: Record<string, SeoOverride> };

export const overrides: SeoOverrides = file;

/** One form for "/patios", "/patios/" and the home page "/". */
export const pageKey = (path: string) => `/${path.replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "")}`;

/** The page's entry, with or without the slash at the end of its address. */
export function overrideFor(path: string, from: SeoOverrides = overrides): SeoOverride {
  const key = pageKey(path);
  return Object.entries(from.pages).find(([p]) => pageKey(p) === key)?.[1] ?? {};
}

const RATING = /"(aggregateRating|review|reviewRating|ratingValue)"\s*:/i;
const isBlock = (b: unknown): b is Node => !!b && typeof b === "object" && !Array.isArray(b) && (typeof (b as Node)["@type"] === "string" || Array.isArray((b as Node)["@type"]) || Array.isArray((b as Node)["@graph"]));

/** The structured data an entry holds, or null when it has none or it isn't valid (not JSON, a block without a type, a rating): the page then keeps its own. */
export function overrideSchema(entry: SeoOverride): Node | Node[] | null {
  if (!entry.jsonLd || RATING.test(entry.jsonLd)) return null;
  try {
    const v: unknown = JSON.parse(entry.jsonLd);
    const blocks = Array.isArray(v) ? v : [v];
    return blocks.length && blocks.every(isBlock) ? (v as Node | Node[]) : null;
  } catch {
    return null;
  }
}

/** The pages (as pageKey) whose structured data comes from the file, so the site's own blocks stay off them. */
export const pagesWithSchema = (from: SeoOverrides = overrides): string[] =>
  Object.entries(from.pages).flatMap(([path, entry]) => (overrideSchema(entry) ? [pageKey(path)] : []));

/** The same photo under any of its addresses: as stored, on its own host, or through next/image (/_next/image?url=...). */
export function pictureKey(src: string): string {
  let s = src.trim();
  const inner = /[?&]url=([^&]+)/.exec(s);
  if (/\/_next\/image\b/.test(s) && inner) { try { s = decodeURIComponent(inner[1]); } catch { /* keep it as it is */ } }
  return s.replace(/^(https?:)?\/\/[^/]+/i, "").replace(/[?#].*$/, "");
}

/** The file's alt text for a picture, by picture (not by page: the text says what the photo shows, wherever it is used). Empty when it has none. */
export function overrideAlt(src: string | undefined, from: SeoOverrides = overrides): string {
  if (!src) return "";
  const key = pictureKey(src);
  for (const entry of Object.values(from.pages)) for (const [s, alt] of Object.entries(entry.alt ?? {})) if (alt && pictureKey(s) === key) return alt;
  return "";
}
