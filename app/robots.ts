import type { MetadataRoute } from "next";
import { absoluteUrl, isPreview } from "@/lib/site";

export const dynamic = "force-static";

// Everything is open to crawlers except the CMS studio (a preview build is closed entirely).
export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cms/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
