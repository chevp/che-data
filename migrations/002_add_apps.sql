-- Apps consuming the registry, and which model versions they bind to.

CREATE TABLE IF NOT EXISTS apps (
  id          TEXT PRIMARY KEY,           -- app name slug
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_models (
  app_id   TEXT NOT NULL REFERENCES apps(id)   ON DELETE CASCADE,
  model_id TEXT NOT NULL REFERENCES models(id) ON DELETE RESTRICT,
  access   TEXT NOT NULL DEFAULT 'read-only', -- read-only | read-write
  PRIMARY KEY (app_id, model_id)
);
