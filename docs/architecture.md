# Architecture

chevp-data is a **model registry**, not a data store for app instance rows.

## Two kinds of files in `data/`

| Directory       | Contains                                             | Source of truth? |
|-----------------|------------------------------------------------------|------------------|
| `data/models/`  | One YAML per entity: fields, types, relationships    | yes              |
| `data/apps/`    | One YAML per app: which models (and versions) it uses | yes             |
| `data/generated/` | SQLite registry + per-app generated artifacts      | no — derived     |

## The registry

`data/generated/registry.sqlite` is the queryable mirror of `data/models/` and
`data/apps/`. It has five tables:

- `models` — one row per (model name, version)
- `fields` — typed columns belonging to a model
- `relationships` — `hasOne` / `hasMany` / `belongsTo` / `manyToMany` edges
- `apps` — registered consumers
- `app_models` — many-to-many: which app binds to which model version

The registry is read by every generator (TS types, JSON Schema, SQL DDL, ...)
so generation logic doesn't have to re-parse YAML.

## Versioning

Every model has an explicit integer `version`. Bumping it is the only way to
make a breaking change: old apps stay bound to the old version until they
migrate. The registry holds every version that any app still consumes.

## Build flow

```
data/models/*.yaml ──┐
                     ├──► validate (zod) ──► build-db ──► registry.sqlite ──► generate:* ──► data/generated/<artifact>
data/apps/*.yaml   ──┘
```

The SQLite file is disposable. Delete and rebuild any time.
