import { Img } from "@/components/eb/Img";
import { CLEAN } from "@/lib/design";
import { Rich } from "@/components/eb/Rich";
import type {
  Img as ImgT,
  Rich as RichT,
  SiteSettings,
  Templates,
} from "@/lib/types";
import { footerModel, navModel } from "./model";
import { Arrow, phoneParts } from "./ui";

/** A postal address on two lines: the street, then "City, ST 12345". */
function addressLines(text: string): string[] {
  const m = /^(.+?),\s*([^,]+,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?)$/.exec(text.trim());
  return m ? [m[1], m[2]] : [text];
}

/* Call-to-action band + dark footer (brand, link columns from the CMS footer, contact, social). */
export function Footer({
  templates,
  settings,
  path,
}: {
  templates: Templates;
  settings: SiteSettings;
  icons: Record<string, string>;
  path?: string;
}) {
  const f = footerModel(templates);
  const { cta, logo, groups } = navModel(templates);
  // the header menu as footer columns: a mega menu gives its titled columns, a dropdown one column
  const menu = groups.flatMap((g) => g.columns ?? (g.links?.length ? [{ title: g.label, links: g.links }] : []));
  void path;
  const tel = phoneParts(settings.phone);
  const logoImg = logo as ImgT | undefined;
  return (
    <footer className="dark-section border-t border-white/10">
      {/* a hairline and less room above: after the navy closing band the two no longer leave one tall empty band */}
      <div className="container-x pb-10 pt-14 md:pt-16">
        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <div className="col-span-12 md:col-span-5 lg:col-span-4">
            {logoImg ? (
              <Img
                img={{ ...logoImg, dw: 260, dh: Math.round((260 * (logoImg.height ?? 66)) / (logoImg.width ?? 768)), sizes: "260px" }}
                className="h-auto w-[15rem]"
              />
            ) : null}
            {f.about ? (
              <div className="v2-prose small mt-10 max-w-[36ch] !text-[#f1f5fa]/80">
                <Rich value={f.about as RichT} />
              </div>
            ) : null}
            {f.social.length ? (
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2" aria-label="Follow">
                {f.social.map((s) => (
                  <li key={s.network}>
                    <a href={s.link!.href} target="_blank" rel="noopener" className="eyebrow link-underline inline-block py-1">
                      {/twitter|^x/i.test(s.label) ? "X" : s.label.replace(/-(f|in)$/, "")}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="col-span-12 md:col-span-5 md:col-start-8 lg:col-span-3 lg:col-start-10">
            <h2 className="eyebrow mb-5 text-accent-light">{f.contact?.title || "Contact"}</h2>
            <ul className="small flex flex-col gap-2 text-[#f1f5fa]/85">
              {(f.contact?.items ?? []).map((i) => (
                <li key={i.text}>
                  {i.link?.href ? (
                    <a href={/^tel:/.test(i.link.href) ? tel.href : i.link.href} className="link-underline">
                      {i.text}
                    </a>
                  ) : (
                    addressLines(i.text).map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))
                  )}
                </li>
              ))}
            </ul>
            <a href={cta.href} className="v2-more mt-8">
              {cta.label}
              <Arrow />
            </a>
            {f.hasReviews && !CLEAN ? (
              <p className="small mt-8 flex items-center gap-3 text-[#f1f5fa]/80">
                <span className="stat !text-[1.75rem] text-white">5.0</span>
                <span>
                  <span className="v2-stars block" aria-hidden="true">
                    ★★★★★
                  </span>
                  <span className="eyebrow mt-1 block !text-[0.6875rem]">Google Reviews</span>
                </span>
              </p>
            ) : null}
          </div>
        </div>

        {/* the same links as the header menu, column for column (client, Dec 11 2026) */}
        <div className={`mt-14 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/15 pt-12 ${menu.length === 4 ? "md:grid-cols-4" : menu.length <= 3 ? "md:grid-cols-3" : "md:grid-cols-3 lg:grid-cols-5"}`}>
          {menu.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="eyebrow mb-5 text-accent-light">{c.title}</h2>
              <ul className="flex flex-col gap-2">
                {c.links.map((l) => (
                  <li key={l.href + l.label}>
                    <a href={l.href} className="small link-underline text-[#f1f5fa]/85">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="small mt-16 flex flex-col gap-4 border-t border-white/15 pt-8 text-[#f1f5fa]/60 md:flex-row md:items-center md:justify-between">
          <div className="v2-prose small !text-[#f1f5fa]/60 [&_p]:!m-0">{f.copyright ? <Rich value={f.copyright as RichT} /> : null}</div>
          <a href="/privacy-policy/" className="eyebrow link-underline self-start py-1 !text-[0.6875rem] text-[#f1f5fa]/80">
            Privacy
          </a>
        </div>
      </div>
    </footer>
  );
}
