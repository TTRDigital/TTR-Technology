import type { ReactNode } from "react";
import type { SiteSettings, Templates } from "@/lib/types";
import { Header } from "./Header";
import { Footer } from "./Footer";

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
      <Footer templates={templates} settings={settings} icons={icons} />
    </div>
  );
}

/* A simple dark title band + text, for pages without a designed layout (privacy policy, 404). */
export function V2Plain({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main id="content">
      <section className="v2-dark relative overflow-hidden bg-ink pb-16 pt-36 md:pt-44">
        <div
          className="v2-glow pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="v2-grid-bg pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl px-5 lg:px-8">
          <h1 className="v2-h1">{title}</h1>
        </div>
      </section>
      <section className="bg-white py-16 md:py-20">
        <div className="v2-prose mx-auto max-w-4xl px-5 lg:px-8">
          {children}
        </div>
      </section>
    </main>
  );
}
