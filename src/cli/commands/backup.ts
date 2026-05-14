// cda backup — snapshot the registry into backups/.

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { BIN_NAME } from "../identity.ts";
import { DB_PATH } from "../../db/connection.ts";
import { resolve } from "node:path";

export async function run(_argv: string[]): Promise<number> {
  if (!existsSync(DB_PATH)) {
    process.stderr.write(`${BIN_NAME} backup: no database at ${DB_PATH} — run \`cda build\` first\n`);
    return 1;
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const out = resolve(`backups/registry-${stamp}.sqlite`);
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(DB_PATH, out);
  process.stdout.write(`backup: ${out}\n`);
  return 0;
}
