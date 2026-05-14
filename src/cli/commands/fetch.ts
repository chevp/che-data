// cda fetch <asset-id> [--out <path>]
//
// Writes the raw bytes of an asset to stdout (default) or to <path>.
// Works across all three storage backends:
//   file      -> read from disk
//   embedded  -> read blob from registry.sqlite
//   remote    -> HTTP GET the location URL
//
// This is the read-side counterpart to `cda import`. Consumers that don't
// want to know the backend just call `cda fetch <id>` and pipe the bytes.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { getAsset } from "../../db/queries.ts";
import { assetStorage } from "../../db/models.ts";

export async function run(argv: string[]): Promise<number> {
  const [id, ...rest] = argv;
  if (!id) {
    process.stderr.write(`${BIN_NAME} fetch: missing <asset-id>\n`);
    return 2;
  }
  const outPath = parseFlag(rest, "--out");

  const db = getDb();
  const a = getAsset(db, id);
  if (!a) {
    process.stderr.write(`${BIN_NAME} fetch: asset '${id}' not found\n`);
    return 1;
  }

  const bytes = await readBytes(db, id, a.backend, a.location);
  if (outPath) {
    writeFileSync(outPath, bytes);
    process.stdout.write(`fetch: wrote ${bytes.length} bytes to ${outPath}\n`);
  } else {
    process.stdout.write(bytes);
  }
  return 0;
}

async function readBytes(
  db: ReturnType<typeof getDb>,
  id: string,
  backend: string | null,
  location: string | null,
): Promise<Buffer> {
  switch (backend) {
    case "file":
      if (!location) throw new Error("file-backed asset has no location");
      return readFileSync(resolve(location));
    case "embedded": {
      const row = db
        .select({ blob: assetStorage.blob })
        .from(assetStorage)
        .where(eq(assetStorage.assetId, id))
        .get();
      if (!row?.blob) throw new Error("embedded asset has no blob");
      return Buffer.from(row.blob as Uint8Array);
    }
    case "remote": {
      if (!location) throw new Error("remote-backed asset has no URL");
      const res = await fetch(location);
      if (!res.ok) throw new Error(`remote fetch failed: ${res.status} ${res.statusText}`);
      return Buffer.from(await res.arrayBuffer());
    }
    default:
      throw new Error(`unknown storage backend: ${backend ?? "<null>"}`);
  }
}

function parseFlag(argv: string[], name: string): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === name) {
      const v = argv[i + 1];
      if (!v) throw new Error(`${name} requires a path`);
      return v;
    }
  }
  return undefined;
}
