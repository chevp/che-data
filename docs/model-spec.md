# Spec: entities, apps, asset sidecars

This document defines the three YAML contracts that `cda` recognizes:

- **Entity files** under `content/entities/` — one entity per file
- **App files** under `content/apps/` — one app per file
- **Asset sidecars** alongside binaries under `assets/` — one sidecar per file

A `cda validate` run (stub today) enforces these.

## Entity file (`content/entities/<Name>.yaml`)

```yaml
name: User              # PascalCase, unique within a version
version: 1              # integer, bump for breaking changes
description: ...        # free text

fields:
  <fieldName>:
    type: string | int | bool | text | timestamp | enum | ref | asset
    target: EntityName  # required when type=ref; asset type when type=asset
    values: [a, b]      # required when type=enum
    nullable: true|false (default true)
    primaryKey: true|false (default false)
    unique: true|false (default false)
    default: <literal>  # or `now` for timestamps

relationships:
  - name: <relName>
    kind: hasOne | hasMany | belongsTo | manyToMany
    target: EntityName
    via: <fieldName on the other side>   # optional
```

Rules:

- Exactly one field must have `primaryKey: true`.
- Every `type: ref` field must point at an entity in `content/entities/`.
- Every `type: asset` field describes an attribute whose value at runtime
  is an asset ID resolvable via the registry; `target` names the expected
  asset type (`mesh`, `texture`, ...).
- Every relationship `target` must resolve to an existing entity.
- `via` must name a real field on the target entity.

## App file (`content/apps/<slug>.yaml`)

```yaml
name: <slug>            # kebab-case, unique
description: ...

consumes:
  - entity: EntityName
    version: 1
    access: read-only | read-write
```

An app may pin different versions of the same entity by listing multiple
entries (rare; usually one entry per entity).

## Asset sidecar (`assets/**/*.asset.yaml`)

For each binary file under `assets/`, an optional sidecar file with the
suffix `.asset.yaml` pins metadata:

```yaml
id: tex_tree_01         # required; stable, hand-assigned or auto-generated
type: texture           # optional; defaults to detected from extension
tags: [foliage, nature, vegetation]
dependencies:
  - tex_normal_tree_01                       # short form, kind=reference
  - { id: lod_tree_low,  kind: preview }     # long form with explicit kind
```

Type detection by extension (when `type:` is omitted):

| Extensions                              | Type      |
|-----------------------------------------|-----------|
| `.gltf`, `.glb`, `.obj`, `.fbx`, `.usdz`| `mesh`    |
| `.png`, `.jpg`, `.jpeg`, `.webp`, `.ktx`, `.ktx2`, `.hdr`, `.exr` | `texture` |
| `.wav`, `.mp3`, `.ogg`, `.flac`         | `audio`   |
| `.glsl`, `.wgsl`, `.hlsl`, `.spv`       | `shader`  |
| `.bin`                                  | `binary`  |
| anything else                           | `other`   |

If no sidecar exists, `cda import` writes one with a generated stable ID of
the form `<type-prefix>_<slug>_<short-hash>`. You can hand-edit the ID to
something domain-meaningful and re-import; subsequent runs honor the pinned
value.

## Storage backends (registered automatically)

`cda import` registers each asset with `backend=file` by default. The
`--embedded` flag stores bytes as a SQLite BLOB instead (single-file
distribution).  A `remote` backend (URL in `location`, no `blob`) is
supported by the schema and the `cda fetch` resolver; populating it is
manual today.

## Reserved IDs / prefixes

Auto-generated IDs use the first three letters of the asset type as prefix
(`mes_`, `tex_`, `aud_`, `sha_`, `bin_`, `oth_`). When hand-assigning IDs,
either avoid these prefixes or be aware that future imports of the same
file may write a competing auto-ID until the sidecar is in place.
