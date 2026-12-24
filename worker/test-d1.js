import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const MIGRATIONS = new URL("../migrations/", import.meta.url);

/**
 * Test helper: an in-memory SQLite database with the real migrations applied, behind the parts of
 * the D1 API the Worker uses. `batch` is one transaction, as it is in D1. `sqlite` is the raw
 * database, for arranging and checking rows.
 */
export function testD1() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS).sort()) sqlite.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));

  const statement = (sql, params = []) => ({
    bind: (...values) => statement(sql, values),
    run: async () => ({ success: true, meta: { changes: Number(sqlite.prepare(sql).run(...params).changes) } }),
    all: async () => ({ success: true, results: sqlite.prepare(sql).all(...params).map((row) => ({ ...row })) }),
  });

  const db = {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const s of statements) results.push(await s.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
  };
  const rows = (sql) => sqlite.prepare(sql).all().map((row) => ({ ...row }));
  return { db, sqlite, rows };
}
