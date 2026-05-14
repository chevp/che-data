// registry tables  -->  single XML document
//
// Hand-rolled (no extra deps). The registry is small and structurally regular,
// so a tiny string builder is plenty.

import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import { appModels, apps, fields, models, relationships } from "../db/models.ts";

export function renderRegistryXml(db: BetterSQLite3Database): string {
  const out: string[] = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push(`<registry generated="${new Date().toISOString()}">`);

  out.push("  <models>");
  for (const m of db.select().from(models).all()) {
    const mFields = db.select().from(fields).where(eq(fields.modelId, m.id)).all();
    const mRels   = db.select().from(relationships).where(eq(relationships.modelId, m.id)).all();

    out.push(`    <model${attrs({ id: m.id, name: m.name, version: m.version })}>`);
    if (m.description) {
      out.push(`      <description>${esc(m.description)}</description>`);
    }

    out.push("      <fields>");
    for (const f of mFields) {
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
    for (const r of mRels) {
      out.push(`        <relationship${attrs({
        name:   r.name,
        kind:   r.kind,
        target: r.target,
        via:    r.via,
      })}/>`);
    }
    out.push("      </relationships>");

    out.push("    </model>");
  }
  out.push("  </models>");

  out.push("  <apps>");
  for (const a of db.select().from(apps).all()) {
    const consumed = db
      .select({ modelId: appModels.modelId, access: appModels.access })
      .from(appModels)
      .where(eq(appModels.appId, a.id))
      .all();

    out.push(`    <app${attrs({ id: a.id, name: a.name })}>`);
    if (a.description) {
      out.push(`      <description>${esc(a.description)}</description>`);
    }
    out.push("      <consumes>");
    for (const c of consumed) {
      out.push(`        <model${attrs({ ref: c.modelId, access: c.access })}/>`);
    }
    out.push("      </consumes>");
    out.push("    </app>");
  }
  out.push("  </apps>");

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
