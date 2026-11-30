import { Img } from "@/components/eb/Img";
import { Icon, type IconValue } from "@/components/eb/Icon";
import { Rich } from "@/components/eb/Rich";
import type {
  Img as ImgT,
  Rich as RichT,
  SiteSettings,
  Templates,
} from "@/lib/types";
import { BRAND_LINE, TAGLINE } from "@/lib/data/site";
import { footerModel, navModel } from "./model";
import { Btn, Phone, phoneParts } from "./ui";

/* Call-to-action band + dark footer (brand, link columns from the CMS footer, contact, social). */
export function Footer({
  templates,
  settings,
  icons,
}: {
  templates: Templates;
  settings: SiteSettings;
  icons: Record<string, string>;
}) {
  const f = footerModel(templates);
  const { cta, logo } = navModel(templates);
  const tel = phoneParts(settings.phone);
  const logoImg = logo as ImgT | undefined;
  return (
    <footer className="v2-dark relative overflow-hidden bg-ink text-white/70">
      <div
        className="v2-glow pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-60"
        aria-hidden="true"
      />
      <div
        className="v2-grid-bg pointer-events-none absolute inset-0 opacity-60"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-5 pt-20 lg:px-8">
        <div
          className="v2-footer-cta flex flex-col items-start justify-between gap-8 rounded-[1.25rem] border border-white/10 bg-gradient-to-br from-navy-2 to-navy p-8 md:flex-row md:items-center md:p-12"
          data-reveal
        >
          <div>
            <p className="v2-eyebrow">{BRAND_LINE}</p>
            <p className="v2-h2 mt-3">{TAGLINE}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Btn href={cta.href}>{cta.label}</Btn>
            <a href={tel.href} className="v2-btn v2-btn-ghost">
              <Phone />
              {tel.label}
            </a>
          </div>
        </div>

        <div className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            {logoImg ? (
              <Img
                img={{
                  ...logoImg,
                  dw: 210,
                  dh: Math.round(
                    (210 * (logoImg.height ?? 66)) / (logoImg.width ?? 768),
                  ),
                  sizes: "210px",
                }}
                className="h-auto w-[200px]"
              />
            ) : null}
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              {BRAND_LINE}
            </p>
            {f.about ? (
              <div className="v2-prose mt-5 max-w-sm !text-[0.95rem]">
                <Rich value={f.about as RichT} />
              </div>
            ) : null}
            {f.social.length ? (
              <div className="mt-6 flex gap-2.5">
                {f.social.map((s) => (
                  <a
                    key={s.network}
                    href={s.link!.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={s.label.replace(/-f$/, "")}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/80 transition hover:border-brand hover:text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current"
                  >
                    <Icon value={s.icon as IconValue} icons={icons} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
          {f.linkColumns.map((c) => (
            <div key={c.title}>
              <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                {c.title}
              </p>
              <ul className="mt-5 space-y-2.5">
                {c.items.map((i) => (
                  <li key={i.text}>
                    <a
                      href={i.link?.href ?? "#"}
                      className="text-[0.95rem] transition hover:text-white"
                    >
                      {i.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              {f.contact?.title || "Contact"}
            </p>
            <ul className="mt-5 space-y-3 text-[0.95rem]">
              {(f.contact?.items ?? []).map((i) => (
                <li key={i.text}>
                  {i.link?.href ? (
                    <a
                      href={/^tel:/.test(i.link.href) ? tel.href : i.link.href}
                      className="hover:text-white"
                    >
                      {i.text}
                    </a>
                  ) : (
                    i.text
                  )}
                </li>
              ))}
            </ul>
            {f.hasReviews ? (
              <div className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="font-display text-2xl font-bold text-white">
                  5.0
                </span>
                <span>
                  <span
                    className="block text-sm tracking-widest text-amber-400"
                    aria-hidden="true"
                  >
                    ★★★★★
                  </span>
                  <span className="block text-xs text-white/60">
                    Google Reviews
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-7 text-sm md:flex-row md:items-center md:justify-between">
          <div className="v2-prose !text-sm [&_p]:!m-0">
            {f.copyright ? <Rich value={f.copyright as RichT} /> : null}
          </div>
          <a href="/privacy-policy/" className="hover:text-white">
            Privacy Policy
          </a>
        </div>
        <p className="v2-wordmark -mb-[0.12em] overflow-hidden" aria-hidden="true">
          TTR Technology
        </p>
      </div>
    </footer>
  );
}
