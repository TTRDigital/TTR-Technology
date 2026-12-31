/**
 * Writes content/photo-swaps-plan.json: each page's own built-in photos (lib/photo-swaps.ts photosOn), for TTR OS's seed of the photoSwaps documents
 * (TTR-6226). Run: node --experimental-strip-types --no-warnings scripts/photo-swaps-plan.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { photosOn } from "../lib/photo-swaps.ts";

type P = { path: string; doc: unknown };
const pages = JSON.parse(readFileSync(new URL("../lib/data/pages.json", import.meta.url), "utf8")) as P[];
// The same shape as the other sites' plans: { "/path/": [{ from, file }] } (file: the public file TTR OS shows as the current photo).
const plan: Record<string, { from: string; file: string }[]> = {};
for (const p of [...pages].sort((a, b) => a.path.localeCompare(b.path))) {
  const photos = photosOn(p.doc);
  if (photos.length) plan[p.path] = photos.map((from) => ({ from, file: from }));
}
writeFileSync(new URL("../content/photo-swaps-plan.json", import.meta.url), JSON.stringify(plan, null, 1) + "\n");
console.log(`${Object.keys(plan).length} pages, ${Object.values(plan).reduce((n, l) => n + l.length, 0)} photos`);
