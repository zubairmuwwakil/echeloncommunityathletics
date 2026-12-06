import { handleInquiry } from "./handler.js";
import { sendInquiry } from "./mailer.js";
import { addSubscriber } from "./subscriber.js";
import { verifyTurnstile } from "./turnstile.js";

/**
 * Serves the static site from ./dist and handles the one dynamic route.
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
        allow: env.INQUIRY_LIMITER ? async (ip) => (await env.INQUIRY_LIMITER.limit({ key: ip || "unknown" })).success : undefined,
        verify: env.TURNSTILE_SECRET_KEY ? (token, ip) => verifyTurnstile(token, env.TURNSTILE_SECRET_KEY, ip) : undefined,
      };
      return handleInquiry(request, env, send, subscribe, guards);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
