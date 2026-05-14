// cda list <models|apps>

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { listApps, listModels } from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [what] = argv;
  if (!what) {
    process.stderr.write(`${BIN_NAME} list: missing target (models | apps)\n`);
    return 2;
  }

  const db = getDb();
  switch (what) {
    case "models": {
      const rows = listModels(db);
      if (rows.length === 0) {
        process.stdout.write("(no models — run `cda build` first)\n");
        return 0;
      }
      for (const m of rows) {
        process.stdout.write(`${m.id}\t${m.description ?? ""}\n`);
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
    default:
      process.stderr.write(`${BIN_NAME} list: unknown target '${what}' (expected models | apps)\n`);
      return 2;
  }
}
