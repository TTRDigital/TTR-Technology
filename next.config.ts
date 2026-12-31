import type { NextConfig } from "next";

/*
 * Static export for SiteGround (Apache) hosting: `npm run build` writes plain
 * HTML/CSS/JS to `out/`, which goes into public_html.
 *
 * What a static host has no Node server for lives elsewhere:
 * - redirects, security headers (CSP), caching, the 404 status: public/.htaccess
 * - images: WebP copies made before the build by scripts/optimize-images.mjs,
 *   picked by lib/image-loader.ts
 * - CMS updates: rebuild and upload (.github/workflows/deploy-siteground.yml),
 *   started by a push, a Sanity webhook or the "Run workflow" button
 */
// Which design's stylesheet the pages load (see lib/design.ts): the redesign ("v2") on
// preview/staging builds, the live-site design otherwise.
const V2 = process.env.DESIGN === "v2" || (process.env.DESIGN !== "v1" && (!!process.env.VERCEL || process.env.STAGING === "1"));
// Server mode (SITE_SERVER=1): a normal Next.js app instead of the static export, for the draft preview TTR OS sends
// (/api/preview), Sanity's publish webhook (/api/revalidate) and the form handler (/api/contact). Files named *.server.ts(x) exist only
// there. Without SITE_SERVER every build is the static export it was, so the live site doesn't change.
const SERVER = process.env.SITE_SERVER === "1";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: { "@ttr/design-styles": V2 ? "./app/globals-v2.css" : "./app/globals.css" },
  },
  output: SERVER ? undefined : "export",
  pageExtensions: SERVER ? ["server.ts", "server.tsx", "tsx", "ts"] : ["tsx", "ts"],
  // Server mode: proxy.server.ts makes the same slash redirects for pages and lets /api/ routes answer without the slash.
  skipTrailingSlashRedirect: SERVER,
  // /about-us/ -> about-us/index.html, which Apache serves as is (the live URLs end in a slash).
  trailingSlash: true,
  poweredByHeader: false,
  // The shared stylesheet goes into each page's <head>: no render-blocking request
  // before the first paint (about 0.3 s on a phone connection).
  experimental: { inlineCss: true },
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    // Keep in sync with WIDTHS in scripts/optimize-images.mjs.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
    qualities: [75],
  },
};

export default nextConfig;
