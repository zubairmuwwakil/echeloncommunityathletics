/**
 * POST /api/location saves a visitor's exact coordinates after they choose "Save my location";
 * DELETE /api/location removes them. Nothing here reads a location back out.
 *
 * Pure function of (request, env, db, guards, now) so it can be tested in Node. `db` is the D1
 * binding. The only thing kept is one row in `locations`: never store or log the IP address, user
 * agent or Analytics ID, and never log the coordinates.
 */

import { json } from "./json.js";
import { LOCATION_CONSENT_VERSION } from "./location-consent.js";

const MAX_BODY = 2_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const isId = (v) => typeof v === "string" && UUID.test(v);
const between = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

/** The name of the first field that can't be saved, or null. */
function invalidField(input) {
  if (!between(input?.lat, -90, 90)) return "lat";
  if (!between(input.lng, -180, 180)) return "lng";
  if (!between(input.accuracy, 0, Number.MAX_VALUE)) return "accuracy";
  if (input.consentVersion !== LOCATION_CONSENT_VERSION) return "consentVersion";
  return null;
}

/** Replaces the visitor's earlier entry when its id is known; otherwise adds one. Resolves to the id. */
async function save(db, { id, lat, lng, accuracy, consentVersion }, now) {
  const values = [lat, lng, accuracy, consentVersion, now.toISOString()];
  if (isId(id)) {
    const { meta } = await db
      .prepare("UPDATE locations SET lat = ?, lng = ?, accuracy_m = ?, consent_version = ?, created_at = ? WHERE id = ?")
      .bind(...values, id)
      .run();
    if (meta.changes > 0) return id;
  }
  const newId = crypto.randomUUID();
  await db
    .prepare("INSERT INTO locations (lat, lng, accuracy_m, consent_version, created_at, id) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(...values, newId)
    .run();
  return newId;
}

/** `guards.allow(ip)` is an optional rate limiter that resolves false when the visitor is over the limit. */
export async function handleLocation(request, env, db, { allow } = {}, now = new Date()) {
  const { method } = request;
  if (method !== "POST" && method !== "DELETE") return json(405, { error: "method" });
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return json(415, { error: "type" });

  // Browsers always send Origin with these methods, so unlike /api/inquiry a missing one is refused.
  if (!env.SITE_ORIGIN || request.headers.get("origin") !== env.SITE_ORIGIN) return json(403, { error: "origin" });

  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { error: "size" });

  let input;
  try {
    input = JSON.parse(text);
  } catch {
    return json(400, { error: "invalid" });
  }

  if (allow && !(await allow(request.headers.get("cf-connecting-ip") ?? ""))) return json(429, { error: "rate_limited" });

  // A delete without a usable id must not be reported as done.
  const field = method === "POST" ? invalidField(input) : isId(input?.id) ? null : "id";
  if (field) return json(422, { error: "invalid", field });

  if (!db) return json(503, { error: "not_configured" });

  try {
    if (method === "POST") return json(200, { ok: true, id: await save(db, input, now) });
    await db.prepare("DELETE FROM locations WHERE id = ?").bind(input.id).run();
    return json(200, { ok: true });
  } catch {
    // The error is left out of the log in case it repeats the values that failed.
    console.error(`location ${method === "POST" ? "save" : "delete"} failed`);
    return json(502, { error: "storage_failed" });
  }
}
