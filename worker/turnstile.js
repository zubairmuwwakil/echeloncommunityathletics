const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Checks a Cloudflare Turnstile token. Resolves true or false for the challenge itself;
 * throws if Cloudflare cannot be reached or answers with an error, so the caller decides
 * whether that blocks the visitor.
 */
export async function verifyTurnstile(token, secret, ip, fetcher = fetch) {
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  const response = await fetcher(SITEVERIFY, { method: "POST", body: form });
  if (!response.ok) throw new Error(`Turnstile returned ${response.status}`);
  const result = await response.json();
  return result.success === true;
}
