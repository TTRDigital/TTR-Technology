import "server-only";

import { draftMode } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/**
 * Fetch published content from Sanity's API CDN.
 *
 * - Runs at build time only (static export): publishing in Sanity starts a
 *   rebuild + upload (.github/workflows/deploy-siteground.yml).
 * - Server mode (SITE_SERVER=1, next.config.ts): published reads are cached and tagged
 *   "sanity" plus the given tags, which the signed Sanity webhook at /api/revalidate refreshes;
 *   in draft mode (turned on only by a signed /api/preview link) drafts are read with the
 *   read token (SANITY_READ_TOKEN), never cached.
 * - Never throws: returns null on any failure so pages fall back to
 *   lib/content.ts defaults and the site keeps working.
 */
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
  tags: string[] = [],
): Promise<T | null> {
  if (!projectId) return null;
  const server = process.env.SITE_SERVER === "1";
  // The read token is only ever used in draft mode, which only a correctly signed /api/preview link (PREVIEW_SECRET) can turn on.
  const draft = server && !!process.env.PREVIEW_SECRET && !!process.env.SANITY_READ_TOKEN && (await isDraftMode());

  const search = new URLSearchParams({ query, perspective: draft ? "drafts" : "published" });
  for (const [key, value] of Object.entries(params)) {
    search.set(`$${key}`, JSON.stringify(value));
  }
  // SANITY_API_URL points the build at another API host (used to test the
  // queries against a local mock of the seeded dataset); normally unset.
  const host = process.env.SANITY_API_URL?.replace(/\/$/, "") || `https://${projectId}.${draft ? "api" : "apicdn"}.sanity.io`;
  const url = `${host}/v${apiVersion}/data/query/${dataset}?${search}`;

  try {
    const res = await fetch(
      url,
      draft
        ? { cache: "no-store", headers: { Authorization: `Bearer ${process.env.SANITY_READ_TOKEN}` } }
        : server
          ? { cache: "force-cache", next: { tags: [...new Set(["sanity", ...tags])] } }
          : { cache: "force-cache" },
    );
    if (!res.ok) {
      console.warn(`[sanity] ${res.status} for query tags=${tags.join(",")}`);
      return null;
    }
    const json = (await res.json()) as { result?: T };
    return json.result ?? null;
  } catch (error) {
    console.warn("[sanity] fetch failed, using fallbacks", error);
    return null;
  }
}

// draftMode() throws outside a request (generateStaticParams at build time): there is no draft there, so read published content.
export async function isDraftMode(): Promise<boolean> {
  if (process.env.SITE_SERVER !== "1") return false;
  try {
    return (await draftMode()).isEnabled;
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}
