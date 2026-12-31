/* eslint-disable @typescript-eslint/no-explicit-any -- test fixtures read deep into loose element trees */
// Photo and word swaps (TTR-6226 for TTR Technology): only what the page shows changes; headings, buttons, counters, questions and answers,
// testimonials, forms and SEO keep their copy; body words change in Portable Text paragraphs and box descriptions; each swapped photo says which swap it is.
// Run: node --experimental-strip-types --no-warnings --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applySwaps, applyPhotoSwaps, applyTextSwaps, swapsFromCms, photosOn, ttrAttr, NO_SWAPS } from "../lib/photo-swaps.ts";

const SRC = "/images/2024/08/team.webp";
const img = (src: string) => ({ src, alt: "Built-in", width: 800, height: 600, dw: 400, dh: 300, cls: "attachment-full" });
const SWAP = { src: "https://cdn.sanity.io/images/p/d/abc-1600x900.webp", alt: "", width: 1600, height: 900 };
const LINE = "Our skilled IT professionals deliver tailored cybersecurity solutions.";
const block = (style: string, text: string) => ({ _type: "block", _key: style, style, markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });
const doc = {
  id: "1", type: "wp-page",
  children: [{
    _type: "container", _key: "c1", settings: JSON.stringify({ background_image: { url: SRC } }),
    children: [
      { _type: "heading", _key: "h", tag: "h2", text: LINE },
      { _type: "textEditor", _key: "t", body: [block("h3", LINE), block("normal", `${LINE} Call us.`)] },
      { _type: "image", _key: "i", image: img(SRC) },
      { _type: "imageBox", _key: "b", title: LINE, description: LINE, image: img(SRC) },
      { _type: "iconList", _key: "l", items: [{ _key: "k", text: LINE, link: { href: "/x/" } }] },
      { _type: "button", _key: "btn", text: LINE, link: { href: "/contact/" } },
      { _type: "counter", _key: "n", title: LINE },
      { _type: "nestedAccordion", _key: "a", items: [{ title: LINE, body: [block("normal", LINE)], image: img(SRC) }] },
      { _type: "ekitTestimonial", _key: "r", items: [{ quote: LINE, description: LINE, image: img(SRC) }] },
      { _type: "html", _key: "f", code: `<p>${LINE}</p>` },
    ],
  }],
};
const words = [{ key: "tx1", from: LINE, text: "New words." }];
const photos = [{ key: "sw1", from: SRC, image: SWAP }];

test("the photoSwaps document as the page reads it; anything unusable is left out", () => {
  const toImg = (v: Record<string, unknown>) => (v.src ? SWAP : null);
  const s = swapsFromCms({ swaps: [{ _key: "sw1", from: SRC, image: { src: "x" } }, { _key: "sw2", from: "/images/x.jpg", image: {} }, { from: "/y.jpg" }],
    textSwaps: [{ _key: "tx1", from: LINE, text: "  New   words. " }, { _key: "tx2", from: "Too short", text: "x" }, { _key: "tx3", from: "Email us at a@b.co today", text: "x" }] }, toImg);
  assert.deepEqual(s.photos.map((p) => [p.key, p.from]), [["sw1", SRC]]);
  assert.deepEqual(s.words.map((w) => [w.key, w.text]), [["tx1", "New words."]]);
  assert.deepEqual(swapsFromCms(null, toImg), NO_SWAPS);
});

test("a swapped photo keeps the built-in shown width and layout, takes the new photo's shape and says which swap it is", () => {
  const out = applyPhotoSwaps(doc, photos) as typeof doc;
  const kids = out.children[0].children as unknown as Record<string, any>[];
  const one = kids.find((k) => k._key === "i")!.image;
  assert.equal(one.src, SWAP.src);
  assert.equal(one.dw, 400);
  assert.equal(one.dh, 225);
  assert.equal(one.cls, "attachment-full");
  assert.equal(one.alt, "Built-in");
  assert.deepEqual(ttrAttr(one), { "data-ttr-field": 'swaps[_key=="sw1"].image' });
  assert.equal(kids.find((k) => k._key === "b")!.image.src, SWAP.src);
  // questions and answers, testimonials and the background in settings stay
  assert.equal(kids.find((k) => k._key === "a")!.items[0].image.src, SRC);
  assert.equal(kids.find((k) => k._key === "r")!.items[0].image.src, SRC);
  assert.equal(out.children[0].settings, doc.children[0].settings);
  assert.deepEqual(ttrAttr(img(SRC)), {});
});

test("body words change in paragraphs, box descriptions and list items; never headings, buttons, counters, FAQ, testimonials or forms", () => {
  const out = applyTextSwaps(doc, words);
  const kids = out.children[0].children as unknown as Record<string, any>[];
  const by = (k: string) => kids.find((x) => x._key === k)!;
  assert.equal(by("h").text, LINE);
  assert.equal(by("t").body[0].children[0].text, LINE);                 // an h3 block inside rich text
  assert.equal(by("t").body[1].children[0].text, "New words. Call us.");
  assert.equal(by("b").description, "New words.");
  assert.equal(by("b").title, LINE);
  assert.equal(by("l").items[0].text, "New words.");
  assert.equal(by("btn").text, LINE);
  assert.equal(by("n").title, LINE);
  assert.equal(by("a").items[0].body[0].children[0].text, LINE);
  assert.equal(by("r").items[0].description, LINE);
  assert.equal(by("f").code, `<p>${LINE}</p>`);
});

test("no swaps, or swaps for photos and words no longer on the page, change nothing", () => {
  assert.equal(applySwaps(doc, NO_SWAPS), doc);
  assert.deepEqual(applySwaps(doc, { photos: [{ key: "x", from: "/images/gone.webp", image: SWAP }], words: [{ key: "y", from: "words that are not on this page", text: "z" }] }), doc);
});

test("every real page: applying swaps for its own photos changes only those photos, and the plan lists each page's own photos", () => {
  const pages = JSON.parse(readFileSync(new URL("../lib/data/pages.json", import.meta.url), "utf8")) as { path: string; doc: unknown }[];
  const plan = JSON.parse(readFileSync(new URL("../content/photo-swaps-plan.json", import.meta.url), "utf8")) as Record<string, { from: string }[]>;
  for (const p of pages) {
    const own = photosOn(p.doc);
    assert.deepEqual((plan[p.path] ?? []).map((x) => x.from), own, p.path);
    if (!own.length) continue;
    const swapped = applyPhotoSwaps(p.doc, own.map((from, i) => ({ key: `k${i}`, from, image: SWAP })));
    assert.deepEqual(photosOn(swapped), [], p.path);
  }
});
