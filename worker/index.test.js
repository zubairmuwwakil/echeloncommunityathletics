import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";
import { LOCATION_CONSENT_VERSION } from "./location-consent.js";
import { testD1 } from "./test-d1.js";

const SITE_ORIGIN = "https://echeloncommunity.ca";
const save = () =>
  new Request(`${SITE_ORIGIN}/api/location`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE_ORIGIN, "cf-connecting-ip": "203.0.113.9" },
    body: JSON.stringify({ lat: 43.8971, lng: -78.8658, accuracy: 10, consentVersion: LOCATION_CONSENT_VERSION }),
  });

test("/api/location saves to the LOCATIONS_DB binding", async () => {
  const { db, rows } = testD1();
  const res = await worker.fetch(save(), { SITE_ORIGIN, LOCATIONS_DB: db });
  assert.equal(res.status, 200);
  assert.equal(rows("SELECT * FROM locations").length, 1);
});

test("/api/location uses its own rate limiter", async () => {
  const keys = [];
  const limiter = (success) => ({ limit: async ({ key }) => { keys.push(key); return { success }; } });
  const env = { SITE_ORIGIN, LOCATIONS_DB: testD1().db, LOCATION_LIMITER: limiter(false), INQUIRY_LIMITER: limiter(true) };
  assert.equal((await worker.fetch(save(), env)).status, 429);
  assert.deepEqual(keys, ["203.0.113.9"]);
});

test("/api/location answers 503 without the binding", async () => {
  assert.equal((await worker.fetch(save(), { SITE_ORIGIN })).status, 503);
});

test("the scheduled job removes and counts expired entries", async () => {
  const { db, sqlite, rows } = testD1();
  sqlite.exec("INSERT INTO locations VALUES ('old', 43.8971, -78.8658, 10, 'v1', '2020-01-15T00:00:00.000Z')");
  await worker.scheduled({}, { LOCATIONS_DB: db });
  assert.deepEqual(rows("SELECT * FROM locations"), []);
  assert.deepEqual(rows("SELECT * FROM town_totals"), [{ month: "2020-01", town: "Oshawa", count: 1 }]);
});

test("the scheduled job does nothing without the binding", async () => {
  await worker.scheduled({}, {});
});
