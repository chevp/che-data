// cda show model <Name>[@<version>]

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { getModel, listFieldsOf, listModels, listRelationshipsOf } from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [what, ref] = argv;

  if (what !== "model") {
    process.stderr.write(`${BIN_NAME} show: expected 'model' as first arg\n`);
    return 2;
  }
  if (!ref) {
    process.stderr.write(`${BIN_NAME} show model: missing <Name>[@<version>]\n`);
    return 2;
  }

  const db = getDb();
  const [name, versionStr] = ref.split("@");
  if (!name) {
    process.stderr.write(`${BIN_NAME} show model: invalid ref '${ref}'\n`);
    return 2;
  }

  const version = versionStr ? Number(versionStr) : pickLatestVersion(db, name);
  if (version === undefined) {
    process.stderr.write(`${BIN_NAME} show model: no model named '${name}' in registry\n`);
    return 1;
  }

  const model = getModel(db, name, version);
  if (!model) {
    process.stderr.write(`${BIN_NAME} show model: ${name}@${version} not found\n`);
    return 1;
  }

  process.stdout.write(`${model.id}\n`);
  if (model.description) process.stdout.write(`  ${model.description}\n`);

  process.stdout.write("  fields:\n");
  for (const f of listFieldsOf(db, model.id)) {
    const flags = [
      f.primaryKey ? "pk" : null,
      f.isUnique ? "unique" : null,
      f.nullable ? null : "not null",
      f.target ? `-> ${f.target}` : null,
      f.defaultExpr ? `default=${f.defaultExpr}` : null,
    ].filter(Boolean).join(", ");
    process.stdout.write(`    - ${f.name}: ${f.type}${flags ? ` (${flags})` : ""}\n`);
  }

  const rels = listRelationshipsOf(db, model.id);
  if (rels.length > 0) {
    process.stdout.write("  relationships:\n");
    for (const r of rels) {
      process.stdout.write(`    - ${r.name}: ${r.kind} ${r.target}${r.via ? ` via ${r.via}` : ""}\n`);
    }
  }
  return 0;
}

function pickLatestVersion(db: ReturnType<typeof getDb>, name: string): number | undefined {
  const candidates = listModels(db).filter((m) => m.name === name);
  if (candidates.length === 0) return undefined;
  return Math.max(...candidates.map((m) => m.version));
}
