@AGENTS.md
# TTR Technology website

Static Next.js 16 export + Sanity (`/cms`) rebuild of https://ttrtechnology.com (WordPress/Elementor). See README.md.

- Pages are Elementor element trees (`lib/data/pages.json`, `templates.json`) rendered by `components/eb/Render.tsx` with the live markup and classes; design rules come from the live site (`app/styles/elementor.css`, `lib/data/css/<doc id>.css`). Keep markup changes faithful to the live widget markup.
- Content: Sanity wins, `lib/data` is the fallback (`lib/content.ts`). Element types are `w_<type>` in Sanity, `<type>` in the site.
- Before every push: `npm run lint`, `npm run typecheck`, `npm run build`.
- Local builds: this container's environment may set `NEXT_PUBLIC_SANITY_PROJECT_ID` to a project that holds another website's content. Build with `NEXT_PUBLIC_SANITY_PROJECT_ID=` (empty) unless it is the TTR Technology project.
- Old URLs and headers: `public/.htaccess` (copied into `out/` by the build). Vercel ignores it: `vercel.json` carries the same redirects and headers, so change both.
- The site is live on Vercel (ttrtechnology.com, Dec 2026): a push to this branch publishes to the real domain. Every Vercel build of the first version is the live build (indexable, Google tags, no `/clean/`); `LIVE=0` makes it the two-version preview again (`isLive` in `lib/site.ts`, README "Going live on Vercel").
- This branch (`claude/ttr-clean-version`) is the cleaner second version on its own: Vercel builds it alone at `/` (`vercel.json`: `DESIGN_VARIANT=clean npm run build`; `CLEAN` in `lib/design.ts`). The first version lives on `claude/trusting-thompson-4xuvei`. This branch never deploys to the live site.
- `/field-services/` (client's own page, Dec 17 2026) is drawn by `components/v2/FieldServices.tsx` from `lib/data/field-services.json` and `field-map.json`; the boxes of its `v2-field` section in `pages.json` repeat the text (first design, FAQ schema). See README "Field Services page".
- The client's seven service pages (Dec 18 2026: `/ai-solutions/`, `/cloud-services/`, `/compliance/` ...) are drawn by `components/v2/ServicePage.tsx` from `lib/data/service-pages.json`; the widgets of each page's `v2-service` section in `pages.json` repeat the text. No phone or assessment button on them (client). See README "The client's service pages".
- Forms are the site's own: `form[data-lead-form]` posts to `/api/contact/` (`api/contact.js`, Vercel function), which sends the submission to TTR OS (the lead and the team's alerts) to the agency's lead webhook (`LEAD_WEBHOOK_URL`) and, with `POSTMARK_SERVER_TOKEN` set in Vercel, by email through Postmark (`CONTACT_TO`, `CONTACT_FROM`). No CRM scripts in the pages; see README "Forms". Other sessions push to this branch too: `git fetch` and merge before you start and before you push.
