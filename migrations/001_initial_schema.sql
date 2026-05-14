-- Model registry core: model definitions, their fields, and relationships.

CREATE TABLE IF NOT EXISTS models (
  id          TEXT PRIMARY KEY,           -- e.g. "User@1"
  name        TEXT NOT NULL,              -- e.g. "User"
  version     INTEGER NOT NULL,           -- monotonically increasing per model
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(name, version)
);

CREATE TABLE IF NOT EXISTS fields (
  id           TEXT PRIMARY KEY,          -- e.g. "User@1.email"
  model_id     TEXT NOT NULL REFERENCES models(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  type         TEXT NOT NULL,             -- string | int | bool | text | timestamp | enum | ref
  target       TEXT,                      -- model name for type=ref
  enum_values  TEXT,                      -- JSON array for type=enum
  nullable     INTEGER NOT NULL DEFAULT 1,
  primary_key  INTEGER NOT NULL DEFAULT 0,
  is_unique    INTEGER NOT NULL DEFAULT 0,
  default_expr TEXT,
  UNIQUE(model_id, name)
);

CREATE TABLE IF NOT EXISTS relationships (
  id        TEXT PRIMARY KEY,             -- e.g. "User@1.ownedProjects"
  model_id  TEXT NOT NULL REFERENCES models(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  kind      TEXT NOT NULL,                -- hasOne | hasMany | belongsTo | manyToMany
  target    TEXT NOT NULL,                -- referenced model name
  via       TEXT,                         -- field on the target side
  UNIQUE(model_id, name)
);
