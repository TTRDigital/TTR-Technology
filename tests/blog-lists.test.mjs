import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { withEveryPost } from "../lib/blog-lists.ts";

const read = (f) => JSON.parse(readFileSync(new URL(`../lib/data/${f}`, import.meta.url), "utf8"));
const blog = read("pages.json").find((p) => p.path === "/blog/").doc.children;
const newestFirst = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date));
const posts = newestFirst(read("posts.json"));

/** The post lists in page order: [featured, related, recent, paged]. */
function lists(nodes) {
  const found = [];
  const walk = (list) => list.forEach((n) => (n._type === "posts" && found.push(n), n.children && walk(n.children)));
  walk(nodes);
  return found;
}
const slugsOf = (nodes) => lists(nodes).flatMap((n) => n.pages?.flatMap((p) => p.slugs) ?? n.slugs);

test("every post is listed once", () => {
  assert.deepEqual(slugsOf(withEveryPost(blog, posts)).sort(), posts.map((p) => p.slug).sort());
});

test("the featured and related picks stay, the rest is newest first", () => {
  const [featured, related, recent, paged] = lists(withEveryPost(blog, posts));
  const before = lists(blog);
  assert.deepEqual([featured.slugs, related.slugs], [before[0].slugs, before[1].slugs]);
  const rest = [...recent.slugs, ...paged.pages.flatMap((p) => p.slugs)];
  assert.deepEqual(rest, posts.map((p) => p.slug).filter((s) => rest.includes(s)));
  assert.equal(recent.slugs.length, before[2].slugs.length);
  assert.ok(paged.pages.slice(0, -1).every((p) => p.slugs.length === before[3].pages[0].slugs.length));
});

test("a new post comes first under Recent articles, and a full last page starts the next one", () => {
  const size = lists(blog)[3].pages[0].slugs.length;
  const added = Array.from({ length: size }, (_, i) => ({ slug: `new-${i}`, date: `2099-01-0${i + 1}` }));
  const pagesWith = (n) => lists(withEveryPost(blog, newestFirst([...posts, ...added.slice(0, n)])))[3].pages.length;
  assert.equal(lists(withEveryPost(blog, newestFirst([...posts, added[0]])))[2].slugs[0], "new-0");
  assert.equal(pagesWith(size), pagesWith(0) + 1);
});

test("a page without a paged list is left alone", () => {
  const nodes = [{ _type: "posts", _key: "x", slugs: ["a"] }];
  assert.equal(withEveryPost(nodes, posts), nodes);
});

test("lists emptied in Sanity are filled all the same", () => {
  const change = (key, more) => {
    const walk = (list) => list.map((n) => (n._key === key ? { ...n, ...more } : n.children ? { ...n, children: walk(n.children) } : n));
    return withEveryPost(walk(blog), posts);
  };
  const paged = lists(blog)[3]._key;
  const all = posts.map((p) => p.slug).sort();
  for (const pages of [undefined, [], [{ _key: "p1" }]]) assert.deepEqual(slugsOf(change(paged, { pages })).sort(), all);
  // "Newest posts (number)" would show the featured post a second time and leave another one out.
  assert.equal(lists(change("d473467", { recent: 4 }))[2].recent, undefined);
});
