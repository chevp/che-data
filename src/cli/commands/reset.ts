// cda reset — wipe data/generated/registry.sqlite.

import { DB_PATH, resetDb } from "../../db/connection.ts";

export async function run(_argv: string[]): Promise<number> {
  resetDb();
  process.stdout.write(`reset: ${DB_PATH} removed\n`);
  return 0;
}
