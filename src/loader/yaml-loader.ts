// content/entities/*.yaml + content/apps/*.yaml  -->  registry rows
//
// Pure load step: assumes the registry tables exist (migrations have run) and
// are empty. Idempotency is the caller's responsibility (e.g. `cda build`
// resets the DB first).
//
// App `consumes:` entries can reference both entities and assets via stable
// IDs. For assets, register them with `cda import` first; this loader does
// not touch the assets table.

import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { appEntities, apps, entities, fields, relationships } from "../db/models.ts";

interface FieldYaml {
  type: string;             // string | int | bool | text | timestamp | enum | ref | asset
  target?: string;          // entity name for type=ref; asset type ("texture", ...) for type=asset
  values?: string[];
  nullable?: boolean;
  primaryKey?: boolean;
  unique?: boolean;
  default?: unknown;
}

interface RelationshipYaml {
  name: string;
  kind: string;
  target: string;
  via?: string;
}

interface EntityYaml {
  name: string;
  version: number;
  description?: string;
  fields: Record<string, FieldYaml>;
  relationships?: RelationshipYaml[];
}

interface AppYaml {
  name: string;
  description?: string;
  consumes: Array<{ entity: string; version: number; access?: string }>;
}

const ENTITIES_DIR = resolve("content/entities");
const APPS_DIR     = resolve("content/apps");

export interface LoadStats {
  entities: number;
  fields: number;
  relationships: number;
  apps: number;
  bindings: number;
}

export function loadAll(db: BetterSQLite3Database): LoadStats {
  const stats: LoadStats = { entities: 0, fields: 0, relationships: 0, apps: 0, bindings: 0 };

  for (const file of yamlFilesIn(ENTITIES_DIR)) {
    const e = parse(readFileSync(`${ENTITIES_DIR}/${file}`, "utf8")) as EntityYaml;
    const id = `${e.name}@${e.version}`;

    db.insert(entities).values({
      id,
      name: e.name,
      version: e.version,
      description: e.description ?? null,
    }).run();
    stats.entities++;

    for (const [fname, f] of Object.entries(e.fields ?? {})) {
      db.insert(fields).values({
        id: `${id}.${fname}`,
        entityId: id,
        name: fname,
        type: f.type,
        target: f.target ?? null,
        enumValues: f.values ? JSON.stringify(f.values) : null,
        nullable: f.nullable === false ? 0 : 1,
        primaryKey: f.primaryKey ? 1 : 0,
        isUnique: f.unique ? 1 : 0,
        defaultExpr: f.default !== undefined && f.default !== null ? String(f.default) : null,
      }).run();
      stats.fields++;
    }

    for (const r of e.relationships ?? []) {
      db.insert(relationships).values({
        id: `${id}.${r.name}`,
        entityId: id,
        name: r.name,
        kind: r.kind,
        target: r.target,
        via: r.via ?? null,
      }).run();
      stats.relationships++;
    }
  }

  for (const file of yamlFilesIn(APPS_DIR)) {
    const a = parse(readFileSync(`${APPS_DIR}/${file}`, "utf8")) as AppYaml;

    db.insert(apps).values({
      id: a.name,
      name: a.name,
      description: a.description ?? null,
    }).run();
    stats.apps++;

    for (const c of a.consumes ?? []) {
      db.insert(appEntities).values({
        appId: a.name,
        entityId: `${c.entity}@${c.version}`,
        access: c.access ?? "read-only",
      }).run();
      stats.bindings++;
    }
  }

  return stats;
}

function yamlFilesIn(dir: string): string[] {
  try {
    return readdirSync(dir).filter((f) => f.endsWith(".yaml") || f.endsWith(".yml")).sort();
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}
