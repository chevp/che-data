# Model spec

Every file under `data/models/` defines exactly one model. Every file under
`data/apps/` defines exactly one consuming app.

## Model file

```yaml
name: User              # PascalCase, unique within a version
version: 1              # integer, bump for breaking changes
description: ...        # free text

fields:
  <fieldName>:
    type: string | int | bool | text | timestamp | enum | ref
    target: ModelName   # required when type=ref
    values: [a, b]      # required when type=enum
    nullable: true|false (default true)
    primaryKey: true|false (default false)
    unique: true|false (default false)
    default: <literal>  # or `now` for timestamps

relationships:
  - name: <relName>
    kind: hasOne | hasMany | belongsTo | manyToMany
    target: ModelName
    via: <fieldName on the other side>   # optional
```

Rules:

- Exactly one field must have `primaryKey: true`.
- Every `type: ref` field must point at a model that exists in `data/models/`.
- Every relationship `target` must resolve to an existing model.
- `via` must name a real field on the target model.

These rules are checked by `npm run validate`.

## App file

```yaml
name: <slug>            # kebab-case, unique
description: ...

consumes:
  - model: ModelName
    version: 1
    access: read-only | read-write
```

An app may pin different versions of the same model only by listing multiple
entries (rare; usually one entry per model).
