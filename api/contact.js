// Vercel only: the site's own form handler. The forms (contact page, blog post sidebar,
// download forms of the first design) post their fields here as JSON and each submission
// is sent as an email through Resend (https://resend.com), no CRM in between.
//
// Vercel > Settings > Environment Variables:
//   RESEND_API_KEY  the Resend key (required; without it the forms answer "not sent")
//   CONTACT_TO      who gets the email, comma separated (default info@ttrtechnology.com)
//   CONTACT_FROM    the sender, on a domain verified in Resend
//                   (default "TTR Technology Website <website@ttrtechnology.com>")
export const config = { runtime: "edge" };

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
const esc = (v) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// one clean value: no control characters, one line unless it is the message, a fixed length at most
function clean(value, max, lines) {
  let v = typeof value === "string" ? value : "";
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (!lines) v = v.replace(/\s+/g, " ");
  return v.trim().slice(0, max);
}

export default async function handler(request) {
  const key = process.env.RESEND_API_KEY;
  // a plain visit says whether the forms can send, nothing else
  if (request.method === "GET") return json(200, { ok: true, ready: Boolean(key) });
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
  const form = FORMS[clean(input.form, 40)] ?? "Website form";

  if (!key) return json(503, { ok: false, error: "not_configured" });

  const rows = FIELDS.map(([name, label]) => [label, data[name]]).filter(([, value]) => value);
  const text = [`New submission from the website (${form})`, "", ...rows.map(([label, value]) => `${label}: ${value}`)].join("\n");
  const html =
    `<p>New submission from the website (${esc(form)})</p><table cellpadding="6" style="border-collapse:collapse">` +
    rows
      .map(([label, value]) => `<tr><td valign="top"><strong>${esc(label)}</strong></td><td>${esc(value).replace(/\n/g, "<br>")}</td></tr>`)
      .join("") +
    "</table>";

  let sent;
  try {
    sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || "TTR Technology Website <website@ttrtechnology.com>",
        to: (process.env.CONTACT_TO || "info@ttrtechnology.com").split(",").map((v) => v.trim()).filter(Boolean),
        reply_to: data.email,
        subject: `Website: ${form} - ${data.name || data.email}`,
        text,
        html,
      }),
    });
  } catch (error) {
    console.error("contact form: Resend not reachable", String(error));
    return json(502, { ok: false, error: "send" });
  }
  if (!sent.ok) {
    console.error("contact form: Resend answered", sent.status, (await sent.text()).slice(0, 500));
    return json(502, { ok: false, error: "send" });
  }
  return json(200, { ok: true });
}
