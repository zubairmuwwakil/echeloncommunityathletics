/** Wording shown beside the waitlist checkbox. The form imports this, so stored and shown text cannot drift. */
export const INTEREST_CONSENT_TEXT = "Email me about this program. I can unsubscribe at any time.";

const INTEREST_CONSENT_SOURCE = "echeloncommunity.ca waitlist form";
const REQUEST_CONSENT_SOURCE = "echeloncommunity.ca town request form";

/**
 * Proof of consent for a marketing contact. The waitlist ("interest") and town-request forms
 * show the same opt-in; partner and contact forms consent to a reply only, so they get null.
 * A town request has no program id, so its program reads "town-request: <activity>".
 */
export function consentRecord({ kind, values }, now = new Date()) {
  if (kind !== "interest" && kind !== "request") return null;
  const program = kind === "request" ? `town-request: ${String(values.activity ?? "").trim()}` : String(values.program ?? "").trim();
  return {
    email: String(values.email ?? "").trim().toLowerCase(),
    name: String(values.name ?? "").trim(),
    program,
    town: String(values.town ?? "").trim(),
    consentText: INTEREST_CONSENT_TEXT,
    consentSource: kind === "request" ? REQUEST_CONSENT_SOURCE : INTEREST_CONSENT_SOURCE,
    consentAt: now.toISOString(),
  };
}
