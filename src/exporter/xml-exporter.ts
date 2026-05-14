// registry tables  -->  single XML document
//
// Hand-rolled (no extra deps). The registry is small and structurally regular,
// so a tiny string builder is plenty.
//
// Asset BLOBs are NEVER embedded in XML — only metadata + storage info.
// Consumers that need bytes call `cda fetch <id>` (or read the underlying
// asset_storage row themselves).

import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import {
  appEntities,
  apps,
  assetDependencies,
  assetStorage,
  assetTags,
  assets,
  entities,
  fields,
  relationships,
} from "../db/models.ts";

export function renderRegistryXml(db: BetterSQLite3Database): string {
  const out: string[] = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push(`<registry generated="${new Date().toISOString()}">`);

  // --- entities ---
  out.push("  <entities>");
  for (const e of db.select().from(entities).all()) {
    const eFields = db.select().from(fields).where(eq(fields.entityId, e.id)).all();
    const eRels   = db.select().from(relationships).where(eq(relationships.entityId, e.id)).all();

    out.push(`    <entity${attrs({ id: e.id, name: e.name, version: e.version })}>`);
    if (e.description) {
      out.push(`      <description>${esc(e.description)}</description>`);
    }

    out.push("      <fields>");
    for (const f of eFields) {
      out.push(`        <field${attrs({
        name:        f.name,
        type:        f.type,
        target:      f.target,
        values:      f.enumValues,
        primaryKey:  f.primaryKey ? "true" : undefined,
        nullable:    f.nullable ? undefined : "false",
        unique:      f.isUnique ? "true" : undefined,
        default:     f.defaultExpr,
      })}/>`);
    }
    out.push("      </fields>");

    out.push("      <relationships>");
    for (const r of eRels) {
      out.push(`        <relationship${attrs({
        name:   r.name,
        kind:   r.kind,
        target: r.target,
        via:    r.via,
      })}/>`);
    }
    out.push("      </relationships>");

    out.push("    </entity>");
  }
  out.push("  </entities>");

  // --- apps ---
  out.push("  <apps>");
  for (const a of db.select().from(apps).all()) {
    const consumed = db
      .select({ entityId: appEntities.entityId, access: appEntities.access })
      .from(appEntities)
      .where(eq(appEntities.appId, a.id))
      .all();

    out.push(`    <app${attrs({ id: a.id, name: a.name })}>`);
    if (a.description) {
      out.push(`      <description>${esc(a.description)}</description>`);
    }
    out.push("      <consumes>");
    for (const c of consumed) {
      out.push(`        <entity${attrs({ ref: c.entityId, access: c.access })}/>`);
    }
    out.push("      </consumes>");
    out.push("    </app>");
  }
  out.push("  </apps>");

  // --- assets (metadata only — never the bytes) ---
  out.push("  <assets>");
  for (const a of db.select().from(assets).all()) {
    const storage = db
      .select({ backend: assetStorage.backend, location: assetStorage.location })
      .from(assetStorage)
      .where(eq(assetStorage.assetId, a.id))
      .get();
    const tags = db
      .select({ tag: assetTags.tag })
      .from(assetTags)
      .where(eq(assetTags.assetId, a.id))
      .all();
    const deps = db
      .select({ dependsOn: assetDependencies.dependsOn, kind: assetDependencies.kind })
      .from(assetDependencies)
      .where(eq(assetDependencies.assetId, a.id))
      .all();

    out.push(`    <asset${attrs({
      id:   a.id,
      type: a.type,
      mime: a.mime,
      size: a.size,
      hash: a.hash,
    })}>`);
    out.push(`      <storage${attrs({
      backend:  storage?.backend ?? "unknown",
      location: storage?.location,
    })}/>`);
    if (tags.length > 0) {
      out.push("      <tags>");
      for (const t of tags) out.push(`        <tag>${esc(t.tag)}</tag>`);
      out.push("      </tags>");
    }
    if (deps.length > 0) {
      out.push("      <dependencies>");
      for (const d of deps) {
        out.push(`        <depends-on${attrs({ ref: d.dependsOn, kind: d.kind })}/>`);
      }
      out.push("      </dependencies>");
    }
    out.push("    </asset>");
  }
  out.push("  </assets>");

  out.push("</registry>");
  return out.join("\n") + "\n";
}

function attrs(map: Record<string, unknown>): string {
  let out = "";
  for (const [k, v] of Object.entries(map)) {
    if (v === null || v === undefined) continue;
    out += ` ${k}="${esc(String(v))}"`;
  }
  return out;
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
