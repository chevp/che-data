// cda export <format> [--out <path>]
//
// format = xml   -> data/generated/registry.xml          (implemented)
// format = yaml  -> rewrites data/models/, data/apps/    (not yet implemented)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { BIN_NAME } from "../identity.ts";
import { getDb } from "../../db/connection.ts";
import { renderRegistryXml } from "../../exporter/xml-exporter.ts";

const DEFAULT_XML_OUT = resolve("data/generated/registry.xml");

export async function run(argv: string[]): Promise<number> {
  const [format, ...rest] = argv;

  if (!format) {
    process.stderr.write(`${BIN_NAME} export: missing format (yaml | xml)\n`);
    return 2;
  }

  const out = parseOutFlag(rest);

  switch (format) {
    case "xml":
      return exportXml(out ?? DEFAULT_XML_OUT);
    case "yaml":
      process.stderr.write(`${BIN_NAME} export yaml: not yet implemented\n`);
      return 1;
    default:
      process.stderr.write(`${BIN_NAME} export: unknown format '${format}' (expected yaml | xml)\n`);
      return 2;
  }
}

function exportXml(outPath: string): number {
  const db = getDb();
  const xml = renderRegistryXml(db);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, xml, "utf8");
  process.stdout.write(`export xml: ${outPath} (${xml.length} bytes)\n`);
  return 0;
}

function parseOutFlag(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out" || argv[i] === "-o") {
      const v = argv[i + 1];
      if (!v) throw new Error("--out requires a path");
      return resolve(v);
    }
  }
  return undefined;
}
