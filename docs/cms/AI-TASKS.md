# Backlog de Tasks Executáveis para IA (`docs/cms/AI-TASKS.md`)

Lista sequencial e determinística para agentes de IA (ou desenvolvedores) implementarem a plataforma externa CMS/Admin da Missão Servos ponta a ponta, sem retrabalho nem desvios arquiteturais.

---

## Protocolo Obrigatório de Execução (Leia Antes de Qualquer Task)

1. **Contexto mínimo antes de codar:**
   - Leia [DECISIONS.md](../../DECISIONS.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DATA-MODEL-AND-API.md](./DATA-MODEL-AND-API.md) e [ADMIN-UX-SPEC.md](./ADMIN-UX-SPEC.md).
   - Para qualquer tela do painel admin ou ajuste no site, leia também [docs/design-system/README.md](../design-system/README.md).
2. **Ordem estrita:** execute **1 task por vez**, respeitando a coluna `Depende de`. Comece pelo Tracer Bullet (Ads) antes de multiplicar editores.
3. **Fronteira de segurança:** siga `SECURITY.md` (Zod `.strict()` na borda, zero segredos em Git, zero HTML cru via `set:html`/`dangerouslySetInnerHTML`, AuthN/AuthZ no servidor em todas as rotas `/api/v1/admin/*`, validação magic-bytes no upload).
4. **Escopo cirúrgico:** não altere arquivos fora da lista da task. Não remova o backend legado nem os dados locais `site/src/data/*.ts` antes de **`T-24`**.
5. **Definition of Done (ao concluir cada task):**
   - Rodar `typecheck`, `lint`, testes afetados e `build` do workspace alterado (e Playwright se houver UI).
   - Marcar `[x]` na task abaixo e registrar um resumo curto em `PROJECT-STATE.md` (ou no commit da task).

---

## Fase 0 — Fundação Monorepo & Contratos (`packages/contracts/`)

- [x] **`T-01` — Configurar workspaces na raiz do repositório**
  - **Depende de:** —
  - **Arquivos alvo:** `package.json` (raiz), `packages/contracts/package.json`, `packages/contracts/tsconfig.json`
  - **O que fazer:** configurar workspaces (`site`, `cms`, `packages/contracts`) sem quebrar os scripts atuais de `site/` (`npm run check`, `npm test`, `npm run test:e2e`). Adicionar `.env.example` na raiz/workspaces garantindo `.env*` no `.gitignore`.
  - **Critério de aceite:** `npm --workspace=site run check` e `npm --workspace=site test` continuam passando 100%.

- [ ] **`T-02` — Criar schemas Zod base (mídia, URLs seguras, Ads e Eventos)**
  - **Depende de:** `T-01`
  - **Arquivos alvo:** `packages/contracts/src/{common,media,ads,events}.ts`, `packages/contracts/src/index.ts`
  - **O que fazer:** implementar `SafeHrefSchema` (`https://` ou relativo `/...`, bloqueando `javascript:`/`data:`/`//`), `ObjectPositionSchema`, `MediaAssetSchema`, `AdSlotSchema` (com `isVisible`, `format`, janela), `EventSchema` (compatível com `site/src/types/event.ts`). Todos os objetos com `.strict()`.
  - **Critério de aceite:** zero `any`; build de tipos do pacote passa; rejeita URLs maliciosas e intervalos de data inválidos (`endsAt < startsAt`).

- [ ] **`T-03` — Criar schemas Zod de todos os blocos fixos (9 páginas + global) e `PublicBootstrapSchema`**
  - **Depende de:** `T-02`
  - **Arquivos alvo:** `packages/contracts/src/blocks/{site,home,sobre,fundacao,caminho,hallel,cessao,socio,contato,eventos}.ts`, `packages/contracts/src/bootstrap.ts`, `packages/contracts/src/*.test.ts`
  - **O que fazer:** mapear todos os slots listados em `DATA-MODEL-AND-API.md` §2 com limites de caracteres e **FAQ de `cessao` estruturado (sem HTML bruto)**. Escrever testes unitários validando casos válidos e inválidos (campo extra, string gigante, `javascript:` URL).
  - **Critério de aceite:** testes Vitest do `packages/contracts` 100% verdes.

---

## Fase 1 — Infra, Banco & Autenticação (`cms/`)

- [ ] **`T-04` — Scaffold do app `cms/` (Next.js App Router + Tailwind + shadcn/ui + Tokens)**
  - **Depende de:** `T-01`
  - **Arquivos alvo:** `cms/package.json`, `cms/next.config.ts`, `cms/src/app/globals.css`, `cms/src/lib/env.ts`, `cms/src/lib/api-error.ts`, `cms/src/app/api/v1/health/route.ts`
  - **O que fazer:** criar projeto Next.js TS com tokens do Design System (`#f8f7f3`, `#ffffff`, `#111111`, `#ffd500`, `#8a6500`, `Montserrat`, `5px`), validação fail-fast de env vars com Zod (`env.ts`), envelope único de erro (`api-error.ts`), headers de segurança (`CSP frame-ancestors 'none'`, `nosniff`, `HSTS`, `Referrer-Policy`) e `/api/v1/health`.
  - **Critério de aceite:** `npm --workspace=cms run build` passa; `GET /api/v1/health` retorna `200` com headers de segurança conferidos.

- [ ] **`T-05` — Schema Drizzle + Migrations + Seed inicial a partir de `site/src/data/*.ts`**
  - **Depende de:** `T-03`, `T-04`
  - **Arquivos alvo:** `cms/src/db/{index,schema}.ts`, `cms/drizzle.config.ts`, `cms/drizzle/*.sql`, `cms/src/db/seed.ts`
  - **O que fazer:** implementar todas as tabelas, `CHECK` constraints e índices ESR de `DATA-MODEL-AND-API.md` §1. Criar seed idempotente populando os blocos das 9 páginas + `site`, os 4 `ad_slots` e o usuário `owner` inicial (sem senha hardcoded — via convite ou env de bootstrap).
  - **Critério de aceite:** migration sobe limpa em Postgres local/branch Neon; rodar seed 2x não duplica registros; todos os blocos seedados passam em `PublicBootstrapSchema.parse()`.

- [ ] **`T-06` — Autenticação (Better Auth), RBAC e Convites**
  - **Depende de:** `T-05`
  - **Arquivos alvo:** `cms/src/lib/auth.ts`, `cms/src/modules/identity/**`, `cms/src/app/api/auth/[...all]/route.ts`, `cms/src/app/(auth)/{login,convite/[token]}/page.tsx`, `cms/src/app/equipe/page.tsx`
  - **O que fazer:** configurar Better Auth com signup público **desabilitado**, cookies `HttpOnly; Secure; SameSite=Lax`, helpers `requireSession()` e `requireRole('owner' | 'editor')`, fluxo de convite com token hashed + expiração via Resend (fallback log local apenas em dev sem vazar token em prod).
  - **Critério de aceite:** rotas `/api/v1/admin/*` retornam `401` sem sessão e `403` para `editor` em rotas de `owner`; login/logout/convite testados ponta a ponta.

---

## Fase 2 — Biblioteca de Mídia no Cloudflare R2

- [ ] **`T-07` — Endpoints de Mídia (presign, confirm com magic-bytes, list, update, delete seguro)**
  - **Depende de:** `T-06`
  - **Arquivos alvo:** `cms/src/modules/media/**`, `cms/src/app/api/v1/admin/media/**`, `cms/src/modules/media/*.test.ts`
  - **O que fazer:** integrar `@aws-sdk/client-s3` + presigner para R2; validar limites (`<= 10 MB` imagem, `<= 25 MB` vídeo `.mp4`, rejeitar SVG); no `/confirm`, validar magic bytes reais, ler dimensões (`width`, `height`) e ativar `status='ready'`; no `DELETE`, bloquear com `409 CONFLICT` se referenciado em `ad_slots`, `events` ou `content_blocks`.
  - **Critério de aceite:** testes unitários cobrem spoof de MIME, SVG rejeitado, arquivo acima do limite e exclusão de mídia em uso.

- [ ] **`T-08` — Tela `/midia` e componente reutilizável `MediaPicker` + Ponto Focal**
  - **Depende de:** `T-07`
  - **Arquivos alvo:** `cms/src/app/(admin)/midia/page.tsx`, `cms/src/components/media/{MediaPicker,FocalPointPicker}.tsx`
  - **O que fazer:** implementar upload drag-and-drop com progresso real, filtros por pasta/tipo, edição de `altDefault` e seletor visual de ponto focal gravando `objectPosition` (`"X% Y%"`). Implementar os 4 estados (`Loading`, `Empty`, `Error`, `Success`).
  - **Critério de aceite:** upload, seleção e ajuste de ponto focal validados via Playwright em `1440px` e `390px`.

---

## Fase 3 — Tracer Bullet Vertical (Ads com Visibilidade ON/OFF)

- [ ] **`T-09` — API de Ads + Tela `/anuncios` + Endpoint `/api/v1/public/bootstrap` (v1)**
  - **Depende de:** `T-08`
  - **Arquivos alvo:** `cms/src/modules/ads/**`, `cms/src/app/api/v1/admin/ads/**`, `cms/src/app/api/v1/public/bootstrap/route.ts`, `cms/src/app/(admin)/anuncios/page.tsx`
  - **O que fazer:** CRUD de `ad_slots` com toggle grande **Visível / Oculto**, agendamento opcional (`startsAt`, `endsAt`), troca de arte via `MediaPicker`, gravação em `audit_logs` e endpoint público `/api/v1/public/bootstrap` (inicialmente expondo `ads`).
  - **Critério de aceite:** alterar visibilidade de um anúncio grava rascunho; após promoção, `/api/v1/public/bootstrap` reflete `visible: false`.

- [ ] **`T-10` — Integrar `AdminAdBanner` do `site/` ao bootstrap (Tracer Bullet completo)**
  - **Depende de:** `T-09`
  - **Arquivos alvo:** `site/src/services/cms.ts`, `site/src/components/ui/AdminAdBanner.astro`, `site/src/pages/index.astro`, `site/tests/site.spec.ts`
  - **O que fazer:** criar `site/src/services/cms.ts` (com modo `production` fail-closed e modo `local` para dev); atualizar `AdminAdBanner` para não renderizar quando `visible === false`; testar visualmente a Home com 0, 1 e 4 ads ocultos confirmando ausência de buracos no layout.
  - **Critério de aceite:** teste E2E Playwright prova que ocultar `ad-leaderboard-retiros` e `ad-portrait-semana-jovem` mantém `scrollWidth <= clientWidth` e alinhamento íntegro da coluna lateral.

---

## Fase 4 — Motor de Conteúdo das 9 Páginas + Config Global

- [ ] **`T-11` — API de Blocos Fixos + Histórico e Rollback**
  - **Depende de:** `T-06`, `T-03`
  - **Arquivos alvo:** `cms/src/modules/content/**`, `cms/src/app/api/v1/admin/pages/**`
  - **O que fazer:** endpoints `GET /pages/:pageKey`, `PATCH /pages/:pageKey/blocks/:blockKey` (validado pelo schema exato do bloco), `GET /revisions` e `POST /rollback` (`owner`). Gravar `audit_logs` em toda mutação.
  - **Critério de aceite:** testes de integração provam rejeição de payload fora do schema, gravação de revisão e restauração em rascunho.

- [ ] **`T-12` — Interface do Editor de Páginas (`/paginas` e `/paginas/[pageKey]`)**
  - **Depende de:** `T-08`, `T-11`
  - **Arquivos alvo:** `cms/src/app/(admin)/paginas/page.tsx`, `cms/src/app/(admin)/paginas/[pageKey]/page.tsx`, `cms/src/components/editor/**`
  - **O que fazer:** construir formulários orientados a schema para todos os blocos da tabela em `DATA-MODEL-AND-API.md` §2, com contadores de caracteres, prévia de proporção, `MediaPicker` + ponto focal, adição/remoção/reordenação acessível (botões Subir/Descer) em listas repetíveis e painel de histórico/reverter.
  - **Critério de aceite:** editar 1 bloco de cada tipo (texto simples, imagem+ponto focal, lista repetível, FAQ estruturado) salva sem erros e persiste após reload.

- [ ] **`T-13` — Completar `/api/v1/public/bootstrap` e migrar as páginas Astro para `cms.ts`**
  - **Depende de:** `T-11`, `T-10`
  - **Arquivos alvo:** `cms/src/app/api/v1/public/bootstrap/route.ts`, `site/src/services/cms.ts`, `site/src/pages/{index,sobre,fundacao,caminho,hallel,cessao,socio,contato}.astro`, `site/src/components/layout/{Header,Footer}.astro`
  - **O que fazer:** servir todos os blocos publicados em `/bootstrap`; conectar as páginas Astro mantendo `PUBLIC_CMS_MODE=local` disponível para dev offline. Na galeria quebra-cabeça de `caminho.astro`, calcular `grid-template-columns` dinamicamente usando `width / height` reais de cada imagem do CMS.
  - **Critério de aceite:** `npm --workspace=site run check`, `test` e `test:e2e` passam 100%, com diferença de razão nas fotos da galeria `<= 0.01`.

- [ ] **`T-14` — Remover `answerHtml` bruto do FAQ de `cessao`**
  - **Depende de:** `T-13`
  - **Arquivos alvo:** `site/src/components/sections/FaqAccordion.astro`, `site/src/data/cessao.ts`, `site/src/types/content.ts`
  - **O que fazer:** substituir `set:html` / `answerHtml` por parágrafos e links estruturados seguros (`{ text, href?, external? }`).
  - **Critério de aceite:** `0` usos de `set:html` para conteúdo vindo do CMS; teste E2E do accordion do FAQ continua passando.

---

## Fase 5 — Módulo de Eventos Completo

- [ ] **`T-15` — API CRUD `/admin/events` e `/public/events`**
  - **Depende de:** `T-08`
  - **Arquivos alvo:** `cms/src/modules/events/**`, `cms/src/app/api/v1/admin/events/**`, `cms/src/app/api/v1/public/events/route.ts`
  - **O que fazer:** CRUD completo com paginação, busca, validação de slug único, validação de janelas de data/inscrição, `Idempotency-Key` no `POST`, soft delete e filtro público `display_starts_at` / `display_ends_at` no fuso `America/Cuiaba`.
  - **Critério de aceite:** testes unitários/integração cobrem slug duplicado (`409`), datas invertidas (`400`), expiração de exibição e idempotência.

- [ ] **`T-16` — Telas `/eventos`, `/eventos/novo` e `/eventos/[id]` no painel**
  - **Depende de:** `T-15`
  - **Arquivos alvo:** `cms/src/app/(admin)/eventos/**`, `cms/src/components/events/EventForm.tsx`
  - **O que fazer:** listagem com filtros por status + busca, formulário em 4 blocos objetivos (`Identidade`, `Data e Local`, `Inscrições e Exibição`, `Publicação`), capa `16:9` via `MediaPicker` e estados obrigatórios (`Loading`, `Empty`, `Error`, `Success`).
  - **Critério de aceite:** criar, editar, publicar e arquivar um evento testado via Playwright (desktop + mobile).

- [ ] **`T-17` — Conectar `site/src/services/events.ts` ao novo bootstrap/API**
  - **Depende de:** `T-15`, `T-13`
  - **Arquivos alvo:** `site/src/services/events.ts`, `site/src/pages/eventos.astro`, `site/src/pages/eventos/[slug].astro`, `site/scripts/test-server.mjs`
  - **O que fazer:** ler eventos do bootstrap (ou `/api/v1/public/events`), ler título/subtítulo/estado vazio do bloco `eventos.header`, preservar fail-closed em produção e manter `scripts/test-server.mjs` testando rejeição de HTTP 500 + build válido em `dist-test/`.
  - **Critério de aceite:** `npm --workspace=site run test:e2e` passa 100% (incluindo `/eventos.html`, detalhe do evento e fallback 404 para rascunho).

---

## Fase 6 — Publicação Sob Demanda, Dashboard & Cron

- [ ] **`T-18` — Motor de Publicação (`POST /api/v1/admin/publish`) + Deploy Hook + Debounce**
  - **Depende de:** `T-09`, `T-11`, `T-15`
  - **Arquivos alvo:** `cms/src/modules/publishing/**`, `cms/src/app/api/v1/admin/publish/**`
  - **O que fazer:** transação atômica promovendo `draft_*` → `published_*` em `content_blocks` e `ad_slots`, gerando `content_revisions` + `publish_jobs`, respeitando `Idempotency-Key` e debounce (`30–60s`), disparando `SITE_DEPLOY_HOOK_URL` (server-side only).
  - **Critério de aceite:** clicar 2x rapidamente em publicar não dispara 2 builds duplicados; falha no Deploy Hook grava `status='failed'` e retorna erro acionável.

- [ ] **`T-19` — Dashboard `/`, indicador de pendências e `/historico`**
  - **Depende de:** `T-18`
  - **Arquivos alvo:** `cms/src/app/(admin)/page.tsx`, `cms/src/app/(admin)/historico/page.tsx`, `cms/src/components/layout/AdminShell.tsx`
  - **O que fazer:** exibir status da última publicação, contador real de alterações pendentes, botão global `Publicar no Site` com modal de confirmação e tela `/historico` listando `publish_jobs` e `audit_logs`.
  - **Critério de aceite:** fluxo completo editar → salvar rascunho → ver contador subir → publicar → ver contador zerar validado em Playwright.

- [ ] **`T-20` — Cron diário de agendamentos (`/api/v1/internal/cron/scheduled-publish`)**
  - **Depende de:** `T-18`
  - **Arquivos alvo:** `cms/src/app/api/v1/internal/cron/scheduled-publish/route.ts`, `cms/vercel.json`
  - **O que fazer:** proteger com `Authorization: Bearer ${CRON_SECRET}` (`timingSafeEqual`). Verificar se algum `ad_slot` ou `event` tem transição de janela de visibilidade nas últimas/próximas 24h (`America/Cuiaba`) e só então disparar o Deploy Hook.
  - **Critério de aceite:** requisição sem header ou com segredo inválido retorna `401`; sem transições agendadas não dispara build.

---

## Fase 7 — Hardening, Segurança, Migração de Assets & Go-Live

- [ ] **`T-21` — Rate limiting (Upstash Redis) e revisão de segurança OWASP**
  - **Depende de:** `T-19`, `T-20`
  - **Arquivos alvo:** `cms/src/lib/rate-limit.ts`, `cms/src/app/api/**`
  - **O que fazer:** aplicar limites em login, aceite de convite, presign e publish; rodar `npm audit --omit=dev` nos dois workspaces; auditar `SECURITY.md` §3 (`A01–A10`, CSRF, XSS, headers, logs sem PII/segredos, `frame-ancestors 'none'`).
  - **Critério de aceite:** zero vulnerabilidades `high`/`critical` sem mitigação; checklist de `SECURITY.md` 100% PASS.

- [ ] **`T-22` — Suíte de Testes E2E do Painel + Integração Completa**
  - **Depende de:** `T-21`
  - **Arquivos alvo:** `cms/tests/*.spec.ts`
  - **O que fazer:** cobrir login, bloqueio sem sessão, toggle de anúncio (`isVisible`), edição de bloco + publish, upload simulado e CRUD de eventos em `1440px` e `390px` (`0` erros de console, `scrollWidth <= clientWidth`).
  - **Critério de aceite:** suítes Playwright de `cms/` e `site/` verdes.

- [ ] **`T-23` — Script de migração dos assets atuais de `site/src/assets/images/` e `public/media/videos/` para o R2**
  - **Depende de:** `T-07`, `T-13`
  - **Arquivos alvo:** `cms/scripts/migrate-assets-to-r2.ts`
  - **O que fazer:** enviar imagens e vídeos existentes para o bucket `missao-servos-media`, registrar em `media_assets` com dimensões reais e atualizar referências no seed/banco de produção.
  - **Critério de aceite:** todas as URLs servidas em `media.servosdoespiritosanto.com` retornam `200` com `naturalWidth > 0`.

- [ ] **`T-24` — Go-Live, DNS e desativação do CMS legado (`cms-c5az.onrender.com`)**
  - **Depende de:** `T-22`, `T-23`
  - **Arquivos alvo:** `site/src/lib/api.ts`, `site/.env.example`, `cms/.env.example`, `PROJECT-STATE.md`
  - **O que fazer:** configurar domínios (`admin.*` e `media.*`), Deploy Hook, env vars de produção, revisar cotas free-tier, executar primeiro build completo de produção apontando para o novo `cms/`, remover referências a `cms-c5az.onrender.com` e validar no ar.
  - **Critério de aceite:** site público em produção construído 100% a partir do novo `cms/`, dono logado testando edição + toggle de anúncio + publicação real com sucesso.
