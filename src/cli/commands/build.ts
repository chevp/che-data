// cda build [--with-assets] [--embedded]
//
// Rebuilds the registry from YAML sources under content/. Optionally also
// imports binaries from assets/ in the same pass.

import { getDb, resetDb } from "../../db/connection.ts";
import { runMigrations } from "../../db/migrations.ts";
import { loadAll } from "../../loader/yaml-loader.ts";
import { importAssets, type StorageMode } from "../../loader/asset-importer.ts";

export async function run(argv: string[]): Promise<number> {
  const withAssets = argv.includes("--with-assets") || argv.includes("--all");
  const mode: StorageMode = argv.includes("--embedded") ? "embedded" : "file";

  resetDb();
  const db = getDb();
  runMigrations(db);

  const yaml = loadAll(db);
  process.stdout.write(
    `build: ${yaml.entities} entity/ies, ${yaml.fields} field(s), ` +
      `${yaml.relationships} relationship(s), ${yaml.apps} app(s), ${yaml.bindings} binding(s)\n`,
  );

  if (withAssets) {
    const a = importAssets(db, { mode });
    process.stdout.write(
      `import (${a.mode}): ${a.imported} asset(s), ${a.tags} tag(s), ` +
        `${a.dependencies} dependency edge(s), ${a.sidecars_created} sidecar(s) created\n`,
    );
  }
  return 0;
}
