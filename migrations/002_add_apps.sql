-- Apps consuming the registry, and which entity versions they bind to.

CREATE TABLE IF NOT EXISTS apps (
  id          TEXT PRIMARY KEY,           -- app name slug
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_entities (
  app_id    TEXT NOT NULL REFERENCES apps(id)     ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
  access    TEXT NOT NULL DEFAULT 'read-only',    -- read-only | read-write
  PRIMARY KEY (app_id, entity_id)
);
