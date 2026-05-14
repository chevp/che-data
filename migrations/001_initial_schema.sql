-- Entity registry core: entity definitions, their fields, and relationships.
--
-- "Entities" here means *data-model entities* (User, Project, Note, ...).
-- The word "model" is reserved for 3D model assets — see migration 004.

CREATE TABLE IF NOT EXISTS entities (
  id          TEXT PRIMARY KEY,           -- e.g. "User@1"
  name        TEXT NOT NULL,              -- e.g. "User"
  version     INTEGER NOT NULL,           -- monotonically increasing per entity
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(name, version)
);

CREATE TABLE IF NOT EXISTS fields (
  id           TEXT PRIMARY KEY,          -- e.g. "User@1.email"
  entity_id    TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  type         TEXT NOT NULL,             -- string | int | bool | text | timestamp | enum | ref | asset
  target       TEXT,                      -- entity name for type=ref; asset type for type=asset
  enum_values  TEXT,                      -- JSON array for type=enum
  nullable     INTEGER NOT NULL DEFAULT 1,
  primary_key  INTEGER NOT NULL DEFAULT 0,
  is_unique    INTEGER NOT NULL DEFAULT 0,
  default_expr TEXT,
  UNIQUE(entity_id, name)
);

CREATE TABLE IF NOT EXISTS relationships (
  id        TEXT PRIMARY KEY,             -- e.g. "User@1.ownedProjects"
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  kind      TEXT NOT NULL,                -- hasOne | hasMany | belongsTo | manyToMany
  target    TEXT NOT NULL,                -- referenced entity name
  via       TEXT,                         -- field on the target side
  UNIQUE(entity_id, name)
);
