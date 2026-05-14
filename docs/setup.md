# Setup

## Requirements

- Node.js 20+ (LTS)
- SQLite 3 (CLI optional, only for inspection)

## Install the `cda` CLI

Global, recommended for day-to-day use:

```sh
npm install -g github:chevp/che-data
```

This puts `cda` (and `cda.cmd` on Windows) on your `PATH`.

From source (for developing the tool itself):

```sh
git clone https://github.com/chevp/che-data.git
cd che-data
npm install
npm link            # makes `cda` available on PATH
npm test            # vitest
```

## Bootstrapping a content repo

`cda` operates on the current working directory. A consuming repo just needs:

```
your-repo/
├── content/
│   ├── entities/    # *.yaml entity definitions
│   ├── apps/        # *.yaml app registrations
│   └── scenes/      # *.yaml content referencing assets by ID (optional)
└── assets/          # binaries — meshes, textures, audio, shaders
```

See [model-spec.md](model-spec.md) for the YAML + sidecar format and
[chevp/chevp-data](https://github.com/chevp/chevp-data) for a reference layout.

## First build

From inside your content repo:

```sh
cda build                 # entities + apps -> registry.sqlite
cda import                # assets/ -> asset registry rows + sidecars
# (or in one step:)
cda build --with-assets
```

The SQLite registry is written to `data/generated/registry.sqlite`.

## Common commands

| Command                          | Purpose                                       |
|----------------------------------|-----------------------------------------------|
| `cda build`                      | content YAML -> registry                      |
| `cda build --with-assets`        | also run asset import in the same pass        |
| `cda import [--embedded]`        | scan `assets/`, register binaries             |
| `cda list entities`              | list registered entities                      |
| `cda list apps`                  | list registered apps                          |
| `cda list assets [--type T]`     | list assets (optionally filtered by type)     |
| `cda show entity <Name>[@<v>]`   | fields + relationships                        |
| `cda show asset <id>`            | metadata + storage + tags + deps              |
| `cda resolve <asset-id>`         | print on-disk path or URL                     |
| `cda fetch <asset-id> [--out p]` | read bytes regardless of backend              |
| `cda export xml`                 | registry -> `data/generated/registry.xml`     |
| `cda backup`                     | snapshot SQLite into `backups/`               |
| `cda reset`                      | wipe `data/generated/registry.sqlite`         |
| `cda generate types`             | per-app TypeScript types (stub)               |
| `cda validate`                   | check YAML against the spec (stub)            |
| `cda help`                       | full command list                             |

## Gitignore

A starter `.gitignore` for a consuming repo:

```
data/generated/
cache/
exports/
backups/*
!backups/.gitkeep
```

If you have large assets (textures > 1 MB, meshes > 5 MB), consider
[Git LFS](https://git-lfs.com/) for `assets/**/*.{glb,png,jpg,webp,wav,mp3}`.
