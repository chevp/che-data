// cda import [--embedded]
//
// Scans assets/ under the current directory, hashes every binary, writes a
// sidecar `<file>.asset.yaml` (with a generated stable ID) if none exists,
// and registers the asset + its tags + dependencies into the registry.
//
// Storage modes:
//   --embedded   bytes stored as BLOB inside data/generated/registry.sqlite
//                (single-file distribution; ignores `assets/` paths at runtime)
//   default      backend=file, location=relative path on disk (Git-friendly)

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { importAssets, type StorageMode } from "../../loader/asset-importer.ts";

export async function run(argv: string[]): Promise<number> {
  const mode: StorageMode = argv.includes("--embedded") ? "embedded" : "file";
  const db = getDb();
  const stats = importAssets(db, { mode });
  if (stats.scanned === 0) {
    process.stdout.write(`${BIN_NAME} import: no assets/ directory found in ${process.cwd()}\n`);
    return 0;
  }
  process.stdout.write(
    `import (${stats.mode}): ${stats.imported} asset(s), ${stats.tags} tag(s), ` +
      `${stats.dependencies} dependency edge(s), ${stats.sidecars_created} sidecar(s) created\n`,
  );
  return 0;
}
