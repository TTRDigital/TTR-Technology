import type { EbDoc, EbNode, Img, Link, Templates } from "@/lib/types";

/* The header menu and footer content, read from the CMS shared sections (Header, Footer,
   Mega menu: Services), so the redesign shows whatever is edited there. */

export type NavLink = { label: string; href: string };
export type NavColumn = { title: string; links: NavLink[] };
export type NavGroup = {
  label: string;
  href?: string;
  columns?: NavColumn[];
  links?: NavLink[];
};

type MenuItem = {
  label: string;
  href?: string;
  panel?: string;
  children?: MenuItem[];
};
type ListItem = { text: string; link?: Link | null; icon?: string };

export function walk(n: unknown, fn: (n: EbNode) => void) {
  if (Array.isArray(n)) n.forEach((x) => walk(x, fn));
  else if (n && typeof n === "object") {
    const node = n as EbNode;
    if (typeof node._type === "string") fn(node);
    for (const v of Object.values(node))
      if (v && typeof v === "object") walk(v, fn);
  }
}
const find = (doc: unknown, type: string) => {
  let hit: EbNode | undefined;
  walk(doc, (n) => {
    if (!hit && n._type === type) hit = n;
  });
  return hit;
};
const strip = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .trim();

/** Heading + link list pairs inside a section (mega menu columns, footer columns). */
export function columns(doc: unknown): { title: string; items: ListItem[] }[] {
  const out: { title: string; items: ListItem[] }[] = [];
  let title = "";
  walk(doc, (n) => {
    if (n._type === "heading") title = strip(String(n.text ?? ""));
    if (n._type === "iconList")
      out.push({ title, items: (n.items as ListItem[]) ?? [] });
  });
  return out;
}

/**
 * Menu items left out of the header, the full-screen menu and the footer for now.
 * Industries: until its pages have content (client, Dec 14 2026). The pages stay in the site,
 * out of search engines; take the name out of this list to show the item again.
 */
const HIDDEN_MENU = ["industries"];

export function navModel(t: Templates) {
  const menu = find(t.header, "navMenu");
  const items = ((menu?.items as MenuItem[]) ?? []).filter((it) => !HIDDEN_MENU.includes(strip(it.label).toLowerCase()));
  const groups: NavGroup[] = items.map((it) => {
    const panel = it.panel
      ? (t.templates[it.panel] as EbDoc | undefined)
      : undefined;
    if (panel)
      return {
        label: it.label,
        columns: columns(panel).map((c) => ({
          title: c.title,
          links: c.items
            .filter((i) => i.link?.href)
            .map((i) => ({ label: strip(i.text), href: i.link!.href })),
        })),
      };
    return {
      label: it.label,
      href: it.href && it.href !== "#" ? it.href : undefined,
      links: (it.children ?? []).map((c) => ({
        label: c.label,
        href: c.href ?? "#",
      })),
    };
  });
  const button = find(t.header, "button");
  const cta: NavLink = {
    label: String(button?.text ?? "Get an IT Assessment"),
    href: (button?.link as Link | undefined)?.href ?? "/contact/",
  };
  const logo =
    (find(t.header, "siteLogo")?.image as Img | undefined) ?? undefined;
  return { groups, cta, logo };
}

export function footerModel(t: Templates) {
  const f = t.footer;
  const texts: EbNode[] = [];
  walk(f, (n) => {
    if (n._type === "textEditor") texts.push(n);
  });
  const cols = columns(f);
  const social = find(f, "socialIcons");
  return {
    about: texts[0]?.body,
    copyright: texts[texts.length - 1]?.body,
    linkColumns: cols.filter((c) =>
      c.items.some((i) => i.link?.href && !/^tel:/.test(i.link.href)),
    ),
    contact: cols.find((c) =>
      c.items.some((i) => !i.link?.href || /^tel:/.test(i.link?.href ?? "")),
    ),
    social: (
      (social?.items as {
        label: string;
        link?: Link;
        icon?: string;
        network: string;
      }[]) ?? []
    ).filter((s) => s.link?.href),
    hasReviews: !!find(f, "rating"),
  };
}
