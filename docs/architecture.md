# Architecture

`che-data` is an **asset-aware content platform**, not a generic data store.
It indexes two distinct kinds of inputs into one queryable registry:

1. **Declarative content** — YAML files describing entities, app bindings,
   and scenes. Git-friendly, diffable, reviewable.
2. **Binary assets** — meshes, textures, audio, shaders. Living on the
   filesystem, indexed by stable IDs.

The split is intentional: putting binary bytes into a database (or worse,
into normal Git history) is a well-known anti-pattern that hurts diff
quality, repo size, backup time, and clone speed. `che-data` follows the
standard solution: **metadata in DB, assets on FS**.

## Layout a consuming repo provides

| Directory          | Contains                                                | Source of truth? |
|--------------------|---------------------------------------------------------|------------------|
| `content/entities/` | One YAML per data-model entity (fields, relationships) | yes              |
| `content/apps/`     | One YAML per app: which entities it binds to           | yes              |
| `content/scenes/`   | Free-form YAML referencing assets by ID                | yes              |
| `assets/`           | Binary files (`.glb`, `.png`, `.wav`, `.glsl`, ...)    | yes              |
| `assets/**/*.asset.yaml` | Sidecars: id, type, tags, dependencies            | yes              |
| `data/generated/`   | SQLite registry + XML exports                          | no — derived     |
| `cache/`            | Scratch space for importers                             | no — derived     |
| `exports/`          | Packaged bundles                                        | no — derived     |

`data/generated/`, `cache/`, and `exports/` should always be gitignored.

## The registry

`data/generated/registry.sqlite` is the queryable index over everything.

### Entity tables (the data-model layer)

- `entities` — one row per (entity name, version)
- `fields` — typed columns belonging to an entity (can be `type: asset`)
- `relationships` — `hasOne` / `hasMany` / `belongsTo` / `manyToMany` edges
- `apps` — registered consumers
- `app_entities` — many-to-many: which app binds to which entity version

### Asset tables (the content layer)

- `assets` — logical asset: `id`, `type`, `mime`, `hash`, `size`
- `asset_storage` — physical placement: `backend`, `location`, optional `blob`
- `asset_tags` — searchable taxonomy
- `asset_dependencies` — DAG of "asset A references asset B"

The split between `assets` and `asset_storage` is the load-bearing piece.
Logical IDs are stable; the storage row can change backends without anything
referencing the asset noticing.

## Storage backends

| `backend`   | `location`                | `blob` | Use case                          |
|-------------|---------------------------|--------|-----------------------------------|
| `file`      | relative path under repo  | NULL   | Default. Git-friendly, scriptable.|
| `embedded`  | NULL                      | BLOB   | Single-file SQLite distribution.  |
| `remote`    | URL                       | NULL   | CDN / object storage.             |

A `CHECK` constraint enforces this in the database.

Bytes are accessed backend-agnostically via `cda fetch <id>`. Plain
file-path access via `cda resolve <id>` works only for `file` and `remote`.

## Why ID-based references

Content references assets by ID, never path:

```yaml
# content/scenes/intro.yaml
model:      mesh_tree_a3f7
background: tex_skybox_default
music:      audio_ambient
```

The registry maps each ID to its current storage row. That means files can
move, switch backends, or get CDN-hosted without touching content YAML.

## Versioning

Every entity has an explicit integer `version`. Bumping it is the only way
to make a breaking change: old apps stay bound to the old version until
they migrate. The registry holds every version that any app still consumes.

Assets are content-addressed via their `hash` column, so re-importing the
same bytes is idempotent. The stable `id` survives content edits — bump or
diff via the hash if you need to detect actual byte changes.

## Build flow

```
content/entities/*.yaml ──┐
content/apps/*.yaml     ──┤── cda build ──► data/generated/registry.sqlite
                          │                          │
assets/**/*              ──┤── cda import ───────────┤
assets/**/*.asset.yaml  ──┘                          │
                                                     ├──► cda export xml  → registry.xml
                                                     ├──► cda generate types → typed code
                                                     └──► cda fetch/resolve  ← consumer access
```

`data/generated/` is disposable: delete and rebuild any time.
