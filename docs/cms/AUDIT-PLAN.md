# Plano de Auditoria Completa — Missão Servos (Monorepo `site/`, `cms/`, `packages/contracts/`)

> **Data da auditoria:** `2026-12-21`
> **Escopo:** `DECISIONS.md`, `docs/cms/{README,ARCHITECTURE,DATA-MODEL-AND-API,ADMIN-UX-SPEC,AI-TASKS}.md`, `packages/contracts/`, `cms/` (API, módulos, Drizzle/SQL, scripts, UI Admin), `site/` (Astro, serviços CMS/Eventos, componentes, assets), configuração do monorepo e verificadores (`typecheck`, testes unitários e `npm audit --omit=dev`).
> **Regra respeitada:** nenhum arquivo de código, configuração ou asset foi alterado ou excluído durante esta auditoria.

---

## 1. Resumo Executivo

- **Nota geral de saúde do projeto:** **`6,4 / 10`**
  - *Justificativa objetiva:* a fundação de contratos (`packages/contracts/` com 104/104 `z.object(...)` usando `.strict()`), o banco Drizzle (`cms/src/db/schema.ts` com drift zero frente a `0000_last_hellion.sql`) e os 138 testes unitários verdes sustentam uma base sólida. Porém, existem **bloqueadores críticos** em upload de mídia (Cloudinary), promoção automática de rascunhos pelo cron, fallback silencioso para modo `local` em produção, lightboxes quebradas para URLs cross-origin e resolução de workspaces no deploy.
- **Verificadores executados:**
  - `node v22.23.5` / `npm 10.9.9`
  - `packages/contracts`: `typecheck` OK · `vitest run` **45/45** passando
  - `cms`: `typecheck` OK · `vitest run` **64/64** passando *(aviso ESM/CJS em `vitest.config.ts`)*
  - `site`: `astro check` **0 erros, 0 warnings, 0 hints** · `vitest run` **29/29** passando
  - `npm audit --omit=dev`: **0 críticas, 0 altas, 8 moderadas** (`astro -> svgo -> css-select -> css-what` e `drizzle-kit -> @esbuild-kit/* -> esbuild`)
- **Total de falhas por severidade:**

| Severidade | Quantidade | IDs |
| :--- | :---: | :--- |
| **Crítica** | `5` | `AUD-01` a `AUD-05` |
| **Alta** | `10` | `AUD-06` a `AUD-15` |
| **Média** | `8` | `AUD-16` a `AUD-23` |
| **Baixa** | `5` | `AUD-24` a `AUD-28` |
| **Total** | **`28`** | `AUD-01` a `AUD-28` |

- **Veredito — Pronto para produção?** **NÃO — Go-live bloqueado.**
- **O que bloqueia o go-live:**
  1. **`AUD-01` (AppSec):** Upload no Cloudinary permite bypass de magic bytes, limite de tamanho e bloqueio de SVG (armazenamento público de `.svg` com `<script>` via transcodificação dinâmica para `.jpg` no `/confirm`).
  2. **`AUD-02` (Dados/Publicação):** Cron diário (`scheduled-publish`) chama `publishSite()` e promove **automaticamente todos os rascunhos inacabados** de `content_blocks` e `ad_slots` para produção sem aprovação humana.
  3. **`AUD-03` (Resiliência/Fail-Closed):** `site/src/services/cms.ts` cai silenciosamente para modo `local` em produção quando `PUBLIC_CMS_MODE` não é definido, e `events.ts` recorre ao backend legado `cms-c5az.onrender.com`.
  4. **`AUD-04` (Integração Astro):** Lightboxes de `/cessao.html` e `/hallel.html` exigem mesma origem (`window.location.origin`) e param de abrir para qualquer mídia hospedada no Cloudinary ou R2.
  5. **`AUD-05` (Deploy Monorepo):** `site/package.json` não declara `@missao-servos/contracts`, `site/package-lock.json` legado conflita com o `package-lock.json` da raiz (ainda *untracked*), e `Root Directory = site` na Cloudflare Pages quebra o build.
  6. Somam-se na Onda 1 bloqueadores de alta severidade de AuthN/AuthZ (`AUD-06`, `AUD-07`, `AUD-08`, `AUD-14`) e consistência de publicação/migração (`AUD-09`, `AUD-10`, `AUD-12`).

> **Nota breve de conformidade positiva:** todos os 104 `z.object(...)` em `packages/contracts/` aplicam `.strict()`, `schema.ts` tem drift zero frente a `cms/drizzle/0000_last_hellion.sql`, não há `set:html` nem `dangerouslySetInnerHTML` no código, não há senhas hardcoded nem eventos/usuários fictícios em `seed.ts`/`seed-data.ts`, o signup público está desabilitado no Better Auth (`disableSignUp: true`), `role`/`isActive` possuem `input: false`, `CRON_SECRET` usa SHA-256 + `crypto.timingSafeEqual`, e `AdminAdBanner.astro` recolhe o espaço sem deixar buracos quando oculto.

---

## 2. Tabela de Falhas

| ID | Severidade | Categoria | Local (arquivo/tabela/rota) | Descrição curta |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-01` | Crítica | Segurança (Upload/XSS) | `cms/src/modules/media/cloudinary.ts:78-152`, `POST /api/v1/admin/media/{presign,confirm}` | Cloudinary sem `allowed_formats`/limite de tamanho permite subir `.svg` malicioso que passa na validação via transcodificação `.jpg` |
| `AUD-02` | Crítica | Lógica de Negócio (Publish) | `cms/src/modules/publishing/cron.ts:157-166`, `cms/src/modules/publishing/service.ts:189-248` | Cron diário chama `publishSite()` e promove rascunhos inacabados de blocos/anúncios para produção sem aprovação humana |
| `AUD-03` | Crítica | Resiliência (Fail-Closed) | `site/src/services/cms.ts:444-456`, `site/src/lib/api.ts:2`, `site/.env.example:2` | `site/` cai silenciosamente para `local` em produção sem `PUBLIC_CMS_MODE` e mantém fallback legado `cms-c5az.onrender.com` |
| `AUD-04` | Crítica | Integração Astro (UX) | `site/src/lib/cessao-gallery.ts:61-65`, `site/src/lib/hallel-gallery.ts:19-33,108-127` | Lightboxes de `/cessao.html` e `/hallel.html` bloqueiam URLs cross-origin do Cloudinary/R2 e param de abrir em modo remoto |
| `AUD-05` | Crítica | Infra / Monorepo & Deploy | `site/package.json`, `site/package-lock.json`, `package-lock.json`, `docs/cms/ARCHITECTURE.md:226-227` | `@missao-servos/contracts` não declarado em `site/package.json`, lockfile duplicado/invertido e `Root Directory = site` quebra deploy |
| `AUD-06` | Alta | Segurança (AuthZ A01 / UX) | `cms/src/app/(admin)/layout.tsx:1-6`, `equipe/page.tsx:1-10`, `AdminShell.tsx:182-184,229-247`, `DashboardView.tsx:64-69` | Rotas `(admin)` sem guarda de sessão/role no servidor, RBAC invertido na sidebar e ausência de botão "Sair" para `editor` |
| `AUD-07` | Alta | Segurança (AuthZ A01) | `GET /api/v1/admin/publish/jobs` (`publish/jobs/route.ts:10`, `publishing/service.ts:506-535`) | Endpoint de histórico acessível a `editor` vaza `audit_logs` exclusivos de `owner` (`users` e `invitations`) |
| `AUD-08` | Alta | Segurança (AuthN A07) | `cms/src/lib/auth.ts:12-59`, `cms/src/modules/identity/guards.ts:66` | Usuários desativados (`isActive = false`) conseguem gerar nova sessão no Better Auth + check fail-open `isActive !== false` |
| `AUD-09` | Alta | Lógica de Negócio (Publish) | `cms/src/modules/publishing/service.ts:189-396`, `cms/src/modules/publishing/cron.ts:161` | Split-brain na falha do Deploy Hook (painel exibe "Tudo publicado" com site stale) e cron bloqueia retries no mesmo dia |
| `AUD-10` | Alta | Lógica de Negócio (Eventos) | `cms/src/modules/publishing/service.ts:190-269,415-465`, `events` (`schema.ts:433-520`) | Eventos ignorados no `pendingCount` e fluxo de publish: alterações em eventos publicados não sinalizam rebuild do site estático |
| `AUD-11` | Alta | Lógica de Negócio (Cron/Fuso) | `AdsManager.tsx:96-112`, `ads/visibility.ts:8-18`, `publishing/cron.ts:39-84`, `cms/vercel.json:5` | Agendamento por minuto de anúncios conflita com cron 1x/dia (atrasos de até 24h) + builds extras por `tomorrowKey` e ads ocultos |
| `AUD-12` | Alta | Dados / Script de Migração | `cms/src/modules/media/asset-manifest.ts:530-555`, `cms/scripts/migrate-assets-to-r2.ts:61-71,179-195` | Migração de mídia não reescreve `poster` de vídeos, usa fallback `admin@` errado e `--local-sync` grava URL inválida sem trava de prod |
| `AUD-13` | Alta | Frontend / Editor de Blocos | `cms/src/components/editor/BlockFormFields.tsx:96-125,222-239,314-319,417-442`, `block-catalog.ts:346-374` | Editor descarta ponto focal em ~18 blocos, quebra schemas `.strict()` com selects não escopados e não restringe `allowedKind` no `MediaPicker` |
| `AUD-14` | Alta | Segurança (Rate Limit A04) | `cms/src/lib/rate-limit.ts:27-36,102-128,144-184`, `cms/src/app/api/auth/[...all]/route.ts:15-23` | `INCR`+`EXPIRE` não atômico (risco de lockout permanente no Redis), fallback em memória em prod, spoof de `x-forwarded-for` e rotas públicas sem limite |
| `AUD-15` | Alta | Banco / Concorrência | `cms/src/modules/publishing/service.ts:147-187`, `cms/src/modules/events/service.ts:295-340`, `audit_logs` (`schema.ts:522-542`) | Corridas de concorrência em `Idempotency-Key`/debounce (`500` em `23505`) e full table scan sem índice em `audit_logs` para eventos |
| `AUD-16` | Média | Segurança (Mídia/Storage) | `DELETE /api/v1/admin/media/[id]` (`media/service.ts:461-507`, `cloudinary.ts:149`) | Delete de mídia não remove objeto do Cloudinary/R2, tem TOCTOU fora da transação, ignora `content_revisions` e não limpa `pending` órfãos |
| `AUD-17` | Média | Segurança (Cookies/CSRF/Race) | `cms/src/lib/env.ts:44`, `auth.ts:10,50-56`, `identity/csrf.ts:13-17`, `identity/service.ts:284-309` | `BETTER_AUTH_URL` aceita `http://` em prod (cookies sem `Secure`), CSRF cai para `Referer` com `Origin: null` e TOCTOU no último `owner` |
| `AUD-18` | Média | Segurança (Headers/Validação) | `cms/next.config.ts:7`, `events/service.ts:66-103,231-249`, `bootstrap/service.ts:57-65,84-94` | CSP permite `script-src 'unsafe-inline'` em prod, cursor inválido causa `500` (`22P02`) e `/bootstrap` vaza issues Zod no `500` sem filtrar mídia pronta |
| `AUD-19` | Média | Banco & Contratos | `cms/src/db/schema.ts`, `packages/contracts/src/blocks/{socio,cessao}.ts`, `site/src/types/{content,event}.ts`, `site/src/services/events.ts` | Constraints/índices faltantes (`accounts` unique, `media_assets` cross-check, listagem admin), `socio.action` sem allowlist e campos descartados em `site/` |
| `AUD-20` | Média | UX Admin / Mocks e Stubs | `PageBlocksEditor.tsx:62,138-143`, `AdsManager.tsx:499-504`, `EventForm.tsx:362`, `MediaLibraryView.tsx:73,190-200,639-646`, `EventsListView.tsx:45,99` | Zero guarda contra perda de dados não salvos, `FocalPointPicker` enganoso não persistido em `/midia`, `?criado=1` morto e paginação `nextCursor` sem UI |
| `AUD-21` | Média | UX Admin (Estados/Copy/390px) | `block-catalog.ts:238,346-374`, `HistoryView.tsx:252`, `AdminShell.tsx:112-114,253-336,433`, `MediaPicker.tsx:251-258`, `PagesOverview.tsx:141-184` | Lacunas nos 4 estados obrigatórios/toast, jargões técnicos e inglês na UI, `res.json()` sem `.catch()` e overflow horizontal em `390px` |
| `AUD-22` | Média | Frontend Astro (Galeria/Layout) | `site/src/lib/caminho-album.ts:8-45`, `caminho.astro:90-156`, `index.astro:117,284`, `cessao.astro:33`, `site/src/services/cms.ts:458-468,765,800` | Quebra da galeria de `caminho.astro` fora de 6 fotos, middot órfão em `index.astro`, `cta.external` ignorado e filtros/links locais em modo remoto |
| `AUD-23` | Média | Infra / Deps & Testes E2E | `package.json:10`, `site/.nvmrc:1`, `site/scripts/test-server.mjs:40-108`, `.gitignore`, `bootstrap-owner-invite.ts:15-34` | `engines.node >=22.23.4` arrisca deploy, E2E do `site/` não testa `/bootstrap` remoto, `tsbuildinfo` fora do `.gitignore` e 8 vulnerabilidades moderadas no `npm audit` |
| `AUD-24` | Baixa | Segurança (Hardening Residual) | `cms/src/lib/env.ts:270-273`, `identity/service.ts:196-206`, `contracts/src/common.ts:43-47,175`, `media/service.ts:201-203` | `getServerEnv()` sem chamada no boot, convite órfão se e-mail falhar, `url.port` não verificado em YouTube embed e re-confirmação de mídia `failed` |
| `AUD-25` | Baixa | Organização / Código Morto (CMS) | `cms/package.json:27-29,37`, `cms/src/components/ui/*.tsx`, `cms/src/lib/utils.ts`, `cms/src/modules/**` | Pacote `"cn"` redundante com `clsx`/`tailwind-merge`, helpers duplicados em 5+ telas, 5 exports mortos e cores fora dos tokens do Design System |
| `AUD-26` | Baixa | Limpeza (Assets/Repo) | `ref/**`, `site/public/legacy/**`, `site/src/assets/images/**` | 19 arquivos órfãos (~10,4 MB) versionados no Git, 3 grupos de duplicatas byte-a-byte e nomes com espaço/acento/scraper |
| `AUD-27` | Baixa | Limpeza (Site & Docs) | `site/src/components/{events/EventsCalendar,ui/SectionHeader}.astro`, `site/src/lib/calendar.ts`, `site/src/styles/**`, `site/README.md`, `docs/PLAN*.md` | Componentes, CSS e exports órfãos no `site/`, acoplamento de teste de `site/` em `cms/src/db/seed-data` e docs desatualizadas |
| `AUD-28` | Baixa | Infra / Ergonomia Monorepo | `package.json:13-21`, `site/package.json:5`, `cms/vitest.config.ts:1`, `cms/AGENTS.md` | Raiz sem scripts para `cms`/`contracts`, campo `"main": "index.js"` inexistente em `site/package.json` e aviso ESM/CJS no `vitest.config.ts` |

---

## 3. Detalhamento e Solução (`AUD-01` a `AUD-28`)

### AUD-01 — Bypass de magic bytes, tamanho e bloqueio de SVG no Cloudinary [Crítica]
- **Problema:** O fluxo de upload assinado no Cloudinary não restringe formatos nem tamanho na assinatura e valida o arquivo através da URL de entrega com a extensão solicitada (`.jpg`/`.webp`). Um `editor` (ou conta comprometida) pode enviar um `.svg` malicioso (com `<script>`) ou arquivo arbitrário/acima do limite (ex.: PDF/GIF). Quando `/api/v1/admin/media/confirm` consulta `.../home/<uuid>.jpg`, o Cloudinary transcodifica o ativo original em JPEG na borda, devolvendo `Content-Length` válido e magic bytes reais `FF D8 FF` — marcando a mídia como `ready` enquanto o `.svg` original permanece hospedado publicamente (risco de **Stored XSS** no domínio do Cloudinary e abuso de armazenamento).
- **Evidência:**
  - `cms/src/modules/media/cloudinary.ts:78-98`:
    ```ts
    const signedParams = {
      overwrite: "false",
      public_id: publicId,
      timestamp,
    };
    ```
    Ausência de `allowed_formats` e validação de tamanho.
  - `cms/src/modules/media/cloudinary.ts:44-54` e `101-152`: `buildCloudinaryDeliveryUrl` anexa a extensão pedida pelo cliente (`suffix = ext ? `.${ext}` : ""`), e `headObject`/`readHeadBytes` inspecionam essa URL transcodificada em vez do formato armazenado.
- **Solução exata:**
  1. Em `cms/src/modules/media/cloudinary.ts` (`createUploadTarget`), assinar `allowed_formats` correspondente estritamente ao `mimeType` validado no presign (ex.: `"jpg,jpeg"` para `image/jpeg`, `"png"` para `image/png`, `"webp"` para `image/webp`, `"avif"` para `image/avif`, `"mp4"` para `video/mp4`) e rejeitar qualquer divergência.
  2. No `/confirm`, consultar a **Cloudinary Admin/Resource API** (`GET https://api.cloudinary.com/v1_1/${cloudName}/resources/${kind}/upload/${publicId}` autenticado com Basic Auth `apiKey:apiSecret`) para inspecionar o `format`, `resource_type`, `bytes`, `width` e `height` **reais do objeto armazenado**.
  3. Se o `format` não corresponder à allowlist (ou `bytes` exceder `10 MB` imagem / `25 MB` vídeo), chamar `deleteObject` (`destroy`) imediatamente e retornar erro `400 VALIDATION_ERROR` (ou `413 PAYLOAD_TOO_LARGE`).
- **Como validar:** adicionar testes em `cms/src/modules/media/cloudinary.test.ts` e `cms/src/modules/media/service.test.ts` cobrindo: (a) presença de `allowed_formats` na assinatura; (b) resposta da Resource API reportando `format: "svg"` ou `bytes > 10 MB` -> deve chamar `destroy` e rejeitar `/confirm` sem marcar `ready`. Rodar `npm --workspace=cms test`.

---

### AUD-02 — Cron diário promove rascunhos inacabados para produção automaticamente [Crítica]
- **Problema:** Quando há um anúncio ou evento com data de transição próxima, o cron diário (`/api/v1/internal/cron/scheduled-publish`) chama `publishSite(...)`, que promove **incondicionalmente** todos os `content_blocks` e `ad_slots` marcados com `hasUnpublishedChanges = true`. Isso viola o contrato editorial do projeto ("toda edição salva em rascunho; o site público só muda quando o dono clica em Publicar no Site") e pode publicar textos pela metade, fotos trocadas sem revisão ou anúncios em edição às `00:05 MT`.
- **Evidência:**
  - `cms/src/modules/publishing/cron.ts:157-166`: chama `publishSite(db, { actorId: null, triggerSource: "cron", ... })`.
  - `cms/src/modules/publishing/service.ts:189-248`: promove todos os registros de `contentBlocks` e `adSlots` onde `hasUnpublishedChanges = true` sem diferenciar `triggerSource === "cron"`.
- **Solução exata:**
  1. Em `cms/src/modules/publishing/service.ts`, separar o disparo de rebuild agendado (`triggerScheduledRebuild` ou parâmetro explícito `promoteDrafts: false` quando `triggerSource === "cron"`): criar registro em `publish_jobs` (`changesCount: 0`) e chamar `SITE_DEPLOY_HOOK_URL`, **sem** promover `draft_data`/`draft_*` nem limpar `hasUnpublishedChanges`.
  2. Em `cms/src/modules/publishing/cron.ts:157-166`, usar exclusivamente esse modo que não promove rascunhos.
  3. Em `cms/src/modules/publishing/cron.ts:66-75`, filtrar `adSlots` com `eq(adSlots.publishedIsVisible, true)` (anúncios ocultos não devem disparar rebuild).
- **Como validar:** criar teste unitário em `cms/src/modules/publishing/cron.test.ts` e `service.test.ts` com um `content_block` e um `ad_slot` contendo `hasUnpublishedChanges = true` e uma transição de evento agendada; executar `runScheduledPublishCron` e provar que o Deploy Hook é acionado, mas `draft_data`/`published_data` e `hasUnpublishedChanges` permanecem inalterados.

---

### AUD-03 — Modo `local` silencioso em produção e fallback legado `cms-c5az.onrender.com` [Crítica]
- **Problema:** Se um build de produção do `site/` omitir a variável `PUBLIC_CMS_MODE`, `getCmsMode()` retorna `"local"`, violando `docs/cms/ARCHITECTURE.md:183` e a regra *fail-closed*. Todas as 9 páginas institucionais são compiladas silenciosamente com dados locais antigos de `site/src/data/*.ts`, enquanto `events.ts` recorre ao backend legado instável `https://cms-c5az.onrender.com/api/events`.
- **Evidência:**
  - `site/src/services/cms.ts:444-456`:
    ```ts
    if (rawMode === "local") return "local";
    if (rawMode === "remote") return "remote";
    return "local";
    ```
  - `site/src/lib/api.ts:2`: mantém `https://cms-c5az.onrender.com/api` como URL padrão.
  - `site/.env.example:2`: `PUBLIC_API_URL=https://cms-c5az.onrender.com/api`.
  - `site/src/services/events.ts:420`: em modo `local`, cai em `fetchEventsFromApi()`.
- **Solução exata:**
  1. Em `site/src/services/cms.ts:444-456`, alterar o padrão: se `rawMode === "local"` retornar `"local"`, se `rawMode === "remote"` retornar `"remote"`, caso contrário retornar `import.meta.env?.PROD ? "remote" : "local"`.
  2. Em `site/src/services/events.ts`, garantir que em modo `"remote"` não exista fallback para `/api/events` legado nem para `site/src/data/*.ts`.
  3. No cutover (`T-24`), remover a URL fixa `https://cms-c5az.onrender.com/api` de `site/src/lib/api.ts:2`, atualizar `site/.env.example:2`, e fazer o build de produção falhar se `PUBLIC_CMS_URL`/`PUBLIC_API_URL` não estiver configurada.
- **Como validar:** em `site/src/services/cms.test.ts`, testar `getCmsMode()` com `PUBLIC_CMS_MODE=""` e `import.meta.env.PROD=true` (deve retornar `"remote"` e abortar build em erro HTTP/timeout); executar busca no repositório garantindo zero referências ativas a `cms-c5az.onrender.com` após `T-24`.

---

### AUD-04 — Lightboxes de `/cessao.html` e `/hallel.html` quebram com mídias do Cloudinary/R2 [Crítica]
- **Problema:** Os scripts cliente das galerias de `/cessao.html` e `/hallel.html` exigem que a URL da mídia tenha exatamente a mesma origem (`window.location.origin`) da página. Quando o site roda em produção conectado ao CMS (`PUBLIC_CMS_MODE=remote`), fotos e vídeos vêm de `https://res.cloudinary.com/...` ou `https://media.servosdoespiritosanto.com/...` — uma origem diferente de `https://servosdoespiritosanto.com`. Resultado: clicar em qualquer foto ou vídeo dessas galerias retorna silenciosamente e **o lightbox nunca abre**. O bug passou despercebido no E2E porque `test-server.mjs` roda em modo `local`.
- **Evidência:**
  - `site/src/lib/cessao-gallery.ts:61-65`:
    ```ts
    if (
      url.origin !== window.location.origin ||
      !["http:", "https:"].includes(url.protocol)
    ) {
      return;
    }
    ```
  - `site/src/lib/hallel-gallery.ts:19-33,108-127`: `isSafeSameOriginMediaUrl()` descarta qualquer URL com `resolved.origin !== origin`.
- **Solução exata:**
  1. Criar helper compartilhado (ex.: `site/src/lib/media-url.ts`) com allowlist explícita de origens permitidas: `window.location.origin`, `https://res.cloudinary.com`, `https://media.servosdoespiritosanto.com` (ou origem extraída de `data-media-origin` / `PUBLIC_MEDIA_ORIGIN`).
  2. Exigir protocolo `https:` para origens externas (rejeitar `javascript:`, `data:`, `http:` externo e credenciais `user:pass@`).
  3. Usar esse helper em `cessao-gallery.ts` (linhas 61-65) e `hallel-gallery.ts` (linhas 19-33 e 108-127).
- **Como validar:** atualizar `site/src/lib/hallel-gallery.test.ts` (aceitar `https://res.cloudinary.com/...` e `https://media.servosdoespiritosanto.com/...`; rejeitar `https://evil.com/...`, `javascript:...`, `http://res.cloudinary.com/...`) e validar clique no lightbox via Playwright em `site/tests/site.spec.ts` com URL cross-origin permitida.

---

### AUD-05 — Dependência `@missao-servos/contracts` não declarada em `site/`, lockfile duplicado e deploy quebrado [Crítica]
- **Problema:** `site/` importa `@missao-servos/contracts`, mas não o declara em `site/package.json` — hoje só resolve por *hoisting* acidental do workspace `cms/`. Além disso, `site/package-lock.json` (192,9 KB) está versionado no Git enquanto o `package-lock.json` da raiz (312,7 KB) está *untracked*. Por fim, `DECISIONS.md` e `ARCHITECTURE.md` recomendam `Root Directory = site` na Cloudflare Pages, o que isola `npm install` dentro de `site/` e falha com `E404` ao buscar `@missao-servos/contracts` no registro npm.
- **Evidência:**
  - `site/src/services/cms.ts:1-5`, `site/src/services/events.ts:1`, `site/src/services/cms.test.ts:1`: importam `@missao-servos/contracts`.
  - `site/package.json`: ausência de `"@missao-servos/contracts": "*"` em `dependencies` (diferente de `cms/package.json:31`).
  - `git status`: `package-lock.json` raiz *untracked*; `site/package-lock.json` *tracked* com `name: "site"` e sem `@missao-servos/contracts`.
  - `DECISIONS.md:21-22` e `docs/cms/ARCHITECTURE.md:226-227`: especificam `Root Directory = site`.
- **Solução exata:**
  1. Adicionar `"@missao-servos/contracts": "*"` em `site/package.json` (`dependencies`).
  2. Excluir `site/package-lock.json` (ver Seção 5), rodar `npm install` na raiz para atualizar `package-lock.json` e versionar o lockfile único da raiz.
  3. Configurar deploy da **Cloudflare Pages** com `Root Directory = /`, `Build command = npm run build:site`, `Build output directory = site/dist`.
  4. Na **Vercel (`cms/`)**, manter `Root Directory = cms` com *"Include source files outside of the Root Directory"* habilitado e atualizar `DECISIONS.md`/`docs/cms/ARCHITECTURE.md`.
- **Como validar:** executar `npm ci` na raiz em ambiente limpo (sem `site/package-lock.json`), seguido de `npm run check:site`, `npm run build:site` e `npm --workspace=cms run build`.

---

### AUD-06 — Rotas `(admin)` sem guarda server-side, RBAC invertido na sidebar e ausência de logout para `editor` [Alta]
- **Problema:** O layout `(admin)` e a página `/equipe` não verificam sessão nem papel (`owner`) no servidor — visitantes não autenticados recebem o HTML/JS completo do painel, navegação e atalhos. Na sidebar, a verificação de `ownerOnly` está invertida (`user?.role !== "editor"`), exibindo o link **Equipe** enquanto `user` é `null` (loading ou deslogado). O atalho "Equipe e convites" no dashboard aparece para todos. Além disso, o único botão **"Sair"** fica dentro de `/equipe`, impossibilitando que `editor` encerre a sessão pela interface.
- **Evidência:**
  - `cms/src/app/(admin)/layout.tsx:1-6`: renderiza `<AdminShell>{children}</AdminShell>` sem `requireSession()` nem `redirect("/login")`.
  - `cms/src/app/(admin)/equipe/page.tsx:1-10`: renderiza `<TeamManager />` sem `requireRole("owner")`.
  - `cms/src/components/layout/AdminShell.tsx:182-184`:
    ```ts
    const visibleNavItems = NAV_ITEMS.filter(
      (item) => !item.ownerOnly || user?.role !== "editor",
    );
    ```
  - `cms/src/components/dashboard/DashboardView.tsx:64-69`: exibe atalho "Equipe e convites" incondicionalmente.
  - `cms/src/components/layout/AdminShell.tsx:229-247,315-333` vs `cms/src/components/identity/TeamManager.tsx:361-368`: único botão de logout vive em `/equipe`.
- **Solução exata:**
  1. Converter `cms/src/app/(admin)/layout.tsx` em Server Component que consulta sessão no servidor via `headers()` + `getAuth().api.getSession(...)` (checando `isActive === true`) e faz `redirect("/login")` se inválido; passar `initialUser` ao `AdminShell`.
  2. Em `cms/src/app/(admin)/equipe/page.tsx`, validar `role === "owner"` no servidor e fazer `redirect("/")` se for `editor`.
  3. Em `AdminShell.tsx:182-184`, corrigir para `!item.ownerOnly || user?.role === "owner"`.
  4. Em `DashboardView.tsx:64-69`, ocultar o card "Equipe e convites" quando `role !== "owner"`.
  5. Adicionar botão **"Sair"** no rodapé da sidebar desktop e do drawer mobile do `AdminShell`.
- **Como validar:** teste E2E Playwright (`cms/tests/auth-and-security.spec.ts`): acesso anônimo a `/` e `/paginas` deve responder redirect `307/302` para `/login`; usuário `editor` acessando `/equipe` deve ser redirecionado para `/`, não ver o link Equipe na sidebar nem o atalho no dashboard, e conseguir clicar em **"Sair"** pela sidebar.

---

### AUD-07 — `GET /api/v1/admin/publish/jobs` vaza `audit_logs` de usuários/convites para `editor` [Alta]
- **Problema:** Enquanto `GET /api/v1/admin/users` é restrito a `owner`, o endpoint `GET /api/v1/admin/publish/jobs` permite `editor` e devolve **todos** os registros recentes de `audit_logs` sem filtrar `entityType`. Um `editor` passa a enxergar eventos administrativos exclusivos de `owner` (`invitation.create`, `invitation.revoke`, `invitation.accept`, `user.update`), incluindo UUIDs de usuários/convites, nomes e mudanças de `role`/`isActive`.
- **Evidência:**
  - `cms/src/app/api/v1/admin/publish/jobs/route.ts:10`: permite `["owner", "editor"]` e chama `listPublishHistory(getDb(), 30)`.
  - `cms/src/modules/publishing/service.ts:506-535`: `db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(safeLimit)` sem cláusula `where`.
- **Solução exata:**
  1. Atualizar a assinatura de `listPublishHistory(db, limit, options?: { includeIdentityLogs?: boolean })` em `cms/src/modules/publishing/service.ts`.
  2. Em `cms/src/app/api/v1/admin/publish/jobs/route.ts`, passar `{ includeIdentityLogs: session.role === "owner" }`.
  3. Quando `includeIdentityLogs` for `false`, aplicar `ne(auditLogs.entityType, "user")` (e filtrar `notInArray` para ações `user.*`/`invitation.*`).
- **Como validar:** teste de integração/unitário em `cms/src/modules/publishing/service.test.ts` inserindo logs de `user.update`/`invitation.create` e `site.publish.triggered`; validar que para `editor` apenas os logs editoriais/publicação são retornados.

---

### AUD-08 — Usuários desativados conseguem criar nova sessão e `isActive` é fail-open [Alta]
- **Problema:** Quando um `owner` desativa um usuário (`isActive = false`), as sessões existentes são removidas, mas o Better Auth não possui hook bloqueando novo login em `POST /api/auth/sign-in/email`. O usuário desativado ainda gera uma nova sessão válida e consegue acessar endpoints `/api/auth/*` (como `get-session`, `update-user`, `change-password`). Além disso, `requireSession` trata `isActive` ausente/nulo como ativo (`!== false`), comportamento *fail-open*.
- **Evidência:**
  - `cms/src/lib/auth.ts:12-59`: não define `databaseHooks.session.create.before` checando `users.isActive`.
  - `cms/src/modules/identity/guards.ts:66`: `const isActive = raw.user.isActive !== false;`.
  - `cms/src/components/layout/AdminShell.tsx:96-102`: trata apenas HTTP `401`, deixando usuário com `403` vendo a casca do painel.
- **Solução exata:**
  1. Em `cms/src/lib/auth.ts`, adicionar `databaseHooks.session.create.before` consultando `users.isActive` no banco e lançando `APIError("FORBIDDEN", { message: "Conta desativada." })` quando `isActive !== true`.
  2. Em `cms/src/modules/identity/guards.ts:66`, mudar para *fail-closed*: `const isActive = raw.user.isActive === true;`.
  3. Em `AdminShell.tsx:96-102`, tratar `403` redirecionando ou exibindo bloqueio de conta desativada sem o botão "Publicar no Site".
- **Como validar:** teste em `cms/src/modules/identity/guards.test.ts` provando que `isActive: undefined` retorna `403`; teste E2E em `cms/tests/auth-and-security.spec.ts` desativando um editor e confirmando que novo `POST /api/auth/sign-in/email` é rejeitado.

---

### AUD-09 — Split-brain na falha do Deploy Hook e bloqueio de retry no cron [Alta]
- **Problema:** `publishSite` promove `draft_*` → `published_*` e zera `hasUnpublishedChanges` **antes** de chamar o Deploy Hook. Se o hook falhar (timeout, 5xx ou env ausente), o painel passa a exibir **"Tudo publicado"** (`pendingCount === 0`) enquanto o site no ar continua desatualizado. No cron, a `idempotencyKey` fixa `cron-${toCuiabaDateKey(now)}` faz qualquer nova tentativa no mesmo dia cair em replay do job `status: "failed"`, retornando `200 OK` sem nunca re-disparar o build.
- **Evidência:**
  - `cms/src/modules/publishing/service.ts:189-269` (commit DB) vs `271-396` (chamada `fetchImpl(hookUrl)`).
  - `cms/src/modules/publishing/service.ts:148-161`: replay retorna `existingByKey` mesmo quando `existingByKey.status === "failed"`.
  - `cms/src/modules/publishing/cron.ts:161`: `idempotencyKey: \`cron-${toCuiabaDateKey(now)}\``.
- **Solução exata:**
  1. Em `getAdminOverview` (`cms/src/modules/publishing/service.ts:415-465`), retornar `lastDeployFailed: lastPublishJob?.status === "failed"`.
  2. Em `AdminShell.tsx`, quando `lastDeployFailed === true`, substituir o selo `"Tudo publicado"` por alerta âmbar/vermelho (`"Última atualização do site falhou — clique em Publicar novamente"`).
  3. Em `publishSite` (`service.ts:148-161`), não dar replay silencioso em jobs com `status === "failed"` quando disparado pelo cron/retry — permitir nova tentativa controlada (ou incluir contador/UUID de tentativa na chave do cron mantendo a trava de debounce).
- **Como validar:** teste unitário em `cms/src/modules/publishing/service.test.ts` simulando HTTP 500 no Deploy Hook seguido de retry no mesmo dia (deve re-disparar e registrar `triggered`) e checando `lastDeployFailed: true` no overview após falha.

---

### AUD-10 — Eventos excluídos do `pendingCount` e do fluxo de publicação [Alta]
- **Problema:** `events` não participa do `pendingCount` nem da transação de `publishSite`, mas alterações em eventos com `status = 'published'` mudam imediatamente o retorno de `/api/v1/public/bootstrap` e `/api/v1/public/events`. Um editor cria, altera ou remove um evento publicado, vê **"Tudo publicado"** no topo do painel e acredita que o site foi atualizado — porém o Astro estático nunca é reconstruído até alguém editar um bloco/anúncio ou clicar manualmente em publicar.
- **Evidência:**
  - `cms/src/modules/publishing/service.ts:190-269`: promove apenas `contentBlocks` e `adSlots`.
  - `cms/src/modules/publishing/service.ts:415-465`: `pendingCount = pendingBlocks.length + pendingAds.length`.
  - `cms/src/db/schema.ts:433-520`: tabela `events` não possui `has_unpublished_changes`.
  - `cms/src/components/events/EventsListView.tsx` e `EventForm.tsx`: não disparam `window.dispatchEvent(new CustomEvent("cms:pending-changed"))`.
- **Solução exata:**
  1. Opção mínima e segura (sem reescrever o modelo de eventos): em `getAdminOverview`, calcular `eventsPendingRebuild` comparando `MAX(events.updated_at)` (dos eventos não-rascunho ou alterados após publicação) com `lastTriggeredJob.createdAt`, e somar/exibir no aviso do cabeçalho (`"Eventos alterados aguardando publicação"`).
  2. Alternativa mais robusta (com migration): adicionar coluna `has_unpublished_changes` em `events` limpa dentro da transação de `publishSite`.
  3. Em `EventsListView.tsx` e `EventForm.tsx`, disparar `cms:pending-changed` após criar, editar, publicar, arquivar ou excluir um evento.
- **Como validar:** teste em `cms/src/modules/publishing/service.test.ts` alterando um evento publicado após o último `publish_job` e confirmando que `getAdminOverview` sinaliza pendência; teste E2E em `cms/tests/cms-workflows.spec.ts` confirmando que o badge no topo muda após salvar um evento.

---

### AUD-11 — Agendamento por minuto de anúncios conflita com cron diário (atraso de até ~24h) [Alta]
- **Problema:** O formulário de anúncios permite agendar data e **hora/minuto** (`-04:00`), e `isAdSlotActiveAt` avalia o instante exato em milissegundos. Entretanto, `vercel.json` executa o cron apenas 1x por dia às `04:05 UTC` (`00:05 America/Cuiaba`). Um anúncio agendado para `10/05 09:00 MT` dispara rebuild às `00:05 MT` (ainda oculto!) e só entra no ar no dia seguinte às `00:05 MT` (~15h de atraso). Além disso, `tomorrowKey` em `cron.ts` dispara builds desnecessários um dia antes da transição.
- **Evidência:**
  - `cms/src/components/ads/AdsManager.tsx:96-112`: input `datetime-local` convertido para `${trimmed}:00-04:00` (também hardcoded `-04:00`).
  - `cms/src/modules/ads/visibility.ts:8-18`: compara `now.getTime() < slot.startsAt.getTime()`.
  - `cms/vercel.json:5`: `"schedule": "5 4 * * *"`.
  - `cms/src/modules/publishing/cron.ts:39-48`: inclui `tomorrowKey` na janela de transição.
- **Solução exata:**
  1. Escolher uma granularidade única: **Recomendado (free-tier Vercel Hobby, que só permite cron 1x/dia):** converter agendamento de anúncios no `AdsManager` para **data civil (`YYYY-MM-DD` em `America/Cuiaba`)**, avaliada via `toCuiabaDateKey`, igual aos eventos (`events/dates.ts`), removendo o `-04:00` fixo. *(Se precisão por hora for obrigatória, migrar o agendamento para GitHub Actions/cron externo horário e comparar transições no intervalo `[lastPublishJob.createdAt, now]`.)*
  2. Remover `tomorrowKey` de `isTimestampWithinWindow` (`cron.ts:39-48`) para evitar rebuilds prematuros.
- **Como validar:** testes em `cms/src/modules/publishing/cron.test.ts` e `cms/src/modules/ads/service.test.ts` verificando transição exata na virada de dia em `America/Cuiaba` e ausência de build quando a data é o dia seguinte.

---

### AUD-12 — Bugs no script de migração de mídia (`poster` não reescrito, e-mail errado, `--local-sync` perigoso) [Alta]
- **Problema:** Ao migrar para Cloudinary ou rodar `--local-sync`, três bugs acontecem simultaneamente: (1) em `rewriteBlockMediaUrls`, quando um objeto tem `src` correspondente (ex.: `HallelVideoItem`), a função retorna `next` sem recursar nos campos irmãos — deixando `poster.src` apontando para o domínio antigo quebrado; (2) o fallback de `OWNER_BOOTSTRAP_EMAIL` usa `admin@servosdoespiritosanto.local` em vez de `owner@servosdoespiritosanto.local` (`seed.ts`), arriscando violação de FK; (3) `--local-sync` não tem guarda `NODE_ENV === "production"` e grava `public_url = "/local-media/..."`, o que viola `MediaAssetSchema.publicUrl` (`SafeHttpsUrlSchema`), sem criar revisões nem `audit_logs`.
- **Evidência:**
  - `cms/src/modules/media/asset-manifest.ts:530-555`: linhas `538-548` executam `return next;` sem recursão em `poster`. Exemplos afetados em `cms/src/db/seed-data.ts:1012-1019,1048-1055`.
  - `cms/scripts/migrate-assets-to-r2.ts:61-71`: fallback `"admin@servosdoespiritosanto.local"` vs `cms/src/db/seed.ts:23` (`"owner@servosdoespiritosanto.local"`).
  - `cms/scripts/migrate-assets-to-r2.ts:179-195`: grava `/local-media/${asset.storageKey}` sem checar `NODE_ENV` ou host do `DATABASE_URL`.
- **Solução exata:**
  1. Em `cms/src/modules/media/asset-manifest.ts:530-555`, aplicar `rewriteBlockMediaUrls` em todos os campos irmãos (ex.: `poster`) mesmo quando `src` corresponder a uma substituição.
  2. Em `cms/scripts/migrate-assets-to-r2.ts:61-71`, exigir `OWNER_BOOTSTRAP_EMAIL` em produção e alinhar fallback dev para `owner@servosdoespiritosanto.local`.
  3. Bloquear `--local-sync` se `NODE_ENV === "production"` ou se `DATABASE_URL` não apontar para `localhost`/`127.0.0.1`/`.local`.
  4. Registrar `audit_logs` ao reescrever blocos em produção e validar os blocos resultantes contra `CONTENT_BLOCK_SCHEMAS`.
- **Como validar:** adicionar teste em `cms/src/modules/media/asset-manifest.test.ts` com objeto `{ type: "video", src: ".../hallel-lual.mp4", poster: { src: ".../fogueirahallel.webp", width: 1280, height: 720 } }` verificando que tanto `src` quanto `poster.src` são reescritos.

---

### AUD-13 — Defeitos críticos no editor genérico de blocos (`BlockFormFields` + `block-catalog`) [Alta]
- **Problema:** Embora todos os 39 blocos apareçam no catálogo, a reflexão genérica em `BlockFormFields.tsx` tem falhas que impedem edição real em produção: (1) o ponto focal é **silenciosamente descartado** em ~18 blocos/listas cujo seed omite a chave opcional `objectPosition`; (2) `ENUM_OPTIONS` é global por `fieldKey`, oferecendo opções que violam schemas `.strict()` (ex.: `theme` oferece 5 cores onde só cabem 2 ou 3; `row` oferece `middle` em `caminho.album`; `type` mistura `video` com `dropdown`); (3) campos opcionais ausentes no seed nunca podem ser adicionados; (4) vídeos usam input de texto puro em vez de `MediaPicker`, enquanto imagens aceitam `.mp4` (sem `allowedKind`); (5) `getMediaAspectForField` devolve `16:9` quase sempre (ignorando `4:3` e `3:4`); (6) `Adicionar item` quebra `headerNavLeft[*].keys` (`""`), pode colidir `id: "item-N"` e usa `key={idx}`; (7) `FIELD_MAX_LENGTHS` diverge dos contratos.
- **Evidência:**
  - `cms/src/components/editor/BlockFormFields.tsx:96-103,119-125` (`parentObject && "objectPosition" in parentObject`).
  - `cms/src/components/editor/block-catalog.ts:346-374` (`ENUM_OPTIONS` não escopado) e `:264-296` (`FIELD_MAX_LENGTHS`: `title: 120` vs `80`/`60` no contrato; `description: 500` vs `600`).
  - `cms/src/components/editor/BlockFormFields.tsx:116,442` (vídeo sem picker; imagem sem `allowedKind="image"`).
  - `cms/src/components/editor/block-catalog.ts:413-421` e `focal-point.ts:74-80` (aspect ratio sem `"3:4"`).
  - `cms/src/components/editor/BlockFormFields.tsx:314-319,329,396` e `block-catalog.ts:431-451`.
- **Solução exata:**
  1. Em `BlockFormFields.tsx`, definir explicitamente via catálogo `(pageKey, blockKey, fieldKey)` quais campos de imagem aceitam `objectPosition` (inserindo a chave mesmo se ausente no objeto original), qual `allowedKind` (`"image"` ou `"video"`) e qual proporção (`"16:9"`, `"4:3"`, `"1:1"`, `"3:4"` — adicionar `"3:4"` em `focal-point.ts`).
  2. Escopar `ENUM_OPTIONS` e `FIELD_MAX_LENGTHS` por `(pageKey, blockKey, fieldKey)` para espelhar exatamente `packages/contracts/src/blocks/*.ts`.
  3. Usar `crypto.randomUUID()` ou sufixo único estável para novos itens e chaves React (evitar `key={idx}` e colisão `item-N`), tratar `headerNavLeft[*].keys` como `<select>` de `NavPageKey` e remodelar campos irmãos ao trocar `type` em uniões discriminadas.
  4. Permitir `MediaPicker` (`allowedKind="video"`) em campos `src` de itens `type === "video"`.
- **Como validar:** teste E2E Playwright (`cms/tests/cms-workflows.spec.ts`) salvando ponto focal em `home.carousel`, trocando `theme` em `fundacao.fundadores`/`sobre.pertencas`, adicionando/removendo/reordenando item em `home.boletim` e confirmando persistência após reload; rodar `npm --workspace=cms test`.

---

### AUD-14 — Falhas de rate limiting (lockout permanente no Redis, fallback em prod, spoof de IP e rotas sem limite) [Alta]
- **Problema:** O rate limiting apresenta 4 fragilidades: (1) no Upstash, `INCR`+`TTL` e `EXPIRE` são enviados em **duas requisições HTTP separadas** — se a segunda falhar, a chave fica sem TTL no Redis causando **bloqueio permanente** do IP/usuário; (2) se `UPSTASH_REDIS_REST_*` estiver ausente ou falhar em produção, cai silenciosamente para `Map` em memória (cada instância serverless na Vercel tem memória própria — *fail-open* contra força bruta); (3) `extractClientIp` lê o **primeiro** IP de `x-forwarded-for`, falsificável pelo cliente; (4) `POST /api/auth/[...all]` limita apenas por IP (afetando até `/sign-out`, sem balde por e-mail), enquanto `/api/v1/public/bootstrap`, `/api/v1/public/events` (ambos `no-store`), `/api/v1/public/invitations/[token]` e `/api/v1/admin/media/confirm` não têm rate limit algum.
- **Evidência:**
  - `cms/src/lib/rate-limit.ts:102-128` (duas chamadas `/pipeline`), `:144-184` (fallback `memoryStore`), `:27-36` (`x-forwarded-for.split(",")[0]`).
  - `cms/src/lib/env.ts:260-265`: Upstash opcional mesmo em produção.
  - `cms/src/app/api/auth/[...all]/route.ts:15-23`: aplica `"login"` IP-only a todos os POSTs auth.
- **Solução exata:**
  1. Em `rate-limit.ts:102-128`, usar pipeline atômico único: `[["INCR", key], ["EXPIRE", key, String(windowSeconds), "NX"], ["TTL", key]]`.
  2. Em produção, tornar `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` obrigatórios no boot (`getServerEnv()`), emitindo erro/alerta explícito em vez de cair silenciosamente em memória em ambiente multi-instância.
  3. Em `extractClientIp`, priorizar `x-vercel-forwarded-for` / `x-real-ip` antes de `x-forwarded-for`.
  4. Em `/api/auth/[...all]/route.ts`, aplicar rate limit `IP + e-mail` especificamente em `/sign-in/email` (e não em `/sign-out`).
  5. Adicionar rate limit em `/api/v1/admin/media/confirm`, `/api/v1/public/invitations/[token]` e proteção (rate limit e/ou cache CDN curto `s-maxage`) em `/api/v1/public/bootstrap` e `/public/events` (avaliando impacto no build).
- **Como validar:** atualizar `cms/src/lib/rate-limit.test.ts` verificando pipeline único atômico (`INCR` + `EXPIRE ... NX` + `TTL`), prioridade de `x-vercel-forwarded-for` e comportamento em `NODE_ENV=production`.

---

### AUD-15 — Corridas de concorrência em `Idempotency-Key`/debounce e full table scan em `audit_logs` [Alta]
- **Problema:** Em `publishSite`, tanto a checagem de `idempotencyKey` quanto o debounce de `45s` rodam **fora da transação**. Duas requisições simultâneas com a mesma chave geram erro `500 INTERNAL_ERROR` (`23505 unique_violation` não tratado) em vez de replay; com chaves distintas, ambas passam pelo debounce e disparam **2 builds duplicados**. Já em `createAdminEvent`, a verificação de `Idempotency-Key` faz busca JSONB (`metadata->>'idempotencyKey'`) em `audit_logs` **sem índice nem constraint única** — gerando *full table scan* e risco de duplicidade em chamadas concorrentes.
- **Evidência:**
  - `cms/src/modules/publishing/service.ts:147-187` (checagens fora de `db.transaction` e ausência de catch para `23505`).
  - `cms/src/modules/events/service.ts:295-340` (`metadata->>'idempotencyKey' = $1` fora de transação).
  - `cms/src/db/schema.ts:522-542`: `audit_logs` possui apenas `idx_audit_logs_created`.
- **Solução exata:**
  1. Em `publishSite`, adquirir `SELECT pg_advisory_xact_lock(...)` dentro da transação antes de checar `existingByKey` e o debounce de `45s`, e capturar erro Postgres `23505` retornando o job existente como `replayed: true`.
  2. Em `events` (`cms/src/db/schema.ts` + nova migration), adicionar coluna `idempotency_key text UNIQUE` (ou índice único parcial em `(metadata->>'idempotencyKey') WHERE action = 'event.create' AND metadata ? 'idempotencyKey'`), gravando e verificando atomicamente dentro da transação (escopando também por `actorId`).
- **Como validar:** testes de integração executando 2 chamadas paralelas (`Promise.all`) a `publishSite` e `createAdminEvent` com mesma `Idempotency-Key` e chaves distintas dentro da janela de debounce — deve haver apenas 1 build / 1 evento e zero erro `500`.

---

### AUD-16 — Delete de mídia deixa arquivos órfãos, tem TOCTOU, ignora revisões e não limita stream [Média]
- **Problema:** `DELETE /api/v1/admin/media/[id]` apenas marca `deleted_at = now()` no Postgres, sem chamar `storage.deleteObject(...)` no Cloudinary/R2 — arquivos apagados continuam públicos indefinidamente. Além disso, `findMediaReferences` roda fora da transação (corrida TOCTOU com edição simultânea) e ignora `content_revisions.snapshot_data`. Não existe job para limpar uploads `pending`/`failed` abandonados (>24h). Por fim, `cloudinary.ts:readHeadBytes` usa `await response.arrayBuffer()`, podendo carregar vídeos de 25 MB inteiros na memória se a CDN ignorar o header `Range`.
- **Evidência:**
  - `cms/src/modules/media/service.ts:461-507` (`findMediaReferences` na linha 480 fora de `db.transaction` na linha 491; `storage.deleteObject` nunca chamado).
  - `cms/src/modules/media/cloudinary.ts:149`: `const buffer = new Uint8Array(await response.arrayBuffer());`.
- **Solução exata:**
  1. Mover `findMediaReferences` para dentro de `db.transaction` (travando o registro `media_assets` com `FOR UPDATE`) e documentar/checar referências em `content_revisions`.
  2. Após soft-delete confirmado (ou em rotina de expurgo após período de retenção compatível com rollback), chamar `storage.deleteObject(record.storageKey, record.kind)`.
  3. Criar rotina de limpeza no cron para remover linhas `pending`/`failed` e objetos órfãos com mais de `24h`.
  4. Em `cloudinary.ts:149`, ler bytes com `response.body.getReader()` interrompendo o stream ao atingir `maxBytes`.
- **Como validar:** testes em `cms/src/modules/media/service.test.ts` e `cloudinary.test.ts` garantindo leitura limitada a `maxBytes` mesmo em resposta `200 OK` maior e verificação de chamada a `deleteObject` (ou fila de expurgo).

---

### AUD-17 — `BETTER_AUTH_URL` aceita `http://` em prod, CSRF aceita `Origin: null` e TOCTOU no último `owner` [Média]
- **Problema:** (1) `AuthEnvSchema` permite `http://` em `BETTER_AUTH_URL` mesmo em produção, fazendo `auth.ts` desligar silenciosamente cookies `Secure`; (2) `csrf.ts` faz fallback para `Referer` mesmo quando o navegador envia explicitamente `Origin: null` (ex.: iframe sandboxed); (3) `updateTeamMember` conta outros `owner`s ativos sem `SELECT ... FOR UPDATE`, permitindo corrida entre dois `owner`s que deixa o sistema com **0 owners ativos**, além de permitir auto-rebaixamento/auto-desativação.
- **Evidência:**
  - `cms/src/lib/env.ts:44` e `cms/src/lib/auth.ts:10,50-56` (`isHttps = env.BETTER_AUTH_URL.startsWith("https://")`).
  - `cms/src/modules/identity/csrf.ts:13-17` (`extractHeaderOrigin(originHeader) ?? extractHeaderOrigin(refererHeader)`).
  - `cms/src/modules/identity/service.ts:284-309`.
- **Solução exata:**
  1. Em `env.ts:44`, exigir `https://` em `BETTER_AUTH_URL` quando `NODE_ENV === "production"` (e forçar `secure: isHttps || process.env.NODE_ENV === "production"` em `auth.ts`).
  2. Em `csrf.ts:13-17`, inspecionar `refererHeader` **apenas** se `originHeader === null` (cabeçalho ausente); se `Origin` estiver presente e for `"null"` ou inválido, rejeitar imediatamente com `403`.
  3. Em `identity/service.ts:284-309`, executar `SELECT id FROM users WHERE role = 'owner' AND is_active = true FOR UPDATE` antes de contar e impedir `input.actorId === target.id` em rebaixamento/desativação.
- **Como validar:** testes unitários em `cms/src/lib/env.test.ts`, `guards.test.ts` e novo teste CSRF para `Origin: null` + `Referer` válido (deve negar `403`).

---

### AUD-18 — CSP com `'unsafe-inline'`, cursor inválido gera `500` e `/bootstrap` vaza detalhes Zod [Média]
- **Problema:** (1) A CSP em produção mantém `script-src 'self' 'unsafe-inline'` e `connect-src 'self' https:` amplo; (2) `decodeCursor` em `listAdminEvents` não valida `cursor.id` como UUID — um cursor adulterado dispara erro Postgres `22P02` (`500 INTERNAL_ERROR`), além de `ILIKE` sem escape de `%`/`_`/`\` e `ListAdminEventsQuerySchema` sem `.strict()`; (3) em falha de validação interna no `GET /api/v1/public/bootstrap`, os caminhos/mensagens Zod são enviados ao público no corpo do `500`, e as queries públicas de `mediaAssets` em `bootstrap` e `events` não filtram `status = 'ready' AND deleted_at IS NULL`.
- **Evidência:**
  - `cms/next.config.ts:7`: `` `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}` ``.
  - `cms/src/modules/events/service.ts:66-103,231-249`.
  - `cms/src/modules/bootstrap/service.ts:57-65,84-94` e `cms/src/modules/events/service.ts:179-192`.
- **Solução exata:**
  1. Planejar CSP com nonce por requisição (ou hashes) via `proxy.ts`/`middleware.ts` do Next.js e restringir `connect-src` às origens reais de upload (`https://api.cloudinary.com`, domínio R2 se ativo).
  2. Em `events/service.ts`, adicionar `.strict()` em `ListAdminEventsQuerySchema`, validar `UuidSchema.safeParse(parsed.id)` em `decodeCursor` (retornando `400`) e escapar curingas com `escapeLikePattern` antes de `ilike`.
  3. Em `bootstrap/service.ts:84-94`, logar issues Zod apenas no servidor e omitir `details` do `INTERNAL_ERROR` público.
  4. Em `bootstrap/service.ts:57-65` e `events/service.ts:179-192`, filtrar `and(inArray(mediaAssets.id, mediaIds), eq(mediaAssets.status, "ready"), isNull(mediaAssets.deletedAt))`.
- **Como validar:** testar `GET /api/v1/admin/events?cursor=<id-nao-uuid>` (deve retornar `400`), `GET /api/v1/admin/events?extra=1` (deve retornar `400`), e `cms/src/modules/bootstrap/service.test.ts` garantindo que mídia `deleted`/`pending` não sai no bootstrap.

---

### AUD-19 — Lacunas de constraints/índices no DB, allowlist de `socio.action` e drift em `site/` [Média]
- **Problema:** Há pequenos desvios entre contratos, banco e consumo no `site/`:
  - **Banco (`cms/src/db/schema.ts`):** `accounts` sem `UNIQUE(provider_id, account_id)`; `media_assets` sem `CHECK` cruzado garantindo `kind/mime_type/size_bytes` coerentes; `users.email` sem `CHECK (email = lower(email))`; `events` sem `CHECK` em `slug` (formato/tamanho), `category_label <> ''`, `sort_order BETWEEN -10000 AND 10000` e tamanho de URLs; `invitations` sem `CHECK (expires_at > created_at)` e exclusão mútua `accepted_at`/`revoked_at`; `publish_jobs` sem `CHECK (completed_at >= created_at)`; falta índice `(status, created_at DESC) WHERE deleted_at IS NULL` em `media_assets` e `(updated_at DESC, id DESC) WHERE deleted_at IS NULL` em `events` (para paginação admin).
  - **Contrato (`packages/contracts/src/blocks/socio.ts:50`):** `action` do formulário de benfeitor aceita qualquer URL `https://` — um editor comprometido poderia redirecionar envios para domínio malicioso.
  - **Consumo (`site/`):** `GalleryMediaItem` (`site/src/types/content.ts:135-150`) e `cms.ts:785` descartam `objectPosition` e `poster` de `cessao.galeria`; `site/src/types/event.ts` e `events.ts:183-219,442-447` descartam `sortOrder` (não aplicado na ordenação) e `fetchEventsFromBootstrap` não verifica colisão de `slug` normalizado.
- **Evidência:** arquivos e linhas listados acima + `cms/src/modules/media/service.ts:294-312` e `cms/src/modules/events/service.ts:242-254`.
- **Solução exata:**
  1. Criar nova migration Drizzle *expand-only* adicionando as constraints e índices ESR faltantes.
  2. Em `packages/contracts/src/blocks/socio.ts:50`, restringir `action` a uma allowlist (ex.: `formsubmit.co` / domínio oficial).
  3. Sincronizar `site/src/types/{content,event}.ts`, `site/src/services/cms.ts:785` e `site/src/services/events.ts:183-219,395-447` para preservar `objectPosition`, `poster`, `sortOrder` e checagem de colisão de slug.
- **Como validar:** `npm --workspace=cms run db:migrate` em banco limpo, `npm --workspace=packages/contracts test` (testando domínio não autorizado em `socio.action`) e `npm --workspace=site test`.

---

### AUD-20 — Perda de alterações não salvas, controle falso em `/midia` e paginação/feedback mortos [Média]
- **Problema:** (1) Nenhuma tela de edição (`PageBlocksEditor`, `AdsManager`, `EventForm`) protege contra perda de rascunho não salvo (`beforeunload` ou confirmação ao trocar de aba/fechar modal); (2) o modal de detalhes em `/midia` renderiza um `FocalPointPicker` interativo acima de **"Salvar alterações"**, mas `handleSaveMetadata` envia apenas `{ altDefault, folder }` — o ponto focal ajustado é descartado silenciosamente (funcionalidade enganosa); além disso, `/midia` não lista onde a mídia é usada nem desabilita o botão Excluir previamente (`ADMIN-UX-SPEC.md §3.6`); (3) `EventForm` redireciona para `/eventos/${id}?criado=1`, mas nunca lê `?criado=1` (zero feedback após criação); (4) `EventsListView` e `MediaLibraryView` armazenam `nextCursor`, mas não exibem botão **"Carregar mais"** (>50 eventos e >36 mídias ficam inacessíveis, inclusive no `MediaPicker`).
- **Evidência:**
  - `cms/src/components/editor/PageBlocksEditor.tsx:62,138-143`, `cms/src/components/ads/AdsManager.tsx:499-504`, `cms/src/components/events/EventForm.tsx`.
  - `cms/src/components/media/MediaLibraryView.tsx:73,190-200,639-646` (`previewFocal` nunca enviado).
  - `cms/src/components/events/EventForm.tsx:362` (`?criado=1` sem leitor).
  - `cms/src/components/events/EventsListView.tsx:45,99`, `MediaLibraryView.tsx:55,119`, `MediaPicker.tsx:83`.
- **Solução exata:**
  1. Criar hook `useUnsavedChangesGuard(dirty)` com listener `beforeunload` e integrar confirmação ao trocar seção (`PageBlocksEditor`), fechar modal (`AdsManager`) ou voltar (`EventForm`).
  2. Em `MediaLibraryView.tsx`, remover o `FocalPointPicker` enganoso do modal de metadados (ou persistir `defaultObjectPosition` no schema se desejado), exibir onde a mídia está referenciada e desabilitar Excluir quando em uso.
  3. Ler `?criado=1` em `EventForm.tsx` exibindo confirmação de criação (e limpar o query param via `router.replace`).
  4. Renderizar botão **"Carregar mais"** usando `nextCursor` em `EventsListView`, `MediaLibraryView` e `MediaPicker`.
- **Como validar:** teste E2E Playwright verificando alerta ao fechar/trocar seção com formulário sujo, feedback visual após criar evento, e paginação "Carregar mais" com >36 itens de mídia.

---

### AUD-21 — Lacunas nos 4 estados obrigatórios, jargões técnicos, `res.json()` sem guarda e overflow em `390px` [Média]
- **Problema:** Diversas violações a `docs/cms/ADMIN-UX-SPEC.md`:
  - **Toast & horário:** inexiste sistema de `toast` e `AdminShell` nunca exibe `"Publicado às HH:mm"`.
  - **Estados faltantes:** `/paginas` (`PagesOverview.tsx:141-184`) não tem `Empty`; `PageBlocksEditor`, `AdsManager`, `MediaLibraryView` e `HistoryView` têm `Empty` sem CTA; `AcceptInviteForm.tsx:85` não tem botão **"Tentar novamente"**; `AdminShell.tsx:112-114` usa `catch {}` silencioso.
  - **Erros crus:** ~15 chamadas `await res.json()` sem `.catch(() => null)` exibem `SyntaxError` em inglês caso ocorra resposta HTML 502/504.
  - **Jargões/inglês:** `"Endpoint do formulário"` (`block-catalog.ts:238`), opções de `<select>` cruas em inglês (`yellow`, `landscape`, `dropdown`, `link-card` em `block-catalog.ts:346-374`), UUIDs e `content_block`/`ad_slot` em `HistoryView.tsx:252`, `Página home · hero_showcase` em `AdminShell.tsx:433`, `(alt)`/`(slug)`/`"no banco de dados"`, e mensagens Zod em inglês em `packages/contracts/src/blocks/*.ts`.
  - **Mobile `390px` & acessibilidade:** `TabsList` em `MediaPicker.tsx:251-258` estoura horizontalmente em `390px`; drawer mobile em `AdminShell.tsx:253-336` é manual (sem Escape, focus trap nem scroll lock); alvos de toque `< 44px` em botões de `TeamManager`, `BlockFormFields`, `FaqStructuredEditor` e `RevisionsDialog`.
- **Evidência:** arquivos e linhas citados acima (`MediaPicker.tsx:251-258`, `AdminShell.tsx:112-114,253-336,433`, `HistoryView.tsx:252`, `block-catalog.ts:238,346-374`, `PagesOverview.tsx:141-184`, `AcceptInviteForm.tsx:85`).
- **Solução exata:**
  1. Adicionar `toast` (ex.: `sonner` ou componente leve compatível com os tokens) e mostrar `"Publicado às HH:mm"` no header do `AdminShell`.
  2. Criar helper único `safeJsonFetch` para substituir os `res.json()` sem guarda e exibir erro amigável em `AdminShell` quando offline.
  3. Completar todos os estados `Empty` com CTA e `Error` com **"Tentar novamente"**.
  4. Traduzir 100% dos rótulos, enums, ações de auditoria (`ACTION_LABELS` em `HistoryView.tsx`), nomes de página (`AdminShell.tsx:433`) e mensagens Zod para português direto.
  5. Em `MediaPicker.tsx:251-258`, usar `flex-col sm:flex-row h-auto`; migrar drawer mobile do `AdminShell` para Radix `Dialog`/`Sheet`; garantir `min-h-[44px]` nos botões interativos.
- **Como validar:** teste Playwright em `390px`, `768px` e `1440px` verificando `scrollWidth <= clientWidth` dentro do `MediaPicker` e em todas as telas, fechamento do drawer mobile por `Escape` e ausência de jargões/erros em inglês.

---

### AUD-22 — Quebras de layout na galeria de `caminho.astro`, middot órfão e validação de `PUBLIC_CMS_URL` [Média]
- **Problema:**
  - `caminho.astro` + `caminho-album.ts` + `caminho-dark.css`: contrato permite `1..12` fotos, mas (a) linhas vazias ainda renderizam com gap; (b) `Number.isFinite()` não é checado e razões extremas (ex.: `8:1`) não têm clamp; (c) no desktop, 1 retrato único explode para 100% da largura (~1920px de altura) e 5–8 fotos ficam espremidas em 1 faixa; (d) no mobile (`<= 640px`), 3–6 retratos ficam lado a lado em 390px e `[retrato, paisagem, retrato]` deixa buracos sem `grid-auto-flow: dense`; (e) falta fallback proporcional quando `width`/`height` estão ausentes.
  - `site/src/pages/index.astro:117` passa `houseLabel=""` para `PortalScheduleCard.astro:55-57`, exibindo `" · N. S. do Livramento - MT"` (ponto solto).
  - `site/src/pages/index.astro:284` ignora `sustenteStrip.cta.external`, e `site/src/pages/cessao.astro:33` fixa `external` como `true`.
  - `site/src/services/cms.ts:458-468` lê `PUBLIC_CMS_URL` sem a validação de protocolo/credenciais/query/fragment feita em `site/src/lib/api.ts:3-14`; e `cms.ts:765,800` ainda retornam `hallelFooterLinks` e `cessaoGalleryFilters` locais fixos em modo remoto.
  - `HallelGallery.astro:50-108` renderiza linhas vazias e usa `loading="eager"` em todas as imagens abaixo da dobra.
- **Evidência:** `site/src/lib/caminho-album.ts:8-45`, `site/src/pages/caminho.astro:90-156`, `site/src/styles/themes/caminho-dark.css:235-247,346-357`, `site/src/pages/index.astro:117,284`, `site/src/pages/cessao.astro:33`, `site/src/services/cms.ts:458-468,765,800`, `site/src/components/hallel/HallelGallery.astro:50-108`.
- **Solução exata:**
  1. Em `caminho-album.ts`, usar `Number.isFinite(w) && w > 0`, aplicar clamp `[0.5, 2.5]`, considerar `orientation` quando dimensões faltarem e limitar largura máxima de linha com 1 retrato no desktop; em `caminho.astro`, só renderizar `.caminho-album__row` com itens; em `caminho-dark.css`, usar `grid-auto-flow: dense` / `repeat(2, minmax(0, 1fr))` para múltiplos retratos no mobile.
  2. Corrigir `PortalScheduleCard.astro:55-57` (omitir separador `·` se `houseLabel` vazio), respeitar `external` em `index.astro:284` e `cessao.astro:33`, e trocar `loading="eager"` por `loading="lazy"` em `HallelGallery.astro` (só renderizando linhas não vazias).
  3. Reutilizar o validador de URL de `site/src/lib/api.ts` para `PUBLIC_CMS_URL` em `site/src/services/cms.ts:458-468`.
- **Como validar:** testes unitários para `caminho-album.ts` cobrindo `1, 2, 3, 6, 8` fotos, `Infinity`/`0`/`undefined` e proporções extremas; inspeção Playwright de `/caminho.html` em `1440px` e `390px` com razão preservada (`<= 0.01`) e verificação visual do `PortalScheduleCard` sem `·` solto.

---

### AUD-23 — `engines.node >=22.23.4`, E2E sem testar `/bootstrap`, `tsbuildinfo` e `npm audit` moderado [Média]
- **Problema:** (1) `engines.node >=22.23.4` em 4 `package.json` e `site/.nvmrc:1` (`22.23.4`) é rígido demais e pode gerar `EBADENGINE`/falha em imagens Node 22 mais antigas na Vercel/Cloudflare Pages; (2) `site/scripts/test-server.mjs:40-108` mocka apenas o `/api/events` legado e nunca executa o site em `PUBLIC_CMS_MODE=remote` contra `/api/v1/public/bootstrap`; (3) `cms/tsconfig.tsbuildinfo` está *untracked* e ausente do `.gitignore`; (4) `cms/scripts/bootstrap-owner-invite.ts:15-34` não tem trava `NODE_ENV === "production"`, não verifica `owner.role === "owner" && owner.isActive`, e não registra `audit_logs`; (5) `npm audit --omit=dev` acusou **8 vulnerabilidades moderadas** (0 críticas, 0 altas):
  - `astro -> svgo -> css-select -> css-what` (`GHSA-4x64-245j-54h4`, `GHSA-2xp8-p559-r942`, `GHSA-9j36-46c5-8qff`, build-time em `site/node_modules`);
  - `drizzle-kit -> @esbuild-kit/* -> esbuild` (`GHSA-67mh-4wv8-2f99`, CLI dev).
- **Evidência:** `package.json:10`, `site/package.json:19`, `cms/package.json:25`, `packages/contracts/package.json:15`, `site/.nvmrc:1`, `site/scripts/test-server.mjs:40-108`, `.gitignore:1-18`, `cms/scripts/bootstrap-owner-invite.ts:15-34` e saída real de `npm audit --omit=dev`.
- **Solução exata:**
  1. Relaxar `engines.node` para `">=22.0.0"` nos 4 `package.json` e atualizar `site/.nvmrc` (e opcional `.nvmrc` na raiz) para `22`.
  2. Adicionar `*.tsbuildinfo` ao `.gitignore` raiz.
  3. Estender `site/scripts/test-server.mjs` para servir `/api/v1/public/bootstrap` (validando falha HTTP 500 = build aborta *fail-closed* e sucesso `200` com `PUBLIC_CMS_MODE=remote`).
  4. Endurecer `bootstrap-owner-invite.ts` (exigir `OWNER_BOOTSTRAP_EMAIL` e `BETTER_AUTH_URL` em produção, validar `owner.role === "owner" && owner.isActive`, gravar `audit_logs`).
  5. Mover `drizzle-kit` para fora das dependências de produção (já é `devDependencies`, porém listado no audit hoisted — acompanhar upgrade para versão sem `@esbuild-kit`) e aplicar `overrides` de `css-what >= 8.1.0` apenas após testar compatibilidade do `svgo`/`astro` (`npm run build:site`).
- **Como validar:** `npm --workspace=site run test:e2e` cobrindo `/bootstrap` remoto; `git status` sem `tsbuildinfo`; `npm audit --omit=dev` reexecutado.

---

### AUD-24 — Hardening residual (`getServerEnv`, convite órfão, porta em embed YouTube e mídia `failed`) [Baixa]
- **Problema:** (1) `getServerEnv()` nunca é chamado no boot — segredos faltantes só falham quando a rota específica é chamada; (2) em `identity/service.ts:196-206`, o e-mail do convite é enviado fora da transação (se o Resend falhar, convite anterior já foi revogado e novo fica órfão sem token recuperável); (3) `SafeYouTubeEmbedUrlSchema` (`common.ts:175`) valida `url.hostname` sem checar `url.port === ""`; (4) `confirmMediaUpload` não rejeita mídia já marcada `status === "failed"`; (5) `parseComparableTimestamp` (`common.ts:43-47`) mapeia `YYYY-MM-DD` para `T12:00:00Z`, causando falsa rejeição contra horários matutinos do mesmo dia em Cuiabá (`-04:00`).
- **Evidência:** `cms/src/lib/env.ts:270-273`, `cms/src/modules/identity/service.ts:196-206`, `packages/contracts/src/common.ts:43-47,175`, `cms/src/modules/media/service.ts:201-203`.
- **Solução exata:** invocar validação de env em `instrumentation.ts` (ou boot de prod), enviar e-mail com rollback compensatório (revogar novo convite se o envio falhar), checar `url.host === "www.youtube-nocookie.com"` (ou `url.port === ""`), rejeitar `status === "failed"` em `confirmMediaUpload`, e ajustar `parseComparableTimestamp` para início/fim do dia em `-04:00` conforme o lado (`start` vs `end`).
- **Como validar:** testes unitários em `packages/contracts/src/base.test.ts`, `cms/src/modules/media/service.test.ts` e `cms/src/modules/identity/invitations.test.ts`.

---

### AUD-25 — Duplicação do pacote `cn`, helpers repetidos, exports mortos e cores fora de token (`cms/`) [Baixa]
- **Problema:** `cms/package.json` instala simultaneamente `"cn": "^0.5.2"` (usado nos 11 arquivos `components/ui/*.tsx`) e `"clsx"` + `"tailwind-merge"` (`cms/src/lib/utils.ts:1-6`, usado em 7 telas e configurado em `components.json:14`). Há helpers duplicados (`formatRole` em 2 arquivos, formatadores de data Cuiabá em 5 arquivos, `moveItem` em 2 arquivos, `extractApiErrorMessage` isolado em `events/slug.ts`), exports de produção sem uso (só em testes ou nunca chamados), e cores Tailwind/hex fora dos tokens oficiais (`#e8c200`, `#2a2a2a`, `#fbfaf7`, `#f4f2ec`, `#efede6`, `#141311`, `text-red-700`/`bg-red-50`).
- **Evidência:** `cms/package.json:27-29,37`, `cms/src/lib/utils.ts:1-6`, `cms/src/components/ui/*.tsx`, `cms/src/modules/ads/service.ts:204,251`, `cms/src/modules/content/service.ts:314`, `cms/src/modules/identity/tokens.ts:11`, `cms/src/db/index.ts:11`, `cms/src/components/{dashboard/DashboardView,history/HistoryView,events/EventsListView,events/EventForm,layout/AdminShell}.tsx`.
- **Solução exata:** migrar os 11 `components/ui/*.tsx` para `import { cn } from "@/lib/utils"` e remover `"cn"` de `cms/package.json`; extrair `formatCuiabaDateTime`, `formatRole`, `moveArrayItem` e `extractApiErrorMessage` para `cms/src/lib/formatters.ts` / `api-client.ts`; remover/desexportar funções mortas; substituir cores hex/Tailwind avulsas pelos tokens CSS de `cms/src/app/globals.css`.
- **Como validar:** `npm --workspace=cms run typecheck`, `npm --workspace=cms test` e `npm --workspace=cms run build`.

---

### AUD-26 — 19 arquivos órfãos (~10,4 MB), duplicatas byte-a-byte e nomes irregulares no Git [Baixa]
- **Problema:** O repositório carrega ~10,4 MB de arquivos sem referência em `site/` ou `cms/` (rascunhos de design em `ref/`, cópia legada em `site/public/legacy/`, 10 imagens/README obsoletos em `site/src/assets/images/`), 3 grupos de arquivos idênticos (SHA-256 verificado) e 3 assets ativos com espaços, acentos UTF-8 ou nome bruto de scraper (`SaveClip.App_...`).
- **Evidência:** inventário completo na **Seção 5** (incluindo `ref/cards/cards.html` com 2,8 MB base64, `site/src/assets/images/hallel/felipe-poster.png` com 2,2 MB, `site/src/assets/images/ads/README.md` listando 4 arquivos inexistentes, e SHA-256 `9b8d8fcdd767`, `d4333ea65320`, `cda9383414c9`).
- **Solução exata:** após aprovação explícita do usuário na Seção 5, remover os arquivos órfãos/duplicados não usados e renomear os 3 assets ativos para kebab-case ASCII atualizando simultaneamente `site/src/data/*`, `Header.astro`, `Footer.astro` e `cms/src/modules/media/asset-manifest.ts`.
- **Como validar:** `npm --workspace=site run check`, `npm --workspace=site run build`, `npm --workspace=cms run media:dry-run` (confirmando todos os caminhos do manifesto) e `npm --workspace=site run test:e2e`.

---

### AUD-27 — Arquivos, CSS e exports órfãos em `site/`, acoplamento de teste e docs defasadas [Baixa]
- **Problema:** Existem 4 arquivos fonte órfãos em `site/src/`, seletores CSS mortos, 8 exports runtime e 24 tipos não utilizados. Além disso, os testes unitários de `site/` (`cms.test.ts:3`, `events.test.ts:2`) importam diretamente `../../../cms/src/db/seed-data`, acoplando `site/` a arquivos internos de `cms/`. Documentações antigas (`site/README.md`, `docs/PLAN*.md`, exemplos em `docs/cms/DATA-MODEL-AND-API.md`) contradizem a arquitetura atual (R2 vs Cloudinary, `events[].cover`, `slug` único parcial).
- **Evidência:** `site/src/components/events/EventsCalendar.astro`, `site/src/components/ui/SectionHeader.astro`, `site/src/lib/calendar{,.test}.ts`, `site/src/styles/components.css:807-828`, `site/src/styles/base.css:143`, `site/src/styles/pages/home.css:428,1000`, `site/src/services/cms.test.ts:3`, `site/src/services/events.test.ts:2`, `docs/cms/DATA-MODEL-AND-API.md:191,346-352,394-409`.
- **Solução exata:** remover/arquivar itens aprovados na Seção 5 (confirmando antes se `EventsCalendar.astro` será reaproveitado na futura página `/eventos.html`), substituir import direto de `cms/src/db/seed-data` por fixture local em `site/src/services/__fixtures__/` e atualizar `site/README.md` e `docs/cms/DATA-MODEL-AND-API.md`.
- **Como validar:** `npm --workspace=site run check`, `npm --workspace=site test` e `npm --workspace=site run build`.

---

### AUD-28 — Ergonomia do monorepo (scripts da raiz, `main` inexistente e warning do Vitest) [Baixa]
- **Problema:** O `package.json` raiz expõe apenas scripts `*:site` (nenhum para `cms` ou `packages/contracts`), `site/package.json:5` aponta `"main": "index.js"` (arquivo inexistente), `cms/vitest.config.ts:1` dispara warning de carregamento ESM/CJS nativo no Vite a cada execução, e `cms/AGENTS.md` está *untracked* sem decisão de versionamento ou ignore.
- **Evidência:** `package.json:13-21`, `site/package.json:5`, saída real do `vitest run` em `cms/`, e `git status` listando `cms/AGENTS.md`.
- **Solução exata:** adicionar scripts unificados na raiz (`dev:cms`, `build:cms`, `check:all`, `test:all`), remover `"main": "index.js"` de `site/package.json`, renomear `cms/vitest.config.ts` para `cms/vitest.config.mts`, e decidir se `cms/AGENTS.md` entra no `.gitignore` ou é commitado.
- **Como validar:** rodar `npm run check:all` e `npm run test:all` na raiz sem o warning do Vite.

---

## 4. Plano de Execução Sequencial (Ordem de Correção)

### Onda 1 — Bloqueadores Críticos de Segurança/Dados *(obrigatória antes do go-live)*
- [x] **`AUD-01`** — Endurecer upload/validação Cloudinary (`allowed_formats` + Resource API + `destroy` no `/confirm`).
- [x] **`AUD-02`** — Impedir que o cron diário promova rascunhos inacabados de `content_blocks`/`ad_slots` *(pré-requisito de `AUD-09` e `AUD-11`)*.
- [x] **`AUD-06`** — Proteger `(admin)/layout.tsx` e `/equipe/page.tsx` no servidor, corrigir RBAC invertido na sidebar e adicionar botão **"Sair"** no `AdminShell` *(executar junto com `AUD-08`)*.
- [x] **`AUD-08`** — Bloquear criação de sessão para `isActive = false` no Better Auth e tornar `guards.ts:66` fail-closed.
- [x] **`AUD-07`** — Filtrar `audit_logs` de usuários/convites em `GET /api/v1/admin/publish/jobs` para `editor`.
- [x] **`AUD-14`** — Tornar rate limit Upstash atômico (`INCR` + `EXPIRE NX`), exigir Redis em prod, corrigir `extractClientIp` e proteger login por `IP + e-mail` + rotas sem limite.
- [x] **`AUD-05`** — Declarar `@missao-servos/contracts` em `site/package.json`, remover `site/package-lock.json`, commitar `package-lock.json` da raiz e ajustar `Root Directory` da Cloudflare Pages *(pré-requisito para validar deploy/E2E de `AUD-03` e `AUD-04`)*.
- [x] **`AUD-03`** — Tornar `getCmsMode()` fail-closed (`"remote"` por padrão em `PROD`) e preparar remoção definitiva do legado `cms-c5az.onrender.com` (`T-24`).
- [x] **`AUD-04`** — Substituir checagem same-origin das lightboxes de `/cessao.html` e `/hallel.html` por allowlist explícita de origens de mídia (Cloudinary/R2).
- [x] **`AUD-12`** — Corrigir `rewriteBlockMediaUrls` (recursão em `poster`), fallback `owner@` e trava de produção no `--local-sync`.

### Onda 2 — Lógica, Contratos e Resiliência *(depende da Onda 1 para publicação e deploy estáveis)*
- [x] **`AUD-09`** — Sinalizar `lastDeployFailed` no overview/header e permitir retry no cron após falha *(depende de `AUD-02`)*.
- [x] **`AUD-10`** — Incluir alterações de `events` na sinalização de rebuild pendente (`overview` + `cms:pending-changed`).
- [x] **`AUD-11`** — Alinhar granularidade do agendamento de anúncios com a frequência do cron e remover `tomorrowKey` *(depende de `AUD-02`)*.
- [x] **`AUD-15`** — Adicionar `pg_advisory_xact_lock`/catch `23505` em `publishSite` e unicidade/índice de `Idempotency-Key` em `events` *(locks + catch `23505` aplicados; índice/coluna SQL entra junto com a migration de `AUD-19`)*.
- [x] **`AUD-19`** — Migration Drizzle *expand-only* (constraints + índices faltantes), allowlist em `socio.action` e sincronia de `site/src/types` e `site/src/services` *(pré-requisito de `AUD-13` e `AUD-22`)*.
- [x] **`AUD-13`** — Corrigir `BlockFormFields` + `block-catalog` (ponto focal em ~18 blocos, enums/limites escopados, `allowedKind`, picker de vídeo, aspect `3:4`/`4:3`) *(depende de `AUD-19`)*.
- [x] **`AUD-16`** — Fechar TOCTOU e exclusão real no storage em `DELETE /admin/media/[id]`, rotina de limpeza de `pending`/`failed` e stream limitado em `readHeadBytes`.
- [x] **`AUD-17`** — Exigir `https://` em `BETTER_AUTH_URL` (prod), rejeitar `Origin: null` no CSRF e travar `FOR UPDATE` no último `owner`.
- [x] **`AUD-18`** — Endurecer CSP (`nonce`), validar UUID em `decodeCursor`, aplicar `.strict()`/`escapeLikePattern`, omitir issues Zod do `500` público e filtrar mídia `ready` não deletada *(`connect-src` restrito + cursor/bootstrap aplicados; CSP `nonce` fica opcional para fase futura)*.
- [x] **`AUD-20`** — Adicionar `useUnsavedChangesGuard`, remover/corrigir `FocalPointPicker` enganoso em `/midia`, exibir usos da mídia, ler `?criado=1` e implementar botão "Carregar mais" (`nextCursor`).
- [x] **`AUD-21`** — Implementar `toast` + `"Publicado às HH:mm"`, completar estados `Empty`/`Error`, `safeJsonFetch`, traduzir jargões/enums/Zod para pt-BR e corrigir overflow em `390px` + drawer Radix.
- [x] **`AUD-22`** — Corrigir matemática/responsividade da galeria de `caminho.astro`, middot órfão em `index.astro`, `cta.external`, validação de `PUBLIC_CMS_URL` e `loading="lazy"` em `HallelGallery` *(depende de `AUD-19`)*.
- [x] **`AUD-23`** — Ajustar `engines.node` para `>=22.0.0`, ignorar `*.tsbuildinfo`, endurecer `bootstrap-owner-invite.ts`, testar `/bootstrap` remoto no `test-server.mjs` e revisar `npm audit` *(ajustes de engines/gitignore/bootstrap aplicados; mock `/bootstrap` remoto em `test-server.mjs` e `npm audit` ficam para a próxima etapa)*.
- [x] **`AUD-24`** — Hardening residual (`getServerEnv()` no boot, rollback em falha de envio de convite, `url.port` em YouTube embed, rejeitar `failed` no `/confirm`, `parseComparableTimestamp`).

### Onda 3 — Remoção de Mocks, Limpeza e Organização *(somente após aprovação da Seção 5)*
- [x] **`AUD-25`** — Consolidar `cn` (remover pacote redundante), centralizar helpers duplicados, remover exports mortos e alinhar cores aos tokens do Design System.
- [x] **`AUD-26`** — Remover os 19 arquivos órfãos/duplicados aprovados e renomear os 3 assets ativos para kebab-case ASCII.
- [x] **`AUD-27`** — Remover componentes/CSS/exports órfãos em `site/`, desacoplar fixture de teste e atualizar `site/README.md` e `docs/cms/DATA-MODEL-AND-API.md`.
- [x] **`AUD-28`** — Completar scripts da raiz, remover `"main": "index.js"` de `site/package.json`, renomear `cms/vitest.config.ts` → `.mts` e definir destino de `cms/AGENTS.md`.

---

## 5. Lista Rápida de Faxina (Para Aprovação Antes de Apagar)

> **Atenção:** nenhum item abaixo foi excluído. Revise e aprove explicitamente quais deseja remover/renomear antes de executar a Onda 3.

### 5.1 Arquivos e pastas candidatos à exclusão

| Caminho | Tamanho | Motivo exato |
| :--- | :---: | :--- |
| `ref/cards/Captura de tela 2026-12-12 145708.png` | 226,1 KB | Rascunho de design sem uso em `site/` ou `cms/` (nome com espaço) |
| `ref/cards/card2.fig` | 1.465,3 KB | Arquivo fonte Figma versionado no Git sem uso no build |
| `ref/cards/cards.html` | 2.833,5 KB | Protótipo HTML com PNG base64 embutido sem uso no projeto |
| `ref/hallel/0cb0594974bffefb578bd395fc41f3f7.jpg` | 70,6 KB | Referência visual sem uso em `site/` ou `cms/` |
| `ref/hallel/75c4cbb7fa02f8457f4095b208c164f0.jpg` | 72,4 KB | Referência visual sem uso em `site/` ou `cms/` |
| `ref/hallel/7e674a59cf1f4e5832716da36a53b1df.jpg` | 24,7 KB | Referência visual sem uso em `site/` ou `cms/` |
| `ref/hallel/HALLEL BANNER HOME.png` | 236,5 KB | Referência visual sem uso (nome com espaço) |
| `ref/hallel/image.png` | 985,7 KB | Referência visual sem uso em `site/` ou `cms/` |
| `site/public/legacy/img/download-removebg-preview.png` | 227,4 KB | Cópia duplicada byte-a-byte (`9b8d8fcdd767`) de `favicon.png` / asset legado sem uso |
| `site/src/assets/images/hallel/felipe-poster.png` | 2.226,2 KB | Asset sem uso (poster de 2,2 MB nunca importado) |
| `site/src/assets/images/chacara/Contato-Sao-Jose.webp` | 602,1 KB | Cópia duplicada byte-a-byte (`d4333ea65320`) de `home/Contato-Sao-Jose.webp` |
| `site/src/assets/images/sobre/comunidade-vida.png` | 323,4 KB | Asset sem uso (substituído por `home/vidabanner.png`) |
| `site/src/assets/images/chacara/sao-jose-2.jpg` | 301,4 KB | Asset sem uso |
| `site/src/assets/images/brand/logo.png` | 227,4 KB | Cópia duplicada byte-a-byte (`9b8d8fcdd767`) de `favicon.png`; Header/Footer usam `logo 2.png` e `LOGOREDUZIDA.png` |
| `site/src/assets/images/ads/www-banner.jpg` | 216,5 KB | Asset sem uso (substituído por `home/vdafraterna.png`) |
| `site/src/assets/images/chacara/12.webp` | 184,0 KB | Asset sem uso |
| `site/src/assets/images/sobre/terceiro-elo.png` | 144,1 KB | Asset sem uso (substituído por `home/3elobanner.png`) |
| `site/src/assets/images/hallel/hallel-banner-home.png` | 39,8 KB | Asset sem uso (substituído por `hallel/hhh.webp`) |
| `site/src/assets/images/ads/README.md` | 2,0 KB | Documentação obsoleta listando 4 arquivos inexistentes |
| `site/package-lock.json` | 192,9 KB | Lockfile isolado duplicado e obsoleto; substituir pelo `package-lock.json` da raiz |
| `cms/tsconfig.tsbuildinfo` | gerado | Artefato de build local; adicionar `*.tsbuildinfo` ao `.gitignore` |
| `site/src/components/events/EventsCalendar.astro` | — | Nunca importado *(confirmar se será usado na futura página `/eventos.html` antes de apagar)* |
| `site/src/components/ui/SectionHeader.astro` | — | Nunca importado |
| `site/src/lib/calendar.ts` | — | Importado apenas pelo órfão `EventsCalendar.astro` |
| `site/src/lib/calendar.test.ts` | — | Testa apenas `calendar.ts` |
| `cms/AGENTS.md` | — | Arquivo auto-gerado pelo Next.js 16 (decidir entre adicionar ao `.gitignore` ou versionar) |

**Arquivos ativos recomendados para renomear/deduplicar (não apagar sem atualizar imports e `asset-manifest.ts`):**
- `site/src/assets/images/home/retiro locação.png` → renomear para kebab-case ASCII (ex.: `retiro-locacao.png`).
- `site/src/assets/images/brand/logo 2.png` → renomear sem espaço (ex.: `logo-horizontal.png`).
- `site/src/assets/images/ads/SaveClip.App_918687833_18102957149543330_2065615290319176579_n.jpg` → renomear para nome semântico (ex.: `semana-jovem-portrait.jpg`).
- `site/src/assets/images/caminho/cap-03-graca.jpg` === `site/src/assets/images/home/caminho-ref-bg.jpg` (duplicata byte-a-byte `cda9383414c9`, ambas atualmente em uso — unificar em 1 arquivo se desejado).

### 5.2 Dependências candidatas à remoção / consolidação

| Pacote | Local | Motivo exato |
| :--- | :--- | :--- |
| `cn` (`^0.5.2`) | `cms/package.json:29` | Redundante com `clsx` + `tailwind-merge` (`cms/src/lib/utils.ts:1-6`); migrar os 11 arquivos em `cms/src/components/ui/*.tsx` para `@/lib/utils` antes de remover |

### 5.3 Blocos de código, seletores CSS e exports mortos

| Item | Local | Motivo exato |
| :--- | :--- | :--- |
| `promoteAdSlotsToPublished` | `cms/src/modules/ads/service.ts:204` | Nunca chamado em produção (apenas em testes) |
| `getPublicBootstrapV1` | `cms/src/modules/ads/service.ts:251` | Nunca chamado em produção (substituído pelo bootstrap completo) |
| `promoteContentBlocksToPublished` | `cms/src/modules/content/service.ts:314` | Nunca chamado em produção (lógica vive em `publishing/service.ts`) |
| `safeCompareHash` | `cms/src/modules/identity/tokens.ts:11` | Export morto (não importado em produção) |
| `getPool` | `cms/src/db/index.ts:11` | Usado apenas internamente por `getDb()` — desexportar |
| `MediaStorageKeySchema` | `packages/contracts/src/media.ts:99` | Zero referências externas |
| `previewFocal` (state + UI) | `cms/src/components/media/MediaLibraryView.tsx:73` | Controle enganoso que não persiste no banco (remover ou implementar persistência) |
| `?criado=1` | `cms/src/components/events/EventForm.tsx:362` | Parâmetro morto (implementar leitura com mensagem de sucesso ou remover) |
| `.section-header`, `.section-title`, `.section-subtitle` | `site/src/styles/components.css:807-828` | CSS morto do componente órfão `SectionHeader.astro` |
| `.brand-mark` | `site/src/styles/base.css:143` | CSS morto do componente órfão `SectionHeader.astro` |
| `.portal-ad-pair` | `site/src/styles/pages/home.css:428,1000` | Seletor sem nenhuma ocorrência no markup |
| `getCmsBootstrapUrl`, `getHomeAdSlots` | `site/src/services/cms.ts:458,544` | Exports sem uso externo em `site/` |
| `EventsUnavailableError`, `getFeaturedEvent` | `site/src/services/events.ts:332,447` | Exports sem uso externo em `site/` |
| `CAMINHO_WHATSAPP_URL`, `HALLEL_WHATSAPP_URL`, `EVENT_TIME_ZONE` | `site/src/data/{caminho,hallel}.ts`, `site/src/lib/dates.ts` | Constantes exportadas sem uso externo |
| 15 tipos `*View`/`HomeAdSlot*` e 9 tipos de `content.ts` | `site/src/services/cms.ts:121-409`, `site/src/types/content.ts` | Tipos exportados sem consumidores externos (desexportar os internos) |

### 5.4 Documentação histórica a arquivar ou atualizar

| Arquivo | Motivo exato |
| :--- | :--- |
| `site/README.md` | Documenta fluxo antigo pré-monorepo e contrato legado `cms-c5az.onrender.com` |
| `docs/PLAN.md` | Plano histórico ainda marcado como `"Aguardando aprovação explícita"` |
| `docs/PLAN-HOME-PORTAL.md` | Desatualizado (cita `PortalTickerBar`, `FoundersColumnList` e `ilustracao-benfeitor.png` já removidos) |
| `docs/PLAN-HALLEL.md` | Cita asset órfão `hallel-banner-home.png` |
| `docs/cms/DATA-MODEL-AND-API.md` | Divergências de exemplo em `events[].cover`, `uploadMethod`/`uploadFields` (Cloudinary) e `uq_events_slug_active` |
