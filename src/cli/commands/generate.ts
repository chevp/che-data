// cda generate <target>
//
// target = types   per-app TypeScript types under data/generated/types/<app>/

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { listApps, listEntitiesConsumedBy } from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [target] = argv;

  if (!target) {
    process.stderr.write(`${BIN_NAME} generate: missing target (types)\n`);
    return 2;
  }

  switch (target) {
    case "types":
      return generateTypes();
    default:
      process.stderr.write(`${BIN_NAME} generate: unknown target '${target}'\n`);
      return 2;
  }
}

function generateTypes(): number {
  const db = getDb();
  for (const app of listApps(db)) {
    const consumed = listEntitiesConsumedBy(db, app.id);
    // TODO: render TS types for each consumed entity into data/generated/types/<app>/
    process.stdout.write(`generate types: ${app.name} -> ${consumed.length} entity/ies\n`);
  }
  return 0;
}
