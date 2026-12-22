// The signed send of a lead to TTR OS (POST /api/site/form; the TTR OS form contract, TTR-4129; this site TTR-4674).
// The underscore keeps Vercel from serving this file as its own function: api/contact.js imports it.
//
// Why: TTR OS answers an unsigned send with an empty 204 whether it kept the lead or not, so an unsigned send can't tell a kept
// lead from a refused one. A send signed with this site's form secret gets a real answer, JSON { ok, outcome, reason }, and only
// ok=true means TTR OS kept it.
//
// The form secret is TTR_FORM_SECRET (server only, in Vercel; never in the code). It is made in TTR OS (TTR Technology >
// Integrations > Form secret) and must be the same in TTR OS and in Vercel. Until it is set, the send stays unsigned exactly as before.
//
// The signature: x-ttr-signature = lowercase hex HMAC-SHA256 of the exact body sent (utf8), keyed with the secret. Web Crypto,
// because api/contact.js runs on the edge runtime (no node:crypto there). The signed body is the usual one plus ttr_bot=unknown
// (this site runs no BotID check; TTR OS keeps such a lead and tags it "unverified"), ttr_ip (the visitor's address, so TTR OS's
// limits count the visitor, not this server) and ttr_ts (now, in ms; TTR OS refuses a send more than 5 minutes off). The site's own
// spam checks stay where they are: no ttr_hp or ttr_ms is sent, so TTR OS doesn't judge the honeypot or the timing again.

/** The form secret, or "" when it is not set (the send then stays unsigned). */
export function formSecret(env = process.env) {
  return (env.TTR_FORM_SECRET ?? "").trim();
}

/** TTR OS reads at most this many characters of a body and checks the signature on what it read; it keeps 2,000 characters of a field. */
export const MAX_BODY = 60_000, MAX_FIELD = 2_000;

/**
 * The exact string to send and sign: the usual fields plus ttr_bot, ttr_ip and ttr_ts. Each value is cut to what TTR OS keeps, and if
 * the encoded body would still pass what TTR OS reads, the longest value is cut further until it fits, so the whole body is signed.
 */
export function signedBody(base, visitorIp, now = Date.now()) {
  const entries = [...base].map(([k, v]) => [k, v.slice(0, MAX_FIELD)]);
  entries.push(["ttr_bot", "unknown"], ["ttr_ip", String(visitorIp || "").split(",")[0].trim().slice(0, 64)], ["ttr_ts", String(now)]);
  let body = new URLSearchParams(entries).toString();
  while (body.length > MAX_BODY - 1_000) {
    let longest = 0;
    for (let i = 1; i < entries.length; i++) if (entries[i][1].length > entries[longest][1].length) longest = i;
    if (entries[longest][1].length < 16) break;
    entries[longest][1] = entries[longest][1].slice(0, Math.floor(entries[longest][1].length / 2));
    body = new URLSearchParams(entries).toString();
  }
  return body;
}

/** x-ttr-signature: lowercase hex HMAC-SHA256 of the raw body, keyed with the form secret. */
export async function signature(rawBody, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(rawBody)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** What to send: signed when the form secret is set, otherwise the unsigned body and headers unchanged. */
export async function prepareSend(base, headers, visitorIp, env = process.env, now = Date.now()) {
  const secret = formSecret(env);
  if (!secret) return { body: base, headers, signed: false };
  const body = signedBody(base, visitorIp, now);
  return { body, headers: { ...headers, "x-ttr-signature": await signature(body, secret) }, signed: true };
}

const word = (v) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/i.test(v) ? v : undefined);

/**
 * What TTR OS's answer to a SIGNED send means: kept only on 200 with ok=true (outcome "lead" or "not_customer"). The log line carries
 * the status, outcome and reason words only, never the visitor's details.
 */
export function readSignedAnswer(status, json) {
  const j = json && typeof json === "object" ? json : {};
  if (status === 200 && j.ok === true) return { kept: true };
  const why = [word(j.outcome) && `outcome ${word(j.outcome)}`, word(j.reason) && `reason ${word(j.reason)}`].filter(Boolean).join(", ");
  return { kept: false, log: `TTR OS answered ${status}${why ? ` (${why})` : ""}: lead not kept there` };
}
