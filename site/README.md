# Site Institucional — Missão Servos do Espírito Santo

Site público estático construído com **Astro** (`output: "static"`), integrado ao monorepo com:

- `site/` — Site público estático (deploy Cloudflare Pages / Vercel com `Root Directory = /`, comando `npm run build:site`, saída `site/dist`).
- `cms/` — Painel administrativo e API REST (Next.js App Router + Neon Postgres + Cloudinary Free).
- `packages/contracts/` — Schemas Zod compartilhados (`@missao-servos/contracts`).

## Comandos

Execute na raiz do monorepo:

```powershell
npm run dev:site       # Desenvolvimento local do site
npm run check:site     # astro check
npm run test:site      # Testes unitários (Vitest)
npm run test:e2e:site  # Testes E2E (Playwright)
npm run build:site     # Build de produção (fail-closed)
```

## Variáveis de ambiente (`site/.env`)

Veja `site/.env.example`:

- `PUBLIC_CMS_URL` — URL pública do painel/API (`https://admin.servosdoespiritosanto.com`).
- `PUBLIC_API_URL` — Opcional: override direto do endpoint REST de eventos.
- `PUBLIC_CMS_MODE` — `remote` (padrão obrigatório em produção) ou `local` (apenas dev/offline).

Em produção, o build aborta se a API do CMS estiver indisponível ou retornar dados inválidos (*fail-closed*), preservando no ar a última versão publicada.
