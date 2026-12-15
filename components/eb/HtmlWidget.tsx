/*
 * Custom HTML blocks from the live pages (the contact form, the form on posts).
 * Their <script> tags are run once by the site runtime (lib/runtime-script.ts),
 * in order, as the browser would. The forms are the site's own (data-lead-form,
 * sent to api/contact.js); the old HoneyCRM and Zoho CRM scripts are not used any more.
 */
export function cleanHtml(code: string) {
  return (
    code
      // links to the live host become site-relative
      .replace(/https?:\/\/(?:www\.)?ttrtechnology\.com(?=\/|")/g, "")
      // an older copy of a block (in the CMS) may still carry the HoneyCRM or Zoho CRM scripts: never run them
      .replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*<\/script>/gi, (tag) => (/honeycrm|_honeySettings|zoho/i.test(tag) ? "" : tag))
  );
}
