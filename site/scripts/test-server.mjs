// Test-only CMS: never used by npm run build or production configuration.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

const event = {
  id: "30000000-0000-4000-8000-000000000001",
  slug: "evento-de-teste",
  title: "Evento de teste",
  summary: "Evento fictício usado somente nos testes automatizados.",
  cover: "",
  coverObjectPosition: "50% 50%",
  description: "Descrição de teste",
  schedule: "",
  importantInfo: "",
  location: {
    name: "Chácara São José",
    address: "Estrada de Santana",
    city: "Livramento",
    state: "MT",
    maps: "",
  },
  startDate: "2030-05-12",
  endDate: "2030-05-13",
  startsAt: "2030-05-12T12:00:00.000Z",
  endsAt: "2030-05-13T12:00:00.000Z",
  displayStartsAt: "",
  displayEndsAt: "",
  registrationUrl: "https://example.org/inscricao",
  registrationStarts: "2020-01-01",
  registrationEnds: "2040-01-01",
  registrationStartsAt: "2020-01-01T12:00:00.000Z",
  registrationEndsAt: "2040-01-01T12:00:00.000Z",
  status: "published",
  featured: false,
  fixed: false,
  sortOrder: 0,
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
              {
                ...event,
                id: "30000000-0000-4000-8000-000000000005",
                slug: "evento-sem-titulo",
                title: "   ",
                summary: "",
              },
              {
                ...event,
                id: "30000000-0000-4000-8000-000000000003",
                slug: "retiro-em-destaque",
                title: "Retiro em Destaque",
                summary:
                  "Um fim de semana de retiro, oração e fraternidade na Chácara São José.",
                description:
                  "Momentos de pregação, Santa Missa e adoração ao Santíssimo.\nVenha participar com sua família.",
                schedule: "Sexta 19h — Abertura\nSábado 08h — Adoração",
                importantInfo: "Levar Bíblia e garrafa de água.",
                location: {
                  name: "Chácara São José",
                  address: "Estrada de Santana",
                  city: "Livramento",
                  state: "MT",
                  maps: "https://maps.google.com/?q=Chacara+Sao+Jose",
                },
                startDate: "2030-06-20",
                endDate: "2030-06-22",
                startsAt: "2030-06-20T12:00:00.000Z",
                endsAt: "2030-06-22T12:00:00.000Z",
                registrationStarts: "",
                registrationEnds: "",
                registrationStartsAt: "",
                registrationEndsAt: "",
                featured: true,
              },
              {
                ...event,
                id: "30000000-0000-4000-8000-000000000004",
                slug: "encontro-de-oracao",
                title: "Encontro de Oração",
                startDate: "2030-07-10",
                endDate: "2030-07-10",
                startsAt: "2030-07-10T12:00:00.000Z",
                endsAt: "2030-07-10T20:00:00.000Z",
                featured: false,
              },
              {
                ...event,
                id: "30000000-0000-4000-8000-000000000002",
                slug: "rascunho",
                status: "draft",
              },
            ],
          },
    ),
  );
});
api.listen(0, "127.0.0.1");
await once(api, "listening");
const env = {
  ...process.env,
  PUBLIC_CMS_MODE: "local",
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
const port = process.env.PLAYWRIGHT_PORT || "4321";
const preview = spawn(
  process.execPath,
  [
    "node_modules/astro/bin/astro.mjs",
    "preview",
    "--ignore-lock",
    "--host",
    "127.0.0.1",
    "--port",
    port,
  ],
  { env, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    preview.kill();
    process.exit();
  });
preview.on("exit", (code) => process.exit(code ?? 1));
