// Staging build (Vercel, see vercel.json): the two versions of the redesign in one site.
//   /        the first version
//   /clean/  the cleaner second version (lib/design.ts, CLEAN)
// The site is built twice with `npm run build`; the pages of the second build are copied under
// out/clean/ with their page links pointing inside /clean/, and its hashed scripts and styles are
// merged into out/_next. Pictures, fonts and other files are the same in both and are kept once.
// The live build runs `npm run build` alone: GitHub Actions for SiteGround, or this script on Vercel
// once the domain is on the project (LIVE below).
import { execSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = "out";
const FIRST = "out-first";
const PREFIX = "/clean";

function build(variant) {
  const env = { ...process.env, DESIGN_VARIANT: variant };
  try {
    execSync("npm run build", { stdio: "inherit", env });
  } catch {
    // (a first run can stop on a notice from the framework; the second passes)
    execSync("npm run build", { stdio: "inherit", env });
  }
}

async function htmlFiles(dir, rel = "") {
  const found = [];
  for (const e of await readdir(path.join(dir, rel), { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isDirectory()) {
      // files that are the same in both builds, and the CMS (kept from the first build)
      if (rel === "" && ["_next", "_img", "images", "fonts", "video", "brand", "vendor", "wp-content", "cms"].includes(e.name)) continue;
      found.push(...(await htmlFiles(dir, r)));
    } else if (e.name.endsWith(".html")) found.push(r);
  }
  return found;
}

// A link to a page of this site (not a file, not the CMS, not already inside /clean/).
const SHARED = /^\/(?:_next|_img|images|fonts|video|brand|vendor|wp-content|cms|clean)(?:\/|$)/;
// The file test looks at the path alone: a page link may carry a file address in its query (`?selected_pdf=….pdf`).
const isPage = (href) => href.startsWith("/") && !href.startsWith("//") && !SHARED.test(href) && !/\.[a-z0-9]{2,5}$/i.test(href.split(/[?#]/)[0]);
const prefixLinks = (html) => html.replace(/\b(href|action)="(\/[^"]*)"/g, (m, attr, href) => (isPage(href) ? `${attr}="${PREFIX}${href}"` : m));

// The live site on Vercel (see `isLive` in lib/site.ts): the first version alone, at /.
const LIVE =
  process.env.LIVE === "1" ||
  (process.env.LIVE !== "0" && process.env.VERCEL_ENV === "production" && /(^|\.)ttrtechnology\.com$/i.test(process.env.VERCEL_PROJECT_PRODUCTION_URL ?? ""));
if (LIVE) {
  build("");
  console.log("[build-staging] live build: the first version alone");
  process.exit(0);
}

build("");
await rm(FIRST, { recursive: true, force: true });
await rename(OUT, FIRST);

build("clean");
const pages = await htmlFiles(OUT);
for (const rel of pages) {
  const to = path.join(FIRST, PREFIX, rel);
  await mkdir(path.dirname(to), { recursive: true });
  await writeFile(to, prefixLinks(await readFile(path.join(OUT, rel), "utf8")));
}
await cp(path.join(OUT, "_next"), path.join(FIRST, "_next"), { recursive: true, force: false, errorOnExist: false });
await rm(OUT, { recursive: true, force: true });
await rename(FIRST, OUT);
console.log(`[build-staging] first version at /, cleaner version at ${PREFIX}/ (${pages.length} pages)`);
