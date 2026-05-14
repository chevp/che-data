import { describe, expect, it } from "vitest";
import { getDb, resetDb } from "../src/db/connection.ts";
import { runMigrations } from "../src/db/migrations.ts";
import { listApps, listModels } from "../src/db/queries.ts";

describe("registry", () => {
  it("applies migrations on a fresh database", () => {
    resetDb();
    const db = getDb();
    runMigrations(db);
    expect(listModels(db)).toEqual([]);
    expect(listApps(db)).toEqual([]);
  });
});
