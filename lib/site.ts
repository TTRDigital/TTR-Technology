/**
 * Public site URL, used for canonical links, the sitemap, schema and Open
 * Graph. NEXT_PUBLIC_SITE_URL overrides the default.
 */
/**
 * The live site, when Vercel hosts it: the project's production deployment once
 * ttrtechnology.com is one of its domains (Vercel > Settings > Domains), or LIVE=1.
 * LIVE=0 keeps a production deployment a preview. Keep in sync with scripts/build-staging.mjs.
 */
export const isLive =
  process.env.LIVE === "1" ||
  (process.env.LIVE !== "0" && process.env.VERCEL_ENV === "production" && /(^|\.)ttrtechnology\.com$/i.test(process.env.VERCEL_PROJECT_PRODUCTION_URL ?? ""));

/**
 * A preview build (Vercel before go-live, or STAGING=1): kept out of search engines and without
 * the Google tags. The live site is built by GitHub Actions for SiteGround, or by Vercel (isLive).
 */
export const isPreview = process.env.STAGING === "1" || (!!process.env.VERCEL && !isLive);

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://ttrtechnology.com").replace(/\/$/, "");

/** Page paths get the trailing slash the static export uses (/about-us/); files (/sitemap.xml) do not. */
export const absoluteUrl = (path = "/") => {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${p.endsWith("/") || /\.[a-z0-9]+$/i.test(p) || p.includes("?") ? p : `${p}/`}`;
};
