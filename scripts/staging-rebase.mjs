/*
 * Staging copy only (GitHub Pages serves the site under /<repository>/):
 * prefixes every site-relative address in the exported pages with BASE_PATH,
 * tells search engines to stay away, and adds what GitHub Pages needs.
 * Usage: BASE_PATH=/TTR-Technology node scripts/staging-rebase.mjs   (after `npm run build`)
 */
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("out");
const BASE = (process.env.BASE_PATH ?? "").replace(/\/$/, "");
if (!BASE.startsWith("/")) throw new Error("Set BASE_PATH, e.g. /TTR-Technology");

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (["_next", "cms", "_img", "images", "fonts", "wp-content", "video", "brand", "vendor"].includes(e.name) && dir === OUT) continue;
      yield* walk(full);
    } else if (e.name.endsWith(".html")) yield full;
  }
}

// A "/" that starts an address: after a quote, "(", "=", "," or whitespace, followed by a
// path character (not "//", not a closing tag "</", not text such as "24/7" or " / ").
const SITE_PATH = /(?<=["'(=,\s])\/(?=[A-Za-z0-9_])/g;
let files = 0;
for await (const file of walk(OUT)) {
  let html = await readFile(file, "utf8");
  html = html.replace(SITE_PATH, `${BASE}/`).replaceAll("url(&quot;/", `url(&quot;${BASE}/`);
  html = html.replace(/<meta name="robots" content="[^"]*"\s*\/?>/g, "");
  html = html.replace("<head>", '<head><meta name="robots" content="noindex, nofollow"/>');
  await writeFile(file, html);
  files++;
}
// GitHub Pages ignores .htaccess: the old addresses it redirects (simple one-to-one rules)
// get a small redirect page, so links in the content still lead somewhere on staging.
function expand(p) {
  const m = p.match(/^([\w/-]*)\((.+)\)([\w/-]*)$/);
  if (!m) return /^[\w/-]+$/.test(p) ? [p] : [];
  const alts = []; let depth = 0, cur = "";
  for (const ch of m[2]) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "|" && depth === 0) { alts.push(cur); cur = ""; } else cur += ch; }
  alts.push(cur);
  return alts.flatMap((a) => { const o = a.match(/^([\w-]*)\(([\w-]+)\)\?$/); return o ? [o[1], o[1] + o[2]] : /^[\w-]+$/.test(a) ? [a] : []; }).map((a) => m[1] + a + m[3]);
}
let stubs = 0;
const rules = (await readFile(path.join(OUT, ".htaccess"), "utf8")).matchAll(/^\s*RewriteRule \^(.+?)\/\?\$ https:\/\/%\{HTTP_HOST\}(\/[^ ]*) \[R=301/gm);
for (const [, pattern, target] of rules) {
  for (const from of expand(pattern)) {
    const dir = path.join(OUT, from);
    if (await access(path.join(dir, "index.html")).then(() => true, () => false)) continue;
    const to = BASE + target;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${to}"><a href="${to}">${to}</a>`);
    stubs++;
  }
}
console.log(`[staging] ${stubs} redirect pages for old addresses`);
await writeFile(path.join(OUT, ".nojekyll"), "");
await writeFile(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");
console.log(`[staging] ${files} pages rebased to ${BASE}/`);
