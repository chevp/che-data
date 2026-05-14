import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, eq } from "drizzle-orm";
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
} from "./models.ts";

// --- entities

export function listEntities(db: BetterSQLite3Database) {
  return db.select().from(entities).all();
}

export function getEntity(db: BetterSQLite3Database, name: string, version: number) {
  return db
    .select()
    .from(entities)
    .where(and(eq(entities.name, name), eq(entities.version, version)))
    .get();
}

export function listFieldsOf(db: BetterSQLite3Database, entityId: string) {
  return db.select().from(fields).where(eq(fields.entityId, entityId)).all();
}

export function listRelationshipsOf(db: BetterSQLite3Database, entityId: string) {
  return db.select().from(relationships).where(eq(relationships.entityId, entityId)).all();
}

// --- apps

export function listApps(db: BetterSQLite3Database) {
  return db.select().from(apps).all();
}

export function listEntitiesConsumedBy(db: BetterSQLite3Database, appId: string) {
  return db
    .select({ entity: entities, access: appEntities.access })
    .from(appEntities)
    .innerJoin(entities, eq(entities.id, appEntities.entityId))
    .where(eq(appEntities.appId, appId))
    .all();
}

export function listAppsConsumingEntity(db: BetterSQLite3Database, entityId: string) {
  return db
    .select({ app: apps, access: appEntities.access })
    .from(appEntities)
    .innerJoin(apps, eq(apps.id, appEntities.appId))
    .where(eq(appEntities.entityId, entityId))
    .all();
}

// --- assets

export function listAssets(db: BetterSQLite3Database) {
  return db
    .select({
      id:       assets.id,
      type:     assets.type,
      mime:     assets.mime,
      size:     assets.size,
      hash:     assets.hash,
      backend:  assetStorage.backend,
      location: assetStorage.location,
    })
    .from(assets)
    .innerJoin(assetStorage, eq(assetStorage.assetId, assets.id))
    .all();
}

export function getAsset(db: BetterSQLite3Database, id: string) {
  return db
    .select({
      id:         assets.id,
      type:       assets.type,
      mime:       assets.mime,
      size:       assets.size,
      hash:       assets.hash,
      importedAt: assets.importedAt,
      backend:    assetStorage.backend,
      location:   assetStorage.location,
    })
    .from(assets)
    .innerJoin(assetStorage, eq(assetStorage.assetId, assets.id))
    .where(eq(assets.id, id))
    .get();
}

export function listTagsOf(db: BetterSQLite3Database, assetId: string) {
  return db.select({ tag: assetTags.tag }).from(assetTags).where(eq(assetTags.assetId, assetId)).all();
}

export function listDependenciesOf(db: BetterSQLite3Database, assetId: string) {
  return db
    .select({ id: assetDependencies.dependsOn, kind: assetDependencies.kind })
    .from(assetDependencies)
    .where(eq(assetDependencies.assetId, assetId))
    .all();
}

export function listAssetsByType(db: BetterSQLite3Database, type: string) {
  return db
    .select({
      id:       assets.id,
      type:     assets.type,
      backend:  assetStorage.backend,
      location: assetStorage.location,
    })
    .from(assets)
    .innerJoin(assetStorage, eq(assetStorage.assetId, assets.id))
    .where(eq(assets.type, type))
    .all();
}
