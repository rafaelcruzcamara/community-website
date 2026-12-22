import fs from "node:fs";
import path from "node:path";

let loaded = false;

export function loadCmsEnvFile(): void {
  if (loaded) return;
  loaded = true;

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "cms/.env"),
  ];

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    try {
      if (typeof process.loadEnvFile === "function") {
        process.loadEnvFile(envPath);
        return;
      }
    } catch {
      // Ignora erro caso o arquivo já tenha sido carregado ou tenha sintaxe inválida.
    }
  }
}
