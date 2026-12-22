// node --test tests/  (TTR-4674): the signed send of a lead to TTR OS, and the contact handler with it.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

process.env.LEAD_WEBHOOK_URL = "off"; // only TTR OS in these tests: no webhook, no email
delete process.env.POSTMARK_SERVER_TOKEN;
const { formSecret, signedBody, signature, prepareSend, readSignedAnswer, MAX_BODY } = await import("../api/_ttr-os-signed.js");
const { default: handler } = await import("../api/contact.js");

test("the signature is HMAC-SHA256 hex of the exact body, like TTR OS checks it", async () => {
  const body = "k=abc&f_name=J%C3%BCrgen&ttr_ts=1";
  assert.equal(await signature(body, "s3cret"), createHmac("sha256", "s3cret").update(body, "utf8").digest("hex"));
});

test("no secret: the send stays unsigned and unchanged", async () => {
  const base = new URLSearchParams({ k: "key", f_name: "A" });
  const p = await prepareSend(base, { a: "1" }, "1.2.3.4", {});
  assert.equal(p.signed, false); assert.equal(p.body, base); assert.deepEqual(p.headers, { a: "1" });
  assert.equal(formSecret({ TTR_FORM_SECRET: "  " }), "");
});

test("the signed body adds ttr_bot, ttr_ip and ttr_ts, and fits what TTR OS reads", () => {
  const b = new URLSearchParams(signedBody(new URLSearchParams({ k: "key", f_message: "x".repeat(5000) }), "9.9.9.9, 10.0.0.1", 123));
  assert.equal(b.get("ttr_bot"), "unknown"); assert.equal(b.get("ttr_ip"), "9.9.9.9"); assert.equal(b.get("ttr_ts"), "123");
  assert.equal(b.get("f_message").length, 2000);
  const big = signedBody(new URLSearchParams({ k: "key", f_a: "日".repeat(2000), f_b: "日".repeat(2000), f_c: "日".repeat(2000), f_d: "日".repeat(2000) }), "1.1.1.1", 1);
  assert.ok(big.length <= MAX_BODY - 1000);
});

test("only 200 with ok=true counts as kept", () => {
  assert.equal(readSignedAnswer(200, { ok: true, outcome: "lead" }).kept, true);
  assert.equal(readSignedAnswer(200, { ok: true, outcome: "not_customer" }).kept, true);
  const no = readSignedAnswer(403, { ok: false, outcome: "refused", reason: "bad_signature" });
  assert.equal(no.kept, false); assert.match(no.log, /403 \(outcome refused, reason bad_signature\)/);
  assert.equal(readSignedAnswer(204, null).kept, false);
});

const post = (fields) => new Request("https://www.ttrtechnology.com/api/contact/", {
  method: "POST", headers: { origin: "https://www.ttrtechnology.com", "x-real-ip": "5.6.7.8", "content-type": "application/json" },
  body: JSON.stringify({ form: "contact", name: "Test Person", email: "t@example.com", message: "Need IT help", ttr_ms: "9000", page: "https://www.ttrtechnology.com/contact-us/", ...fields }),
});
async function withOs(answer, run) {
  const seen = [], real = globalThis.fetch;
  globalThis.fetch = async (url, init) => { seen.push({ url: String(url), init }); return answer(); };
  try { return await run(seen); } finally { globalThis.fetch = real; }
}

test("handler, secret set: the TTR OS send is signed, and a refusal is not shown as sent", async () => {
  process.env.TTR_FORM_SECRET = "test-secret";
  try {
    await withOs(() => Response.json({ ok: true, outcome: "lead" }), async (seen) => {
      const res = await handler(post({}));
      assert.equal(res.status, 200); assert.equal((await res.json()).os, true);
      const { init } = seen[0];
      assert.equal(init.headers["x-ttr-signature"], createHmac("sha256", "test-secret").update(init.body, "utf8").digest("hex"));
      const body = new URLSearchParams(init.body);
      assert.equal(body.get("ttr_ip"), "5.6.7.8"); assert.equal(body.get("ttr_bot"), "unknown"); assert.equal(body.get("f_email"), "t@example.com");
    });
    await withOs(() => Response.json({ ok: false, outcome: "refused", reason: "rate_limit" }, { status: 200 }), async () => {
      const res = await handler(post({ email: "u@example.com" }));
      assert.equal(res.status, 502); // nothing else took it (no webhook, no email): the form says to call or email
    });
  } finally { delete process.env.TTR_FORM_SECRET; }
});

test("handler, no secret: unsigned and counted as before (any answer under 500)", async () => {
  await withOs(() => new Response(null, { status: 204 }), async (seen) => {
    const res = await handler(post({ email: "v@example.com" }));
    assert.equal(res.status, 200); assert.equal((await res.json()).os, true);
    assert.equal(seen[0].init.headers["x-ttr-signature"], undefined);
    assert.ok(seen[0].init.body instanceof URLSearchParams);
  });
});
