import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";

const cmsDir = process.cwd();
const repoRoot = path.resolve(cmsDir, "..");
const localNext = path.join(cmsDir, "node_modules/next/dist/bin/next");
const rootNext = path.join(repoRoot, "node_modules/next/dist/bin/next");
const nextBin = fs.existsSync(localNext) ? localNext : rootNext;

const port = process.env.E2E_PORT || "3100";
const buildIdPath = path.join(cmsDir, ".next/BUILD_ID");

if (!fs.existsSync(buildIdPath)) {
  const buildChild = spawn(process.execPath, [nextBin, "build"], {
    cwd: cmsDir,
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "production" },
  });
  const [buildCode] = await once(buildChild, "exit");
  if (buildCode !== 0) {
    process.exit(typeof buildCode === "number" ? buildCode : 1);
  }
}

const server = spawn(
  process.execPath,
  [nextBin, "start", "-H", "127.0.0.1", "-p", port],
  {
    cwd: cmsDir,
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: port,
      NODE_ENV: "production",
    },
  },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.kill();
    process.exit();
  });
}

server.on("exit", (code) => {
  process.exit(code ?? 1);
});
