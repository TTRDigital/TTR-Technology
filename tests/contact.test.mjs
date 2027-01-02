// The contact form's handler with stand-ins for TTR OS, the webhook and Postmark: what a person could have written is passed on, marked where
// the words could be a seller's, and the answer is "ok" only when somebody has the message.
import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

for (const name of ["LEAD_WEBHOOK_URL", "POSTMARK_SERVER_TOKEN", "TTR_OS_URL", "TTR_SITE_KEY", "CONTACT_TO"]) delete process.env[name];
// api/contact.js is an ES module for Vercel, in a package that doesn't say so
const source = readFileSync(new URL("../api/contact.js", import.meta.url), "utf8");
const load = async (n = 0) => (await import(`data:text/javascript;base64,${Buffer.from(`${source}\n// ${n}`).toString("base64")}`)).default;
const handler = await load();

const SECRET = "made-up-secret";
const hmac = (text) => createHmac("sha256", SECRET).update(text, "utf8").digest("hex");
const NOT_SENT = { status: 422, ok: false, error: "not_sent" };
let os, emails, hooks, answer, emailStatus, visitor = 0;
beforeEach(() => {
  [os, emails, hooks] = [[], [], []];
  answer = () => Response.json({ ok: true, outcome: "lead" });
  emailStatus = 200;
  process.env.TTR_FORM_SECRET = SECRET;
  mock.method(globalThis, "fetch", async (url, init) => {
    if (url.startsWith("https://api.postmarkapp.com/")) return emails.push(JSON.parse(init.body)), Response.json({}, { status: emailStatus });
    if (url.startsWith("https://hook.example/")) return hooks.push(JSON.parse(init.body)), Response.json({});
    assert.equal(url, "https://portal.ttrdigitalmarketing.com/api/site/form");
    os.push({ ...Object.fromEntries(new URLSearchParams(init.body)), signed: init.headers["x-ttr-signature"] });
    if (init.headers["x-ttr-signature"]) assert.equal(init.headers["x-ttr-signature"], hmac(init.body));
    return answer();
  });
  for (const level of ["warn", "error"]) mock.method(console, level, () => {});
});
afterEach(() => {
  mock.restoreAll();
  for (const name of ["LEAD_WEBHOOK_URL", "POSTMARK_SERVER_TOKEN"]) delete process.env[name];
});

const lead = { form: "contact", first_name: "Pat", last_name: "Example", email: "pat@example.com", phone: "(305) 555-0142", ttr_ms: "60000", page: "https://ttrtechnology.com/contact/" };
async function send(fields, { to = handler, ip = `198.51.100.${++visitor}` } = {}) {
  const headers = { origin: "https://ttrtechnology.com", "x-real-ip": ip };
  const res = await to(new Request("https://ttrtechnology.com/api/contact/", { method: "POST", headers, body: JSON.stringify({ ...lead, ...fields }) }));
  return { status: res.status, ...(await res.json()) };
}
const kept = (a) => assert.deepEqual([a.status, a.ok, a.os], [200, true, true]);

test("an ordinary message arrives signed, without a mark", async () => {
  for (const message of ["Can you look after 40 computers in Miami?", "We need a quote for managed IT. Our site is https://www.riverstone.example"]) {
    kept(await send({ message }));
    assert.equal(os.at(-1).f_message, message);
    assert.equal(os.at(-1).f_spam_check, undefined);
    assert.equal(os.at(-1).ttr_bot, "unknown");
    assert.ok(os.at(-1).signed && os.at(-1).ttr_ip && Math.abs(Date.now() - os.at(-1).ttr_ts) < 5000);
  }
});

test("words that buyers and sellers share: the message arrives whole, with the reason in a field of its own", async () => {
  for (const fields of [
    { message: "Should we hire an IT person, or outsource to you? We outsourced once and it went badly." },
    { message: "We want to outsource our helpdesk. About us: https://www.riverstone.example" },
    { message: "Our website redesign broke the email. Can you help? www.riverstone.example" },
    { message: "Please call me.", company_name: "www.riverstone.example" },
    { message: "We offer SEO and backlinks: https://pitch.example" },
  ]) {
    kept(await send(fields));
    assert.equal(os.at(-1).f_message, fields.message);
    assert.match(os.at(-1).f_spam_check, /possible sales pitch, or a real request/);
  }
});

test("a marked message also carries the mark in the email's subject and the webhook's message", async () => {
  Object.assign(process.env, { LEAD_WEBHOOK_URL: "https://hook.example/x", POSTMARK_SERVER_TOKEN: "made-up" });
  const to = await load(1);
  const message = "We want to outsource our helpdesk. https://www.riverstone.example";
  kept(await send({ message }, { to }));
  assert.ok(emails[0].Subject.startsWith("[Possible sales pitch] Website: Contact page"));
  assert.equal(hooks[0].message, `[Possible sales pitch] ${message}`);
  await send({ message: "Please call me." }, { to });
  assert.ok(emails[1].Subject.startsWith("Website: "));
  assert.equal(hooks[1].message, "Please call me.");
});

test("a long message loses nothing", async () => {
  const message = "We need help with our network. ".repeat(160).trim();
  assert.ok(message.length > 4000 && message.length <= 5000);
  kept(await send({ message }));
  const parts = [os[0].f_message, os[0].f_message_rest, os[0].f_message_rest_2];
  assert.ok(parts.every((p) => p.length <= 2000));
  assert.equal(parts.join(""), message);
});

test("what a bot does is refused, and nobody is thanked for it", async () => {
  assert.deepEqual(await send({ website: "x" }), NOT_SENT);
  assert.deepEqual(await send({ ttr_ms: "900" }), NOT_SENT);
  assert.deepEqual(await send({ ttr_ms: undefined }), NOT_SENT);
  assert.deepEqual(await send({ first_name: "https://spam.example" }), NOT_SENT);
  assert.equal(os.length, 0);
  for (let i = 0; i < 5; i++) kept(await send({}, { ip: "203.0.113.7" }));
  assert.deepEqual(await send({}, { ip: "203.0.113.7" }), NOT_SENT);
  assert.equal(os.length, 5);
});

test("not ok when TTR OS refuses, fails or doesn't answer, and ok when the email took it", async () => {
  const cases = {
    refuses: () => Response.json({ ok: false, outcome: "refused", reason: "rate_limit" }),
    "wrong signature": () => Response.json({ ok: false, reason: "signature" }, { status: 401 }),
    "not found": () => new Response("", { status: 404 }),
    "says nothing": () => new Response(null, { status: 204 }),
    fails: () => new Response("", { status: 500 }),
    "is silent": () => Promise.reject(new DOMException("", "TimeoutError")),
  };
  for (const [what, bad] of Object.entries(cases)) {
    answer = bad;
    assert.deepEqual(await send({}), { status: 502, ok: false, error: "send" }, what);
  }
  process.env.POSTMARK_SERVER_TOKEN = "made-up";
  const a = await send({});
  assert.deepEqual([a.status, a.ok, a.os, a.email], [200, true, false, true]);
  emailStatus = 400;
  assert.equal((await send({})).status, 502);
});

test("without the form secret the lead still goes, unsigned, but doesn't count as kept", async () => {
  delete process.env.TTR_FORM_SECRET;
  answer = () => new Response(null, { status: 204 });
  assert.equal((await send({})).status, 502);
  assert.equal(os.length, 1);
  assert.equal(os[0].signed, undefined);
});

test("TTR OS's own signed email check still works", async () => {
  process.env.POSTMARK_SERVER_TOKEN = "made-up";
  const ts = String(Date.now());
  const check = async (sig) => (await handler(new Request(`https://ttrtechnology.com/api/contact/?check=email&ts=${ts}&sig=${sig}`))).status;
  assert.equal(await check(hmac(`email-check:${ts}`)), 200);
  assert.equal(await check("0".repeat(64)), 403);
});
