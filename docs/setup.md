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

## Bootstrapping a data repo

`cda` operates on the current working directory. A consuming repo just needs:

```
your-repo/
├── data/
│   ├── models/      # *.yaml model definitions
│   └── apps/        # *.yaml app registrations
```

See [model-spec.md](model-spec.md) for the YAML format and
[chevp/chevp-data](https://github.com/chevp/chevp-data) for a reference layout.

## Build the registry

From inside your data repo:

```sh
cda build
```

The SQLite registry is written to `data/generated/registry.sqlite`.

## Common commands

| Command                | Purpose                                     |
|------------------------|---------------------------------------------|
| `cda build`            | YAML  -> registry.sqlite                    |
| `cda list models`      | tabular list of registered models           |
| `cda list apps`        | tabular list of registered apps             |
| `cda show model <Name>`| fields + relationships of a model           |
| `cda export xml`       | registry -> `data/generated/registry.xml`   |
| `cda backup`           | snapshot SQLite into `backups/`             |
| `cda reset`            | wipe `data/generated/registry.sqlite`       |
| `cda generate types`   | per-app TypeScript types (stub today)       |
| `cda validate`         | check YAML against the spec (stub today)    |
| `cda help`             | full command list                           |
