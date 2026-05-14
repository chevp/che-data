# che-data

Reusable CLI — `cda` — for **asset-aware content platforms**.

> **Metadata in DB, assets on the filesystem.** Game engines, CMSes, asset
> pipelines and 3D editors all converge on this split. `che-data` gives you a
> tiny, reusable toolchain that does it without a bespoke per-project setup.

The CLI manages two kinds of content:

- **Declarative content** (entities, apps, scenes) — `*.yaml` under `content/`
- **Binary assets** (meshes, textures, audio, shaders) — files under `assets/`,
  registered by stable **ID** and referenced by ID (never by raw path)

…and indexes both into a single queryable **SQLite registry**.

## Architecture

```
content/             *.yaml — entities, apps, scenes (Git-friendly)
assets/              binaries: .glb, .png, .wav, .glsl, ...
   └── tree.glb
       tree.glb.asset.yaml   # sidecar: id, type, tags, dependencies
data/generated/
   └── registry.sqlite       # the index — built by `cda build`
   └── registry.xml          # `cda export xml`
backups/                     # `cda backup`
```

The SQLite registry holds **metadata only** — IDs, hashes, types, tags,
relationships. Binary bytes either stay on disk (`backend=file`, default) or
get inlined as BLOB for single-file distribution (`--embedded`). A future
`remote` backend will point at CDN URLs.

```
asset  =  { id, type, mime, hash, size }
storage =  { asset_id, backend, location | blob }
```

Consumers reference an asset by its stable ID; `cda resolve <id>` returns the
location, `cda fetch <id>` returns the bytes — backend-agnostic.

## Why ID-based references?

Don't do this in scenes / content YAML:

```yaml
texture: assets/textures/tree.png   # hard path — breaks on rename / CDN move
```

Do this:

```yaml
texture: tex_tree_01                # stable ID resolved via the registry
```

The mapping `tex_tree_01 → assets/textures/tree.png` lives in the registry.
That lets you move files, swap to a CDN, or build packaged exports without
touching content.

## Install

Requires Node.js 20+. Works on macOS, Linux, and Windows.

```sh
npm install -g github:chevp/che-data
```

This wires `cda` (and `cda.cmd` on Windows) into npm's global bin directory.

Pin to a specific commit/tag:

```sh
npm install -g github:chevp/che-data#<sha-or-tag>
```

From source:

```sh
git clone https://github.com/chevp/che-data.git
cd che-data
npm install
npm link            # makes `cda` available on PATH
```

## Usage

`cda` operates on **current working directory**, like git. A consuming repo
just needs a `content/` and/or `assets/` folder. See
[chevp/chevp-data](https://github.com/chevp/chevp-data) for a reference data
repo.

```sh
cda help                                # full command list

# content (entities + apps)
cda build                               # content/*.yaml -> registry.sqlite
cda build --with-assets                 # also import binaries from assets/
cda list entities                       # tabular overview
cda show entity User                    # fields + relationships

# assets
cda import                              # scan assets/, hash, register, sidecars
cda import --embedded                   # also inline bytes as BLOB
cda list assets --type texture          # filter by type
cda show asset tex_tree_01              # full metadata
cda resolve tex_tree_01                 # -> assets/textures/tree.png
cda fetch tex_tree_01 --out /tmp/x.png  # write bytes regardless of backend

# export
cda export xml                          # -> data/generated/registry.xml
cda export xml --out shared.xml         # custom path

# misc
cda backup                              # snapshot registry.sqlite
cda reset                               # wipe data/generated/registry.sqlite
cda generate types                      # per-app TS types (stub)
cda validate                            # YAML against the spec (stub)
```

## Sidecar format

Every binary under `assets/` can have a sidecar `<file>.asset.yaml`:

```yaml
id: tex_tree_01           # required; stable, references survive moves
type: texture             # optional; defaults to detected from extension
tags: [foliage, outdoor]
dependencies:
  - tex_tree_normal_01    # short form (kind=reference)
  - id: lod_tree_low      # long form with explicit kind
    kind: preview
```

If a sidecar is missing, `cda import` creates one with an auto-generated ID.
You can rename or curate the ID later; the registry rebuilds idempotently.

## Layout

```
che-data/
├── bin/
│   ├── cda                # node shim (registers tsx, imports src/cli/index.ts)
│   └── cda.cmd            # Windows shim
├── src/
│   ├── cli/
│   │   ├── index.ts       # hand-rolled dispatcher (no commander/yargs)
│   │   ├── identity.ts
│   │   └── commands/      # one file per subcommand
│   ├── db/                # Drizzle schema + connection + migrations runner
│   ├── loader/            # YAML loader + asset importer
│   └── exporter/          # registry -> XML
├── migrations/            # registry schema (applied on `cda build`)
├── docs/
│   ├── architecture.md
│   ├── model-spec.md      # the YAML contract (entities, apps, asset sidecars)
│   ├── setup.md
│   └── sync-strategy.md
└── tests/
```

## License

MIT — see [LICENSE](LICENSE).
