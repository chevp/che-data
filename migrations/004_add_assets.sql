-- Asset registry: logical assets + pluggable physical storage.
--
-- Architecture: logical asset ID separated from physical storage backend.
-- Consumers reference assets by stable ID (never by raw path), and the
-- resolver decides where the bytes live. Three backends are supported:
--
--   file      bytes on disk at <root>/<location>          (Git-friendly)
--   embedded  bytes stored as BLOB in this same SQLite    (single-file projects)
--   remote    bytes at a URL in `location`                (CDN / object storage)
--
-- A single asset has exactly one storage row today (1:1). The schema is
-- ready for many storages per asset later (drop the PRIMARY KEY constraint
-- on asset_storage.asset_id and add a `primary` flag).

CREATE TABLE IF NOT EXISTS assets (
  id          TEXT PRIMARY KEY,                  -- e.g. "tex_tree_01" (stable, hand-assigned or auto)
  type        TEXT NOT NULL,                     -- mesh | texture | audio | shader | binary | other
  mime        TEXT,                              -- detected, optional
  hash        TEXT NOT NULL,                     -- sha256 of file contents
  size        INTEGER NOT NULL,                  -- bytes
  imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS asset_storage (
  asset_id TEXT PRIMARY KEY REFERENCES assets(id) ON DELETE CASCADE,
  backend  TEXT NOT NULL,                        -- file | embedded | remote
  location TEXT,                                 -- relative path (file) | URL (remote) | NULL (embedded)
  blob     BLOB,                                 -- contents when backend=embedded, else NULL
  CHECK (
    (backend = 'file'     AND location IS NOT NULL AND blob IS NULL) OR
    (backend = 'remote'   AND location IS NOT NULL AND blob IS NULL) OR
    (backend = 'embedded' AND location IS NULL     AND blob IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS asset_tags (
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  tag      TEXT NOT NULL,
  PRIMARY KEY (asset_id, tag)
);

-- Asset A depends on asset B (e.g. .gltf depends on its .bin + textures).
CREATE TABLE IF NOT EXISTS asset_dependencies (
  asset_id   TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  depends_on TEXT NOT NULL REFERENCES assets(id) ON DELETE RESTRICT,
  kind       TEXT NOT NULL DEFAULT 'reference', -- reference | binary | thumbnail | preview
  PRIMARY KEY (asset_id, depends_on)
);

CREATE INDEX IF NOT EXISTS idx_assets_type           ON assets(type);
CREATE INDEX IF NOT EXISTS idx_assets_hash           ON assets(hash);
CREATE INDEX IF NOT EXISTS idx_asset_storage_backend ON asset_storage(backend);
CREATE INDEX IF NOT EXISTS idx_asset_tags_tag        ON asset_tags(tag);
CREATE INDEX IF NOT EXISTS idx_asset_deps_dep        ON asset_dependencies(depends_on);
