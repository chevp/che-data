// cda show entity <Name>[@<version>]
// cda show asset  <id>

import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import {
  getAsset,
  getEntity,
  listDependenciesOf,
  listEntities,
  listFieldsOf,
  listRelationshipsOf,
  listTagsOf,
} from "../../db/queries.ts";

export async function run(argv: string[]): Promise<number> {
  const [what, ref] = argv;

  if (!what || (what !== "entity" && what !== "asset")) {
    process.stderr.write(`${BIN_NAME} show: expected 'entity' or 'asset' as first arg\n`);
    return 2;
  }
  if (!ref) {
    process.stderr.write(`${BIN_NAME} show ${what}: missing ref\n`);
    return 2;
  }

  const db = getDb();
  return what === "entity" ? showEntity(db, ref) : showAsset(db, ref);
}

function showEntity(db: ReturnType<typeof getDb>, ref: string): number {
  const [name, versionStr] = ref.split("@");
  if (!name) {
    process.stderr.write(`${BIN_NAME} show entity: invalid ref '${ref}'\n`);
    return 2;
  }

  const version = versionStr ? Number(versionStr) : pickLatestVersion(db, name);
  if (version === undefined) {
    process.stderr.write(`${BIN_NAME} show entity: no entity named '${name}' in registry\n`);
    return 1;
  }

  const entity = getEntity(db, name, version);
  if (!entity) {
    process.stderr.write(`${BIN_NAME} show entity: ${name}@${version} not found\n`);
    return 1;
  }

  process.stdout.write(`${entity.id}\n`);
  if (entity.description) process.stdout.write(`  ${entity.description}\n`);

  process.stdout.write("  fields:\n");
  for (const f of listFieldsOf(db, entity.id)) {
    const flags = [
      f.primaryKey ? "pk" : null,
      f.isUnique ? "unique" : null,
      f.nullable ? null : "not null",
      f.target ? `-> ${f.target}` : null,
      f.defaultExpr ? `default=${f.defaultExpr}` : null,
    ].filter(Boolean).join(", ");
    process.stdout.write(`    - ${f.name}: ${f.type}${flags ? ` (${flags})` : ""}\n`);
  }

  const rels = listRelationshipsOf(db, entity.id);
  if (rels.length > 0) {
    process.stdout.write("  relationships:\n");
    for (const r of rels) {
      process.stdout.write(`    - ${r.name}: ${r.kind} ${r.target}${r.via ? ` via ${r.via}` : ""}\n`);
    }
  }
  return 0;
}

function showAsset(db: ReturnType<typeof getDb>, id: string): number {
  const asset = getAsset(db, id);
  if (!asset) {
    process.stderr.write(`${BIN_NAME} show asset: '${id}' not found in registry\n`);
    return 1;
  }

  process.stdout.write(`${asset.id}\n`);
  process.stdout.write(`  type:     ${asset.type}\n`);
  if (asset.mime) process.stdout.write(`  mime:     ${asset.mime}\n`);
  process.stdout.write(`  size:     ${asset.size} bytes\n`);
  process.stdout.write(`  hash:     ${asset.hash}\n`);
  process.stdout.write(`  storage:  ${asset.backend}${asset.location ? ` -> ${asset.location}` : ""}\n`);

  const tags = listTagsOf(db, id);
  if (tags.length > 0) {
    process.stdout.write(`  tags:     ${tags.map((t) => t.tag).join(", ")}\n`);
  }

  const deps = listDependenciesOf(db, id);
  if (deps.length > 0) {
    process.stdout.write("  depends on:\n");
    for (const d of deps) {
      process.stdout.write(`    - ${d.id} (${d.kind})\n`);
    }
  }
  return 0;
}

function pickLatestVersion(db: ReturnType<typeof getDb>, name: string): number | undefined {
  const candidates = listEntities(db).filter((e) => e.name === name);
  if (candidates.length === 0) return undefined;
  return Math.max(...candidates.map((e) => e.version));
}
