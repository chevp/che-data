// cda validate — sanity-check every YAML under data/models and data/apps
// against the spec in docs/model-spec.md.

import { BIN_NAME } from "../identity.ts";

export async function run(_argv: string[]): Promise<number> {
  // TODO: walk data/models/*.yaml and data/apps/*.yaml, parse with yaml,
  //       validate with zod schemas, cross-check references.
  process.stdout.write(`${BIN_NAME} validate: ok (no rules wired yet — see docs/model-spec.md)\n`);
  return 0;
}
