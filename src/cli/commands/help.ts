import { BIN_NAME, BIN_TAG } from "../identity.ts";

function text(): string {
  const n = BIN_NAME;
  return `${n} — CLI for ${BIN_TAG}, a platform for defining and managing data models for apps.

Usage: ${n} <command> [args]

Commands:
  build                  build the registry from data/models/ and data/apps/ YAMLs
                         (rewrites data/generated/registry.sqlite)
  export <format>        export the registry. Formats:
                           yaml  rewrite data/models/*.yaml + data/apps/*.yaml
                           xml   dump everything to data/generated/registry.xml
                         options:
                           --out <path>   override the default output path
  validate               validate every YAML against the model spec
                         (see docs/model-spec.md)
  generate <target>      codegen from the registry. Targets:
                           types         per-app TypeScript types
  list <what>            list registry contents. What:
                           models | apps
  show model <Name>[@<v>]
                         show a model with all its fields and relationships
  backup                 snapshot data/generated/registry.sqlite into backups/
  reset                  wipe data/generated/registry.sqlite
  help                   show this message
`;
}

export async function run(_argv: string[]): Promise<number> {
  process.stdout.write(text());
  return 0;
}
