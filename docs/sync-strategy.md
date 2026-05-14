# Sync strategy

Two directions between YAML source and SQLite registry:

- **build** (`scripts/build-db.ts`): reads `data/models/**.yaml` and
  `data/apps/**.yaml` and writes a fresh registry at
  `data/generated/registry.sqlite`. Idempotent; safe to run any time.
- **export** (`scripts/export.ts`): reads the registry and rewrites
  `data/models/**` and `data/apps/**`. Used when edits happened through an
  admin UI directly against the DB and the YAML source needs to catch up.

## Conflict policy

- `data/models/` and `data/apps/` are authoritative.
- `data/generated/` is disposable — never resolve conflicts there; rebuild.
- `export.ts` is the only path that may mutate the source YAML.

## Migrations

SQL migrations in `migrations/` apply to the **registry itself** (the
metadata tables), not to consumer-app schemas. They're applied in filename
order during build.

A model bumping its `version:` is a separate, application-level migration
concern — it doesn't require a SQL migration file here.
