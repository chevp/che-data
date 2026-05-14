# che-data

Reusable CLI — `cda` — for managing **YAML-defined data models** and the SQLite
registry derived from them. Bring your own data repo with a `data/models/` and
`data/apps/` folder; `cda` does the rest.

> Format → registry → exports. One tool, no per-project boilerplate.

## What it does

Given a directory laid out as:

```
<your-data-repo>/
├── data/
│   ├── models/             # one YAML per model (User.yaml, Project.yaml, ...)
│   ├── apps/               # one YAML per consuming app
│   └── generated/          # (gitignored) SQLite + exports written here
```

`cda` will:

- **build** the data into a queryable SQLite **registry**
- **list / show** models and apps
- **export** the registry as XML or round-trip back to YAML
- **generate** per-app code artifacts (TypeScript types today; more later)
- **backup / reset** the generated DB

The YAML format for `data/models/` and `data/apps/` is documented in
[docs/model-spec.md](docs/model-spec.md). [chevp/chevp-data](https://github.com/chevp/chevp-data)
is the reference data repo using this tool.

## Install

Requires Node.js 20+. Works the same on macOS, Linux, and Windows.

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

Run `cda` from the root of any directory containing `data/models/` and
`data/apps/`. It writes outputs into `data/generated/` of that directory.

```sh
cda help                                    # full command list
cda build                                   # YAML  -> data/generated/registry.sqlite
cda list models                             # tabular overview
cda show model User                         # fields + relationships
cda show model User@1                       # pin to a version
cda export xml                              # -> data/generated/registry.xml
cda export xml --out path/to/registry.xml   # custom output path
cda backup                                  # snapshot into backups/
cda reset                                   # wipe data/generated/registry.sqlite
cda generate types                          # per-app TS types (stub today)
cda validate                                # YAML against the spec (stub today)
```

`cda` operates on **current working directory**, like git. The migrations and
schema live with the tool; data repos contain only YAML.

## What this is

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
│   ├── loader/            # YAML -> registry rows
│   └── exporter/          # registry rows -> XML
├── migrations/            # registry schema (applied on `cda build`)
├── docs/
│   ├── architecture.md
│   ├── model-spec.md      # the YAML contract
│   ├── setup.md
│   └── sync-strategy.md
└── tests/
```

The CLI follows the same dispatcher pattern as
[chevp/chi](https://github.com/chevp/chi): hand-rolled argv routing, one file
per subcommand, zero dependency on commander or yargs.

## Why a separate tool?

Many projects need the same shape of data-model management (YAML source →
registry → per-app artifacts). Keeping the tool in a dedicated repo means:

- one code path to maintain, no per-data-repo Node toolchain
- data repos stay small and dependency-free
- the tool versions independently of any one data repo

## License

MIT — see [LICENSE](LICENSE).
