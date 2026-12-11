import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://servosdoespiritosanto.com",
  output: "static",
  outDir: process.env.ASTRO_OUT_DIR || "./dist",

  build: {
    format: "file",
    inlineStylesheets: "auto",
  },
});
