// cda list <entities|apps|assets> [--type <type>]

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { listApps, listAssets, listAssetsByType, listEntities } from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [what, ...rest] = argv;
  if (!what) {
    process.stderr.write(`${BIN_NAME} list: missing target (entities | apps | assets)\n`);
    return 2;
  }

  const db = getDb();
  switch (what) {
    case "entities": {
      const rows = listEntities(db);
      if (rows.length === 0) {
        process.stdout.write("(no entities — run `cda build` first)\n");
        return 0;
      }
      for (const e of rows) {
        process.stdout.write(`${e.id}\t${e.description ?? ""}\n`);
      }
      return 0;
    }
    case "apps": {
      const rows = listApps(db);
      if (rows.length === 0) {
        process.stdout.write("(no apps — run `cda build` first)\n");
        return 0;
      }
      for (const a of rows) {
        process.stdout.write(`${a.id}\t${a.description ?? ""}\n`);
      }
      return 0;
    }
    case "assets": {
      const typeFlag = parseFlag(rest, "--type");
      const rows = typeFlag ? listAssetsByType(db, typeFlag) : listAssets(db);
      if (rows.length === 0) {
        process.stdout.write("(no assets — run `cda import` first)\n");
        return 0;
      }
      for (const a of rows) {
        const loc = a.backend === "file" ? a.location : `${a.backend}:${a.location ?? ""}`;
        process.stdout.write(`${a.id}\t${a.type}\t${loc}\n`);
      }
      return 0;
    }
    default:
      process.stderr.write(`${BIN_NAME} list: unknown target '${what}' (expected entities | apps | assets)\n`);
      return 2;
  }
}

function parseFlag(argv: string[], name: string): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === name) {
      const v = argv[i + 1];
      if (!v) throw new Error(`${name} requires a value`);
      return v;
    }
  }
  return undefined;
}
