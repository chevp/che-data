// Asset resolver — the runtime indirection between an asset ID and bytes.
//
// Consumers never open files directly; they ask the resolver:
//
//   const bytes = await resolveAssetBytes(db, "tex_tree_01");
//   const where = resolveAssetLocation(db, "tex_tree_01");
//
// The resolver looks at `asset_storage.backend` and dispatches:
//   file      -> read bytes from disk at <location>
//   embedded  -> read bytes from the BLOB column
//   remote    -> return a URL; bytes are fetched out of process

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { assetStorage, assets } from "../db/models.ts";

export type StorageBackend = "file" | "embedded" | "remote";

export interface AssetLocation {
  id:       string;
  backend:  StorageBackend;
  /** Absolute path for file, URL for remote, undefined for embedded. */
  location: string | undefined;
}

export interface AssetRecord {
  id:   string;
  type: string;
  hash: string;
  size: number;
}

function getStorage(db: BetterSQLite3Database, id: string) {
  return db.select().from(assetStorage).where(eq(assetStorage.assetId, id)).get();
}

export function getAsset(db: BetterSQLite3Database, id: string): AssetRecord | undefined {
  const row = db.select().from(assets).where(eq(assets.id, id)).get();
  if (!row) return undefined;
  return { id: row.id, type: row.type, hash: row.hash, size: row.size };
}

export function resolveAssetLocation(db: BetterSQLite3Database, id: string): AssetLocation | undefined {
  const s = getStorage(db, id);
  if (!s) return undefined;
  const backend = s.backend as StorageBackend;
  if (backend === "file") {
    return { id, backend, location: resolve(s.location ?? "") };
  }
  if (backend === "remote") {
    return { id, backend, location: s.location ?? undefined };
  }
  return { id, backend: "embedded", location: undefined };
}

export function resolveAssetBytes(db: BetterSQLite3Database, id: string): Buffer | undefined {
  const s = getStorage(db, id);
  if (!s) return undefined;
  if (s.backend === "file") {
    if (!s.location) return undefined;
    return readFileSync(resolve(s.location));
  }
  if (s.backend === "embedded") {
    return s.blob ? Buffer.from(s.blob as Uint8Array) : undefined;
  }
  // remote: out of scope for in-process resolution
  return undefined;
}
