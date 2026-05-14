// cda assets <list|show> [...]

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import {
  getAsset,
  listAssets,
  listAssetsByType,
  listDependenciesOf,
  listTagsOf,
} from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [sub, ...rest] = argv;
  switch (sub) {
    case "list": return listCmd(rest);
    case "show": return showCmd(rest);
    default:
      process.stderr.write(`${BIN_NAME} assets: expected 'list' or 'show'\n`);
      return 2;
  }
}

function listCmd(argv: string[]): number {
  const type = readFlag(argv, "--type");
  const tag  = readFlag(argv, "--tag");
  const db = getDb();
  const rows = type ? listAssetsByType(db, type) : listAssets(db);

  let filtered = rows;
  if (tag) {
    filtered = rows.filter((r) => listTagsOf(db, r.id).some((t) => t.tag === tag));
  }

  if (filtered.length === 0) {
    process.stdout.write("(no assets — run `cda import` first)\n");
    return 0;
  }
  for (const r of filtered) {
    const loc = r.backend === "embedded" ? "[embedded]" : (r.location ?? "");
    process.stdout.write(`${r.id}\t${r.type}\t${r.backend}\t${loc}\n`);
  }
  return 0;
}

function showCmd(argv: string[]): number {
  const [id] = argv;
  if (!id) {
    process.stderr.write(`${BIN_NAME} assets show: missing <asset-id>\n`);
    return 2;
  }
  const db = getDb();
  const a = getAsset(db, id);
  if (!a) {
    process.stderr.write(`${BIN_NAME} assets show: asset '${id}' not found\n`);
    return 1;
  }
  process.stdout.write(`${a.id}\n`);
  process.stdout.write(`  type:     ${a.type}\n`);
  if (a.mime) process.stdout.write(`  mime:     ${a.mime}\n`);
  process.stdout.write(`  size:     ${a.size} bytes\n`);
  process.stdout.write(`  hash:     ${a.hash}\n`);
  process.stdout.write(`  backend:  ${a.backend}\n`);
  if (a.location) process.stdout.write(`  location: ${a.location}\n`);

  const tags = listTagsOf(db, a.id).map((t) => t.tag);
  if (tags.length > 0) process.stdout.write(`  tags:     ${tags.join(", ")}\n`);

  const deps = listDependenciesOf(db, a.id);
  if (deps.length > 0) {
    process.stdout.write("  depends on:\n");
    for (const d of deps) process.stdout.write(`    - ${d.id} (${d.kind})\n`);
  }
  return 0;
}

function readFlag(argv: string[], name: string): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === name) return argv[i + 1];
  }
  return undefined;
}
