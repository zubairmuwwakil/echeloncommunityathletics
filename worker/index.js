import { handleInquiry } from "./handler.js";
import { expireLocations } from "./location-expiry.js";
import { handleLocation } from "./location.js";
import { sendInquiry } from "./mailer.js";
import { addSubscriber } from "./subscriber.js";
import { verifyTurnstile } from "./turnstile.js";

/** The visitor's rate limit check, or undefined (no check) without the binding. */
const limiter = (binding) =>
  binding ? async (ip) => (await binding.limit({ key: ip || "unknown" })).success : undefined;

/**
 * Serves the static site from ./dist and handles the two API routes and the daily location cleanup.
 * Requests on www.echeloncommunity.ca redirect to the apex domain; wrangler.jsonc
 * runs the Worker first for every request so that redirect can happen.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/api/inquiry") {
      const send = env.GOOGLE_SCRIPT_URL && env.INQUIRY_SIGNING_KEY
        ? (email) => sendInquiry(email, env.GOOGLE_SCRIPT_URL, env.INQUIRY_SIGNING_KEY)
        : null;
      const subscribe = env.RESEND_API_KEY
        ? (record) => addSubscriber(record, env.RESEND_API_KEY)
        : undefined;
      // Both guards are optional: without the binding or the secret that check is skipped.
      const guards = {
        allow: limiter(env.INQUIRY_LIMITER),
        verify: env.TURNSTILE_SECRET_KEY ? (token, ip) => verifyTurnstile(token, env.TURNSTILE_SECRET_KEY, ip) : undefined,
      };
      return handleInquiry(request, env, send, subscribe, guards);
    }
    if (url.pathname === "/api/location") {
      return handleLocation(request, env, env.LOCATIONS_DB, { allow: limiter(env.LOCATION_LIMITER) });
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },

  /** Runs daily (see "triggers" in wrangler.jsonc). Without the database there is nothing to do. */
  async scheduled(controller, env) {
    const removed = await expireLocations(env.LOCATIONS_DB);
    if (removed) console.log(`removed ${removed} expired locations`);
  },
};
