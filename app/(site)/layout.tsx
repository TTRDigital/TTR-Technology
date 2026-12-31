import "@ttr/design-styles";
import { getSettings } from "@/lib/content";
import { businessSchema } from "@/lib/schema";
import { runtimeScript } from "@/lib/runtime-script";
import { JsonLd } from "@/components/eb/JsonLd";
import { GA_ID, GTM_ID, TTR_OS_BAR, TTR_OS_TRACKER } from "@/lib/data/site";
import { isDraftMode } from "@/lib/sanity/fetch";

/** Site-wide: styles, the one Organization entity and the small runtime (which also loads the Google tags). */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const s = await getSettings();
  // The editing bar: staging builds, and a draft preview opened from TTR OS (server mode).
  const bar = TTR_OS_BAR ?? ((await isDraftMode()) ? "https://ttr-portal.vercel.app/api/site/notes/bar" : null);
  return (
    <>
      <JsonLd data={businessSchema(s)} />
      {children}
      {GTM_ID ? (
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
        </noscript>
      ) : null}
      <script async src={TTR_OS_TRACKER.src} data-site={TTR_OS_TRACKER.site} />
      {bar ? <script defer src={bar} /> : null}
      <script id="ttr-runtime" dangerouslySetInnerHTML={{ __html: runtimeScript({ gtm: GTM_ID, ga: GA_ID }) }} />
    </>
  );
}
