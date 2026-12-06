// The only file that names the email provider (Resend). To change provider, replace this file.
const CONTACTS_URL = "https://api.resend.com/contacts";

/**
 * Creates the contact in Echelon's audience. Resolves once the contact exists.
 * Create-only: it never updates an existing contact and never sends `unsubscribed`,
 * so someone who unsubscribed stays unsubscribed. Throws on any other outcome.
 */
export async function addSubscriber(record, apiKey, fetcher = fetch) {
  const body = {
    email: record.email,
    properties: {
      consent_text: record.consentText,
      consent_source: record.consentSource,
      consent_at: record.consentAt,
      program: record.program,
      town: record.town,
    },
  };
  if (record.name) body.first_name = record.name;

  const response = await fetcher(CONTACTS_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  // Resend does not document the already-exists response; 409 is the conventional one.
  if (response.ok || response.status === 409) return;
  throw new Error(`Resend rejected the contact (HTTP ${response.status})`);
}
