import { test } from "node:test";
import assert from "node:assert/strict";
import { expireLocations } from "./location-expiry.js";
import { testD1 } from "./test-d1.js";

const NOW = new Date("2027-03-31T08:00:00.000Z"); // 90 days earlier is 2026-12-31T08:00:00.000Z
const OSHAWA = [43.8971, -78.8658];
const PORT_PERRY = [44.1056, -78.9447];
const TORONTO = [43.6532, -79.3832];

function setup(entries) {
  const d1 = testD1();
  const insert = d1.sqlite.prepare("INSERT INTO locations VALUES (?, ?, ?, 10, 'v1', ?)");
  for (const [id, [lat, lng], createdAt] of entries) insert.run(id, lat, lng, createdAt);
  return {
    ...d1,
    ids: () => d1.rows("SELECT id FROM locations ORDER BY id").map((r) => r.id),
    totals: () => d1.rows("SELECT month, town, count FROM town_totals ORDER BY month, town"),
  };
}

test("only entries older than 90 days are removed", async () => {
  const { db, ids } = setup([
    ["over", OSHAWA, "2026-12-31T07:59:59.999Z"],
    ["exactly", OSHAWA, "2026-12-31T08:00:00.000Z"],
    ["recent", OSHAWA, "2027-03-30T12:00:00.000Z"],
  ]);
  assert.equal(await expireLocations(db, NOW), 1);
  assert.deepEqual(ids(), ["exactly", "recent"]);
});

test("each expired entry adds one to its nearest town for the month it was saved", async () => {
  const { db, totals } = setup([
    ["a", OSHAWA, "2026-11-30T23:59:59.000Z"],
    ["b", OSHAWA, "2026-12-01T00:00:00.000Z"],
    ["c", OSHAWA, "2026-12-02T00:00:00.000Z"],
    ["d", PORT_PERRY, "2026-12-02T00:00:00.000Z"],
    ["e", TORONTO, "2026-12-02T00:00:00.000Z"],
  ]);
  await expireLocations(db, NOW);
  assert.deepEqual(totals(), [
    { month: "2026-11", town: "Oshawa", count: 1 },
    { month: "2026-12", town: "Oshawa", count: 2 },
    { month: "2026-12", town: "Outside our area", count: 1 },
    { month: "2026-12", town: "Port Perry", count: 1 },
  ]);
});

test("a later run adds to the existing total, and running again changes nothing", async () => {
  const { db, sqlite, totals } = setup([["a", OSHAWA, "2026-12-01T00:00:00.000Z"]]);
  await expireLocations(db, NOW);
  sqlite.exec("INSERT INTO locations VALUES ('b', 43.8971, -78.8658, 10, 'v1', '2026-12-02T00:00:00.000Z')");
  assert.equal(await expireLocations(db, NOW), 1);
  assert.equal(await expireLocations(db, NOW), 0);
  assert.deepEqual(totals(), [{ month: "2026-12", town: "Oshawa", count: 2 }]);
});

test("if the delete fails the totals are undone, so a retry counts each entry once", async () => {
  const { db, sqlite, ids, totals } = setup([["a", OSHAWA, "2026-12-01T00:00:00.000Z"]]);
  sqlite.exec("CREATE TRIGGER fail BEFORE DELETE ON locations BEGIN SELECT RAISE(ABORT, 'interrupted'); END");
  await assert.rejects(expireLocations(db, NOW), /interrupted/);
  assert.deepEqual(ids(), ["a"]);
  assert.deepEqual(totals(), []);

  sqlite.exec("DROP TRIGGER fail");
  await expireLocations(db, NOW);
  assert.deepEqual(ids(), []);
  assert.deepEqual(totals(), [{ month: "2026-12", town: "Oshawa", count: 1 }]);
});

/** Runs `between` once, after the job has read the expired entries and before it changes anything. */
function interleave(db, between) {
  let pending = true;
  return {
    ...db,
    async batch(statements) {
      if (pending) {
        pending = false;
        await between();
      }
      return db.batch(statements);
    },
  };
}

test("two overlapping runs count each entry once", async () => {
  const { db, ids, totals } = setup([["a", OSHAWA, "2026-12-01T00:00:00.000Z"], ["b", PORT_PERRY, "2026-12-01T00:00:00.000Z"]]);
  await expireLocations(interleave(db, () => expireLocations(db, NOW)), NOW);
  assert.deepEqual(ids(), []);
  assert.deepEqual(totals().map((t) => t.count), [1, 1]);
});

test("an entry the visitor deletes or saves again during the run is left alone and not counted", async () => {
  const { db, sqlite, ids, totals } = setup([
    ["deleted", OSHAWA, "2026-12-01T00:00:00.000Z"],
    ["renewed", OSHAWA, "2026-12-01T00:00:00.000Z"],
  ]);
  const visitors = () => sqlite.exec(`
    DELETE FROM locations WHERE id = 'deleted';
    UPDATE locations SET created_at = '2027-03-31T08:00:00.000Z' WHERE id = 'renewed';`);
  assert.equal(await expireLocations(interleave(db, visitors), NOW), 0);
  assert.deepEqual(ids(), ["renewed"]);
  assert.deepEqual(totals(), []);
});

test("a backlog larger than one batch is cleared in one run", async () => {
  const { db, ids, totals } = setup(Array.from({ length: 1201 }, (_, i) => [`id-${i}`, OSHAWA, "2026-12-01T00:00:00.000Z"]));
  assert.equal(await expireLocations(db, NOW), 1201);
  assert.deepEqual(ids(), []);
  assert.deepEqual(totals(), [{ month: "2026-12", town: "Oshawa", count: 1201 }]);
});

test("does nothing until the database exists", async () => {
  assert.equal(await expireLocations(undefined, NOW), 0);
});
