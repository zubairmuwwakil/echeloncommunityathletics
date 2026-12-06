import { test } from "node:test";
import assert from "node:assert/strict";
import { addSubscriber } from "./subscriber.js";

const record = {
  email: "ama@example.com", name: "Ama", program: "youth-camps", town: "Whitby",
  consentText: "Email me about this program. I can unsubscribe at any time.",
  consentSource: "echeloncommunity.ca waitlist form",
  consentAt: "2026-12-05T15:00:00.000Z",
};

function fake(status, body = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, fetcher };
}

test("posts the contact with consent properties and a bearer key", async () => {
  const { calls, fetcher } = fake(200, { object: "contact", id: "479e3145" });
  await addSubscriber(record, "key_test", fetcher);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/contacts");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.authorization, "Bearer key_test");
  assert.equal(calls[0].init.headers["content-type"], "application/json");
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.email, "ama@example.com");
  assert.equal(body.first_name, "Ama");
  assert.deepEqual(body.properties, {
    consent_text: record.consentText,
    consent_source: record.consentSource,
    consent_at: record.consentAt,
    program: "youth-camps",
    town: "Whitby",
  });
  assert.equal("unsubscribed" in body, false);
});

test("omits first_name when the visitor gave no name", async () => {
  const { calls, fetcher } = fake(200);
  await addSubscriber({ ...record, name: "" }, "key_test", fetcher);
  assert.equal("first_name" in JSON.parse(calls[0].init.body), false);
});

test("resolves when the contact already exists", async () => {
  const { fetcher } = fake(409, { name: "validation_error", message: "Contact already exists." });
  await addSubscriber(record, "key_test", fetcher);
});

test("throws on a 5xx", async () => {
  await assert.rejects(addSubscriber(record, "key_test", fake(503).fetcher), /503/);
});

test("throws on a 429", async () => {
  await assert.rejects(addSubscriber(record, "key_test", fake(429).fetcher), /429/);
});

test("throws on a rejected key or invalid contact", async () => {
  await assert.rejects(addSubscriber(record, "bad", fake(401).fetcher), /401/);
  await assert.rejects(addSubscriber(record, "key_test", fake(422).fetcher), /422/);
});
