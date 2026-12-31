import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isDraftMode } from "@/lib/sanity/fetch";
import SitePage, { generateMetadata as siteMetadata } from "../../[[...slug]]/page";

/*
 * Server mode only (SITE_SERVER=1, *.server.tsx): the draft preview of any page. proxy.server.ts sends every page here while draft mode
 * is on (a signed /api/preview link), so a page renders on request with Sanity drafts (lib/sanity/fetch.ts), and a draft post that was
 * never prerendered opens too. Without draft mode it is a 404, and it is never indexed.
 */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  if (!(await isDraftMode())) return {};
  return { ...(await siteMetadata(props)), robots: { index: false, follow: false } };
}

export default async function DraftPreview(props: Props) {
  if (!(await isDraftMode())) notFound();
  return <SitePage {...props} />;
}
