/**
 * Public site URL, used for canonical links, the sitemap, schema and Open
 * Graph. NEXT_PUBLIC_SITE_URL overrides the default.
 */
/**
 * A preview build (Vercel, or STAGING=1): kept out of search engines and without the Google tags.
 * The live site is built for SiteGround by GitHub Actions, never on Vercel.
 */
export const isPreview = !!process.env.VERCEL || process.env.STAGING === "1";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://ttrtechnology.com").replace(/\/$/, "");

/** Page paths get the trailing slash the static export uses (/about-us/); files (/sitemap.xml) do not. */
export const absoluteUrl = (path = "/") => {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${p.endsWith("/") || /\.[a-z0-9]+$/i.test(p) || p.includes("?") ? p : `${p}/`}`;
};
