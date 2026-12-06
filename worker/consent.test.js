import { test } from "node:test";
import assert from "node:assert/strict";
import { consentRecord, INTEREST_CONSENT_TEXT } from "./consent.js";

test("builds a record for a waitlist sign-up", () => {
  const r = consentRecord({ kind: "interest", values: { email: " Ama@Example.com ", name: "Ama", program: "youth-camps", town: "Whitby" } }, new Date("2026-12-05T15:00:00Z"));
  assert.deepEqual(r, {
    email: "ama@example.com", name: "Ama", program: "youth-camps", town: "Whitby",
    consentText: INTEREST_CONSENT_TEXT,
    consentSource: "echeloncommunity.ca waitlist form",
    consentAt: "2026-12-05T15:00:00.000Z",
  });
});
test("returns null for partner and contact forms", () => {
  assert.equal(consentRecord({ kind: "partner", values: { email: "a@b.ca" } }), null);
  assert.equal(consentRecord({ kind: "contact", values: { email: "a@b.ca" } }), null);
});
test("wording matches what the form shows", () => {
  assert.equal(INTEREST_CONSENT_TEXT, "Email me about this program. I can unsubscribe at any time.");
});
