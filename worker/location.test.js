import { test } from "node:test";
import assert from "node:assert/strict";
import { handleLocation } from "./location.js";
import { LOCATION_CONSENT_VERSION } from "./location-consent.js";
import { testD1 } from "./test-d1.js";

const env = { SITE_ORIGIN: "https://echeloncommunity.ca" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UNKNOWN_ID = "3f0e7a52-6a5e-4b0e-9d53-0d8b3f1c2a11";
const place = { lat: 43.8971, lng: -78.8658, accuracy: 12.5, consentVersion: LOCATION_CONSENT_VERSION };

const request = (method, body, headers = {}) =>
  new Request("https://echeloncommunity.ca/api/location", {
    method,
    headers: { "content-type": "application/json", origin: env.SITE_ORIGIN, "cf-connecting-ip": "203.0.113.9", "user-agent": "TestBrowser/1.0", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const save = (body, headers) => request("POST", body, headers);
const remove = (body, headers) => request("DELETE", body, headers);

const without = (name, method = "POST") => {
  const req = request(method, place);
  req.headers.delete(name);
  return req;
};

test("saves the coordinates, accuracy, consent version and time under a random id", async () => {
  const { db, rows } = testD1();
  const res = await handleLocation(save(place), env, db, {}, new Date("2026-12-24T15:00:00Z"));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.match(body.id, UUID);
  assert.deepEqual(body, { ok: true, id: body.id });
  assert.deepEqual(rows("SELECT * FROM locations"), [
    { id: body.id, lat: 43.8971, lng: -78.8658, accuracy_m: 12.5, consent_version: LOCATION_CONSENT_VERSION, created_at: "2026-12-24T15:00:00.000Z" },
  ]);
});

test("extra fields, the IP address and the browser are not stored", async () => {
  const { db, rows } = testD1();
  await handleLocation(save({ ...place, name: "Ama", email: "ama@example.com", ga_cid: "1.2" }), env, db);
  assert.doesNotMatch(JSON.stringify(rows("SELECT * FROM locations")), /Ama|ama@|1\.2"|203\.0\.113\.9|TestBrowser/);
});

test("saving again with a known id replaces the entry and restarts its 90 days", async () => {
  const { db, rows } = testD1();
  const { id } = await (await handleLocation(save(place), env, db, {}, new Date("2026-10-01T12:00:00Z"))).json();
  const res = await handleLocation(save({ ...place, id, lat: 44.1056, lng: -78.9447, accuracy: 30 }), env, db, {}, new Date("2026-12-24T12:00:00Z"));
  assert.deepEqual(await res.json(), { ok: true, id });
  assert.deepEqual(rows("SELECT id, lat, lng, accuracy_m, created_at FROM locations"), [
    { id, lat: 44.1056, lng: -78.9447, accuracy_m: 30, created_at: "2026-12-24T12:00:00.000Z" },
  ]);
});

test("an id the server doesn't know gets a new entry with a new id", async () => {
  for (const id of [UNKNOWN_ID, "chosen-by-visitor", 42, null]) {
    const { db, rows } = testD1();
    const res = await handleLocation(save({ ...place, id }), env, db);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.match(body.id, UUID);
    assert.notEqual(body.id, id);
    assert.deepEqual(rows("SELECT id FROM locations"), [{ id: body.id }]);
  }
});

test("invalid coordinates and accuracy are refused", async () => {
  const { db, rows } = testD1();
  const bad = [
    ["lat", 90.1], ["lat", -91], ["lat", "43.9"], ["lat", null], ["lat", undefined],
    ["lng", 180.5], ["lng", -181], ["lng", "-78.9"], ["lng", undefined],
    ["accuracy", -1], ["accuracy", "12"], ["accuracy", undefined],
  ];
  for (const [field, value] of bad) {
    const res = await handleLocation(save({ ...place, [field]: value }), env, db);
    assert.equal(res.status, 422, `${field}=${value}`);
    assert.deepEqual(await res.json(), { error: "invalid", field });
  }
  // JSON.parse turns an oversized number into Infinity.
  assert.equal((await handleLocation(save(JSON.stringify(place).replace("12.5", "1e999")), env, db)).status, 422);
  for (const body of ["null", "[]", '"text"']) assert.equal((await handleLocation(save(body), env, db)).status, 422, body);
  assert.deepEqual(rows("SELECT * FROM locations"), []);
});

test("any consent version other than the current one is refused", async () => {
  const { db, rows } = testD1();
  for (const consentVersion of ["2025-01-01", "", undefined, true]) {
    const res = await handleLocation(save({ ...place, consentVersion }), env, db);
    assert.equal(res.status, 422);
    assert.deepEqual(await res.json(), { error: "invalid", field: "consentVersion" });
  }
  assert.deepEqual(rows("SELECT * FROM locations"), []);
});

test("deleting removes the entry at once and does not count it", async () => {
  const { db, rows } = testD1();
  const { id } = await (await handleLocation(save(place), env, db)).json();
  const { id: other } = await (await handleLocation(save(place), env, db)).json();
  const res = await handleLocation(remove({ id }), env, db);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(rows("SELECT id FROM locations"), [{ id: other }]);
  assert.deepEqual(rows("SELECT * FROM town_totals"), []);
});

test("deleting an unknown id gives the same answer, so ids can't be probed", async () => {
  const res = await handleLocation(remove({ id: UNKNOWN_ID }), env, testD1().db);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("deleting without a usable id is refused, never reported as deleted", async () => {
  const { db } = testD1();
  for (const body of [{}, { id: "" }, { id: 42 }, { id: "x".repeat(36) }, null]) {
    const res = await handleLocation(remove(body), env, db);
    assert.equal(res.status, 422, JSON.stringify(body));
    assert.deepEqual(await res.json(), { error: "invalid", field: "id" });
  }
});

test("requests from another origin, or with none, are refused", async () => {
  const { db, rows } = testD1();
  for (const method of ["POST", "DELETE"]) {
    assert.equal((await handleLocation(request(method, place, { origin: "https://evil.example" }), env, db)).status, 403);
    assert.equal((await handleLocation(without("origin", method), env, db)).status, 403);
  }
  // A missing SITE_ORIGIN must not open the endpoint.
  assert.equal((await handleLocation(save(place), {}, db)).status, 403);
  assert.deepEqual(rows("SELECT * FROM locations"), []);
});

test("wrong methods, content types, sizes and bad JSON are refused", async () => {
  const { db } = testD1();
  const get = await handleLocation(new Request("https://echeloncommunity.ca/api/location"), env, db);
  assert.equal(get.status, 405);
  assert.deepEqual(await get.json(), { error: "method" });
  assert.equal((await handleLocation(request("PUT", place), env, db)).status, 405);
  assert.equal((await handleLocation(save(place, { "content-type": "text/plain" }), env, db)).status, 415);
  assert.equal((await handleLocation(save({ ...place, pad: "x".repeat(3000) }), env, db)).status, 413);
  const bad = await handleLocation(save("{not json"), env, db);
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: "invalid" });
});

test("a visitor over the rate limit is refused before anything is saved", async () => {
  const { db, rows } = testD1();
  const seen = [];
  const allow = async (ip) => { seen.push(ip); return false; };
  for (const req of [save(place), remove({ id: UNKNOWN_ID })]) {
    const res = await handleLocation(req, env, db, { allow });
    assert.equal(res.status, 429);
    assert.deepEqual(await res.json(), { error: "rate_limited" });
  }
  assert.deepEqual(seen, ["203.0.113.9", "203.0.113.9"]);
  assert.deepEqual(rows("SELECT * FROM locations"), []);
});

test("answers 503 until the database exists", async () => {
  for (const req of [save(place), remove({ id: UNKNOWN_ID })]) {
    const res = await handleLocation(req, env, undefined);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "not_configured" });
  }
});

test("a database failure is reported without logging the coordinates", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const db = { prepare: () => { throw new Error("failed near 43.8971, -78.8658"); } };
  for (const req of [save(place), remove({ id: UNKNOWN_ID })]) {
    const res = await handleLocation(req, env, db);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: "storage_failed" });
  }
  assert.equal(log.mock.callCount(), 2);
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments.map(String))), /43\.8971|78\.8658|203\.0\.113\.9/);
});

test("responses are never cached", async () => {
  const res = await handleLocation(save(place), env, testD1().db);
  assert.equal(res.headers.get("cache-control"), "no-store");
});
