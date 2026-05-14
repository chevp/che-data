import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const models = sqliteTable("models", {
  id:          text("id").primaryKey(),
  name:        text("name").notNull(),
  version:     integer("version").notNull(),
  description: text("description"),
  createdAt:   text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const fields = sqliteTable("fields", {
  id:          text("id").primaryKey(),
  modelId:     text("model_id").notNull().references(() => models.id, { onDelete: "cascade" }),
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
  id:      text("id").primaryKey(),
  modelId: text("model_id").notNull().references(() => models.id, { onDelete: "cascade" }),
  name:    text("name").notNull(),
  kind:    text("kind").notNull(),
  target:  text("target").notNull(),
  via:     text("via"),
});

export const apps = sqliteTable("apps", {
  id:          text("id").primaryKey(),
  name:        text("name").notNull().unique(),
  description: text("description"),
  createdAt:   text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const appModels = sqliteTable(
  "app_models",
  {
    appId:   text("app_id").notNull().references(() => apps.id, { onDelete: "cascade" }),
    modelId: text("model_id").notNull().references(() => models.id, { onDelete: "restrict" }),
    access:  text("access").notNull().default("read-only"),
  },
  (t) => ({ pk: primaryKey({ columns: [t.appId, t.modelId] }) }),
);
