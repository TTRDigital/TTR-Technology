import { isPreview } from "@/lib/site";
import type { SiteSettings } from "@/lib/types";

/**
 * Business details, from the live site only (footer, contact block, logo).
 * Used for the site-wide Organization / LocalBusiness schema; editable in /cms
 * (Site settings).
 */
export const fallbackSettings: SiteSettings = {
  name: "TTR Technology",
  legalName: "TTR Technology",
  description:
    "At TTR Technology, we are committed to delivering resilient, secure, and straightforward solutions that empower you to thrive in today’s digital landscape.",
  phone: "(866)-217-7225",
  street: "4000 Legato Road, Suite 1100",
  city: "Fairfax",
  region: "VA",
  postalCode: "22033",
  country: "US",
  mapsUrl: "https://maps.app.goo.gl/ZSEjEFsCGvKquq1a8",
  logo: { src: "/images/2025/05/TTR-Technology-logo.png", alt: "TTR Technology logo", width: 768, height: 66 },
  social: [
    { label: "Facebook", href: "https://www.facebook.com/ttrtechnologyinc" },
    { label: "Instagram", href: "https://www.instagram.com/ttrtechnology" },
    { label: "LinkedIn", href: "http://www.linkedin.com/company/ttrtechnology/" },
    { label: "X", href: "http://www.twitter.com/TTRTechnology01" },
    { label: "YouTube", href: "https://www.youtube.com/@TTRTECHNOLOGY" },
  ],
};

/** Google Tag Manager container and Google tag (Site Kit) the live site uses; off on preview builds (`isPreview` in lib/site.ts), so testing there stays out of the analytics. */
const PREVIEW = isPreview;
export const GTM_ID = PREVIEW ? "" : (process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-NP26ZWXW");
export const GA_ID = PREVIEW ? "" : (process.env.NEXT_PUBLIC_GA_ID ?? "GT-PLWZ36P4");
/** Brand line and tagline from the client's navigation / Trust one-pagers (Nov 2026), used by the redesign. */
export const BRAND_LINE = "Unified Technology Solutions";
export const TAGLINE = "Manage. Protect. Transform.";

/** TTR OS tracker (page views, calls, form leads and the lead alerts). The key is public, it only says which site the visits belong to. */
export const TTR_OS_TRACKER = {
  src: "https://ttr-portal.vercel.app/api/site/script/0e7b6ee7790a",
  site: "YcFS7e2DNCXrNskZcC405Q",
};

/**
 * TTR OS's editing bar (Suggest a change, Edit your website; TTR-585, TTR-6226): staging builds only (Vercel previews and STAGING=1), never the live
 * SiteGround build. It does nothing without the review token from the client's private link.
 */
export const TTR_OS_BAR = process.env.VERCEL_ENV === "preview" || process.env.STAGING === "1" ? "https://ttr-portal.vercel.app/api/site/notes/bar" : null;
