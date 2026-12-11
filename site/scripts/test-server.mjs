// Test-only CMS: never used by npm run build or production configuration.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

const event = {
  id: 1,
  slug: "evento-de-teste",
  name: "Evento de teste",
  status: "published",
  starts_at: "2030-05-12",
  ends_at: "2030-05-13",
  summary: "Evento fictício usado somente nos testes automatizados.",
  description: "Descrição de teste",
  venue_name: "Chácara São José",
  city: "Livramento",
  state: "MT",
  registration_url: "https://example.org/inscricao",
  registration_starts_at: "2020-01-01",
  registration_ends_at: "2040-01-01",
};
let failure = true;
const api = createServer((_req, res) => {
  res.writeHead(failure ? 500 : 200, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify(
      failure
        ? { error: "simulated" }
        : {
            events: [
              event,
              { ...event, id: 2, slug: "rascunho", status: "draft" },
            ],
          },
    ),
  );
});
api.listen(0, "127.0.0.1");
await once(api, "listening");
const env = {
  ...process.env,
  PUBLIC_API_URL: `http://127.0.0.1:${api.address().port}/api`,
  ASTRO_OUT_DIR: "./dist-test",
  ASTRO_TELEMETRY_DISABLED: "1",
};
const runBuild = async () => {
  const child = spawn(
    process.execPath,
    ["node_modules/astro/bin/astro.mjs", "build"],
    { env, stdio: "inherit" },
  );
  const [code] = await once(child, "exit");
  return code;
};

try {
  if ((await runBuild()) === 0)
    throw new Error("Regression: build succeeded with a failed CMS");
  console.log("Verified: production build rejects CMS failure.");
  failure = false;
  if ((await runBuild()) !== 0)
    throw new Error("Build with valid test CMS failed");
} catch (error) {
  api.close();
  throw error;
}
api.close();
const preview = spawn(
  process.execPath,
  [
    "node_modules/astro/bin/astro.mjs",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    "4321",
  ],
  { env, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    preview.kill();
    process.exit();
  });
preview.on("exit", (code) => process.exit(code ?? 1));
