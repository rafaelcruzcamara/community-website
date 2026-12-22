# Arquitetura e System Design — Plataforma CMS / Admin

Este documento define o **System Design ponta a ponta** do ecossistema **Missão Servos**, integrando a plataforma externa de gestão (`cms/`) ao site público estático (`site/`) com segurança, baixo custo e fidelidade total ao Design System.

---

## 1. Visão Geral Ponta a Ponta

```mermaid
flowchart LR
  Dono["Dono / Editor (Navegador)"] -->|HTTPS + Cookie HttpOnly| CMS["cms/ (Next.js App Router + API)"]
  CMS --> Auth["Better Auth (RBAC: owner | editor)"]
  Auth --> DB["Neon Postgres (Drizzle ORM)"]
  CMS -->|SQL parametrizado| DB
  CMS -->|Rate limit| Redis["Upstash Redis"]
  CMS -->|Convites| Resend["Resend (E-mail)"]
  CMS -->|Presign URL| R2["Cloudflare R2 (media.*)"]
  Dono -->|Upload direto PUT| R2
  CMS -->|Deploy Hook autenticado| CFBuild["Build Astro (site/)"]
  CFBuild -->|"GET /api/v1/public/bootstrap"| CMS
  CFBuild -->|Fail-closed se erro| CDN["Cloudflare Pages CDN"]
  Visitante["Visitante"] -->|HTTPS HTML estático| CDN
  Visitante -->|Fotos e vídeos .mp4| R2
```

### Separação de Responsabilidades
- **`cms/` (Plano de Controle):** único serviço com acesso de escrita ao Postgres, ao R2 e ao Deploy Hook. Expõe UI administrativa protegida e API `/api/v1/*`.
- **`site/` (Plano de Apresentação):** zero credenciais de banco ou storage. Lê exclusivamente `GET /api/v1/public/bootstrap` no momento do build, valida tudo com Zod (`packages/contracts/`) e gera HTML/CSS/JS estático.
- **`packages/contracts/` (Fronteira de Contrato):** define schemas Zod `.strict()`, enums, limites de caracteres e tipos TypeScript importados pelos dois apps.

---

## 2. Fluxo de Edição, Upload e Publicação

```mermaid
sequenceDiagram
  actor D as Dono / Editor
  participant UI as cms/ (Painel)
  participant API as cms/ (Route Handlers)
  participant R2 as Cloudflare R2
  participant DB as Neon Postgres
  participant CF as Build Astro (site/)

  D->>UI: Seleciona foto e ajusta ponto focal
  UI->>API: POST /api/v1/admin/media/presign
  API->>DB: Valida sessão, role e cria intenção pendente
  API-->>UI: { uploadUrl, mediaKey, expiresIn }
  UI->>R2: PUT uploadUrl (arquivo binário direto)
  UI->>API: POST /api/v1/admin/media/confirm
  API->>R2: HEAD + leitura dos primeiros bytes (magic bytes)
  API->>DB: Salva media_assets (width, height, mime, url)
  API-->>UI: MediaAsset pronto para uso

  D->>UI: Edita bloco/ad/evento e clica em Salvar
  UI->>API: PATCH /api/v1/admin/... (Zod .strict())
  API->>DB: Atualiza draft_data + audit_logs
  API-->>UI: 200 OK ("Rascunho salvo")

  D->>UI: Clica em "Publicar no Site"
  UI->>API: POST /api/v1/admin/publish (Idempotency-Key)
  API->>DB: Transação: draft_data -> published_data + content_revisions
  API->>CF: Dispara Deploy Hook (com debounce 30-60s)
  CF->>API: GET /api/v1/public/bootstrap
  API->>DB: Lê apenas registros publicados e ativos
  API-->>CF: JSON completo tipado (schemaVersion)
  alt Bootstrap válido
    CF-->>CF: Build estático -> publica na CDN
  else Erro / Timeout / Schema inválido
    CF-->>CF: Aborta build (versão anterior segue no ar)
  end
```

---

## 3. Modelo Entidade-Relacionamento (Resumo)

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : possui
  USERS ||--o{ INVITATIONS : envia
  USERS ||--o{ AUDIT_LOGS : registra
  USERS ||--o{ CONTENT_REVISIONS : cria
  USERS ||--o{ PUBLISH_JOBS : dispara
  MEDIA_ASSETS ||--o{ AD_SLOTS : ilustra
  MEDIA_ASSETS ||--o{ EVENTS : capa
  CONTENT_BLOCKS ||--o{ CONTENT_REVISIONS : versiona
  PUBLISH_JOBS ||--o{ CONTENT_REVISIONS : agrupa

  USERS {
    uuid id PK
    text email UK
    text name
    text role
    boolean is_active
  }
  SESSIONS {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
  }
  INVITATIONS {
    uuid id PK
    text email
    text role
    text token_hash UK
    timestamptz expires_at
  }
  MEDIA_ASSETS {
    uuid id PK
    text storage_key UK
    text public_url
    text folder
    text kind
    text mime_type
    int width
    int height
    text alt_default
  }
  CONTENT_BLOCKS {
    uuid id PK
    text page_key
    text block_key
    jsonb draft_data
    jsonb published_data
    int schema_version
    boolean has_unpublished_changes
  }
  CONTENT_REVISIONS {
    uuid id PK
    uuid block_id FK
    uuid published_by FK
    uuid publish_job_id FK
    jsonb snapshot_data
  }
  AD_SLOTS {
    text id PK
    text format
    boolean is_visible
    uuid media_id FK
    text alt
    text href
    timestamptz starts_at
    timestamptz ends_at
  }
  EVENTS {
    uuid id PK
    text slug UK
    text title
    text status
    uuid cover_media_id FK
    timestamptz starts_at
    timestamptz ends_at
    boolean is_featured
  }
  PUBLISH_JOBS {
    uuid id PK
    text idempotency_key UK
    text status
    text trigger_source
    uuid triggered_by FK
  }
  AUDIT_LOGS {
    uuid id PK
    uuid actor_id FK
    text action
    text entity_type
    text entity_id
  }
```

> O DDL SQL completo, constraints, índices ESR e payloads JSON estão em [DATA-MODEL-AND-API.md](./DATA-MODEL-AND-API.md).

---

## 4. Camada de Consumo no Site (`site/src/services/cms.ts`)

Hoje os dados das páginas vivem em `site/src/data/*.ts` e apenas eventos consultam `site/src/services/events.ts`. Na migração, centralizaremos o consumo em **`site/src/services/cms.ts`**:

### Modos de Operação
| Modo | Condição | Comportamento |
| :--- | :--- | :--- |
| **`production` (padrão em build)** | `import.meta.env.PROD` e `PUBLIC_CMS_MODE !== "local"` | **1 único `fetch`** em `${API_URL}/v1/public/bootstrap` com timeout `10s`, cache em memória durante o build (`bootstrapPromise`) e validação via `PublicBootstrapSchema.parse()` (`packages/contracts/`). **Fail-closed:** erro HTTP, timeout ou schema inválido aborta o build. |
| **`local` (dev/fallback controlado)** | `PUBLIC_CMS_MODE === "local"` (nunca em prod) | Lê os módulos locais `site/src/data/*.ts` empacotados no formato do contrato `PublicBootstrap`. Permite trabalhar offline em CSS/UI sem depender da internet. |
| **`test` (`scripts/test-server.mjs`)** | `PUBLIC_API_URL` aponta para mock `127.0.0.1` | Continua validando o **build fail-closed** (mock retornando `500` deve abortar o build) e depois gera `dist-test/` com payload válido determinístico para os testes Playwright. |

### Adaptações Necessárias em `site/` (Mínimas)
1. **`ManagedImage.astro`:** já aceita `{ src: string; width?: number; height?: number }` além de `ImageMetadata`. Passar a receber `media.url`, `media.width`, `media.height` e `objectPosition` diretamente do bootstrap.
2. **Galeria Quebra-Cabeça do Caminho (`caminho.astro`):** continuar usando `--tile-ratio: ${width} / ${height}` e passar a gerar `grid-template-columns` de cada linha dinamicamente a partir das razões reais (`width / height`) vindas de `media_assets`, para que o quebra-cabeça permaneça matematicamente alinhado mesmo quando o dono trocar uma foto retrato por uma foto paisagem.
3. **Eliminação de HTML bruto (`cessao.astro`):** o campo legado `answerHtml` em `FaqItemData` deve ser migrado para `answer: string` (ou lista estruturada de parágrafos com links `{ text, href }`) — **proibido `set:html` com dado vindo do CMS**.
4. **Limpeza do endpoint legado:** remover a URL fixa `https://cms-c5az.onrender.com/api` de `site/src/lib/api.ts` apenas no cutover final (`T-24`).

---

## 5. Resiliência de Layout Quando Ads São Ocultados

Requisito: *"os cards de ads podem ficar visíveis ou não"*. Quando `is_visible === false` ou a data atual (`America/Cuiaba`) está fora da janela `[starts_at, ends_at]`, o slot não é incluído no payload público (ou vem marcado com `visible: false`) e o componente **`AdminAdBanner.astro` não renderiza nada no DOM**.

Regras por posição na Home (`site/src/pages/index.astro`):
- **`ad-leaderboard-retiros` e `ad-closing-www`:** filhos diretos de `.portal-stack` (flex column com `gap: var(--space-2xl)`). Quando ausentes, as seções adjacentes se aproximam com o espaçamento oficial exato (`88px` desktop / `56px` mobile), sem buraco nem linha vazia.
- **`ad-frentes-hallel`:** filho de `.portal-journal__main` com `margin-top: auto`. Quando ausente, a grade de artigos encerra naturalmente e o `PortalScheduleCard` da coluna lateral continua alinhando sua base ao conteúdo restante.
- **`ad-portrait-semana-jovem`:** filho de `.portal-journal__rail` entre o Boletim e a Programação. Quando ausente, o `PortalScheduleCard` (`flex: 1 1 auto`) expande suavemente até a base da coluna mantendo o alinhamento de rodapé da seção.

---

## 6. Matriz de Segurança (`kernel/SECURITY.md` + OWASP)

| Domínio / Risco | Controle Obrigatório |
| :--- | :--- |
| **A01 AuthN / AuthZ / IDOR** | Sessão verificada **no servidor** em 100% das rotas `/api/v1/admin/*` e Server Actions (deny-by-default). Roles: `owner` (tudo + equipe/convites + rollback + publish) e `editor` (edita rascunhos, mídia, ads, eventos; permissão de publicar configurável). **Cadastro público desabilitado** — novos usuários só entram por convite com token hashed de uso único. |
| **A02 Criptografia & Segredos** | Senhas via `Argon2id` ou `scrypt` (gerenciados pelo Better Auth). Tokens de convite/sessão gerados com CSPRNG e salvos apenas como hash. Segredos (`DATABASE_URL`, `R2_*`, `DEPLOY_HOOK_URL`, `BETTER_AUTH_SECRET`) exclusivamente em env vars validadas com Zod no boot. **Zero segredos em Git.** |
| **A03 Injeção (SQL / XSS)** | Queries 100% via Drizzle ORM parametrizado (zero concatenação SQL). Todos os payloads validados com Zod `.strict()` (bloqueia Mass Assignment). Zero `dangerouslySetInnerHTML` / `set:html` para conteúdo vindo do CMS. URLs externas validadas com allowlist `https://` (ou caminhos relativos `/...` sem `//`, `javascript:` ou `data:`). |
| **A04 Rate Limit & Abuso** | Rate limit no Upstash Redis para: login (`5/min` por IP+e-mail), aceite de convite (`10/min`), presign de upload (`30/min` por usuário) e publish (`3/min` global + debounce `30–60s`). |
| **A05 Headers, CORS & Clickjacking** | Headers globais no `cms/next.config.*`: `Content-Security-Policy` com `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy: strict-origin-when-cross-origin`. CORS restritivo: rotas `/api/v1/admin/*` sem CORS aberto (`Access-Control-Allow-Origin` nunca `*` com credenciais); `/api/v1/public/*` apenas leitura para build/origens permitidas. Cookies: `HttpOnly; Secure; SameSite=Lax`. |
| **A06 Uploads Seguros (R2)** | Limites rígidos: imagem `<= 10 MB` (`image/jpeg`, `image/png`, `image/webp`, `image/avif`), vídeo `<= 25 MB` (`video/mp4`). Rejeitar `SVG` no upload do painel (vetor comum de XSS). No `/confirm`, verificar **magic bytes** reais do arquivo no R2, renomear com UUID (`<folder>/<uuid>.<ext>`) e servir de domínio separado (`media.*`) com `X-Content-Type-Options: nosniff`. |
| **A07 CSRF** | Mutações autenticadas por cookie validam `Origin`/`Referer` contra a origem oficial de `admin.*` + proteção CSRF nativa do Better Auth. Zero mutações em `GET`. |
| **A08 Webhook / Deploy Hook** | URL secreta do Deploy Hook fica exclusivamente no servidor (`cms/`), nunca exposta ao navegador. Endpoint do Cron diário exige `Authorization: Bearer ${CRON_SECRET}` comparado com `crypto.timingSafeEqual`. |
| **A09 Auditoria & Redação de Logs** | Todas as ações administrativas gravam `audit_logs` (`actor_id`, `action`, `entity_type`, `entity_id`, `request_id`, timestamp). Logs estruturados JSON para `stdout` com redação obrigatória de senhas, cookies, tokens e cabeçalhos `Authorization`. |
| **LGPD / PII** | O CMS não armazena cadastros públicos de benfeitores nem participantes de eventos (fluxo continua externo via WhatsApp/FormSubmit). Armazena apenas dados mínimos da equipe administrativa (`name`, `email`, `role`). |

---

## 7. Configuração de Deploy Independente (Monorepo)

| Projeto | Provedor | `Root Directory` | Comando de Build | Filtro de Build (evita rebuild inútil) |
| :--- | :--- | :--- | :--- | :--- |
| **`site/`** | Cloudflare Pages (ou Vercel) | `/` *(raiz do monorepo, para resolver `@missao-servos/contracts` via npm workspaces)* | `npm run build:site` *(output: `site/dist`)* | Rebuild apenas em mudanças em `site/**` ou `packages/contracts/**` (ou via Deploy Hook) |
| **`cms/`** | Vercel | `cms` *(com "Include source files outside of the Root Directory" habilitado)* | `npm run build` | Rebuild apenas em mudanças em `cms/**` ou `packages/contracts/**` |
| **Mídia** | **Cloudinary Free** (padrão, ADR-005) ou Cloudflare R2 | — | — | Entrega via `https://res.cloudinary.com/...` (sem cartão de crédito) ou `media.servosdoespiritosanto.com` |

### Variáveis de Ambiente Necessárias (Somente Nomes — Nunca Valores no Git)
- **`cms/.env.example`:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER_PREFIX` *(ou `R2_*`)*, `SITE_DEPLOY_HOOK_URL`, `CRON_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_BOOTSTRAP_EMAIL`.
- **`site/.env.example`:** `PUBLIC_CMS_URL`, `PUBLIC_API_URL` *(opcional)*, `PUBLIC_CMS_MODE` (`remote` obrigatório em produção | `local` apenas dev/offline).
