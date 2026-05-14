import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, eq } from "drizzle-orm";
import { appModels, apps, fields, models, relationships } from "./models.ts";

export function listModels(db: BetterSQLite3Database) {
  return db.select().from(models).all();
}

export function getModel(db: BetterSQLite3Database, name: string, version: number) {
  return db
    .select()
    .from(models)
    .where(and(eq(models.name, name), eq(models.version, version)))
    .get();
}

export function listFieldsOf(db: BetterSQLite3Database, modelId: string) {
  return db.select().from(fields).where(eq(fields.modelId, modelId)).all();
}

export function listRelationshipsOf(db: BetterSQLite3Database, modelId: string) {
  return db.select().from(relationships).where(eq(relationships.modelId, modelId)).all();
}

export function listApps(db: BetterSQLite3Database) {
  return db.select().from(apps).all();
}

export function listModelsConsumedBy(db: BetterSQLite3Database, appId: string) {
  return db
    .select({ model: models, access: appModels.access })
    .from(appModels)
    .innerJoin(models, eq(models.id, appModels.modelId))
    .where(eq(appModels.appId, appId))
    .all();
}

export function listAppsConsumingModel(db: BetterSQLite3Database, modelId: string) {
  return db
    .select({ app: apps, access: appModels.access })
    .from(appModels)
    .innerJoin(apps, eq(apps.id, appModels.appId))
    .where(eq(appModels.modelId, modelId))
    .all();
}
