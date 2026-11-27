/**
 * The redesigned site ("v2", Nov 2026). It is used on preview/staging builds (Vercel, or
 * STAGING=1) and wherever DESIGN=v2; DESIGN=v1 forces the current design. The live
 * SiteGround build keeps the current (live-site) design until v2 is approved: then set
 * DESIGN=v2 for that build too (repository variable, see the deploy workflow).
 * Keep in sync with the stylesheet switch in next.config.ts.
 */
export const V2 = process.env.DESIGN === "v2" || (process.env.DESIGN !== "v1" && (!!process.env.VERCEL || process.env.STAGING === "1"));
