import { Img } from "@/components/eb/Img";
import type { Templates } from "@/lib/types";
import { navModel } from "./model";
import { Phone, phoneParts } from "./ui";

/** The logo with dark lettering, for the light header (made from the live logo; staging only). */
const LOGO_DARK = "/images/v2/logo-dark.png";

/* Header as on the reference site: logo, menu in spaced capitals (with dropdowns), phone, an
   outlined call to action and "Menu", which opens the full-screen menu (the runtime toggles
   html.v2-menu-open). Clear with white text over a photo first screen, light once scrolled. */
export function Header({
  templates,
  phone,
  path,
}: {
  templates: Templates;
  phone: string;
  path?: string;
}) {
  const { groups, cta, logo } = navModel(templates);
  const tel = phoneParts(phone);
  const drawerCols = groups.reduce((n, g) => n + (g.columns?.length ?? 1), 0);
  const active = (href?: string) => !!path && !!href && href === path;
  const logoImg = (src: string, cls: string) =>
    logo ? <Img img={{ ...logo, src, dw: 216, dh: Math.round((216 * (logo.height ?? 66)) / (logo.width ?? 768)), sizes: "216px" }} eager className={cls} /> : null;
  return (
    <header className="v2-header fixed inset-x-0 top-0 z-50 h-header" data-v2-header>
      <div className="container-x flex h-full items-center justify-between gap-6">
        <a href="/" className="shrink-0 py-2" aria-label="TTR Technology, home">
          {logo ? (
            <span className="v2-brand">
              {logoImg(LOGO_DARK, "v2-brand-dark")}
              {logoImg(logo.src, "v2-brand-light")}
            </span>
          ) : (
            <span className="display-s">TTR Technology</span>
          )}
        </a>

        <nav aria-label="Primary" className="hidden h-full items-stretch gap-8 lg:flex">
          {groups.map((g) => (
            // three columns or more: the panel is placed from the header's left edge, so it always fits the window
            <div key={g.label} className={`v2-nav-item flex items-stretch ${g.columns && g.columns.length >= 3 ? "" : "relative"}`}>
              <button type="button" className="v2-nav-link eyebrow">
                <span className="link-underline">{g.label}</span>
              </button>
              {g.columns ? (
                <div className={`v2-nav-panel absolute top-full ${g.columns.length >= 3 ? "v2-nav-panel-wide w-[54rem]" : "left-1/2 w-[34rem] -translate-x-1/2"}`}>
                  <div className={`grid gap-8 border border-line bg-bone p-8 shadow-[0_40px_80px_-40px_rgba(10,26,51,0.55)] ${g.columns.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                    {g.columns.map((c) => (
                      <div key={c.title}>
                        <p className="eyebrow mb-4 text-accent-ink">{c.title}</p>
                        <ul>
                          {c.links.map((l) => (
                            <li key={l.href + l.label}>
                              <a href={l.href} className="v2-menu-link" aria-current={active(l.href) ? "page" : undefined}>
                                {l.label}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="v2-nav-panel absolute left-0 top-full w-72">
                  <ul className="border border-line bg-bone px-6 py-5 shadow-[0_40px_80px_-40px_rgba(10,26,51,0.55)]">
                    {(g.links ?? []).map((l) => (
                      <li key={l.href + l.label}>
                        <a href={l.href} className="v2-menu-link" aria-current={active(l.href) ? "page" : undefined}>
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-4 md:gap-6">
          <a href={tel.href} className="eyebrow link-underline hidden py-1 xl:inline-block">
            {tel.label}
          </a>
          <a href={cta.href} className="v2-btn-box hidden md:inline-block">
            {cta.label}
          </a>
          <button
            type="button"
            className="eyebrow group inline-flex cursor-pointer items-center gap-3 py-2"
            aria-label="Menu"
            aria-expanded="false"
            aria-controls="v2-drawer"
            data-v2-burger
          >
            <span className="hidden sm:inline" aria-hidden="true">
              Menu
            </span>
            <span className="v2-burger-lines" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* full-screen menu: every page of the navigation */}
      <div id="v2-drawer" className="v2-drawer">
        <div className={`container-x grid gap-x-6 gap-y-10 py-10 sm:grid-cols-2 lg:py-16 ${drawerCols >= 5 ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-4"}`}>
          {groups.flatMap((g) =>
            (g.columns ?? [{ title: g.label, links: g.links ?? [] }]).map((c) => (
              <div key={g.label + c.title}>
                <p className="eyebrow mb-4 text-accent-light">{c.title || g.label}</p>
                {c.links.map((l) => (
                  <a key={l.href + l.label} href={l.href} className="v2-drawer-link">
                    {l.label}
                  </a>
                ))}
              </div>
            )),
          )}
        </div>
        <div className="container-x flex flex-wrap items-center gap-4 border-t border-white/15 py-8">
          <a href={cta.href} className="v2-btn bg-white text-basalt hover:bg-accent-light">
            {cta.label}
          </a>
          <a href={tel.href} className="v2-btn border-white/50 text-white hover:bg-white hover:text-basalt">
            <Phone />
            {tel.label}
          </a>
        </div>
      </div>
    </header>
  );
}
