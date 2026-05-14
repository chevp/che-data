// cda resolve <asset-id>
//
// Prints the location an asset resolves to (file path or remote URL).
// Errors out for embedded assets — there's no path; consumers must
// SELECT blob FROM asset_storage WHERE asset_id = ?.

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { getAsset } from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [id] = argv;
  if (!id) {
    process.stderr.write(`${BIN_NAME} resolve: missing <asset-id>\n`);
    return 2;
  }
  const db = getDb();
  const a = getAsset(db, id);
  if (!a) {
    process.stderr.write(`${BIN_NAME} resolve: asset '${id}' not found\n`);
    return 1;
  }
  if (a.backend === "embedded") {
    process.stderr.write(`${BIN_NAME} resolve: '${id}' is embedded — no on-disk path\n`);
    return 1;
  }
  process.stdout.write(`${a.location}\n`);
  return 0;
}
