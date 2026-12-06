import type { ReactNode } from "react";
import type { SiteSettings, Templates } from "@/lib/types";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Arrow, Phone, phoneParts } from "./ui";
import { navModel } from "./model";
import { CLEAN } from "@/lib/design";
import { BRAND_LINE, TAGLINE } from "@/lib/data/site";

/* The redesign's page frame: skip link, glass header, page, footer. */
export function V2Frame({
  templates,
  settings,
  icons,
  path,
  children,
}: {
  templates: Templates;
  settings: SiteSettings;
  icons: Record<string, string>;
  path?: string;
  children: ReactNode;
}) {
  const { cta } = navModel(templates);
  const tel = phoneParts(settings.phone);
  return (
    <div className={`v2 min-h-screen font-sans text-body antialiased${CLEAN ? " v2-clean" : ""}`}>
      <a className="v2-skip" href="#content">
        Skip to content
      </a>
      <Header templates={templates} phone={settings.phone} path={path} />
      {children}
      <Footer templates={templates} settings={settings} icons={icons} path={path} />
      {path === cta.href || CLEAN ? null : (
        <a href={cta.href} className="v2-btn v2-btn-accent v2-btn-sm v2-float">
          {cta.label}
        </a>
      )}
      {/* phones: both ways to get in touch stay at the bottom of the screen (the number and the form) */}
      <div className="v2-mbar" role="group" aria-label="Contact">
        <a href={tel.href} className="v2-mbar-call">
          <Phone />
          {tel.label}
        </a>
        {path === cta.href ? null : (
          <a href={cta.href} className="v2-mbar-form">
            {cta.label}
          </a>
        )}
      </div>
    </div>
  );
}

/* A light title band + text, for pages without a designed layout (privacy policy, 404).
   A page with no text of its own shows the pages under it as links (Resources), or just its title. */
export function V2Plain({
  title,
  children,
  empty,
  links,
}: {
  title: string;
  children: ReactNode;
  empty?: boolean;
  links?: { href: string; label: string }[];
}) {
  return (
    <main id="content">
      <section className="border-b border-line" data-hero="light">
        <div className="container-x grid grid-cols-12 items-end gap-x-6 gap-y-8 pb-12 pt-[calc(var(--header-h)+3rem)] md:pb-16 md:pt-[calc(var(--header-h)+5rem)]">
          <h1 className="display-xl col-span-12 max-w-[16ch] lg:col-span-7">{title}</h1>
          <p className="lead col-span-12 max-w-[30ch] text-fg-muted lg:col-span-4 lg:col-start-9 lg:pb-3">
            {BRAND_LINE}. {TAGLINE}
          </p>
        </div>
      </section>
      {empty && links?.length ? (
        <section className="py-section">
          <div className="container-x">
            <div className="v2-pills v2-pills-lg">
              {links.map((l) => (
                <a key={l.href} href={l.href} className="v2-pill">
                  {l.label}
                  <Arrow />
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : empty ? null : (
        <section className="py-section">
          <div className="container-x">
            <div className="v2-prose v2-article max-w-[44rem]">{children}</div>
          </div>
        </section>
      )}
    </main>
  );
}
