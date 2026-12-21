# Modelo de Dados, Inventário de Slots e Contratos da API

Especificação técnica de referência para `packages/contracts/`, migrations Drizzle em `cms/` e integração em `site/`.

---

## 1. Schema PostgreSQL (Neon + Drizzle ORM)

Convenções obrigatórias:
- Chaves primárias `uuid` (`gen_random_uuid()`), exceto IDs semânticos de slots fixos (`ad_slots.id`).
- Timestamps sempre em `timestamptz` (UTC); formatação e comparação de "hoje" no fuso **`America/Cuiaba`** (MT).
- Soft delete com `deleted_at timestamptz NULL` em `media_assets` e `events` (preserva histórico e auditoria).
- Zero `CASCADE` destrutivo em mídia usada por blocos/eventos (`ON DELETE RESTRICT` + verificação de uso no painel).

### 1.1 Identidade e Controle de Acesso (`Better Auth` + Convites)

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  role text NOT NULL CHECK (role IN ('owner', 'editor')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabelas de sessão/conta/verificação gerenciadas pelo Better Auth (adaptador Drizzle):
-- sessions, accounts, verifications

CREATE TABLE invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'editor')),
  token_hash text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES users(id),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_invitations_email_active
  ON invitations (email)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;
```

### 1.2 Biblioteca de Mídia (`media_assets`)

```sql
CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_key text NOT NULL UNIQUE,          -- ex.: home/3f9a1c...webp
  public_url text NOT NULL,                  -- https://media.servosdoespiritosanto.com/...
  folder text NOT NULL CHECK (folder IN (
    'home', 'sobre', 'fundacao', 'caminho', 'hallel',
    'chacara', 'socio', 'contato', 'ads', 'eventos', 'brand'
  )),
  kind text NOT NULL CHECK (kind IN ('image', 'video')),
  mime_type text NOT NULL CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4'
  )),
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  duration_ms integer CHECK (duration_ms IS NULL OR duration_ms > 0),
  alt_default text NOT NULL DEFAULT '' CHECK (char_length(alt_default) <= 220),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'failed')),
  uploaded_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- ESR: filtro por status/folder + ordenação por created_at DESC
CREATE INDEX idx_media_folder_created
  ON media_assets (status, folder, created_at DESC)
  WHERE deleted_at IS NULL;
```

### 1.3 Conteúdo de Páginas por Slots Fixos (`content_blocks` + `content_revisions`)

```sql
CREATE TABLE content_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key text NOT NULL CHECK (page_key IN (
    'site', 'home', 'sobre', 'fundacao', 'caminho',
    'hallel', 'cessao', 'socio', 'contato', 'eventos'
  )),
  block_key text NOT NULL,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  draft_data jsonb NOT NULL,
  published_data jsonb NOT NULL,
  has_unpublished_changes boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES users(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  UNIQUE (page_key, block_key)
);

CREATE INDEX idx_content_blocks_pending
  ON content_blocks (has_unpublished_changes, updated_at DESC)
  WHERE has_unpublished_changes = true;

CREATE TABLE publish_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key text NOT NULL UNIQUE,
  trigger_source text NOT NULL CHECK (trigger_source IN ('manual', 'cron', 'rollback')),
  status text NOT NULL CHECK (status IN ('queued', 'triggered', 'failed')),
  external_deploy_id text,
  error_summary text,
  changes_count integer NOT NULL DEFAULT 0,
  triggered_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX idx_publish_jobs_created
  ON publish_jobs (created_at DESC);

CREATE TABLE content_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id uuid NOT NULL REFERENCES content_blocks(id),
  publish_job_id uuid REFERENCES publish_jobs(id),
  schema_version integer NOT NULL,
  snapshot_data jsonb NOT NULL,
  published_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_revisions_block_created
  ON content_revisions (block_id, created_at DESC);
```

### 1.4 Cards e Banners de Anúncios (`ad_slots`)

```sql
CREATE TABLE ad_slots (
  id text PRIMARY KEY,                       -- ex.: ad-leaderboard-retiros
  page_key text NOT NULL CHECK (page_key IN ('home', 'sobre', 'eventos', 'global')),
  label text NOT NULL,                       -- nome amigável no painel
  format text NOT NULL CHECK (format IN (
    'leaderboard', 'wide', 'portrait', 'rect', 'square'
  )),
  draft_is_visible boolean NOT NULL DEFAULT true,
  published_is_visible boolean NOT NULL DEFAULT true,
  draft_media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
  published_media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
  draft_alt text NOT NULL CHECK (char_length(draft_alt) BETWEEN 1 AND 220),
  published_alt text NOT NULL CHECK (char_length(published_alt) BETWEEN 1 AND 220),
  draft_aria_label text NOT NULL CHECK (char_length(draft_aria_label) BETWEEN 1 AND 220),
  published_aria_label text NOT NULL CHECK (char_length(published_aria_label) BETWEEN 1 AND 220),
  draft_href text NOT NULL CHECK (char_length(draft_href) BETWEEN 1 AND 500),
  published_href text NOT NULL CHECK (char_length(published_href) BETWEEN 1 AND 500),
  draft_external boolean NOT NULL DEFAULT false,
  published_external boolean NOT NULL DEFAULT false,
  draft_object_position text NOT NULL DEFAULT 'center center',
  published_object_position text NOT NULL DEFAULT 'center center',
  draft_starts_at timestamptz,
  published_starts_at timestamptz,
  draft_ends_at timestamptz,
  published_ends_at timestamptz,
  has_unpublished_changes boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES users(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (draft_ends_at IS NULL OR draft_starts_at IS NULL OR draft_ends_at >= draft_starts_at),
  CHECK (published_ends_at IS NULL OR published_starts_at IS NULL OR published_ends_at >= published_starts_at)
);
```

### 1.5 Eventos (`events` — Compatível com `site/src/types/event.ts`)

```sql
CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 400),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
  schedule text NOT NULL DEFAULT '' CHECK (char_length(schedule) <= 4000),
  important_info text NOT NULL DEFAULT '' CHECK (char_length(important_info) <= 2000),
  category_label text CHECK (category_label IS NULL OR char_length(category_label) <= 60),
  cover_media_id uuid REFERENCES media_assets(id) ON DELETE RESTRICT,
  cover_object_position text NOT NULL DEFAULT 'center center',
  venue_name text NOT NULL DEFAULT '' CHECK (char_length(venue_name) <= 160),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 300),
  city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 100),
  state text NOT NULL DEFAULT '' CHECK (char_length(state) <= 10),
  maps_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  display_starts_at timestamptz,
  display_ends_at timestamptz,
  registration_url text,
  registration_starts_at timestamptz,
  registration_ends_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_featured boolean NOT NULL DEFAULT false,
  is_fixed boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at),
  CHECK (display_ends_at IS NULL OR display_starts_at IS NULL OR display_ends_at >= display_starts_at),
  CHECK (registration_ends_at IS NULL OR registration_starts_at IS NULL OR registration_ends_at >= registration_starts_at)
);

-- ESR: consulta pública ordenada por starts_at
CREATE INDEX idx_events_public_listing
  ON events (status, starts_at ASC, sort_order ASC)
  WHERE deleted_at IS NULL;
```

### 1.6 Log de Auditoria (`audit_logs`)

```sql
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES users(id),
  action text NOT NULL,                      -- ex.: ad.toggle_visibility, event.publish, media.delete
  entity_type text NOT NULL,                 -- content_block | ad_slot | event | media | user | publish
  entity_id text NOT NULL,
  request_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb, -- sem segredos/tokens/senhas
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created
  ON audit_logs (created_at DESC);
```

---

## 2. Inventário Completo de Slots Editáveis (9 Páginas + Global)

Mapeamento direto dos arquivos atuais em `site/src/data/*.ts`. **Nada sai de posição** — apenas os dados abaixo ficam editáveis:

| `page_key` | `block_key` | Origem Atual | O que é Editável | Limites / Observações |
| :--- | :--- | :--- | :--- | :--- |
| **`site`** | `global` | `data/site.ts` | Nome, slogan, lema, SEO padrão, imagem OG, WhatsApp, e-mail, endereço, link Maps, redes sociais | Logo fixa em código; links sociais validados `https://` |
| **`site`** | `navigation` | `data/navigation.ts` | Rótulos dos menus, descrições dos itens de dropdown e links das 3 colunas do rodapé | Estrutura de menu (2 dropdowns + links) travada para manter equilíbrio visual |
| **`home`** | `carousel` | `data/home.ts` (`carouselSlides`) | Lista de slides (`image`, `alt`, `href?`, `external?`), adicionar/remover/reordenar | Mín. 1, máx. 8 slides; proporção `16:9` |
| **`home`** | `hero_showcase` | `data/home.ts` (`heroCaminhoCard`, `heroStackedCards`) | Título, subtítulo, foto, `alt`, ponto focal, link e slides internos de crossfade | Fixo: 1 card grande + 2 empilhados |
| **`home`** | `frentes` | `data/home.ts` (`journalLeadArticle`, `journalArticles`) | Título da seção, matéria principal (`title`, `summary`, `image`, `href`) e 2 cards (`title`, `meta`, `image`, `href`) | Fixo: 1 lead horizontal + 2 cards |
| **`home`** | `boletim` | `data/home.ts` (`missionBulletinItems`) | Título da coluna + lista de links rápidos (`title`, `href`, `external`) | Máx. 6 itens, título até 42 chars |
| **`home`** | `programacao` | `data/home.ts` (`weeklyScheduleItems`) | Título do card escuro + lista (`when?`, `title`, `href`, `external`) | Máx. 6 itens |
| **`home`** | `digital` | `data/home.ts` (`digitalLeadArticle`, `digitalStats`, `digitalChannels`) | Matéria destaque, 3 métricas (`value`, `suffix`, `label`) e links YouTube/Facebook | Fixo: 3 métricas (`tabular-nums`) |
| **`home`** | `lives` | `data/home.ts` (`liveCards`) | 3 cards de live (`title`, `meta`, `image`, `href`) | Fixo: 3 cards em grade |
| **`home`** | `carisma` | `data/home.ts` (`charismCards`) | Título/link da seção + 3 cards (`title`, `subtitle`, `image`, `href`) | Fixo: 3 cards |
| **`home`** | `sustente` | `data/home.ts` (`sustenteStrip`) | Título, texto, nota, imagem, ponto focal e texto/link do CTA | Layout split fixo |
| **`home`** | `citacao` | `data/home.ts` (`papalQuote`) | Trecho inicial, trecho médio, destaque amarelo, fechamento e autoria | Mantém estilo institucional `Georgia` / `#111111` |
| **`home`** | *(4 `ad_slots`)* | `data/home.ts` (`*Ad`) | `ad-leaderboard-retiros`, `ad-portrait-semana-jovem`, `ad-frentes-hallel`, `ad-closing-www` | **`is_visible` ON/OFF** + imagem + link + janela opcional |
| **`sobre`** | `hero`, `mosaico`, `video`, `vocacional`, `pertencas`, `cta` | `data/sobre.ts` | Textos, 3 métricas, foto hero, profecia, URL YouTube embed (allowlist `youtube-nocookie.com/embed/*`), 3 passos vocacionais, 3 pertenças (com fotos) e banner CTA final | Posições fixas |
| **`fundacao`** | `abertura`, `fundadores`, `cta` | `data/fundacao.ts` | Título, subtítulo, história, frase/autoria, 3 fundadores (`name`, `role`, `quote`, `image`) e banner CTA final | Avatares circulares preservados |
| **`caminho`** | `hero`, `stats`, `capitulos`, `citacao`, `album`, `cta` | `data/caminho.ts` | Título (linha 1 + linha 2 amarela), foto hero + ponto focal, 2 números (`56`, `3`), 3 capítulos (`title`, `text`, `image`, `objectPosition`), citação, **álbum quebra-cabeça** (6 fotos com `width`/`height` automáticos) e card final `"Saiba mais"` | Quebra-cabeça calcula proporções reais automaticamente |
| **`hallel`** | `hero`, `frases`, `galeria`, `cta` | `data/hallel.ts` | Banner hero, frases de abertura e fechamento, 7 itens de mídia (foto ou vídeo `.mp4` + poster + ponto focal), título/descrição/botão/WhatsApp | Tema urbano escuro preservado |
| **`cessao`** | `hero`, `estrutura`, `galeria`, `faq`, `cta` | `data/cessao.ts` | Hero + citação, 4 specs da chácara, galeria filtrável (fotos/vídeos + categoria + legenda), **FAQ em texto estruturado (sem HTML bruto)** e banner final | Categorias fixas: `refeitorio`, `externa`, `capela`, `alojamento` |
| **`socio`** | `hero`, `frutos`, `pix`, `pilares`, `formulario` | `data/socio.ts` | Cabeçalho, carrossel de fotos dos frutos, chave CNPJ/favorecido/QR Code PIX (PNG), 3 pilares e textos do formulário | Envio de formulário continua externo |
| **`contato`** | `hero`, `canais`, `boas_vindas`, `cta` | `data/contato.ts` | Cabeçalho, 3 canais (WhatsApp, E-mail, Mapa), seção de acolhida com imagem e banner final | — |
| **`eventos`** | `header` + tabela `events` | `pages/eventos.astro` + `services/events.ts` | Título/subtítulo/mensagem de vazio no bloco `header` + CRUD completo de eventos na tabela `events` | Pronto para a futura página renovada de `/eventos.html` |

---

## 3. Contratos da API REST (`/api/v1/*`)

### Envelope Único de Erro
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos enviados para atualização do anúncio.",
    "details": [{ "path": "href", "message": "Use https:// ou caminho relativo /..." }],
    "requestId": "req_01J..."
  }
}
```
Códigos padrão: `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 PAYLOAD_TOO_LARGE`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

### 3.1 Endpoints Públicos (Leitura para Build do Site)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Healthcheck (`{ status: "ok", version }`), sem detalhes internos |
| `GET` | `/api/v1/public/bootstrap` | Payload atômico completo: `{ schemaVersion, generatedAt, blocks, ads, events }` contendo **somente** `published_*` e itens visíveis/ativos |
| `GET` | `/api/v1/public/events` | Lista pública de eventos publicados (compatível com o contrato legado durante a transição) |

### 3.2 Endpoints Administrativos (Sessão Obrigatória + RBAC)
| Método | Rota | Role | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/overview` | `owner`/`editor` | Resumo do dashboard (alterações pendentes, ads ativos, eventos publicados, último publish) |
| `GET` | `/api/v1/admin/pages/:pageKey` | `owner`/`editor` | Lista blocos da página (`draft_data`, `published_data`, pendências) |
| `PATCH` | `/api/v1/admin/pages/:pageKey/blocks/:blockKey` | `owner`/`editor` | Salva `draft_data` validado pelo Zod `.strict()` do bloco |
| `GET` | `/api/v1/admin/pages/:pageKey/blocks/:blockKey/revisions` | `owner`/`editor` | Histórico de revisões publicadas do bloco |
| `POST` | `/api/v1/admin/pages/:pageKey/blocks/:blockKey/rollback` | `owner` | Restaura uma revisão antiga para `draft_data` |
| `GET` | `/api/v1/admin/ads` | `owner`/`editor` | Lista todos os `ad_slots` |
| `PATCH` | `/api/v1/admin/ads/:id` | `owner`/`editor` | Atualiza imagem, link, alt, ponto focal, janela e **`isVisible`** |
| `GET` | `/api/v1/admin/events` | `owner`/`editor` | Lista paginada (`limit <= 50`, `cursor`, `status`, `q`) |
| `POST` | `/api/v1/admin/events` | `owner`/`editor` | Cria evento (suporta `Idempotency-Key`) |
| `GET` | `/api/v1/admin/events/:id` | `owner`/`editor` | Detalhe do evento |
| `PATCH` | `/api/v1/admin/events/:id` | `owner`/`editor` | Atualiza evento |
| `DELETE` | `/api/v1/admin/events/:id` | `owner`/`editor` | Soft delete (`deleted_at = now()`) |
| `GET` | `/api/v1/admin/media` | `owner`/`editor` | Lista biblioteca de mídia (`folder`, `kind`, `cursor`, `limit`) |
| `POST` | `/api/v1/admin/media/presign` | `owner`/`editor` | Valida tipo/tamanho e retorna Presigned URL para PUT no R2 |
| `POST` | `/api/v1/admin/media/confirm` | `owner`/`editor` | Confirma upload no R2 (magic bytes, dimensões) e ativa `status='ready'` |
| `PATCH` | `/api/v1/admin/media/:id` | `owner`/`editor` | Atualiza `altDefault` ou `folder` |
| `DELETE` | `/api/v1/admin/media/:id` | `owner` | Soft delete (bloqueia com `409 CONFLICT` se estiver em uso) |
| `POST` | `/api/v1/admin/publish` | `owner` *(ou `editor`)* | Promove rascunhos, gera revisões e dispara Deploy Hook (debounce + `Idempotency-Key`) |
| `GET` | `/api/v1/admin/publish/jobs` | `owner`/`editor` | Histórico de publicações |
| `GET` | `/api/v1/admin/users` | `owner` | Lista membros e convites pendentes |
| `POST` | `/api/v1/admin/users/invitations` | `owner` | Envia convite por e-mail via Resend |
| `DELETE` | `/api/v1/admin/users/invitations/:id` | `owner` | Revoga convite |
| `PATCH` | `/api/v1/admin/users/:id` | `owner` | Ativa/desativa ou altera role |
| `POST` | `/api/v1/internal/cron/scheduled-publish` | `Bearer CRON_SECRET` | Dispara rebuild apenas se houver ad/evento virando de estado hoje |

---

## 4. Exemplos de Payloads JSON

### 4.1 `PATCH /api/v1/admin/ads/ad-leaderboard-retiros`
```json
{
  "isVisible": false,
  "mediaId": "b62b0b6e-2f40-4a8e-9b5f-710c21a9e1a0",
  "alt": "Chácara São José — Faça o seu retiro conosco",
  "ariaLabel": "Conhecer a Chácara São José para retiros",
  "href": "/cessao.html",
  "external": false,
  "objectPosition": "50% 50%",
  "startsAt": null,
  "endsAt": null
}
```

### 4.2 `POST /api/v1/admin/media/presign`
**Request:**
```json
{
  "folder": "eventos",
  "kind": "image",
  "mimeType": "image/webp",
  "sizeBytes": 248310,
  "altDefault": "Cartaz do próximo retiro"
}
```
**Response (`201 Created`):**
```json
{
  "mediaId": "0c4a35d8-9412-432b-b3d8-3a1bb6d2c112",
  "uploadUrl": "https://<account>.r2.cloudflarestorage.com/missao-servos-media/eventos/0c4a35d8.webp?X-Amz-...",
  "storageKey": "eventos/0c4a35d8.webp",
  "expiresInSeconds": 300
}
```

### 4.3 `POST /api/v1/admin/publish`
**Header:** `Idempotency-Key: pub_2026-12-21T16-45-00_owner1`  
**Response (`202 Accepted`):**
```json
{
  "jobId": "6f7b9e1f-4483-4ec0-95b2-95a496f54d2a",
  "status": "triggered",
  "changesCount": 3,
  "message": "Publicação iniciada. O site será atualizado em cerca de 1 minuto."
}
```

### 4.4 `GET /api/v1/public/bootstrap` (Recorte)
```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-21T16:45:10.000Z",
  "blocks": {
    "site": { "global": { "...": "..." }, "navigation": { "...": "..." } },
    "home": { "carousel": { "slides": [] }, "hero_showcase": { "...": "..." } },
    "caminho": { "hero": { "...": "..." }, "album": { "items": [] } },
    "eventos": { "header": { "title": "Eventos e experiências", "subtitle": "..." } }
  },
  "ads": [
    {
      "id": "ad-leaderboard-retiros",
      "format": "leaderboard",
      "visible": false,
      "media": {
        "src": "https://media.servosdoespiritosanto.com/ads/retiro.webp",
        "width": 1200,
        "height": 400
      },
      "alt": "Chácara São José — Faça o seu retiro conosco",
      "ariaLabel": "Conhecer a Chácara São José para retiros",
      "href": "/cessao.html",
      "external": false,
      "objectPosition": "50% 50%"
    }
  ],
  "events": [
    {
      "id": "e1d8...",
      "slug": "retiro-de-carnaval-2027",
      "title": "Retiro de Carnaval 2027",
      "summary": "Quatro dias de oração, pregação e vida fraterna.",
      "cover": {
        "src": "https://media.servosdoespiritosanto.com/eventos/carnaval.webp",
        "width": 1600,
        "height": 900
      },
      "status": "published",
      "isFeatured": true
    }
  ]
}
```
