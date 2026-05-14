import { BIN_NAME } from "./identity.ts";
import * as helpCmd from "./commands/help.ts";
import * as buildCmd from "./commands/build.ts";
import * as exportCmd from "./commands/export.ts";
import * as validateCmd from "./commands/validate.ts";
import * as generateCmd from "./commands/generate.ts";
import * as listCmd from "./commands/list.ts";
import * as showCmd from "./commands/show.ts";
import * as backupCmd from "./commands/backup.ts";
import * as resetCmd from "./commands/reset.ts";
import * as importCmd from "./commands/import.ts";
import * as resolveCmd from "./commands/resolve.ts";
import * as assetsCmd from "./commands/assets.ts";
import * as fetchCmd from "./commands/fetch.ts";

type CommandRunner = (argv: string[]) => Promise<number>;

const COMMANDS: Record<string, CommandRunner> = {
  build:    buildCmd.run,
  export:   exportCmd.run,
  validate: validateCmd.run,
  generate: generateCmd.run,
  list:     listCmd.run,
  show:     showCmd.run,
  backup:   backupCmd.run,
  reset:    resetCmd.run,

  import:   importCmd.run,
  assets:   assetsCmd.run,
  resolve:  resolveCmd.run,
  fetch:    fetchCmd.run,

  help:     helpCmd.run,
  "-h":     helpCmd.run,
  "--help": helpCmd.run,
};

async function main(): Promise<number> {
  const [, , cmd = "help", ...rest] = process.argv;

  const runner = COMMANDS[cmd];
  if (!runner) {
    process.stderr.write(`${BIN_NAME}: unknown command '${cmd}'\n`);
    await helpCmd.run([]);
    return 1;
  }

  try {
    return await runner(rest);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${BIN_NAME} ${cmd}: ${msg}\n`);
    return 1;
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`${BIN_NAME}: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  },
);
