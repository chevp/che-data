import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/models.ts",
  out: "./migrations",
  dialect: "sqlite",
  dbCredentials: {
    url: "data/generated/app.sqlite",
  },
});
