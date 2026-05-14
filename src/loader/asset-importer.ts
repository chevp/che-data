// assets/**  -->  asset registry rows (metadata only; binaries stay on disk)
//
// For each binary under assets/, we:
//   1. Look for a sidecar `<file>.asset.yaml` carrying { id, type?, tags?,
//      dependencies? }.
//   2. If absent, write one with an auto-generated stable ID.
//   3. Compute sha256 + byte size of the binary.
//   4. Detect a type from the extension if the sidecar didn't pin one.
//   5. Insert the row + tags + dependency edges into the registry.
//
// The DB never holds binary content. Consumers reference assets by their
// stable ID, never by raw path — see docs/architecture.md.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import { parse, stringify } from "yaml";
import { eq } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { assetDependencies, assetStorage, assetTags, assets } from "../db/models.ts";

interface AssetSidecar {
  id?: string;
  type?: string;
  tags?: string[];
  dependencies?: Array<string | { id: string; kind?: string }>;
}

const ASSETS_DIR = resolve("assets");
const SIDECAR_SUFFIX = ".asset.yaml";

// Type detection by file extension. Anything unmapped is "other".
const TYPE_BY_EXT: Record<string, string> = {
  ".gltf": "mesh",
  ".glb":  "mesh",
  ".obj":  "mesh",
  ".fbx":  "mesh",
  ".usdz": "mesh",
  ".png":  "texture",
  ".jpg":  "texture",
  ".jpeg": "texture",
  ".webp": "texture",
  ".ktx":  "texture",
  ".ktx2": "texture",
  ".hdr":  "texture",
  ".exr":  "texture",
  ".wav":  "audio",
  ".mp3":  "audio",
  ".ogg":  "audio",
  ".flac": "audio",
  ".glsl": "shader",
  ".wgsl": "shader",
  ".hlsl": "shader",
  ".spv":  "shader",
  ".bin":  "binary",
};

const MIME_BY_EXT: Record<string, string> = {
  ".gltf": "model/gltf+json",
  ".glb":  "model/gltf-binary",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav":  "audio/wav",
  ".mp3":  "audio/mpeg",
  ".ogg":  "audio/ogg",
};

export type StorageMode = "file" | "embedded";

export interface ImportOptions {
  mode?: StorageMode;  // default "file"
}

export interface ImportStats {
  scanned: number;
  imported: number;
  sidecars_created: number;
  tags: number;
  dependencies: number;
  mode: StorageMode;
}

export function importAssets(db: BetterSQLite3Database, opts: ImportOptions = {}): ImportStats {
  const mode: StorageMode = opts.mode ?? "file";
  const stats: ImportStats = {
    scanned: 0,
    imported: 0,
    sidecars_created: 0,
    tags: 0,
    dependencies: 0,
    mode,
  };

  if (!existsSync(ASSETS_DIR)) return stats;

  const pendingDeps: Array<{ from: string; to: string; kind: string }> = [];

  for (const file of walk(ASSETS_DIR)) {
    if (file.endsWith(SIDECAR_SUFFIX)) continue;
    stats.scanned++;

    const sidecarPath = `${file}${SIDECAR_SUFFIX}`;
    const sidecar: AssetSidecar = existsSync(sidecarPath)
      ? (parse(readFileSync(sidecarPath, "utf8")) as AssetSidecar) ?? {}
      : {};

    const ext  = extname(file).toLowerCase();
    const type = sidecar.type ?? TYPE_BY_EXT[ext] ?? "other";
    const mime = MIME_BY_EXT[ext];
    const size = statSync(file).size;
    const hash = sha256(file);

    const id = sidecar.id ?? autoId(type, file, hash);

    if (!sidecar.id) {
      writeFileSync(
        sidecarPath,
        stringify({ id, type, tags: sidecar.tags ?? [] }),
        "utf8",
      );
      stats.sidecars_created++;
    }

    const relPath = toPosix(relative(resolve("."), file));

    db.insert(assets)
      .values({ id, type, mime: mime ?? null, hash, size })
      .onConflictDoUpdate({ target: assets.id, set: { type, mime: mime ?? null, hash, size } })
      .run();

    if (mode === "embedded") {
      const blob = readFileSync(file);
      db.insert(assetStorage)
        .values({ assetId: id, backend: "embedded", location: null, blob })
        .onConflictDoUpdate({
          target: assetStorage.assetId,
          set: { backend: "embedded", location: null, blob },
        })
        .run();
    } else {
      db.insert(assetStorage)
        .values({ assetId: id, backend: "file", location: relPath, blob: null })
        .onConflictDoUpdate({
          target: assetStorage.assetId,
          set: { backend: "file", location: relPath, blob: null },
        })
        .run();
    }
    stats.imported++;

    // Re-seed tags fresh so removed tags actually disappear on re-import.
    db.delete(assetTags).where(eq(assetTags.assetId, id)).run();
    for (const tag of sidecar.tags ?? []) {
      db.insert(assetTags).values({ assetId: id, tag }).run();
      stats.tags++;
    }

    for (const dep of sidecar.dependencies ?? []) {
      const depId   = typeof dep === "string" ? dep : dep.id;
      const depKind = typeof dep === "string" ? "reference" : (dep.kind ?? "reference");
      pendingDeps.push({ from: id, to: depId, kind: depKind });
    }
  }

  // Insert dependency edges last so both endpoints exist regardless of import order.
  for (const d of pendingDeps) {
    db.insert(assetDependencies).values({
      assetId:   d.from,
      dependsOn: d.to,
      kind:      d.kind,
    }).run();
    stats.dependencies++;
  }

  return stats;
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

function sha256(path: string): string {
  const h = createHash("sha256");
  h.update(readFileSync(path));
  return h.digest("hex");
}

function autoId(type: string, path: string, hash: string): string {
  const base = path
    .split(sep)
    .pop()!
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const prefix = type.slice(0, 3);
  return `${prefix}_${base}_${hash.slice(0, 6)}`;
}

function toPosix(p: string): string {
  return p.split(sep).join("/");
}
