import type { ReactNode } from "react";
import type { SiteSettings, Templates } from "@/lib/types";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Arrow } from "./ui";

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
  return (
    <div className="v2 min-h-screen bg-white font-sans text-body antialiased">
      <a className="v2-skip" href="#content">
        Skip to content
      </a>
      <Header templates={templates} phone={settings.phone} path={path} />
      {children}
      <Footer templates={templates} settings={settings} icons={icons} path={path} />
    </div>
  );
}

/* A simple dark title band + text, for pages without a designed layout (privacy policy, 404).
   A page with no text of its own shows the pages under it as a menu (Resources), or just its title. */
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
      <section className="v2-hero v2-dark">
        <div className="mx-auto w-full max-w-[78rem] px-5 pb-14 pt-32 lg:px-8 lg:pb-16 lg:pt-40">
          <h1 className="v2-h1 max-w-4xl">{title}</h1>
        </div>
      </section>
      {empty && links?.length ? (
        <section className="v2-sec bg-white">
          <div className="@container mx-auto w-full max-w-[78rem] px-5 lg:px-8">
            <div className="v2-cells grid @xl:grid-cols-2">
              {links.map((l) => (
                <a key={l.href} href={l.href} className="v2-tile !py-6 text-lg">
                  {l.label}
                  <Arrow />
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : empty ? null : (
        <section className="v2-sec bg-white">
          <div className="v2-prose v2-article mx-auto max-w-3xl px-5 lg:px-8">{children}</div>
        </section>
      )}
    </main>
  );
}
