// data/models/*.yaml + data/apps/*.yaml  -->  registry rows
//
// Pure load step: assumes the registry tables exist (migrations have run) and
// are empty. Idempotency is the caller's responsibility (e.g. `cda build`
// resets the DB first).

import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { appModels, apps, fields, models, relationships } from "../db/models.ts";

interface FieldYaml {
  type: string;
  target?: string;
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

interface ModelYaml {
  name: string;
  version: number;
  description?: string;
  fields: Record<string, FieldYaml>;
  relationships?: RelationshipYaml[];
}

interface AppYaml {
  name: string;
  description?: string;
  consumes: Array<{ model: string; version: number; access?: string }>;
}

const MODELS_DIR = resolve("data/models");
const APPS_DIR = resolve("data/apps");

export interface LoadStats {
  models: number;
  fields: number;
  relationships: number;
  apps: number;
  bindings: number;
}

export function loadAll(db: BetterSQLite3Database): LoadStats {
  const stats: LoadStats = { models: 0, fields: 0, relationships: 0, apps: 0, bindings: 0 };

  for (const file of yamlFilesIn(MODELS_DIR)) {
    const m = parse(readFileSync(`${MODELS_DIR}/${file}`, "utf8")) as ModelYaml;
    const id = `${m.name}@${m.version}`;

    db.insert(models).values({
      id,
      name: m.name,
      version: m.version,
      description: m.description ?? null,
    }).run();
    stats.models++;

    for (const [fname, f] of Object.entries(m.fields ?? {})) {
      db.insert(fields).values({
        id: `${id}.${fname}`,
        modelId: id,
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

    for (const r of m.relationships ?? []) {
      db.insert(relationships).values({
        id: `${id}.${r.name}`,
        modelId: id,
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
      db.insert(appModels).values({
        appId: a.name,
        modelId: `${c.model}@${c.version}`,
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
