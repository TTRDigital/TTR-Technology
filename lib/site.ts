/**
 * Public site URL, used for canonical links, the sitemap, schema and Open
 * Graph.
 */
/**
 * The live site, when Vercel hosts it (ttrtechnology.com points to the Vercel project,
 * Dec 2026): every Vercel build of the first version is the live build. LIVE=0 turns a build
 * back into a preview; LIVE=1 forces the live build anywhere. The cleaner version
 * (DESIGN_VARIANT=clean) stays a preview. Keep in sync with scripts/build-staging.mjs.
 */
export const isLive =
  process.env.LIVE === "1" || (process.env.LIVE !== "0" && !!process.env.VERCEL && process.env.DESIGN_VARIANT !== "clean");

/**
 * A preview build (STAGING=1, or a Vercel build that is not the live one): kept out of search
 * engines and without the Google tags.
 */
export const isPreview = process.env.STAGING === "1" || (!!process.env.VERCEL && !isLive);

/**
 * The address Vercel serves the site at: www.ttrtechnology.com (the bare domain answers with a 308 to it). Canonicals, the
 * sitemap, schema and Open Graph must name this address, not the bare domain, or every canonical points at a redirect
 * (TTR-5612: 146 sitemap addresses did not answer 200). A constant on purpose (Ben, Dec 28): no environment variable can
 * send the canonicals back to the bare domain.
 */
export const siteUrl = "https://www.ttrtechnology.com";

/** Page paths get the trailing slash the static export uses (/about-us/); files (/sitemap.xml) do not. */
export const absoluteUrl = (path = "/") => {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${p.endsWith("/") || /\.[a-z0-9]+$/i.test(p) || p.includes("?") ? p : `${p}/`}`;
};
