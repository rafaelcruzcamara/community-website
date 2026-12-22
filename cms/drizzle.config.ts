import { defineConfig } from "drizzle-kit";
import { loadCmsEnvFile } from "./src/lib/load-env";

loadCmsEnvFile();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
