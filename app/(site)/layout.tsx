import "@ttr/design-styles";
import { getSettings } from "@/lib/content";
import { businessSchema } from "@/lib/schema";
import { runtimeScript } from "@/lib/runtime-script";
import { JsonLd } from "@/components/eb/JsonLd";
import { GA_ID, GTM_ID, TTR_OS_TRACKER } from "@/lib/data/site";

/** Site-wide: styles, the one Organization entity and the small runtime (which also loads the Google tags). */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const s = await getSettings();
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
      <script id="ttr-runtime" dangerouslySetInnerHTML={{ __html: runtimeScript({ gtm: GTM_ID, ga: GA_ID, osForm: TTR_OS_TRACKER.form, osKey: TTR_OS_TRACKER.site }) }} />
    </>
  );
}
