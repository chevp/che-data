# Sync strategy

Two halves of the registry, two import paths, one direction of truth.

## Inputs and outputs

- **content** — `content/entities/*.yaml` and `content/apps/*.yaml` are
  source of truth. `cda build` reads them and writes a fresh registry at
  `data/generated/registry.sqlite`. Idempotent; safe to run any time.
- **assets** — files under `assets/` are source of truth, with optional
  `<file>.asset.yaml` sidecars pinning IDs, tags, and dependencies. `cda
  import` walks them, hashes every binary, and writes rows into the
  `assets` + `asset_storage` tables. Re-runnable via
  `onConflictDoUpdate`; tag sets are reset per asset to keep the registry
  consistent with current sidecars.

`cda build --with-assets` does both in one pass.

## Direction

The filesystem is always authoritative. There is no `cda export` direction
back to source. If you need to mutate content programmatically, edit the
YAML or sidecar files and re-run `cda build` / `cda import`.

## Conflict policy

- `content/` and `assets/` are the only places to edit.
- `data/generated/` is disposable — never resolve conflicts there; rebuild.
- Sidecars (`.asset.yaml`) ARE committed and edited by humans; `cda import`
  only creates them when missing.

## Migrations

SQL migrations in `migrations/` apply to the **registry itself** (the
metadata tables), not to consumer-app schemas. They're applied in filename
order on every `cda build`. A trivial `_migrations` table tracks which
files have been applied.

Bumping an entity's `version:` is a separate, application-level migration
concern — it doesn't require a SQL migration file here.

## Storage migration

A logical asset can switch backend (`file` ↔ `embedded` ↔ `remote`) without
re-importing the file. The pattern:

1. Decide where the bytes will live next.
2. Update the `asset_storage` row directly, or re-run `cda import` with a
   different `--embedded` flag.
3. All content references to the asset ID keep working — only the
   `asset_storage` row changes.
