# Registro de Decisões Arquiteturais (ADR) — Missão Servos do Espírito Santo

Este documento registra decisões arquiteturais irreversíveis ou de alto impacto para o ecossistema **Site Público + Plataforma Externa de Gestão (CMS/Admin)**.

> **Governança:** ADRs aprovados não são editados silenciosamente. Para alterar uma decisão, crie um novo ADR marcando o anterior como `Substituído por ADR-XXX`.

---

## ADR-001 — Monorepo leve no mesmo repositório com deploys independentes

- **Status:** `Aprovado como Arquitetura Alvo`
- **Data:** `2026-12-21`
- **Decisores:** Equipe Missão Servos (decisão delegada na fase de planejamento arquitetural)

### Contexto
O site institucional vive em `site/` (Astro estático). Será criada uma plataforma externa para que o responsável pela Missão edite textos, cards, fotos, vídeos, visibilidade de anúncios (ads) e eventos, sem alterar posições nem quebrar o Design System. A dúvida inicial era: criar essa plataforma **neste mesmo repositório** ou em **um repositório separado**.

### Decisão
Manter tudo no **mesmo repositório Git** em formato de **monorepo leve** com workspaces (`pnpm` ou `npm workspaces`), separando claramente os deploys:

- `site/` — Site público estático (Astro `output: "static"`). Deploy independente (Cloudflare Pages ou Vercel) com `Root Directory = site`.
- `cms/` — Plataforma externa Admin + API REST (Next.js App Router). Deploy independente (Vercel) em `admin.servosdoespiritosanto.com` com `Root Directory = cms`.
- `packages/contracts/` — Schemas Zod + tipos TypeScript compartilhados entre `site/` e `cms/` (fonte única de verdade para contratos de conteúdo, anúncios, mídia e eventos).
- `docs/` — Design System (`docs/design-system/`) e arquitetura do CMS (`docs/cms/`).

A nova API em `cms/` substitui o backend legado `https://cms-c5az.onrender.com/api` (instável, com HTTP 500 e spin-down do plano gratuito do Render).

### Consequências
- **Prós:**
  - Contratos compartilhados em `packages/contracts/`: se um campo mudar no CMS, o build do `site/` falha em tempo de compilação (TypeScript/Zod), evitando drift silencioso.
  - Histórico, ADRs, Design System e tasks de IA permanecem unificados em um único lugar.
  - Mudanças transversais (ex.: novo campo de evento para a futura página `/eventos.html`) acontecem em 1 único Pull Request atômico.
- **Contras:**
  - Exige configurar `Root Directory` e filtros de caminho (*Ignored Build Step*) em cada provedor de deploy para que um commit só em `docs/` ou `site/` não reconstrua `cms/` desnecessariamente.
- **Mitigação:** Documentar a configuração de build por pasta em `docs/cms/ARCHITECTURE.md` e validar cada workspace de forma independente.

### Alternativas Rejeitadas
- **Dois repositórios separados:** aumenta o risco de desalinhamento entre os schemas da API e os componentes Astro, obriga publicar pacotes ou duplicar tipos manualmente e dificulta a execução coordenada por agentes de IA.
- **Embedar o admin dentro do próprio build Astro:** acoplaria sessão, banco de dados, upload e segredos ao site público estático, comprometendo segurança, simplicidade e desempenho.

---

## ADR-002 — Site público estático (Astro SSG) com publicação sob demanda e build fail-closed

- **Status:** `Aprovado como Arquitetura Alvo`
- **Data:** `2026-12-21`

### Contexto
O site público hoje é 100% estático (`output: "static"` em `site/astro.config.mjs`), rápido, barato, resiliente e validado por testes Playwright contra `dist-test/`. Ao introduzir um CMS externo, é preciso garantir que o dono do site possa editar tudo sem risco de derrubar o site público com alterações pela metade ou indisponibilidade temporária da API.

### Decisão
Preservar o Astro em modo **SSG (`output: "static"`)** com fluxo **Rascunho -> Publicação Sob Demanda -> Deploy Hook**:

1. Toda edição no `cms/` é salva em `draft_data` (não altera o site no ar imediatamente).
2. Ao clicar em **"Publicar no Site"**, o `cms/` promove atomicamente `draft_data` → `published_data`, registra uma entrada em `content_revisions` (para rollback em 1 clique) e dispara um **Deploy Hook autenticado** com debounce de `30–60s`.
3. O build do `site/` realiza **1 única chamada atômica** a `GET /api/v1/public/bootstrap`, validada por Zod (`packages/contracts/`).
4. **Fail-closed em produção:** se a API falhar, retornar payload inválido ou expirar timeout, o build aborta e a última versão publicada continua no ar na CDN.
5. **Fallback apenas em dev/testes:** quando explicitamente em ambiente local/test (`PUBLIC_CMS_MODE=local` ou `scripts/test-server.mjs`), permite dados locais de `site/src/data/*.ts` ou mock HTTP para manter `npm run test:e2e` determinístico.
6. **Cron diário (00:05 BRT):** um agendamento diário verifica se algum `ad_slot` ou `event` com `starts_at`/`ends_at`/`display_starts_at`/`display_ends_at` muda de visibilidade naquele dia; só dispara rebuild quando houver transição.

### Consequências
- **Prós:** desempenho máximo (HTML estático em CDN), custo zero de compute para visitantes, imunidade a quedas momentâneas do banco e revisão segura antes de ir ao ar.
- **Contras:** alterações levam ~30–90 segundos para refletir no ar após clicar em "Publicar no Site" (aceitável para site institucional/editorial).
- **Mitigação:** exibir estado claro no painel (`"Alterações salvas em rascunho"` vs `"Publicando..."` vs `"Publicado às HH:mm"`).

### Alternativas Rejeitadas
- **SSR puro no site público a cada visita:** adicionaria latência, dependência em tempo real do Postgres/API e risco de derrubar o site institucional em picos ou falhas de rede.
- **Rebuild automático a cada tecla/save:** geraria builds excessivos, estouraria cotas gratuitas e publicaria edições incompletas.

---

## ADR-003 — Stack Free-Tier sem lock-in irreversível

- **Status:** `Aprovado como Arquitetura Alvo`
- **Data:** `2026-12-21`

### Contexto
A Missão Servos é uma obra sem fins lucrativos que precisa de custo previsível (**R$ 0/mês** dentro do volume esperado), tecnologias padrão de mercado e zero aprisionamento proprietário.

### Decisão
Adotar arquitetura de **monólito modular** em `cms/` com padrões abertos (`Postgres`, `S3-compatible`, `HTTP/JSON`, auth self-hosted):

| Camada | Tecnologia | Motivo |
| :--- | :--- | :--- |
| **Admin UI + API** | Next.js (App Router, TypeScript) + Tailwind CSS + shadcn/ui | Monólito modular simples (telas + Route Handlers `/api/v1/*`), deploy gratuito na Vercel |
| **Banco de Dados** | PostgreSQL (**Neon Serverless**) + **Drizzle ORM** | Postgres padrão, migrations SQL versionadas, branching para testes, scale-to-zero |
| **Mídia (fotos e `.mp4`)** | **Cloudflare R2** + domínio `media.servosdoespiritosanto.com` | **Egress gratuito**, API S3-compatível, elimina o peso de ~36 MB+ de assets do Git |
| **Autenticação** | **Better Auth** (self-hosted no Postgres) | Open-source TS, cookies `HttpOnly; Secure; SameSite=Lax`, sem custo por usuário, RBAC (`owner`/`editor`) |
| **Rate Limit / Anti-abuso** | Upstash Redis (free-tier) | Proteção de `/login`, `/media/presign` e `/publish` em ambiente serverless |
| **E-mail transacional** | Resend (free-tier, 3.000/mês) | Convites de equipe e recuperação de senha |

### Consequências
- **Prós:** custo R$ 0/mês no volume institucional, zero dependência de CMS SaaS pago, migração simples para qualquer VPS/Postgres/S3 no futuro.
- **Contras:** mais componentes para configurar inicialmente (Neon, R2, Better Auth, Deploy Hook) do que um SaaS fechado.
- **Mitigação:** checklist de variáveis de ambiente validadas com Zod no boot (*fail-fast*) e tasks incrementais em `docs/cms/AI-TASKS.md`.

### Alternativas Rejeitadas
- **Continuar no backend legado em Render:** apresenta spin-down lento e erros HTTP 500 recorrentes que já bloqueiam o `npm run build` atual.
- **CMS headless proprietário pago:** lock-in e limites rígidos de usuários/registros/mídia no free-tier.
- **Microsserviços separados (API + Auth + Media):** over-engineering incompatível com o porte do projeto.

---

## ADR-004 — Fixed-Slot Typed Content Registry (conteúdo 100% editável, posições travadas)

- **Status:** `Aprovado como Arquitetura Alvo`
- **Data:** `2026-12-21`

### Contexto
Requisito explícito do projeto: *"os cards, textos neles, eventos, fotos, imagens e tudo mais serão editáveis no site, só não a posição das coisas. Os cards de ads podem ficar visíveis ou não."*

### Decisão
Modelar o conteúdo como um **Registro Tipado de Slots Fixos**, e **não** como um page builder drag-and-drop:

1. **Posições e visual travados no código (`site/`):** os componentes Astro continuam sendo donos exclusivos da ordem das dobras, do grid, da tipografia `Montserrat`, dos raios `5px` e da paleta definida em `docs/design-system/`.
2. **Blocos editáveis (`content_blocks`):** cada seção fixa das 9 páginas + config global é identificada por `(page_key, block_key)` e validada por um schema Zod `.strict()` em `packages/contracts/` (com limites de caracteres, `alt` obrigatório, URLs seguras e `objectPosition` para ponto focal).
3. **Cards/banners de anúncios (`ad_slots`):** tabela dedicada com `is_visible` (boolean), `format` (`leaderboard | wide | portrait | rect | square`) e janela opcional (`starts_at`, `ends_at`). Quando oculto ou fora da janela, o slot não é renderizado e o grid/flex do site se acomoda sem deixar espaço vazio.
4. **Eventos (`events`):** CRUD dedicado compatível com `site/src/types/event.ts`, mais bloco de cabeçalho da página `/eventos.html` em `content_blocks`. Isso permite redesenhar a página de eventos no futuro sem alterar o backend nem o painel admin.
5. **Segurança contra XSS:** nenhum campo do CMS injeta HTML cru (`set:html`). Campos ricos (ex.: respostas do FAQ de `cessao`) são migrados para texto puro ou lista estruturada de parágrafos/links seguros.

### Consequências
- **Prós:** impossível o usuário não técnico "quebrar o layout" ou fugir do Design System; validação estrita em borda; formulários do painel admin extremamente simples e diretos.
- **Contras:** criar uma seção *nova* em uma página exige alteração no contrato Zod + componente Astro (mudança de layout é feita via código).
- **Mitigação:** listas repetíveis já existentes (ex.: slides do carrossel, cards do álbum do Caminho, itens do FAQ, boletim, programação, galeria da chácara) permitem adicionar, remover e reordenar itens dentro da seção fixa.


---

## ADR-005 — Cloudinary Free como provedor padrão de mídia sem cartão de crédito (emenda ao ADR-003)

- **Status:** `Aprovado`
- **Data:** `2026-12-21`

### Contexto
Durante a configuração da `T-23`, o Cloudflare R2 passou a exigir cadastro de cartão de crédito ou PayPal para ativação, gerando risco de cobrança automática em caso de tráfego/uso acima da cota gratuita. Para uma obra sem fins lucrativos, a exigência explícita é **risco zero de cobrança automática**.

### Decisão
Adotar **Cloudinary Free** (sem cartão de crédito, 25 créditos/mês, CDN global e sem pausa por inatividade) como provedor padrão de mídia em `cms/`, por trás de uma interface plugável (`MediaStorageClient`) que **preserva compatibilidade integral com Cloudflare R2**.

- Se `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` estiverem definidos → usa **Cloudinary** (upload direto assinado SHA-1 `POST_MULTIPART`, entrega via `https://res.cloudinary.com/...`).
- Caso contrário, se `R2_*` estiver definido → usa **Cloudflare R2** (upload `PUT` presigned S3).
- Todas as validações de borda permanecem idênticas: limites de `10 MB` (imagem) e `25 MB` (MP4), bloqueio de SVG, verificação real de *magic bytes* pós-upload e `409 CONFLICT` ao tentar excluir mídia em uso.

### Consequências
- **Prós:** zero cartão de crédito, zero risco de fatura inesperada, não pausa após 7 dias de inatividade, e zero lock-in (voltar para R2/S3 basta trocar env vars).
- **Contras:** limite mensal de 25 créditos no plano gratuito; se excedido, o serviço pausa o excedente em vez de cobrar.
- **Mitigação:** assets já otimizados em WebP/JPEG/MP4 e `Cache-Control` longo na CDN.

---

## ADR-006 — Lockfile único na raiz e `Root Directory = /` na Cloudflare Pages (emenda ao ADR-001)

- **Status:** `Aprovado`
- **Data:** `2026-12-21`

### Contexto
A auditoria (`AUD-05`) identificou que `site/` importa `@missao-servos/contracts` sem declará-lo em `site/package.json` e que o lockfile legado `site/package-lock.json` conflita com o `package-lock.json` da raiz. Configurar `Root Directory = site` na Cloudflare Pages isola o `npm install` fora do workspace raiz e quebra a resolução de `@missao-servos/contracts`.

### Decisão
1. Declarar explicitamente `"@missao-servos/contracts": "*"` em `site/package.json` e remover o lockfile duplicado `site/package-lock.json`, mantendo apenas o `package-lock.json` da raiz do monorepo.
2. Na **Cloudflare Pages** (`site/`), configurar `Root Directory = /`, `Build command = npm run build:site` e `Build output directory = site/dist`.
3. Na **Vercel** (`cms/`), manter `Root Directory = cms` com *"Include source files outside of the Root Directory"* habilitado.

### Consequências
- **Prós:** builds reproduzíveis com `npm ci` na raiz e resolução garantida de pacotes internos do workspace em ambos os provedores.
- **Contras:** a Cloudflare Pages observa a raiz do repositório; usar filtro de paths (`site/**`, `packages/contracts/**`) ou Deploy Hook para evitar rebuilds desnecessários.

## 2026-12-22 — Separação entre painel e site público
O CMS é administrativo. O painel bloqueia indexação, não anuncia sitemap e serve seu próprio favicon.
O sitemap permanece no site Astro. Os caminhos HTML legados do relatório redirecionam para a origem
de SITE_PUBLIC_URL, com o domínio de configuração do Astro como padrão. A rota /eventos continua privada.
A renderização dinâmica fornece um nonce diferente a cada resposta HTML.
Antes de promover rascunhos, o CMS valida a configuração HTTPS do hook e grava falhas no histórico.
Uma resposta positiva do hook confirma apenas o disparo. A confirmação do build depende de /cms-build.json.

## 2026-12-22 — Identificação de seções e destinos de imagens
A identificação de uma seção no painel prioriza o título do rascunho. O vínculo continua associado às chaves fixas do ADR-004. O texto administrativo de apoio fica restrito ao CMS. O destino de uma imagem de carrossel é independente por slide e sua ausência preserva a imagem sem criar um link vazio.

## 2026-12-22 — Nome opcional de evento
O formulário reutiliza o identificador da tentativa de criação quando o slug está vazio. Na edição o endereço permanece independente do nome. O contrato de atualização distingue campo omitido de nome apagado. A persistência do nome vazio depende de alterar a restrição SQL com autorização.
