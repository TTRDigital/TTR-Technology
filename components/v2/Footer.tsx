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
import { PHOTOS } from "@/lib/v2-visuals";
import { Arrow, Phone, phoneParts } from "./ui";

/* Call-to-action band + dark footer (brand, link columns from the CMS footer, contact, social). */
export function Footer({
  templates,
  settings,
  icons,
  path,
}: {
  templates: Templates;
  settings: SiteSettings;
  icons: Record<string, string>;
  path?: string;
}) {
  const f = footerModel(templates);
  const { cta, logo } = navModel(templates);
  const tel = phoneParts(settings.phone);
  const logoImg = logo as ImgT | undefined;
  return (
    <footer className="v2-dark bg-ink">
      {/* closing call to action (hidden on pages that already end with one, and on the page it leads to) */}
      {path === cta.href ? null : (
      <div className="v2-footer-cta v2-cta">
        <div className="v2-cta-photo" aria-hidden="true">
          <Img img={{ src: PHOTOS.city, alt: "", width: 1600, height: 1067, dw: 1600, dh: 1067, sizes: "100vw" }} />
        </div>
        <div className="mx-auto flex w-full max-w-[84rem] flex-col items-center gap-6 px-5 lg:px-8" data-reveal>
          <p className="v2-eyebrow v2-eyebrow-plain">{BRAND_LINE}</p>
          <p className="v2-h2 max-w-3xl">{TAGLINE}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <a href={cta.href} className="v2-btn v2-btn-primary">
              {cta.label}
              <Arrow />
            </a>
            <a href={tel.href} className="v2-btn v2-btn-ghost">
              <Phone />
              {tel.label}
            </a>
          </div>
        </div>
      </div>
      )}

      <div className="mx-auto w-full max-w-[84rem] px-5 lg:px-8">
        <div className="grid gap-x-10 gap-y-12 py-16 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.15fr] lg:py-20">
          <div>
            {logoImg ? (
              <Img
                img={{ ...logoImg, dw: 210, dh: Math.round((210 * (logoImg.height ?? 66)) / (logoImg.width ?? 768)), sizes: "210px" }}
                className="h-auto w-[196px]"
              />
            ) : null}
            {f.about ? (
              <div className="v2-prose mt-6 max-w-sm !text-[0.9688rem] !leading-relaxed">
                <Rich value={f.about as RichT} />
              </div>
            ) : null}
            {f.social.length ? (
              <div className="mt-7 flex gap-2">
                {f.social.map((s) => (
                  <a
                    key={s.network}
                    href={s.link!.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={s.label.replace(/-f$/, "")}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/75 transition hover:border-brand-2 hover:text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-current"
                  >
                    <Icon value={s.icon as IconValue} icons={icons} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
          {f.linkColumns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-brand-2">{c.title}</p>
              <ul className="mt-5 space-y-3">
                {c.items.map((i) => (
                  <li key={i.text}>
                    <a href={i.link?.href ?? "#"} className="text-[0.9688rem] text-white/70 transition hover:text-white">
                      {i.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-brand-2">{f.contact?.title || "Contact"}</p>
            <ul className="mt-5 space-y-3 text-[0.9688rem] text-white/70">
              {(f.contact?.items ?? []).map((i) => (
                <li key={i.text}>
                  {i.link?.href ? (
                    <a href={/^tel:/.test(i.link.href) ? tel.href : i.link.href} className="transition hover:text-white">
                      {i.text}
                    </a>
                  ) : (
                    i.text
                  )}
                </li>
              ))}
            </ul>
            {f.hasReviews ? (
              <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white/12 px-4 py-3">
                <span className="text-2xl font-semibold text-white">5.0</span>
                <span>
                  <span className="v2-stars block text-sm" aria-hidden="true">
                    ★★★★★
                  </span>
                  <span className="block text-xs text-white/60">Google Reviews</span>
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-7 text-sm text-white/60 md:flex-row md:items-center md:justify-between">
          <div className="v2-prose !text-sm !text-white/60 [&_p]:!m-0">{f.copyright ? <Rich value={f.copyright as RichT} /> : null}</div>
          <a href="/privacy-policy/" className="transition hover:text-white">
            Privacy Policy
          </a>
        </div>
      </div>
    </footer>
  );
}
