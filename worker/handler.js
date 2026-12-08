/**
 * POST /api/inquiry: validates a website form and emails it to Echelon's inbox.
 *
 * Pure function of (request, env, send) so it can be tested in Node. `send(email)`
 * delivers a validated inquiry through Echelon's Google Workspace script.
 */

import { consentRecord } from "./consent.js";

const KINDS = new Set(["interest", "request", "partner", "contact"]);
const EMAIL = /^[^\s@<>"',;:\\]+@[^\s@<>"',;:\\]+\.[a-z]{2,}$/i;
const MAX_BODY = 12_000;
const MIN_ELAPSED_MS = 2500;

const LIMITS = {
  name: 80,
  email: 160,
  program: 60,
  /** The town-request form's sport, e.g. "Pickleball". */
  activity: 40,
  town: 60,
  /** Typed by visitors who choose "Somewhere else" as their town. */
  townOther: 60,
  for: 20,
  /** Town-request form: venue, coaching and/or volunteering, joined with commas by the page. */
  help: 80,
  partnerType: 60,
  organization: 120,
  phone: 40,
  message: 3000,
};

const LABELS = {
  program: "Program",
  activity: "Activity",
  town: "Town",
  for: "For",
  help: "Can help with",
  partnerType: "About",
  organization: "Organization",
  phone: "Phone",
  message: "Message",
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/** Strips control characters and line breaks so values can't inject headers. */
const oneLine = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
const multiLine = (v) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim();

export function validate(input) {
  if (!input || typeof input !== "object") return { error: "invalid" };
  const kind = oneLine(input.kind);
  if (!KINDS.has(kind)) return { error: "invalid" };

  const v = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const raw = key === "message" ? multiLine(input[key]) : oneLine(input[key]);
    if (raw.length > max) return { error: "too_long", field: key };
    v[key] = raw;
  }

  // A typed town says where "Somewhere else" is; it replaces the placeholder everywhere downstream.
  if (v.town === "Somewhere else" && v.townOther) v.town = v.townOther;
  delete v.townOther;

  const required = ["name", "email"];
  if (kind === "interest") required.push("program", "town");
  if (kind === "request") required.push("town", "activity");
  if (kind === "partner") required.push("partnerType", "organization", "message");
  if (kind === "contact") required.push("message");
  for (const key of required) if (!v[key]) return { error: "missing", field: key };

  if (!EMAIL.test(v.email)) return { error: "missing", field: "email" };
  if (input.consent !== "yes") return { error: "missing", field: "consent" };

  return { kind, values: v };
}

export function compose({ kind, values }, env, now = new Date()) {
  const subjects = {
    interest: `Waitlist: ${values.program} (${values.town})`,
    request: `Town request: ${values.activity} (${values.town})`,
    partner: `Partner inquiry: ${values.organization}`,
    contact: `Message from ${values.name}`,
  };
  const lines = [`Name: ${values.name}`, `Email: ${values.email}`];
  for (const [key, label] of Object.entries(LABELS)) {
    if (values[key] && key !== "message") lines.push(`${label}: ${values[key]}`);
  }
  if (values.message) lines.push("", values.message);
  lines.push("", `Consent: yes, via the ${kind} form on ${now.toISOString()}`, "Reply to this email to answer them directly.");

  return {
    replyTo: values.email,
    subject: subjects[kind],
    body: `${lines.join("\n")}\n`,
  };
}

/**
 * `subscribe(record)` is optional and adds a waitlist sign-up to the audience. It runs only
 * after `send` succeeds, and its failure never reaches the visitor: the inquiry email is
 * the backup record of the sign-up.
 *
 * `guards` are optional abuse checks. `allow(ip)` is a rate limiter that resolves false when the
 * visitor is over the limit; `verify(token, ip)` resolves false when the Turnstile challenge fails.
 * If `verify` throws (Cloudflare unreachable) the visitor is let through, because the rate limit
 * and honeypot still apply and the owner's inbox is the record.
 */
export async function handleInquiry(request, env, send, subscribe, guards = {}) {
  const { allow, verify } = guards;
  if (request.method !== "POST") return json(405, { error: "method" });
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return json(415, { error: "type" });

  const origin = request.headers.get("origin");
  if (origin && env.SITE_ORIGIN && origin !== env.SITE_ORIGIN) return json(403, { error: "origin" });

  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { error: "size" });

  let input;
  try {
    input = JSON.parse(text);
  } catch {
    return json(400, { error: "invalid" });
  }

  // Bots: a filled honeypot or an instant submit gets a quiet "ok" and no email.
  if (oneLine(input?.website) || Number(input?.elapsed) < MIN_ELAPSED_MS) return json(200, { ok: true });

  const ip = request.headers.get("cf-connecting-ip") ?? "";
  if (allow && !(await allow(ip))) return json(429, { error: "rate_limited" });

  const result = validate(input);
  if (result.error) return json(422, result);

  if (verify) {
    let human = true;
    try {
      human = await verify(String(input["cf-turnstile-response"] ?? ""), ip);
    } catch (err) {
      console.error("turnstile check failed", err);
    }
    if (!human) return json(403, { error: "captcha" });
  }

  if (!send) return json(503, { error: "not_configured" });

  try {
    await send(compose(result, env));
  } catch {
    return json(502, { error: "send_failed" });
  }

  const record = consentRecord(result);
  if (record && subscribe) {
    try {
      await subscribe(record);
    } catch (err) {
      console.error("audience write failed", err);
    }
  }
  return json(200, { ok: true });
}
