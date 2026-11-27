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
    <header
      className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ink/75 backdrop-blur-xl"
      data-v2-header
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5 lg:px-8">
        <a
          href="/"
          className="flex shrink-0 items-center"
          aria-label="TTR Technology home"
        >
          {logo ? (
            <Img
              img={{
                ...logo,
                dw: 210,
                dh: Math.round(
                  (210 * (logo.height ?? 66)) / (logo.width ?? 768),
                ),
                sizes: "210px",
              }}
              eager
              className="h-auto w-[170px] lg:w-[200px]"
            />
          ) : (
            <span className="font-display text-xl font-bold text-white">
              TTR Technology
            </span>
          )}
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {groups.map((g) => (
            <div key={g.label} className="v2-nav-item relative">
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-full px-4 py-2 text-[0.94rem] font-medium text-white/85 transition hover:bg-white/8 hover:text-white"
              >
                {g.label}
                <Chevron />
              </button>
              {g.columns ? (
                <div className="v2-nav-panel absolute left-1/2 top-full w-[780px] -translate-x-1/2 pt-3">
                  <div className="grid grid-cols-[1fr_1fr_250px] gap-8 rounded-3xl border border-line bg-white p-7 shadow-[0_30px_80px_-30px_rgba(0,21,46,0.45)]">
                    {g.columns.map((c) => (
                      <div key={c.title}>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                          {c.title}
                        </p>
                        <ul className="space-y-0.5">
                          {c.links.map((l) => (
                            <li key={l.href + l.label}>
                              <a
                                href={l.href}
                                className={`group flex items-center justify-between rounded-xl px-3 py-2 text-[0.95rem] font-medium transition hover:bg-mist ${active(l.href) ? "bg-mist text-electric" : "text-navy"}`}
                              >
                                {l.label}
                                <Arrow className="text-brand opacity-0 transition group-hover:opacity-100" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-navy p-5 text-white">
                      <div
                        className="v2-glow pointer-events-none absolute inset-0 opacity-80"
                        aria-hidden="true"
                      />
                      <div className="relative">
                        <p className="font-display text-lg font-bold leading-snug">
                          {cta.label}
                        </p>
                        <p className="mt-2 text-sm text-white/70">{TAGLINE}</p>
                      </div>
                      <div className="relative mt-6 space-y-3">
                        <Btn
                          href={cta.href}
                          className="w-full justify-center !px-4 !py-2.5 text-sm"
                        >
                          Get started
                        </Btn>
                        <a
                          href={tel.href}
                          className="flex items-center justify-center gap-2 text-sm text-white/80 hover:text-white"
                        >
                          <Phone />
                          {tel.label}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="v2-nav-panel absolute left-0 top-full w-72 pt-3">
                  <ul className="rounded-2xl border border-line bg-white p-2 shadow-[0_30px_80px_-30px_rgba(0,21,46,0.45)]">
                    {(g.links ?? []).map((l) => (
                      <li key={l.href + l.label}>
                        <a
                          href={l.href}
                          className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[0.95rem] font-medium transition hover:bg-mist ${active(l.href) ? "bg-mist text-electric" : "text-navy"}`}
                        >
                          {l.label}
                          <Arrow className="text-brand opacity-0 transition group-hover:opacity-100" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={tel.href}
            className="hidden items-center gap-2 text-sm font-medium text-white/80 hover:text-white xl:flex"
          >
            <Phone className="text-brand" />
            {tel.label}
          </a>
          <Btn
            href={cta.href}
            className="hidden !py-2.5 text-sm sm:inline-flex"
          >
            {cta.label}
          </Btn>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-white lg:hidden"
            aria-label="Menu"
            aria-expanded="false"
            aria-controls="v2-drawer"
            data-v2-burger
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div
        id="v2-drawer"
        className="v2-drawer h-[calc(100dvh-72px)] overflow-y-auto border-t border-white/10 bg-ink px-5 pb-10 lg:hidden"
      >
        {groups.map((g) => (
          <details key={g.label} className="border-b border-white/10 py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-lg font-semibold text-white">
              {g.label}
              <Chevron />
            </summary>
            <div className="pb-4">
              {(g.columns ?? [{ title: "", links: g.links ?? [] }]).map((c) => (
                <div key={c.title || g.label} className="mb-3">
                  {c.title ? (
                    <p className="mb-1.5 mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                      {c.title}
                    </p>
                  ) : null}
                  {c.links.map((l) => (
                    <a
                      key={l.href + l.label}
                      href={l.href}
                      className="block rounded-lg py-2 pl-1 text-[0.98rem] text-white/80 hover:text-white"
                    >
                      {l.label}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}
        <div className="mt-6 space-y-3">
          <Btn href={cta.href} className="w-full justify-center">
            {cta.label}
          </Btn>
          <a
            href={tel.href}
            className="flex items-center justify-center gap-2 py-2 text-white/80"
          >
            <Phone className="text-brand" />
            {tel.label}
          </a>
        </div>
      </div>
    </header>
  );
}
