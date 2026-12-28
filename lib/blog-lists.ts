import type { EbNode, Post } from "./types";

/*
 * The lists on the blog page (/blog/, /blog/2/, …). They came from the old site as fixed lists of posts, so a post
 * that nobody added to them was on no list. Here they are filled from the posts themselves, so every post has its
 * place: the "featured" and "related" picks stay as chosen, "Recent articles" shows the newest of the others, and
 * the numbered pages hold all the rest, newest first.
 */

/** The "Recent articles" row (its element key in lib/data/pages.json, kept in Sanity). */
const RECENT = "d473467";

/** Sanity leaves an emptied list out altogether, so `slugs` and the list's `pages` can both be missing. */
type PageList = { _key: string; slugs?: string[] };
const pagesOf = (n: EbNode) => (n.pages as PageList[] | undefined) ?? [];
const isPaged = (n: EbNode) => n._type === "posts" && (n.pagination === true || pagesOf(n).length > 0);

/** The blog page's elements with every post on a list (`posts` newest first, as getPosts() gives them). Without a paged list the elements come back unchanged. */
export function withEveryPost(nodes: EbNode[], posts: Post[]): EbNode[] {
  const lists: EbNode[] = [];
  const collect = (list: EbNode[]) => {
    for (const n of list) {
      if (n._type === "posts") lists.push(n);
      if (n.children) collect(n.children);
    }
  };
  collect(nodes);
  const paged = lists.find(isPaged);
  if (!paged) return nodes;

  const slugsOf = (n: EbNode) => (n.slugs as string[] | undefined) ?? [];
  const picked = new Set(lists.filter((n) => n !== paged && n._key !== RECENT).flatMap(slugsOf));
  const others = posts.map((p) => p.slug).filter((s) => !picked.has(s));
  const recent = lists.find((n) => n._key === RECENT);
  const recentSlugs = others.slice(0, recent ? slugsOf(recent).length : 0);
  const rest = others.slice(recentSlugs.length);
  const size = pagesOf(paged)[0]?.slugs?.length || 9;
  const pages: PageList[] = Array.from({ length: Math.max(1, Math.ceil(rest.length / size)) }, (_, i) => ({ _key: `p${i + 1}`, slugs: rest.slice(i * size, (i + 1) * size) }));

  const fill = (list: EbNode[]): EbNode[] =>
    list.map((n) => (n === paged ? { ...n, pages } : n === recent ? { ...n, slugs: recentSlugs, recent: undefined } : n.children ? { ...n, children: fill(n.children) } : n));
  return fill(nodes);
}
