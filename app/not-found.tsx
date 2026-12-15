import "@ttr/design-styles";
import { getTemplates, getPosts, getSettings, icons } from "@/lib/content";
import { V2 } from "@/lib/design";
import { V2Frame, V2Plain } from "@/components/v2/Frame";
import { Btn } from "@/components/v2/ui";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { runtimeScript } from "@/lib/runtime-script";
import { GA_ID, GTM_ID, TTR_OS_TRACKER } from "@/lib/data/site";

export const metadata = { title: { absolute: "Page not found | TTR Technology" }, robots: { index: false } };

/* Served with a real 404 status (.htaccess ErrorDocument), with the site's header and footer. */
export default async function NotFound() {
  const [templates, posts, settings] = await Promise.all([getTemplates(), getPosts(), getSettings()]);
  const runtime = (
    <>
      <script async src={TTR_OS_TRACKER.src} data-site={TTR_OS_TRACKER.site} />
      <script id="ttr-runtime" dangerouslySetInnerHTML={{ __html: runtimeScript({ gtm: GTM_ID, ga: GA_ID, osForm: TTR_OS_TRACKER.form, osKey: TTR_OS_TRACKER.site }) }} />
    </>
  );
  if (V2)
    return (
      <>
        <V2Frame templates={templates} settings={settings} icons={icons}>
          <V2Plain title="The page can’t be found.">
            <p>It looks like nothing was found at this location.</p>
            <p>
              <Btn href="/">Back to the home page</Btn>
            </p>
          </V2Plain>
        </V2Frame>
        {runtime}
      </>
    );
  return (
    <>
      <SiteFrame className="error404 wp-custom-logo wp-embed-responsive wp-theme-hello-elementor jkit-color-scheme hello-elementor-default elementor-default elementor-kit-7" templates={templates} ctx={{ posts, icons, templates: templates.templates }}>
        <main id="content" className="site-main">
          <div className="page-header">
            <h1 className="entry-title">The page can’t be found.</h1>
          </div>
          <div className="page-content">
            <p>It looks like nothing was found at this location.</p>
          </div>
        </main>
      </SiteFrame>
      {runtime}
    </>
  );
}
