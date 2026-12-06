import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstile } from "./turnstile.js";

const fake = (status, body) => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, fetcher };
};

test("posts the secret, token and visitor IP to Cloudflare and accepts success", async () => {
  const { calls, fetcher } = fake(200, { success: true });
  assert.equal(await verifyTurnstile("tok", "secret_test", "203.0.113.9", fetcher), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(calls[0].init.method, "POST");
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("secret"), "secret_test");
  assert.equal(form.get("response"), "tok");
  assert.equal(form.get("remoteip"), "203.0.113.9");
});

test("rejects a failed challenge", async () => {
  assert.equal(await verifyTurstileCall(), false);
  async function verifyTurstileCall() {
    return verifyTurnstile("tok", "s", undefined, fake(200, { success: false }).fetcher);
  }
});

test("rejects a missing token without calling Cloudflare", async () => {
  const { calls, fetcher } = fake(200, { success: true });
  assert.equal(await verifyTurnstile("", "s", "1.2.3.4", fetcher), false);
  assert.equal(calls.length, 0);
});

test("throws when Cloudflare itself fails, so the caller can decide", async () => {
  await assert.rejects(verifyTurnstile("tok", "s", undefined, fake(500, {}).fetcher));
});

test("rejects an oversized token without calling Cloudflare", async () => {
  const { calls, fetcher } = fake(200, { success: true });
  assert.equal(await verifyTurnstile("x".repeat(2049), "s", "1.2.3.4", fetcher), false);
  assert.equal(calls.length, 0);
});
