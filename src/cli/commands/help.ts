import { BIN_NAME, BIN_TAG } from "../identity.ts";

function text(): string {
  const n = BIN_NAME;
  return `${n} — CLI for ${BIN_TAG}, an asset-aware content platform.
        Entities & apps in YAML under content/; binaries on disk under assets/;
        SQLite registry is the queryable index that ties everything together.

Usage: ${n} <command> [args]

Content commands:
  build [--with-assets] [--embedded]
                         build the registry from content/entities/ + content/apps/
                         (rewrites data/generated/registry.sqlite). --with-assets
                         also runs an asset import in the same pass.
  list <entities|apps|assets> [--type <type>]
                         tabular listing
  show entity <Name>[@<v>]
                         show an entity with fields + relationships
  show asset  <id>       show an asset's metadata, storage, tags, dependencies

Asset commands:
  import [--embedded]    scan assets/, hash binaries, register them in the
                         registry (creates <file>.asset.yaml sidecars).
                         --embedded stores bytes as BLOB inside the SQLite
                         file (single-file distribution); default is on-disk.
  resolve <asset-id>     print the location an asset resolves to (file path
                         or remote URL). Errors out for embedded assets.
  fetch <asset-id> [--out <path>]
                         read the asset bytes regardless of backend (file,
                         embedded BLOB, remote URL). Writes to stdout by
                         default, or to <path> with --out.
  assets <list|show|resolve> [args]
                         same operations under one umbrella; mirrors the
                         top-level commands for callers that prefer
                         '${BIN_NAME} assets show <id>' over '${BIN_NAME} show asset <id>'.

Export / codegen:
  export <yaml|xml> [--out <path>]
                         export the registry. xml is implemented; yaml is a stub.
  generate <target>      codegen from the registry. Today: types.

Utilities:
  validate               check YAML against the model spec (stub)
  backup                 snapshot data/generated/registry.sqlite into backups/
  reset                  wipe data/generated/registry.sqlite
  help                   show this message

Folder convention (in any data repo cda operates on):
  content/entities/      *.yaml entity definitions (data models)
  content/apps/          *.yaml app registrations
  assets/                binaries: meshes, textures, audio, shaders
  data/generated/        SQLite registry + xml/yaml exports (gitignored)

See https://github.com/chevp/che-data/blob/main/docs/architecture.md
`;
}

export async function run(_argv: string[]): Promise<number> {
  process.stdout.write(text());
  return 0;
}
