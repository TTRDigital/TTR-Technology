import { Img } from "@/components/eb/Img";
import type { Templates } from "@/lib/types";
import { navModel } from "./model";
import { Arrow, Btn, Chevron, Phone, phoneParts } from "./ui";
import { TAGLINE } from "@/lib/data/site";

/* Sticky glass header: Services mega menu, dropdowns, phone + call to action; a drawer on phones
   (opened by the runtime: [data-v2-burger] toggles html.v2-menu-open). */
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
  const active = (href?: string) => !!path && !!href && href === path;
  return (
    <header className="fixed inset-x-0 top-0 z-50" data-v2-header>
      <div className="mx-auto flex h-[84px] max-w-[84rem] items-center justify-between gap-6 px-5 lg:px-8">
        <a href="/" className="flex shrink-0 items-center" aria-label="TTR Technology home">
          {logo ? (
            <Img
              img={{ ...logo, dw: 210, dh: Math.round((210 * (logo.height ?? 66)) / (logo.width ?? 768)), sizes: "210px" }}
              eager
              className="h-auto w-[168px] lg:w-[196px]"
            />
          ) : (
            <span className="text-xl font-semibold text-white">TTR Technology</span>
          )}
        </a>

        <nav aria-label="Main" className="hidden h-full items-stretch lg:flex">
          {groups.map((g) => (
            <div key={g.label} className="v2-nav-item relative flex items-stretch">
              <button type="button" className="v2-nav-link">
                {g.label}
                <Chevron />
              </button>
              {g.columns ? (
                <div className="v2-nav-panel absolute left-1/2 top-full w-[800px] -translate-x-1/2 pt-2">
                  <div className="grid grid-cols-[1fr_1fr_248px] gap-6 rounded-[1.25rem] border border-line bg-paper p-6 shadow-[0_30px_70px_-30px_rgba(5,13,27,0.5)]">
                    {g.columns.map((c) => (
                      <div key={c.title}>
                        <p className="v2-eyebrow v2-eyebrow-plain mb-3 px-3">{c.title}</p>
                        <ul>
                          {c.links.map((l) => (
                            <li key={l.href + l.label}>
                              <a href={l.href} className="v2-menu-link" aria-current={active(l.href) ? "page" : undefined}>
                                {l.label}
                                <Arrow />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <div className="v2-dark flex flex-col justify-between rounded-[1rem] bg-navy p-5">
                      <div>
                        <p className="text-lg font-semibold leading-snug text-white">{cta.label}</p>
                        <p className="mt-2 text-sm text-white/70">{TAGLINE}</p>
                      </div>
                      <div className="mt-6 space-y-3">
                        <Btn href={cta.href} className="v2-btn-sm w-full">
                          Get started
                        </Btn>
                        <a href={tel.href} className="flex items-center justify-center gap-2 text-sm text-white/80 hover:text-white">
                          <Phone />
                          {tel.label}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="v2-nav-panel absolute left-0 top-full w-72 pt-2">
                  <ul className="rounded-[1.25rem] border border-line bg-paper p-2 shadow-[0_30px_70px_-30px_rgba(5,13,27,0.5)]">
                    {(g.links ?? []).map((l) => (
                      <li key={l.href + l.label}>
                        <a href={l.href} className="v2-menu-link" aria-current={active(l.href) ? "page" : undefined}>
                          {l.label}
                          <Arrow />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <a href={tel.href} className="hidden items-center gap-2 text-[0.9375rem] font-medium text-white/85 hover:text-white xl:flex">
            <Phone className="text-brand-2" />
            {tel.label}
          </a>
          <Btn href={cta.href} className="v2-btn-accent v2-btn-sm hidden sm:inline-flex">
            {cta.label}
          </Btn>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/30 text-white lg:hidden"
            aria-label="Menu"
            aria-expanded="false"
            aria-controls="v2-drawer"
            data-v2-burger
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div id="v2-drawer" className="v2-drawer h-[calc(100dvh-84px)] overflow-y-auto border-t border-white/10 bg-ink px-5 pb-10 lg:hidden">
        {groups.map((g) => (
          <details key={g.label} className="border-b border-white/10">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-lg font-semibold text-white [&::-webkit-details-marker]:hidden">
              {g.label}
              <Chevron />
            </summary>
            <div className="pb-4">
              {(g.columns ?? [{ title: "", links: g.links ?? [] }]).map((c) => (
                <div key={c.title || g.label} className="mb-3">
                  {c.title ? <p className="v2-eyebrow v2-eyebrow-plain mb-1.5 mt-2 !text-brand-2">{c.title}</p> : null}
                  {c.links.map((l) => (
                    <a key={l.href + l.label} href={l.href} className="block py-2 text-[1rem] text-white/80 hover:text-white">
                      {l.label}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}
        <div className="mt-8 space-y-3">
          <Btn href={cta.href} className="v2-btn-accent w-full">
            {cta.label}
          </Btn>
          <a href={tel.href} className="v2-btn w-full border-white/30 text-white">
            <Phone className="text-brand-2" />
            {tel.label}
          </a>
        </div>
      </div>
    </header>
  );
}
