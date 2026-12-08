import { test } from "node:test";
import assert from "node:assert/strict";
import { handleInquiry, validate } from "./handler.js";
import { INTEREST_CONSENT_TEXT } from "./consent.js";

const env = {
  SITE_ORIGIN: "https://echeloncommunity.ca",
};

const interest = {
  kind: "interest",
  program: "youth-camps",
  name: "Ama",
  email: "ama@example.com",
  town: "Whitby",
  for: "My child",
  consent: "yes",
  elapsed: 9000,
};

const post = (body, headers = {}) =>
  new Request("https://echeloncommunity.ca/api/inquiry", {
    method: "POST",
    headers: { "content-type": "application/json", origin: env.SITE_ORIGIN, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const capture = () => {
  const sent = [];
  return { sent, send: async (raw) => void sent.push(raw) };
};

test("sends a valid waitlist signup with the visitor as Reply-To", async () => {
  const { sent, send } = capture();
  const res = await handleInquiry(post(interest), env, send);
  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].replyTo, "ama@example.com");
  assert.equal(sent[0].subject, "Waitlist: youth-camps (Whitby)");
  assert.match(sent[0].body, /For: My child/);
});

test("a header injection attempt cannot add headers", async () => {
  const { sent, send } = capture();
  const res = await handleInquiry(post({ ...interest, name: "Eve\r\nBcc: victim@example.com", town: "Ajax\nX: y" }), env, send);
  assert.equal(res.status, 200);
  assert.equal(sent[0].subject, "Waitlist: youth-camps (Ajax X: y)");
  assert.match(sent[0].body, /Name: Eve Bcc: victim@example.com/);
  assert.doesNotMatch(sent[0].body, /^Bcc:/m);
  assert.doesNotMatch(sent[0].body, /^X: y/m);
});

test("rejects an email address carrying a newline", () => {
  assert.equal(validate({ ...interest, email: "a@b.com\r\nBcc: x@y.com" }).error, "missing");
});

test("requires consent", async () => {
  const res = await handleInquiry(post({ ...interest, consent: undefined }), env, capture().send);
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { error: "missing", field: "consent" });
});

test("partner inquiries need an organization and a message", () => {
  const base = { kind: "partner", name: "Sam", email: "sam@example.com", consent: "yes", partnerType: "Workplace or team event" };
  assert.equal(validate(base).field, "organization");
  assert.equal(validate({ ...base, organization: "Acme" }).field, "message");
  assert.equal(validate({ ...base, organization: "Acme", message: "Team day in June" }).kind, "partner");
});

test("bots get a quiet ok and nothing is sent", async () => {
  for (const body of [{ ...interest, website: "spam.example" }, { ...interest, elapsed: 300 }]) {
    const { sent, send } = capture();
    const res = await handleInquiry(post(body), env, send);
    assert.equal(res.status, 200);
    assert.equal(sent.length, 0);
  }
});

test("other origins, wrong methods and bad JSON are refused", async () => {
  const send = capture().send;
  assert.equal((await handleInquiry(post(interest, { origin: "https://evil.example" }), env, send)).status, 403);
  assert.equal((await handleInquiry(new Request("https://echeloncommunity.ca/api/inquiry"), env, send)).status, 405);
  assert.equal((await handleInquiry(post("{not json"), env, send)).status, 400);
  assert.equal((await handleInquiry(post("x".repeat(20_000)), env, send)).status, 413);
});

test("answers 503 until email is configured, so the page offers the mailto fallback", async () => {
  const res = await handleInquiry(post(interest), { SITE_ORIGIN: env.SITE_ORIGIN }, null);
  assert.equal(res.status, 503);
});

test("preserves non-ASCII subjects in JSON email payloads", async () => {
  const { sent, send } = capture();
  await handleInquiry(post({ ...interest, town: "Port Perry — Scugog" }), env, send);
  assert.equal(sent[0].subject, "Waitlist: youth-camps (Port Perry — Scugog)");
});

const audience = () => {
  const added = [];
  return { added, subscribe: async (record) => void added.push(record) };
};

test("a waitlist sign-up is added to the audience after the email is sent", async () => {
  const { sent, send } = capture();
  const { added, subscribe } = audience();
  const res = await handleInquiry(post(interest), env, send, subscribe);
  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(added.length, 1);
  assert.equal(added[0].email, "ama@example.com");
  assert.equal(added[0].consentText, INTEREST_CONSENT_TEXT);
});

test("a failed audience write still returns ok and still emails Echelon", async () => {
  const { sent, send } = capture();
  const log = console.error;
  console.error = () => {};
  try {
    const res = await handleInquiry(post(interest), env, send, async () => {
      throw new Error("resend down");
    });
    assert.equal(res.status, 200);
    assert.equal(sent.length, 1);
  } finally {
    console.error = log;
  }
});

test("partner and contact forms never reach the audience", async () => {
  const { added, subscribe } = audience();
  const base = { name: "Kofi", email: "kofi@example.com", consent: "yes", elapsed: 9000 };
  const partner = { ...base, kind: "partner", partnerType: "School", organization: "Ajax High", message: "Hi" };
  const contact = { ...base, kind: "contact", message: "Hello" };
  for (const body of [partner, contact]) {
    const res = await handleInquiry(post(body), env, capture().send, subscribe);
    assert.equal(res.status, 200);
  }
  assert.equal(added.length, 0);
});

test("a honeypot or instant submit never reaches the audience", async () => {
  const { added, subscribe } = audience();
  for (const body of [{ ...interest, website: "http://spam.example" }, { ...interest, elapsed: 100 }]) {
    const res = await handleInquiry(post(body), env, capture().send, subscribe);
    assert.equal(res.status, 200);
  }
  assert.equal(added.length, 0);
});

test("works with no subscribe function configured", async () => {
  const { sent, send } = capture();
  const res = await handleInquiry(post(interest), env, send, undefined);
  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
});

test("a failed inquiry email does not add to the audience", async () => {
  const { added, subscribe } = audience();
  const res = await handleInquiry(post(interest), env, async () => {
    throw new Error("mail down");
  }, subscribe);
  assert.equal(res.status, 502);
  assert.equal(added.length, 0);
});

const guard = (overrides = {}) => ({ allow: async () => true, verify: async () => true, ...overrides });

test("a rate-limited visitor gets 429 and nothing is sent", async () => {
  const { sent, send } = capture();
  const { added, subscribe } = audience();
  const res = await handleInquiry(post(interest), env, send, subscribe, guard({ allow: async () => false }));
  assert.equal(res.status, 429);
  assert.equal(sent.length, 0);
  assert.equal(added.length, 0);
});

test("the rate limiter is keyed by the visitor's IP", async () => {
  const keys = [];
  const res = await handleInquiry(
    post(interest, { "cf-connecting-ip": "203.0.113.9" }), env, capture().send, undefined,
    guard({ allow: async (key) => (keys.push(key), true) }),
  );
  assert.equal(res.status, 200);
  assert.deepEqual(keys, ["203.0.113.9"]);
});

test("a failed human check gets 403 and nothing is sent or added", async () => {
  const { sent, send } = capture();
  const { added, subscribe } = audience();
  const res = await handleInquiry(post({ ...interest, "cf-turnstile-response": "bad" }), env, send, subscribe, guard({ verify: async () => false }));
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { error: "captcha" });
  assert.equal(sent.length, 0);
  assert.equal(added.length, 0);
});

test("the Turnstile token and visitor IP reach the verifier", async () => {
  const seen = [];
  const res = await handleInquiry(
    post({ ...interest, "cf-turnstile-response": "tok123" }, { "cf-connecting-ip": "203.0.113.9" }), env, capture().send, undefined,
    guard({ verify: async (token, ip) => (seen.push([token, ip]), true) }),
  );
  assert.equal(res.status, 200);
  assert.deepEqual(seen, [["tok123", "203.0.113.9"]]);
});

test("if Cloudflare's check errors, the visitor is not blocked", async () => {
  const { sent, send } = capture();
  const log = console.error;
  console.error = () => {};
  try {
    const res = await handleInquiry(post(interest), env, send, undefined, guard({ verify: async () => { throw new Error("cf down"); } }));
    assert.equal(res.status, 200);
    assert.equal(sent.length, 1);
  } finally {
    console.error = log;
  }
});

test("bots tripping the honeypot do not consume Turnstile or rate-limit calls", async () => {
  let calls = 0;
  const count = async () => (calls++, true);
  await handleInquiry(post({ ...interest, website: "x" }), env, capture().send, undefined, { allow: count, verify: count });
  assert.equal(calls, 0);
});

test("a town typed after choosing Somewhere else replaces it", async () => {
  const { sent, send } = capture();
  const { added, subscribe } = audience();
  await handleInquiry(post({ ...interest, town: "Somewhere else", townOther: "Kamloops, BC" }), env, send, subscribe);
  assert.equal(sent[0].subject, "Waitlist: youth-camps (Kamloops, BC)");
  assert.match(sent[0].body, /Town: Kamloops, BC/);
  assert.doesNotMatch(sent[0].body, /Somewhere else/);
  assert.equal(added[0].town, "Kamloops, BC");
});

test("a typed town is ignored when a listed town is chosen", () => {
  assert.equal(validate({ ...interest, townOther: "Kamloops" }).values.town, "Whitby");
});

test("Somewhere else stays when no town is typed", () => {
  assert.equal(validate({ ...interest, town: "Somewhere else", townOther: "  " }).values.town, "Somewhere else");
});

test("rejects an overlong typed town", () => {
  assert.deepEqual(validate({ ...interest, town: "Somewhere else", townOther: "x".repeat(61) }), { error: "too_long", field: "townOther" });
});

const request = {
  kind: "request",
  name: "Lee",
  email: "lee@example.com",
  town: "Kingston, ON",
  activity: "Pickleball",
  for: "55+",
  help: "Venue, Coaching",
  consent: "yes",
  elapsed: 9000,
};

test("a town request is emailed with its town, activity and offer of help", async () => {
  const { sent, send } = capture();
  const res = await handleInquiry(post(request), env, send);
  assert.equal(res.status, 200);
  assert.equal(sent[0].subject, "Town request: Pickleball (Kingston, ON)");
  assert.match(sent[0].body, /Activity: Pickleball/);
  assert.match(sent[0].body, /For: 55\+/);
  assert.match(sent[0].body, /Can help with: Venue, Coaching/);
  assert.match(sent[0].body, /via the request form/);
});

test("a town request needs a town and an activity, but not an offer of help", () => {
  assert.equal(validate({ ...request, town: " " }).field, "town");
  assert.equal(validate({ ...request, activity: "" }).field, "activity");
  assert.equal(validate({ ...request, help: undefined }).kind, "request");
});

test("a town request is added to the audience with its own source", async () => {
  const { added, subscribe } = audience();
  await handleInquiry(post(request), env, capture().send, subscribe);
  assert.equal(added.length, 1);
  assert.equal(added[0].program, "town-request: Pickleball");
  assert.equal(added[0].town, "Kingston, ON");
  assert.equal(added[0].consentSource, "echeloncommunity.ca town request form");
});

test("rejects an overlong offer of help", () => {
  assert.deepEqual(validate({ ...request, help: "x".repeat(81) }), { error: "too_long", field: "help" });
});
