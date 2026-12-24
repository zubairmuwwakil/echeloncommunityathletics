/**
 * The daily job behind the 90-day promise: each entry that would pass 90 days before the next run
 * adds one to the monthly total for its nearest town, then is deleted.
 */

import { nearestTown } from "./towns.js";

/** A day short of 90, because the job runs once a day, and an hour more in case the next run starts late. */
const KEEP_MS = (89 * 24 - 1) * 60 * 60 * 1000;

/** Three queries a round, so a full run stays under the 50 per invocation on Cloudflare's free plan. */
const BATCH_SIZE = 500;
const MAX_ROUNDS = 10;

/**
 * The expired entries as read, matched against what is stored now. An entry that has since been
 * deleted, saved again or handled by another run no longer matches, so it isn't counted.
 */
const STILL_EXPIRED =
  "FROM json_each(?) AS e JOIN locations AS l ON l.id = e.value ->> 'id' AND l.created_at = e.value ->> 'createdAt'";

const COUNT = `
  INSERT INTO town_totals (month, town, count)
  SELECT e.value ->> 'month', e.value ->> 'town', COUNT(*) ${STILL_EXPIRED}
  WHERE true GROUP BY 1, 2
  ON CONFLICT (month, town) DO UPDATE SET count = count + excluded.count`;

const DELETE = `DELETE FROM locations WHERE id IN (SELECT l.id ${STILL_EXPIRED})`;

/** Resolves to the number of entries removed. Does nothing without a database. */
export async function expireLocations(db, now = new Date()) {
  if (!db) return 0;
  const cutoff = new Date(now.getTime() - KEEP_MS).toISOString();
  let removed = 0;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { results } = await db
      .prepare("SELECT id, lat, lng, created_at FROM locations WHERE created_at < ? ORDER BY created_at LIMIT ?")
      .bind(cutoff, BATCH_SIZE)
      .all();
    if (!results.length) break;

    const expired = JSON.stringify(
      results.map((r) => ({ id: r.id, createdAt: r.created_at, month: r.created_at.slice(0, 7), town: nearestTown(r.lat, r.lng) })),
    );
    // A D1 batch is one transaction: both statements take effect or neither does.
    const [, deleted] = await db.batch([db.prepare(COUNT).bind(expired), db.prepare(DELETE).bind(expired)]);
    removed += deleted.meta.changes;
    if (results.length < BATCH_SIZE) break;
  }
  return removed;
}
