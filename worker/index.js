import { handleInquiry } from "./handler.js";
import { sendInquiry } from "./mailer.js";
import { addSubscriber } from "./subscriber.js";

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
      return handleInquiry(request, env, send, subscribe);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
