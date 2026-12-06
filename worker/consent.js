/** Wording shown beside the waitlist checkbox. The form imports this, so stored and shown text cannot drift. */
export const INTEREST_CONSENT_TEXT = "Email me about this program. I can unsubscribe at any time.";

const INTEREST_CONSENT_SOURCE = "echeloncommunity.ca waitlist form";

/**
 * Proof of consent for a marketing contact. Only the waitlist ("interest") form
 * is an opt-in; partner and contact forms consent to a reply only, so they get null.
 */
export function consentRecord({ kind, values }, now = new Date()) {
  if (kind !== "interest") return null;
  return {
    email: String(values.email ?? "").trim().toLowerCase(),
    name: String(values.name ?? "").trim(),
    program: String(values.program ?? "").trim(),
    town: String(values.town ?? "").trim(),
    consentText: INTEREST_CONSENT_TEXT,
    consentSource: INTEREST_CONSENT_SOURCE,
    consentAt: now.toISOString(),
  };
}
