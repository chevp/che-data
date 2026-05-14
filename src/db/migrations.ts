// Applies raw SQL migrations from the package's migrations/ in filename order.
//
// Migrations describe the registry SCHEMA — they belong to the tool, not to
// any individual data repo. We resolve them relative to this source file so
// `cda` works no matter what directory it's run from.
//
// A trivial migration tracker stores applied filenames in a meta table.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(HERE, "..", "..", "migrations");

export function runMigrations(db: BetterSQLite3Database): void {
  const sqlite = (db as unknown as { $client: import("better-sqlite3").Database }).$client;

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name    TEXT PRIMARY KEY,
      applied TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const applied = new Set(
    sqlite.prepare("SELECT name FROM _migrations").all().map((r) => (r as { name: string }).name),
  );

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const insert = sqlite.prepare("INSERT INTO _migrations (name) VALUES (?)");

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(resolve(MIGRATIONS_DIR, file), "utf8");
    sqlite.exec("BEGIN");
    try {
      sqlite.exec(sql);
      insert.run(file);
      sqlite.exec("COMMIT");
      console.log(`migration applied: ${file}`);
    } catch (err) {
      sqlite.exec("ROLLBACK");
      throw err;
    }
  }
}
