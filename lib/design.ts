/**
 * The redesigned site ("v2", Nov 2026). It is used on preview/staging builds (Vercel, or
 * STAGING=1) and wherever DESIGN=v2; DESIGN=v1 forces the current design. The live
 * SiteGround build keeps the current (live-site) design until v2 is approved: then set
 * DESIGN=v2 for that build too (repository variable, see the deploy workflow).
 * Keep in sync with the stylesheet switch in next.config.ts.
 */
export const V2 = process.env.DESIGN === "v2" || (process.env.DESIGN !== "v1" && (!!process.env.VERCEL || process.env.STAGING === "1"));

/**
 * The second, cleaner version of the redesign (Dec 6 2026: "much cleaner ... a lot of information,
 * a lot of numbers ... make the content shorter"). Staging shows both: the first version at /,
 * this one under /clean/ (scripts/build-staging.mjs builds the site twice and merges them).
 */
export const CLEAN = V2 && process.env.DESIGN_VARIANT === "clean";
