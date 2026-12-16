// Vercel only: the site's own form handler (Kia, Dec 15: "we are in charge now, should be our own form"). The forms (contact page,
// blog post sidebar, download forms) post their fields here as JSON, and each submission goes to TTR OS
// (POST https://portal.ttrdigitalmarketing.com/api/site/form with the site's key): TTR OS saves the lead and sends the team's
// email and text alerts (settings lead_alerts, ttr-technology). No other email service in between.
// Each submission also goes, as JSON, to the agency's lead webhook (GoHighLevel "Inbound Webhook" workflow; agency, Dec 16 2026).
// The visitor sees "Thank you" when TTR OS or the webhook took the lead; otherwise the form says to call or email.
//
// Vercel > Settings > Environment Variables (all optional):
//   TTR_OS_URL        TTR OS (default https://portal.ttrdigitalmarketing.com)
//   TTR_SITE_KEY      the site's TTR OS key (default the public key in lib/data/site.ts; it only says which site a lead belongs to)
//   LEAD_WEBHOOK_URL  another webhook address instead of the one below; "off" turns the webhook off
export const config = { runtime: "edge" };

const WEBHOOK = "https://services.leadconnectorhq.com/hooks/bXQtYuhubOJ9MTMGK8dY/webhook-trigger/c306bff6-7d01-48c6-9861-d5bfc5f6a8e7";
const HOOK = ((v) => (v.toLowerCase() === "off" ? "" : v || WEBHOOK))((process.env.LEAD_WEBHOOK_URL ?? "").trim());

const OS_URL = (process.env.TTR_OS_URL || "https://portal.ttrdigitalmarketing.com").replace(/\/$/, "");
const SITE_KEY = (process.env.TTR_SITE_KEY || "YcFS7e2DNCXrNskZcC405Q").trim();
const SITE_HOST = "www.ttrtechnology.com";

const FORMS = {
  contact: "Contact page",
  "blog-sidebar": "Blog post form",
  "datasheet-download": "Datasheet download",
  "whitepaper-download": "Whitepaper download",
};
const FIELDS = [
  ["name", "Name", 160],
  ["company_name", "Company", 200],
  ["email", "Email", 200],
  ["phone", "Phone", 60],
  ["country", "Country", 80],
  ["resource", "Resource", 300],
  ["pdf", "PDF", 500],
  ["message", "Message", 5000],
  ["page", "Sent from", 500],
];

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
// one clean value: no control characters, one line unless it is the message, a fixed length at most
function clean(value, max, lines) {
  let v = typeof value === "string" ? value : "";
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (!lines) v = v.replace(/\s+/g, " ");
  return v.trim().slice(0, max);
}

export default async function handler(request) {
  // a plain visit says whether the forms can send, nothing else
  if (request.method === "GET") return json(200, { ok: true, ready: Boolean(SITE_KEY || HOOK), webhook: Boolean(HOOK) });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "GET, POST" } });

  // only the site's own pages may post here
  let origin = "";
  try {
    origin = new URL(request.headers.get("origin") ?? "").host;
  } catch {
    // no usable Origin header
  }
  if (!origin || origin !== new URL(request.url).host) return json(403, { ok: false, error: "origin" });

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return json(413, { ok: false, error: "too_large" });
    input = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "bad_request" });
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) return json(400, { ok: false, error: "bad_request" });

  // the hidden "website" field stays empty for people; a filled one is a bot, answered as if sent
  if (clean(input.website, 200)) return json(200, { ok: true });

  const data = {};
  for (const [name, , max] of FIELDS) data[name] = clean(input[name], max, name === "message");
  if (!data.name) data.name = [clean(input.first_name, 80), clean(input.last_name, 80)].filter(Boolean).join(" ");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return json(422, { ok: false, error: "email" });
  const kind = clean(input.form, 40);
  const form = FORMS[kind] ?? "Website form";

  const page = clean(input.page, 1000);
  let path = "/";
  try {
    path = new URL(page || "/", `https://${SITE_HOST}`).pathname;
  } catch {
    // keep "/"
  }
  const os = new URLSearchParams({ k: SITE_KEY, p: path, r: clean(input.referrer, 1000), u: clean(input.landing_page, 1000) || page });
  const keep = [
    ["name", data.name], ["company", data.company_name], ["email", data.email], ["phone", data.phone], ["country", data.country],
    ["message", data.message], ["resource", data.resource], ["pdf", data.pdf], ["form", form],
  ];
  for (const [name, value] of keep) if (value) os.set(`f_${name}`, value);

  const toOs = async () => {
    try {
      const r = await fetch(`${OS_URL}/api/site/form`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "user-agent": request.headers.get("user-agent") || "Mozilla/5.0 (ttrtechnology.com form)",
          "x-forwarded-for": (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "").split(",")[0].trim(),
          origin: `https://${SITE_HOST}`,
        },
        body: os,
        signal: AbortSignal.timeout(8000),
      });
      if (r.status >= 500) console.error("contact form: TTR OS answered", r.status, (await r.text()).slice(0, 300));
      return r.status < 500;
    } catch (error) {
      console.error("contact form: TTR OS not reachable", String(error));
      return false;
    }
  };
  // the lead webhook: one JSON payload, empty fields left out
  const toWebhook = async () => {
    if (!HOOK) return false;
    const payload = {
      form: kind || "website", first_name: clean(input.first_name, 80), last_name: clean(input.last_name, 80), ...data,
      page_title: clean(input.page_title, 300), referrer: clean(input.referrer, 1000), landing_page: clean(input.landing_page, 1000), submitted_at: new Date().toISOString(),
    };
    // the same values under names an email editor does not turn into links ("...Request.name", ".email", ".phone",
    // ".page" and ".company" read as web addresses there, which breaks the variable)
    Object.assign(payload, { lead_name: payload.name, lead_email: payload.email, lead_phone: payload.phone, lead_company: payload.company_name, lead_page: payload.page, lead_page_title: payload.page_title });
    for (const k of Object.keys(payload)) if (!payload[k]) delete payload[k];
    try {
      const r = await fetch(HOOK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000) });
      if (!r.ok) console.error("contact form: webhook answered", r.status, (await r.text()).slice(0, 300));
      return r.ok;
    } catch (error) {
      console.error("contact form: webhook not reachable", String(error));
      return false;
    }
  };

  const [os_ok, webhook] = await Promise.all([toOs(), toWebhook()]);
  return os_ok || webhook ? json(200, { ok: true, os: os_ok, webhook }) : json(502, { ok: false, error: "send" });
}
