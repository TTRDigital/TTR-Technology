// Vercel only: the site's own form handler (Kia, Dec 15: "we are in charge now, should be our own form"). The forms (contact page,
// blog post sidebar, download forms) post their fields here as JSON, and each submission goes to TTR OS
// (POST https://portal.ttrdigitalmarketing.com/api/site/form with the site's key): TTR OS saves the lead and sends the team's
// email and text alerts (settings lead_alerts, ttr-technology). No other email service in between.
// No GoHighLevel copy (TTR-4581, Jan 2027: every lead lives in TTR OS). A webhook copy goes out only if LEAD_WEBHOOK_URL is set in Vercel;
// there is no built-in address any more.
// With a Postmark token set, each submission is also emailed through Postmark (https://postmarkapp.com) to CONTACT_TO, the
// visitor's address as the reply-to (client, Dec 15 2026: submissions to info@ttrtechnology.com).
// The visitor sees "Thank you" when TTR OS, the webhook (if set) or the email took the lead; otherwise the form says to call or email.
//
// Vercel > Settings > Environment Variables (all optional):
//   POSTMARK_SERVER_TOKEN  the Postmark server's API token: turns the email on. Never put it in the code.
//   CONTACT_TO             who gets the email, comma separated (default info@ttrtechnology.com)
//   CONTACT_FROM           the sender, an address or domain verified in Postmark (default "TTR Technology Website <website@ttrtechnology.com>")
//   POSTMARK_STREAM        the Postmark message stream (default outbound)
//   TTR_OS_URL        TTR OS (default https://portal.ttrdigitalmarketing.com)
//   TTR_SITE_KEY      the site's TTR OS key (default the public key in lib/data/site.ts; it only says which site a lead belongs to)
//   LEAD_WEBHOOK_URL  a webhook that also gets each submission as JSON (unset: none; "off" is the same as unset)
export const config = { runtime: "edge" };

const HOOK = ((v) => (v.toLowerCase() === "off" ? "" : v))((process.env.LEAD_WEBHOOK_URL ?? "").trim());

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

const esc = (v) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const MIN_MS = 3000;
const SELLER = /\b(seo|backlinks?|guest post|web ?design|website (design|redesign)|rank(ing)? (your|on)|first page of google|lead generation|marketing (services|agency|proposal)|increase your (traffic|sales|leads)|crypto|bitcoin|casino|viagra|white ?label|outsourc\w*|offshore|developers? for hire)\b/gi;
const LINK = /https?:\/\/|www\./gi;
const hits = new Map();
function tooMany(ip) {
  const now = Date.now(), recent = (hits.get(ip) || []).filter((t) => now - t < 600000);
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 600000)) hits.delete(k);
  return recent.length > 5;
}
/** A seller pitch: two or more pitch phrases, or one with a link, or three links, or a link in the name or company. */
function isPitch(d) {
  const text = d.message || "", pitch = (text.match(SELLER) || []).length, links = (text.match(LINK) || []).length;
  return /https?:|www\./i.test(`${d.name} ${d.company_name}`) || pitch >= 2 || (pitch >= 1 && links >= 1) || links >= 3;
}

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
// one clean value: no control characters, one line unless it is the message, a fixed length at most
function clean(value, max, lines) {
  let v = typeof value === "string" ? value : "";
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (!lines) v = v.replace(/\s+/g, " ");
  return v.trim().slice(0, max);
}

// TTR OS's email check (TTR-4581): GET ?check=email&ts=<ms>&sig=<hex HMAC-SHA256 of "email-check:<ts>", keyed with TTR_FORM_SECRET>.
// Only TTR OS holds that secret, so nobody else can start it. It sends one message to Postmark's test address
// (test@blackhole.postmarkapp.com: Postmark checks the sender as for any email, then delivers nothing) and answers whether Postmark took
// it, so TTR OS knows when the email copy to CONTACT_TO works again. One check per 10 minutes per server instance; no address in the answer.
let lastCheck = { at: 0, answer: null };
async function signedOk(url) {
  const secret = (process.env.TTR_FORM_SECRET ?? "").trim();
  const ts = url.searchParams.get("ts") ?? "", sig = (url.searchParams.get("sig") ?? "").toLowerCase();
  if (!secret || !/^\d{10,16}$/.test(ts) || !/^[0-9a-f]{64}$/.test(sig) || Math.abs(Date.now() - Number(ts)) > 300000) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`email-check:${ts}`)));
  const want = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
async function emailCheck(token) {
  if (!token) return { email_ok: false, email_code: "no_token" };
  if (lastCheck.answer && Date.now() - lastCheck.at < 600000) return lastCheck.answer;
  let answer;
  try {
    const r = await fetch("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json", "x-postmark-server-token": token },
      body: JSON.stringify({
        From: process.env.CONTACT_FROM || "TTR Technology Website <website@ttrtechnology.com>",
        To: "test@blackhole.postmarkapp.com",
        Subject: "TTR OS email check",
        TextBody: "TTR OS checks that the website's email copy can be sent. Nothing is delivered.",
        MessageStream: process.env.POSTMARK_STREAM || "outbound",
      }),
      signal: AbortSignal.timeout(8000),
    });
    const text = (await r.text()).slice(0, 300);
    answer = r.ok ? { email_ok: true } : { email_ok: false, email_code: Number(/"ErrorCode"\s*:\s*(\d+)/.exec(text)?.[1] ?? r.status) };
  } catch {
    answer = { email_ok: false, email_code: 0 };
  }
  lastCheck = { at: Date.now(), answer };
  return answer;
}

export default async function handler(request) {
  // a plain visit says whether the forms can send, nothing else
  const token = (process.env.POSTMARK_SERVER_TOKEN ?? "").trim();
  if (request.method === "GET") {
    const url = new URL(request.url);
    if (url.searchParams.get("check") === "email") {
      if (!(await signedOk(url))) return json(403, { ok: false, error: "signature" });
      return json(200, { ok: true, ...(await emailCheck(token)) });
    }
  }
  // email_to says only whether CONTACT_TO is set ("custom") or the default address is used, never the address
  if (request.method === "GET")
    return json(200, { ok: true, ready: Boolean(SITE_KEY || HOOK || token), webhook: Boolean(HOOK), email: Boolean(token), email_to: (process.env.CONTACT_TO ?? "").trim() ? "custom" : "default" });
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
  // Spam guard (Kia, Dec 18; TTR-4673): too fast (or no timing at all), too many from one address, links in the name, seller pitches. Bots get the normal answer and nothing is sent.
  const ms = Number(clean(input.ttr_ms, 12));
  if (!Number.isFinite(ms) || ms < MIN_MS) return json(200, { ok: true });
  const ip = (request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0] || "unknown").trim();
  if (tooMany(ip)) return json(200, { ok: true });

  const data = {};
  for (const [name, , max] of FIELDS) data[name] = clean(input[name], max, name === "message");
  if (!data.name) data.name = [clean(input.first_name, 80), clean(input.last_name, 80)].filter(Boolean).join(" ");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return json(422, { ok: false, error: "email" });
  const kind = clean(input.form, 40);
  if (isPitch(data)) return json(200, { ok: true });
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

  // the email, through Postmark (only with a token). When Postmark refuses it, its error number goes back in the answer
  // (email_code: 10 wrong token, 400 sender not verified, 412 account not approved yet for this recipient, ...).
  let emailCode;
  const toEmail = async () => {
    if (!token) return false;
    const rows = FIELDS.map(([name, label]) => [label, data[name]]).filter(([, value]) => value);
    try {
      const r = await fetch("https://api.postmarkapp.com/email", {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json", "x-postmark-server-token": token },
        body: JSON.stringify({
          From: process.env.CONTACT_FROM || "TTR Technology Website <website@ttrtechnology.com>",
          To: (process.env.CONTACT_TO || "info@ttrtechnology.com").split(",").map((v) => v.trim()).filter(Boolean).join(", "),
          ReplyTo: data.email,
          Subject: `Website: ${form} - ${data.name || data.email}`,
          TextBody: [`New submission from the website (${form})`, "", ...rows.map(([label, value]) => `${label}: ${value}`)].join("\n"),
          HtmlBody:
            `<p>New submission from the website (${esc(form)})</p><table cellpadding="6" style="border-collapse:collapse">` +
            rows.map(([label, value]) => `<tr><td valign="top"><strong>${esc(label)}</strong></td><td>${esc(value).replace(/\n/g, "<br>")}</td></tr>`).join("") +
            "</table>",
          MessageStream: process.env.POSTMARK_STREAM || "outbound",
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) {
        const answer = (await r.text()).slice(0, 300);
        console.error("contact form: Postmark answered", r.status, answer);
        emailCode = Number(/"ErrorCode"\s*:\s*(\d+)/.exec(answer)?.[1] ?? r.status);
      }
      return r.ok;
    } catch (error) {
      console.error("contact form: Postmark not reachable", String(error));
      emailCode = 0;
      return false;
    }
  };

  const [os_ok, webhook, email] = await Promise.all([toOs(), toWebhook(), toEmail()]);
  return os_ok || webhook || email ? json(200, { ok: true, os: os_ok, webhook, email, ...(emailCode === undefined ? {} : { email_code: emailCode }) }) : json(502, { ok: false, error: "send" });
}
