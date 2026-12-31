# TTR Technology website

Next.js 16 (App Router, static export) + Sanity Studio embedded at `/cms`, Tailwind CSS v4, hosted on **SiteGround** as plain files. Rebuild of https://ttrtechnology.com (WordPress + Elementor) by TTR Digital, on the same architecture as Diamond-Dental-Group and Beverly-Hills-Top-Dentist.

- **Design:** the live site's look, page for page. Every page was converted from the live Elementor markup into an element tree (sections > boxes > widgets) and is rendered with the same tags and classes, so the live site's own design rules apply unchanged: `app/styles/elementor.css` (shared rules, limited to the selectors the pages use) and `lib/data/css/<document id>.css` (each page's own rules, inlined by that page). Element sizes were compared with the live pages at 1440px and 390px.
- **Content:** the live site's text, word for word, with the same page titles and meta descriptions, images (alt text written for every one) and PDFs. Everything is editable in `/cms`. Until Sanity has content (or a field is left empty), the site shows the built-in copy from `lib/data`, so it never breaks.
- **Fonts:** the same Google fonts the live site used (Poppins, Montserrat, Work Sans, Nunito Sans, …), self-hosted as Latin subsets in `public/fonts`; the icon fonts are cut down to the dozen icons in use.

## Pages (trailing slash, same URLs as before)

| URL | What |
|---|---|
| `/`, `/about-us/`, `/our-partners/`, `/contact/`, `/privacy-policy/`, `/thank-you/` | pages |
| `/managed-it-services/`, `/it-helpdesk/`, `/cyber-security-24x7/`, … (20 service pages), `/cloud-backup-services/…` (5) | service pages |
| `/managed-it-services/<city>/`, `/schaumburg-il-2/` (17 locations), `/schaumburg-il/` | location pages |
| `/blog/`, `/blog/2/`, `/blog/3/` and `/<post-slug>/` (37 posts) | blog |
| `/resources/`, `/resources/datasheets/`, `/resources/whitepapers/` | resources |
| `/datasheet/<slug>/` (9), `/whitepaper/<slug>/` (37) with their PDFs at the old `/wp-content/uploads/…pdf` addresses | downloads |
| `/trust-compliance/`, `/locations/`, `/industries/` | added with navigation spec V2 (Nov 2026) |
| `/industries/<industry>/` (8), `/case-studies/` | page shells ("Content coming soon", noindex, not in the sitemap) until their content arrives; fill them in `/cms` and set them to index |
| `/cms` | Sanity Studio |

One route (`app/(site)/[[...slug]]`) renders every URL from `lib/routes.ts`; anything else is the 404 page **with a 404 status**.

## Navigation (spec V2, Nov 21 2026; Services menu 1.1 from the client's document, Nov 2026)

Header: **Services** (mega menu, shared section `9003`), **Industries** (hidden for now, see "Industries hidden" below), **Resources** (Whitepapers, Datasheets, Blog) and **Company** (Who We Are, Our Partners, Trust & Compliance, Locations, Contact): as on the current live site (client, Dec 8 2026), with Trust & Compliance in place of Privacy Policy and Locations added before Contact (client, Dec 9; Privacy stays in the footer). The Case Studies page stays in the site but is no longer in the menu, and the **Get an IT Assessment** button (→ `/contact/`). The Services dropdown lists the two columns of services alone: the navy "Contact Us" panel beside them was removed (client, Dec 10 2026).

Services (V1.1, existing pages only): **Managed IT**: Managed IT Services → `/managed-it-services/`, Infrastructure Management → `/network-operations-center-noc-services/`, IT Service Desk → `/it-helpdesk/`, Field Engineering → `/field-services/` (client, Dec 17 2026; was Onsite IT Support), Mobility Management → `/mdm-as-a-service/`, Backup & Disaster Recovery → `/cloud-backup-services/disaster-recovery-solutions/` (client, Nov 30 2026), IT Consulting → `/it-consulting-services/`. **Cyber Security**: Managed SOC Services → `/cyber-security-24x7/`, Detection & Response → `/mdr-security/`, Incident Response → `/digital-forensic-incident-response/`, Cloud Security → `/cloud-security/`, Vulnerability Assessment → `/vulnerability-assessment/`, Penetration Testing → `/penetration-testing/`, Security Awareness Training → `/cybersecurity-awareness-training/`. **Business Solutions** (third column; client, Dec 18 2026: "a 3rd column on services drop down"): Cloud Services → `/cloud-services/`, Unified Communications → `/unified-communications/`, Application Services → `/application-services/`, Intelligent Information Management → `/intelligent-information-management/`, AI Solutions → `/ai-solutions/`, Compliance Services → `/compliance/`, Video Security Solutions → `/video-security/`. The column's name is ours; the client may rename or regroup it. Edit in `/cms` under Shared sections (Header, Mega menu: Services).

## Staging

(Before go-live; now the live build, see "Going live on Vercel" below.) Vercel builds a preview of this branch: https://ttr-technology.vercel.app/ (`vercel.json`: the same `npm run build` and `out/` folder as the live site, served as plain files). Any build on Vercel (or with `STAGING=1`) is a preview: every page says noindex (and `vercel.json` sends `X-Robots-Tag: noindex`), robots.txt closes the site and the Google tags are off. `.htaccess` does not apply there (`vercel.json` repeats its page redirects, keep the two in step; unknown URLs show the "Page not found" page), and the forms are real (submissions reach the CRMs and GHL). The live site is built for SiteGround by GitHub Actions.

**Two versions on staging.** `vercel.json` builds with `node scripts/build-staging.mjs`: the site is built twice and merged, the first version of the redesign at `/` and the cleaner second version under `/clean/` (same pages, same content source; page links inside `/clean/` stay inside it). The second version is `CLEAN` in `lib/design.ts` (`DESIGN_VARIANT=clean`), rendered by the same `components/v2/` with these differences (client, Dec 6 2026: "much cleaner ... a lot of information, a lot of numbers ... easier to read, make the content shorter"; it follows the two sites named that day):

- First screen: the home page shows the banner video alone with the headline, then one short centred intro with the button and the certifications; other pages show the title, a summary and the button beside a drawn navy panel with the page's line icon (`.v2-art`; no photos there: Dec 7 "not a fan of these stock photos").
- Shorter text: a section's text shows its opening sentences (`briefRich`/`Brief` in `Blocks.tsx`: cut only where a sentence ends, nothing rewritten) with "Read more" for the rest; all the text stays in the page.
- Titled points without drop-downs (client, Dec 8 2026: "a little bit too plain ... a lot of drop-down"): groups of titled points (the first version's flash cards, points, titled panels, the "flow", and folded items that are not questions) are drawn as icon cards, numbered rows beside the title, a tab panel (titles on the left, one text at a time; radio buttons, no script) or cards showing their first lines; `pickLook` in `Blocks.tsx` chooses by the length of the texts and never repeats the layout of the group before it. Only real questions and answers (and groups of more than twelve long points) fold.
- Checklists: beside the section title, drawn in turn as tick tiles, light on a navy panel, and plain; two or three titled lists stand side by side as panels. Checklists longer than about seven lines show the first ones and "Show all".
- No figures: the counters strip and counter cards are not shown.
- Look: titles with a short rule, pill buttons, softer rounded cards, more room between sections, a closing rounded navy panel instead of the full band; no floating button, no review score in the footer.

To build one version locally: `DESIGN=v2 npm run build` (first) or `DESIGN=v2 DESIGN_VARIANT=clean npm run build` (cleaner); both: `DESIGN=v2 node scripts/build-staging.mjs`.

**New design (staging only).** Staging builds show the redesign: `app/globals-v2.css` (Tailwind v4 and the design system) and `components/v2/` (header with Services dropdowns and the full-screen menu, footer, `icons.tsx`, and `Blocks.tsx`, which lays out every page from the same CMS content). The switch is `lib/design.ts`: on for Vercel / `STAGING=1` / `DESIGN=v2`, off for the live build (`DESIGN=v1` forces it off). The live site keeps the current design until the redesign is approved.

Client direction so far: Nov 30 2026 "the current site looks like a cartoon"; Dec 3 flash cards, navigation fixed at the top, cleaner content, both calls to action on phones; Dec 4 "remove stock photos and testimonials ... more of an enterprise look ... simple and clear". Dec 7: "not a fan of these stock photos" (the banner pictures too): no photos on the first screen in either version.

- Look: white and cool grey with navy bands, TTR's blue as the one accent, no stock photos, small corner radii. Sora headlines (one accent word in blue), Manrope text, labels in spaced capitals. Fonts are in `public/fonts/v2/` (SIL Open Font License). The type scale, spacing and class names (`container-x`, `py-section`, `dark-section`, `display-l`, `eyebrow`, `lead`, `stat`) come from the reference sites the client named on Dec 1; the colour tokens keep their first names (bone = page, travertine = lines, basalt = navy, charcoal = text).
- Pictures: the redesign shows neither the cartoon illustrations nor stock photos (`HIDDEN_IMAGES` in `lib/v2-visuals.ts`, applied in `Blocks.tsx`, `components/eb/Img.tsx` and `Rich.tsx`). Diagrams, logo sheets, certification badges, datasheet and whitepaper covers and the blog's banners are content and stay. Page social-share images (`og:image`) are SEO data and are not changed.
- Testimonials: sections with the testimonial widget are left out (`hasTestimonial` in `Blocks.tsx`).
- Header: logo, menu in spaced capitals with dropdowns, phone, an outlined call to action and "Menu" (full-screen menu). It stays at the top: clear with white text over a dark first screen, white once scrolled. The dark-lettered logo for the light header is `public/images/v2/logo-dark.png` (made from the live logo).
- First screen: a navy band with the headline, intro and buttons on the left and no photos (Dec 7: "not a fan of these stock photos", which also ruled out the banner pictures of the current site). The home page plays TTR's banner video (`heroVideo` in `lib/hero.ts`; started by the shared runtime, not on phones or with reduced motion) over a frame of that video, `public/images/v2/home-banner.webp`. Every other page shows a drawn figure on the right: rings, a dot field and the page's line icon (`.v2-hero-art`, `pageIcon` in `Blocks.tsx`; on phones only the rings, in the corner). On short laptop screens the band tightens so the buttons stay on the first screen. Pages that are only a title, articles, listings and pages with their own figure get a light band with a large title.
- `Blocks.tsx` recognises each section and draws it with the pattern for it: the figures strip, service cards for linked services, flash cards for other groups of cards (number, icon or quoted figure and title on the front; the details on the back; turns on hover, tap and keyboard focus), points (short titled texts side by side under a rule), figure + text, titled lists in panels, the logo wall, FAQs beside their title, pills for locations and industries, and the closing band with a contact card. Home page only: the stat cards (cards that quote figures, in a grid; a swiped row on phones).
- Cleaner text: a long intro beside a section title or in the first screen shows its first lines with "Read more" (a checkbox and label, no script); very long standalone text keeps its later paragraphs in a `<details>`. All the text stays in the page. Presentation-only corrections: headings typed in capitals are shown in title case, acronyms typed as words ("Iso", "Gsa") are capitalised, a carousel that repeats one picture shows it once, an article's "Share" icons are real share links.
- Phones: a bar at the bottom always shows both calls to action, the phone number and "Contact Us" (`.v2-mbar` in `Frame.tsx`).
- The runtime (`lib/runtime-script.ts`, `v2()`) drives the menu, the header, the flow, the flash cards' tap and the floating "Contact Us" button. Each page has exactly one h1.

## Old URLs (`public/.htaccess`)

- **One address:** `www.`, the SiteGround temporary address and any other host go to `https://ttrtechnology.com` (301, path kept); http goes to https; pages without the trailing slash get it (301).
- **Redirects the live site had** (e.g. `/24-7-helpdesk/`, `/cloud-backup/`, `/it-consulting/`, the DDoS and XDR whitepapers) are kept, each in one hop.
- **Industries hidden for now** (client, Dec 14 2026: "temporarily hide the Industry tab ... until the content is ready"): the item is left out of the header, the full-screen menu and the footer (`HIDDEN_MENU` in `components/v2/model.ts`; remove the name there to bring it back). The pages stay in the site; `/industries/` is noindex and out of the sitemap like its eight shells until the content arrives (then set it back to index).
- **Home page without the pinned section** (client, Dec 12 2026: "eliminate extra unusual empty spaces on the home page"): the eight figures under "Ensuring Business Protection…" are a grid of cards (four across on wide screens, two on tablets, a swiped row on phones; `Flow` in `components/v2/Blocks.tsx`). Before, the section stayed pinned for about 2,500 px of scrolling while the cards glided sideways, with most of the screen empty. The footer starts closer to the closing band, with a hairline between them.
- **Footer links** (client, Dec 11 2026: "must match the menu"): the redesign's footer lists the header menu itself, column for column (Managed IT, Cyber Security, Industries, Resources, Company; `navModel` in `components/v2/Footer.tsx`), so a change to the menu shows in both. The footer section's own two link lists are used by the old design only.
- **Headquarters** (client, Dec 9 2026): 4000 Legato Road, Suite 1100, Fairfax, VA 22033, in the footer's contact block (titled "Headquarters") and in the site settings used for search engines. (ZIP confirmed by the client, Dec 11.)
- **Resources taken off the site** (client, Dec 9 2026): the six datasheets and one whitepaper that had no PDF behind them (SOC, VM and PM, XDR, SASE, Cybersecurity Awareness, TTR Technology Dark Web Monitoring; "Data Protection Services To"). Their old addresses go to `/resources/datasheets/` or `/resources/whitepapers/`.
- **WordPress:** `?p=` / `?page_id=` short links (all 149 IDs) 301 to their page; uploaded images (any WordPress size, e.g. `-300x191`) 301 to the same file under `/images/`; PDFs keep their exact old addresses; the old sitemaps 301 to `/sitemap.xml`; category, author, date and search pages (noindex before) 301 to `/blog/`; the indexed page-builder fragments (`/elementskit-content/…`) 301 to `/`; `wp-admin`, `wp-json`, `wp-login.php`, `xmlrpc.php`, feeds and plugin files answer **410 Gone**.
- To add a redirect, add a line in the "Old WordPress URLs" block (above the trailing-slash rule).

## Trust & Compliance page

Client, Dec 15 2026: the fonts were too big and the four sections are what matters, above all Compliance & Frameworks. In the redesign the page is a banner (title and the intro text), then the four sections shown open, no flip cards: Compliance & Frameworks first, full width on navy with a "Request security documentation" button (to `/contact/`), then People, Data Security and Infrastructure as checklists. In the page data the section's container carries the class `v2-pillars` and the leading box `v2-featured` (`Pillars` in `components/v2/Blocks.tsx`); the checklists are bulleted text, the client's wording split into points.


## Field Services page

`/field-services/` (client, Dec 17 2026) takes the place of Onsite IT Support (`/onsite-it-support/` redirects to it, in `public/.htaccess` and `vercel.json`). The client designed the page; the site draws it in its own design. The first screen is the page's hero section in `lib/data/pages.json`; the section marked `v2-field` under it is drawn by `components/v2/FieldServices.tsx` from `lib/data/field-services.json` (all the text; `[text](/link/)` makes a link) and `lib/data/field-map.json` (the coverage map: state outlines from the U.S. Census Bureau's boundary files, the number of techs per state as the client supplied it). The boxes inside the `v2-field` section repeat the text for the first design and give the page its FAQ schema: change the text in both places. The map's orange dots only illustrate density, they are not real locations. A state links to `/contact/?state=XX`, which starts the contact form's message with the state (`lib/runtime-script.ts`). The list of techs per state as page text stays off until the client confirms the numbers (the note in the client's file).


## Client round of Dec 21 2026

- Sizes: titles, lead text, figures and section spacing are smaller site-wide (the `--text-display-*`, `--text-lead`, `--text-stat` and `--section-y` values at the top of `app/globals-v2.css`); first screens are shorter.
- The header and footer button reads "Contact Us" (it was "Get an IT Assessment"; the header button of `templates.json`).
- Home page (`/` in `pages.json`): the title is "Unified Technology Solution" with the certification badges under the buttons (no band of their own); then "Why Our Managed IT Services are Essential" and the service offerings (five cards: Managed IT Services, Infrastructure, Field Engineering, Managed SOC, Compliance); "Why Choose TTR?" and the partner logos are gone. The home page holds its own copy of the shared section `4055` (keys start with `hm`), so that section can sit in two places.
- A figures band that follows a dark band is drawn light (`StatsBand` in `Blocks.tsx`).
- Service pages (`ServicePage.tsx`): a short first screen, no drawn picture. Video Security: nothing about weapons detection, no "Always watching", no "Scoped to your sites" note.

## The client's service pages

Seven service pages the client wrote and designed (Dec 18 2026): `/ai-solutions/`, `/application-services/`, `/cloud-services/`, `/compliance/`, `/intelligent-information-management/`, `/unified-communications/` and `/video-security/`. They share one layout, drawn by `components/v2/ServicePage.tsx` from `lib/data/service-pages.json` (all the text, the small line icons and the picture of each page, taken from the client's files): the first screen, six capabilities, the delivery steps, what the client gets, nine questions and, on some, a closing line with a link to the contact page. A page is one of these when its one section in `lib/data/pages.json` is marked `v2-service`; the widgets inside that section repeat the text for the first design and give the page its FAQ schema, so change the text in both places. By the client's wish (Dec 17) these pages have no phone number and no assessment button of their own. The client's files ask to confirm who delivers each capability before publishing, and that the weapons-detection wording on Video Security passes legal review: the client sent the pages to go live, and both points were put to the client.

## Forms

The forms are the site's own (client, Dec 15 2026: no HoneyCRM, no Zoho CRM scripts). A form posts its fields as JSON to `/api/contact/` (`api/contact.js`, a Vercel function) and the function sends the submission to each of these at once:

- to **TTR OS** (`https://portal.ttrdigitalmarketing.com/api/site/form`, with the site's key): TTR OS saves the lead and sends the team's email and text alerts (settings `lead_alerts`, `ttr-technology`). The TTR OS tracker script in the pages (`TTR_OS_TRACKER` in `lib/data/site.ts`) counts visits and calls and keeps the visit's first referrer and landing page, which go with the lead.
- to the agency's **lead webhook** (GoHighLevel "Inbound Webhook" workflow; agency, Dec 16 2026), as one JSON payload: `form` (`contact`, `blog-sidebar`, `datasheet-download`, `whitepaper-download`), `first_name`, `last_name`, `name`, `email`, `phone`, `company_name`, `message`, `country`, `resource`, `pdf`, `page`, `page_title`, `referrer`, `landing_page`, `submitted_at`, and the same values again as `lead_name`, `lead_email`, `lead_phone`, `lead_company`, `lead_page`, `lead_page_title` (GoHighLevel's email editor turns `inboundWebhookRequest.name`, `.email`, `.phone`, `.page` and `.company` into links, which breaks the variable; the `lead_` names stay plain). The address is in `api/contact.js`, server side only.

- by **email through [Postmark](https://postmarkapp.com)**, only once `POSTMARK_SERVER_TOKEN` is set in Vercel: to `CONTACT_TO`, the visitor's address as the reply-to (client, Dec 15 2026: submissions to info@ttrtechnology.com).

The visitor is told "sent" when at least one of them took it; a failure of any is in the function's log in Vercel.

Vercel > Settings > Environment Variables, all optional (then redeploy):

| Variable | What |
|---|---|
| `TTR_OS_URL` | TTR OS. Default `https://portal.ttrdigitalmarketing.com`. |
| `TTR_SITE_KEY` | the site's TTR OS key. Default the public key in `lib/data/site.ts`. |
| `LEAD_WEBHOOK_URL` | another webhook address instead of the one in the code; `off` turns the webhook off. |
| `POSTMARK_SERVER_TOKEN` | the Postmark server's API token: turns the email on. Never put it in the code. |
| `CONTACT_TO` | who gets the email, comma separated. Default `info@ttrtechnology.com`. |
| `CONTACT_FROM` | the sender, an address or domain verified in Postmark. Default `TTR Technology Website <website@ttrtechnology.com>`. |
| `POSTMARK_STREAM` | the Postmark message stream. Default `outbound`. |

`https://ttrtechnology.com/api/contact/` in a browser answers `{"ok":true,"ready":true,"webhook":true,"email":false,"email_to":"default"}`; `email` is true once the Postmark token is set, `email_to` is `custom` once `CONTACT_TO` is set. Variables only reach the function after a new deployment. The function takes posts from the site's own pages only, skips a submission with the hidden "website" field filled (bots), and needs a valid email address. On another host (SiteGround, static files only) there is no function, so the forms would answer "could not be sent".

| Form | Where it goes |
|---|---|
| Contact page | TTR OS and the lead webhook, through `/api/contact/`. The form is the HTML block of the page (`data-lead-form="contact"`); the answer shows under the button. |
| Blog post sidebar | TTR OS and the lead webhook, through `/api/contact/` (`data-lead-form="blog-sidebar"`, in the post template). |
| Datasheet / whitepaper download | TTR OS and the lead webhook, through `/api/contact/`, first design only. The fields and required checks are the same, including the phone field's country picker (intl-tel-input in `public/vendor/`, visitor's country from ipinfo.io as before); after submitting, the PDF opens. **In the redesign there is no form** (client, Dec 9 2026): the page shows an "Open the whitepaper / datasheet" button that opens the PDF in a new tab (`openPdf` in `components/v2/Blocks.tsx`), so no lead is sent; a resource whose PDF file is not in the site keeps the form. |
| Blog search | searches the post titles in the page |

## Setup

1. **Sanity project:** set the project ID as the repository variable `SANITY_PROJECT_ID` (Settings > Secrets and variables > Actions > Variables); dataset `production`. Use a project/dataset that holds only this site (the seed refuses to write into a dataset with another site's content).
2. **CORS:** sanity.io/manage > project > API > CORS origins: add `https://ttrtechnology.com`, `https://www.ttrtechnology.com` and `http://localhost:3000`, each with "Allow credentials". Without it, /cms shows "Add CORS origin".
3. **Local env:** copy `.env.example` to `.env.local`.
4. **Load the content into Sanity (once), all in the browser:**
   1. sanity.io/manage > project > API > Tokens > Add API token, permission **Editor**.
   2. GitHub: Settings > Secrets and variables > Actions > New repository secret, name `SANITY_WRITE_TOKEN`.
   3. Actions > "Load content into Sanity" > Run workflow, mode **add-missing**. It uploads about 300 images and writes 151 documents. **overwrite** replaces the CMS with the built-in content; **dry-run** checks without writing. The **only** box limits a run to documents whose ID starts with the given text, e.g. `page-home,post-,template-61`.
   4. Delete or rotate the token afterwards.

   On a computer instead: put the token in `.env.local`, then `npm install && npm run seed` (`-- --force` to overwrite, `-- --dry-run` to check).
5. **Run:** `npm run dev`, then http://localhost:3000 and http://localhost:3000/cms.

Document IDs: `siteSettings`, `page-<path>` (e.g. `page-home`, `page-managed-it-services--atlanta-ga`), `template-<id>` (header 3141, footer 61, mega menus 3719 / 3146, shared sections), `post-<slug>`, `datasheet-<slug>`, `whitepaper-<slug>`.

## Hosting on SiteGround

`npm run build` writes the whole site to `out/`: HTML pages, `_next/` scripts, `_img/` WebP images, the PDFs, fonts and `.htaccess` (canonical host, redirects, trailing slashes, security headers + CSP, caching, gzip incl. `text/javascript`, 404 page, /cms deep links). Upload the **contents** of `out/` into the site's `public_html`.

Automatic deploys (`.github/workflows/deploy-siteground.yml`) build and upload over FTPS on every push to this branch or `main`, when Sanity publishes, and from Actions > "Deploy to SiteGround" > Run workflow. Until the FTP secrets exist the workflow only builds (the site is kept as a run artifact for 14 days).

| Secret | Value |
|---|---|
| `SG_FTP_SERVER` | FTP host (Site Tools > Site > FTP Accounts > Manage > FTP credentials) |
| `SG_FTP_USERNAME` / `SG_FTP_PASSWORD` | an FTP account whose folder is the site's `public_html` |

Repository **variables** (not secrets): `SANITY_PROJECT_ID`, `SG_FTP_DIR` (default `./public_html/`), `GTM_ID` / `GA_ID` (default to the live site's `GTM-NP26ZWXW` and `GT-PLWZ36P4`).

**Analytics:** the same Google Tag Manager container and Site Kit tag as before. They load on the visitor's first scroll, tap, key press or mouse move, or 5 seconds after the page has loaded, whichever comes first, so they don't slow the page down (`lib/runtime-script.ts`).

**Publish → live:** sanity.io/manage > API > Webhooks: URL `https://api.github.com/repos/TTRDigital/TTR-Technology/dispatches`, method POST, triggers create/update/delete, projection `{"event_type": "sanity-publish"}`, headers `Authorization: Bearer <GitHub fine-grained token with Contents: read and write on this repo>` and `Accept: application/vnd.github+json`.

**Go-live:** the domain's DNS is at SiteGround (ns1/ns2.siteground.net) and stays there. Upload into the site's `public_html` (replacing WordPress there, or a new SiteGround site), check it on the temporary address first (note: `.htaccess` sends every other host to the main domain, so check before or right after the switch), then point the domain at it. Keep the existing MX/TXT records. Turn on Site Tools > Security > SSL Manager (Let's Encrypt) and HTTPS Enforce.

## Going live on Vercel instead (DNS only)

The site can also go live from the Vercel project that serves staging, without touching the SiteGround hosting (Dec 2026: the agency has no SiteGround access; the client's team changes two DNS records).

1. Vercel > the project > Settings > Domains: add `ttrtechnology.com` and `www.ttrtechnology.com` (www redirects to the main domain). Vercel shows the DNS records to set.
2. The domain's DNS zone is at SiteGround (ns1/ns2.siteground.net): the client changes the `A` record of `ttrtechnology.com` and the `www` record to the values Vercel shows. MX, TXT and every other record stay. Vercel issues the certificate once the records point to it (a CAA record, if the zone has one, must allow `letsencrypt.org`).
3. The build on Vercel is the **live** build (`isLive` in `lib/site.ts`, the same test in `scripts/build-staging.mjs`): the first version of the redesign alone at `/` (no `/clean/`), pages open to search engines, robots.txt open, the Google tags on. Since the domain was pointed to Vercel (Dec 2026) every Vercel build of the first version is live; `LIVE=0` (Vercel > Settings > Environment Variables) turns it back into the two-version preview, and the cleaner version's own branch stays a preview.

On Vercel `.htaccess` does nothing; `vercel.json` carries the same rules: the old addresses (the live site's redirects, WordPress archive pages, `?p=` / `?page_id=` short links, uploaded images at any WordPress size, the old sitemaps), the security headers and CSP, caching, and the `/cms` deep links. **Change a redirect in both files.** Differences: WordPress-only addresses answer 404 instead of 410, and a `?p=` redirect keeps the query string. Any `*.vercel.app` address always sends `X-Robots-Tag: noindex`, so only the real domain is indexed. A Sanity publish rebuilds the site through a Vercel Deploy Hook (Settings > Git > Deploy Hooks; use its URL as the Sanity webhook) instead of the GitHub one.

## Draft preview for TTR OS (server mode)

TTR OS previews Sanity drafts on a signed private link before anything is published, and its editing bar swaps photos and body words on a page (a `photoSwaps` document per page, `lib/photo-swaps.ts`). The exported build can't answer those links, so they run in **server mode**: set `SITE_SERVER=1` on a Vercel project with the Next.js framework preset. Without `SITE_SERVER` every build is the same static export as before, and the live site doesn't change.

In server mode only (files named `*.server.ts(x)`):
- `GET /api/preview?path=/about-us/&exp=<unix seconds>&sig=<hex>`: `sig` is HMAC-SHA256 of `path` + newline + `exp` with `PREVIEW_SECRET`. It turns on draft mode and opens the page with drafts (`app/(site)/draft-preview`, never indexed). `/api/preview/exit` turns it off.
- `POST /api/revalidate`: Sanity's signed publish webhook (`SANITY_REVALIDATE_SECRET`) refreshes the cached reads.
- `POST /api/contact`: the same form handler as `api/contact.js` (a Next.js project doesn't run root `api/` functions).

Two Vercel projects from this one repository:
- **ttr-technology** (the live site, ttrtechnology.com): Settings > Build and Deployment: Framework Preset **Other**, Build Command `node scripts/build-staging.mjs`, Output Directory `out`. These three used to sit in `vercel.json`; they are in the project settings now, because `vercel.json` is shared with the staging project. No `SITE_SERVER`.
- **ttr-technology-staging** (TTR OS's draft previews, `ttr-technology-staging.vercel.app`): Framework Preset **Next.js**, default build, production branch `main`, `SITE_SERVER=1`. The `/cms` and not-found rewrites in `vercel.json` skip its host (`ttr-technology-staging*`), so Next.js answers there. Sanity's webhook for it: `https://ttr-technology-staging.vercel.app/api/revalidate/`.

Env vars, names only (Vercel > Settings > Environment Variables): `SITE_SERVER=1`, `PREVIEW_SECRET`, `SANITY_READ_TOKEN` (a Sanity Viewer token, used only in draft mode), `SANITY_REVALIDATE_SECRET`, `NEXT_PUBLIC_SANITY_PROJECT_ID`, and the form handler's own (see `api/contact.js`). The editing bar loads on Vercel preview deployments, `STAGING=1` builds and in draft mode, never on the live build.

## Editing in /cms

- **Site settings:** business name, phone, address, map link, logo, social profiles (used for search engines; the visible footer is a shared section).
- **Pages:** each page's sections in order. Open a section to edit headings, text, images (with alt text), buttons and links; the "Layout" fields keep the live design and are normally left alone.
- **Shared sections:** header (menu), footer, the two mega menus, the stats band and the "Why Our Managed IT Services…" band used on several pages, and the blog post / datasheet / whitepaper layouts.
- **Blog posts, Datasheets, Whitepapers:** title, slug, text, image, PDF, SEO.
- Text starting with `[PLACEHOLDER` is never shown on the site.

## Development

```bash
npm run dev        # local site
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run build      # WebP copies + static export to out/
```

- `lib/data/*`: built-in content (fallbacks and seed source), converted from the live site: `pages.json`, `posts.json`, `resources.json`, `templates.json` (header, footer, menus, shared sections, post layouts), `icons.json`, `css/` (each page's design rules), `site.ts` (business details).
- `lib/content.ts`: GROQ queries and the merge over the built-in content. Sanity images are read straight from their asset reference.
- `components/eb/`: the element renderer (`Render.tsx`) and widgets; `lib/runtime-script.ts`: menus, carousels, counters, animations, accordions, embedded form scripts, download form.
- `SANITY_API_URL` (build time, normally unset) points the queries at another host, e.g. a local mock of the seeded dataset.
