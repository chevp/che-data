// cda build — rebuild the registry from YAML sources.

import { getDb, resetDb } from "../../db/connection.ts";
import { runMigrations } from "../../db/migrations.ts";
import { loadAll } from "../../loader/yaml-loader.ts";

export async function run(_argv: string[]): Promise<number> {
  resetDb();
  const db = getDb();
  runMigrations(db);
  const stats = loadAll(db);
  process.stdout.write(
    `build: ${stats.models} model(s), ${stats.fields} field(s), ${stats.relationships} relationship(s), ` +
      `${stats.apps} app(s), ${stats.bindings} binding(s)\n`,
  );
  return 0;
}
