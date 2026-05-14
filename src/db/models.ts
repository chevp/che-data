import { sqliteTable, text, integer, blob, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// --- entity registry (was "models" in the data-model sense; renamed at the
// table level for clarity now that "model" can also mean a 3D mesh asset).

export const entities = sqliteTable("entities", {
  id:          text("id").primaryKey(),
  name:        text("name").notNull(),
  version:     integer("version").notNull(),
  description: text("description"),
  createdAt:   text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const fields = sqliteTable("fields", {
  id:          text("id").primaryKey(),
  entityId:    text("entity_id").notNull().references(() => entities.id, { onDelete: "cascade" }),
  name:        text("name").notNull(),
  type:        text("type").notNull(),
  target:      text("target"),
  enumValues:  text("enum_values"),
  nullable:    integer("nullable").notNull().default(1),
  primaryKey:  integer("primary_key").notNull().default(0),
  isUnique:    integer("is_unique").notNull().default(0),
  defaultExpr: text("default_expr"),
});

export const relationships = sqliteTable("relationships", {
  id:       text("id").primaryKey(),
  entityId: text("entity_id").notNull().references(() => entities.id, { onDelete: "cascade" }),
  name:     text("name").notNull(),
  kind:     text("kind").notNull(),
  target:   text("target").notNull(),
  via:      text("via"),
});

export const apps = sqliteTable("apps", {
  id:          text("id").primaryKey(),
  name:        text("name").notNull().unique(),
  description: text("description"),
  createdAt:   text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const appEntities = sqliteTable(
  "app_entities",
  {
    appId:    text("app_id").notNull().references(() => apps.id, { onDelete: "cascade" }),
    entityId: text("entity_id").notNull().references(() => entities.id, { onDelete: "restrict" }),
    access:   text("access").notNull().default("read-only"),
  },
  (t) => ({ pk: primaryKey({ columns: [t.appId, t.entityId] }) }),
);

// --- asset registry (metadata only; binaries live on the filesystem)

// Logical asset: the WHAT (id, type, hash, size). Storage is separate, so the
// same logical ID can be backed by a file, an embedded BLOB, or a remote URL.
export const assets = sqliteTable("assets", {
  id:         text("id").primaryKey(),
  type:       text("type").notNull(),
  mime:       text("mime"),
  hash:       text("hash").notNull(),
  size:       integer("size").notNull(),
  importedAt: text("imported_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Physical placement of an asset. Today 1:1 with assets (PRIMARY KEY on
// asset_id); the schema is ready for many-storages-per-asset later.
export const assetStorage = sqliteTable("asset_storage", {
  assetId:  text("asset_id").primaryKey().references(() => assets.id, { onDelete: "cascade" }),
  backend:  text("backend").notNull(),    // file | embedded | remote
  location: text("location"),             // relative path | URL | NULL when embedded
  blob:     blob("blob"),                 // bytes when backend=embedded
});

export const assetTags = sqliteTable(
  "asset_tags",
  {
    assetId: text("asset_id").notNull().references(() => assets.id, { onDelete: "cascade" }),
    tag:     text("tag").notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.assetId, t.tag] }) }),
);

export const assetDependencies = sqliteTable(
  "asset_dependencies",
  {
    assetId:   text("asset_id").notNull().references(() => assets.id, { onDelete: "cascade" }),
    dependsOn: text("depends_on").notNull().references(() => assets.id, { onDelete: "restrict" }),
    kind:      text("kind").notNull().default("reference"),
  },
  (t) => ({ pk: primaryKey({ columns: [t.assetId, t.dependsOn] }) }),
);
