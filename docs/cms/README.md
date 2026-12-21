# Plataforma CMS / Admin — Missão Servos do Espírito Santo

Documentação completa de arquitetura, System Design, modelagem de dados, especificação de interface administrativa e backlog executável para agentes de IA.

## 1. Visão Executiva

A Missão Servos precisa de uma **plataforma externa de gestão** onde o dono do site (sem conhecimento técnico) consiga, com segurança e sem quebrar o layout:

- Editar **todos os textos, títulos, legendas, links, contatos e citações** de todas as páginas;
- Trocar **fotos, banners e vídeos**, ajustando o enquadramento (**ponto focal**) para não cortar rostos;
- **Ligar ou desligar** qualquer card/banner de anúncio (**Ads**) e opcionalmente agendar data de início e fim;
- **Criar, editar, publicar, ocultar e arquivar eventos** (atendendo tanto a página atual quanto a futura página renovada de `/eventos.html`);
- **Adicionar, remover ou reordenar itens** dentro das listas já existentes (carrossel, galerias, FAQ, boletim, programação);
- Revisar alterações em **rascunho** e publicar tudo com 1 clique no botão **"Publicar no Site"**, com histórico e opção de voltar atrás (**rollback**).

**Regra de ouro:** *o conteúdo é 100% editável; a posição das seções e o Design System (`docs/design-system/`) permanecem travados no código.*

---

## 2. Mesmo Repositório ou Outro? (Decisão Fechada)

**Decisão ([ADR-001](../../DECISIONS.md)):** **mesmo repositório Git (monorepo leve)**, porém com **dois projetos e dois deploys completamente independentes**.

```text
Missão site/
├── site/                    # Site público estático (Astro) — Deploy Cloudflare Pages / Vercel
├── cms/                     # Plataforma externa Admin + API (Next.js) — Deploy Vercel (admin.*)
├── packages/
│   └── contracts/           # Schemas Zod + tipos TS compartilhados (fonte única de verdade)
├── docs/
│   ├── design-system/       # Identidade visual oficial (Montserrat, 5px, #ffd500, #f8f7f3, #111111)
│   └── cms/                 # Esta documentação de arquitetura e tasks
├── DECISIONS.md             # ADRs (decisões arquiteturais formais)
└── package.json             # Workspaces (npm/pnpm) para scripts unificados
```

**Por que essa escolha vence:**
1. **Zero desalinhamento de contrato:** `site/` e `cms/` importam exatamente os mesmos schemas de `packages/contracts/`.
2. **Deploys isolados:** `cms/` pode ser publicado em `admin.servosdoespiritosanto.com` sem afetar o site público, e `site/` continua gerando HTML 100% estático.
3. **Execução segura por IAs:** qualquer agente de IA consegue ler o site, os contratos, a API e o painel em uma única árvore, sem duplicar documentação nem tipos.

---

## 3. Mapa de Capacidades (Ordem Acíclica)

Seguindo `ARCHITECTURE.md` §5, o sistema é dividido em 8 capacidades independentes com dependências unidirecionais:

| ID | Capacidade | Responsável | Depende de | Ordem de Build |
| :--- | :--- | :--- | :--- | :---: |
| `contracts` | Schemas Zod `.strict()`, enums, limites e tipos compartilhados | `packages/contracts/` | — | 1 |
| `identity` | Autenticação (`Better Auth`), convites, sessões e RBAC (`owner`/`editor`) | `cms/src/modules/identity` | `contracts` | 2 |
| `media` | Upload direto para Cloudflare R2 (presign/confirm), validação MIME, metadados e ponto focal | `cms/src/modules/media` | `contracts`, `identity` | 3 |
| `ads` | CRUD de `ad_slots`, toggle `is_visible`, agendamento e formato fixo | `cms/src/modules/ads` | `contracts`, `identity`, `media` | 4 |
| `content-blocks` | Edição de blocos fixos das 9 páginas + global (`draft_data` / `published_data` / `revisions`) | `cms/src/modules/content` | `contracts`, `identity`, `media` | 5 |
| `events` | CRUD completo de eventos (compatível com `/eventos.html` atual e futuro) | `cms/src/modules/events` | `contracts`, `identity`, `media` | 6 |
| `publishing` | Promoção atômica rascunho → publicado, debounce, Deploy Hook, histórico e cron diário | `cms/src/modules/publishing` | `identity`, `ads`, `content-blocks`, `events` | 7 |
| `site-integration` | Camada `site/src/services/cms.ts`, ocultação limpa de ads e migração das páginas Astro | `site/src/` | `contracts`, `publishing` | 8 |

---

## 4. Estimativa Realista de Custo (Free-Tier)

Dentro do tráfego institucional esperado para a Missão Servos (estimativa: dezenas de milhares de acessos/mês, 2–5 editores internos, centenas de fotos e alguns vídeos curtos):

| Serviço | Uso | Plano Gratuito (Referência) | Custo Estimado |
| :--- | :--- | :--- | :---: |
| **Cloudflare Pages** | Hospedagem do `site/` estático + CDN | Banda ilimitada, até 500 builds/mês | **R$ 0/mês** |
| **Vercel (Hobby)** | Hospedagem do `cms/` (Admin + API) | Serverless + preview deploys *(atenção a limites comerciais/build)* | **R$ 0/mês** |
| **Neon Postgres** | Banco de dados relacional do `cms/` | Postgres serverless com scale-to-zero | **R$ 0/mês** |
| **Cloudflare R2** | Fotos e vídeos `.mp4` | 10 GB armazenamento + **egress gratuito** | **R$ 0/mês** |
| **Upstash Redis** | Rate limit de login, upload e publish | Quota diária gratuita HTTP | **R$ 0/mês** |
| **Resend** | Convites e reset de senha | 3.000 e-mails/mês | **R$ 0/mês** |
| **Domínio próprio** | `servosdoespiritosanto.com` + `admin.*` + `media.*` | Já existente / registro anual | Já pago |

> *Os limites dos planos gratuitos podem mudar ao longo do tempo; revise-os antes do go-live na Task `T-24`.*

---

## 5. Índice dos Documentos

1. [DECISIONS.md](../../DECISIONS.md) — Decisões arquiteturais formais (`ADR-001` a `ADR-004`).
2. [ARCHITECTURE.md](./ARCHITECTURE.md) — System Design, diagramas Mermaid, camada de consumo do site, resiliência de layout para Ads ocultos e matriz de segurança OWASP.
3. [DATA-MODEL-AND-API.md](./DATA-MODEL-AND-API.md) — Schema SQL/Postgres completo, inventário dos slots editáveis de todas as 9 páginas + config global, contratos da API REST (`/api/v1/*`) e exemplos de payload.
4. [ADMIN-UX-SPEC.md](./ADMIN-UX-SPEC.md) — Especificação visual e funcional do painel admin (telas, fluxos, ponto focal, estados obrigatórios e linguagem para usuário não técnico).
5. [AI-TASKS.md](./AI-TASKS.md) — Protocolo de execução para agentes de IA + backlog sequencial (`T-01` a `T-24`) com dependências, arquivos alvo e critérios de aceite.
6. [Design System Oficial](../design-system/README.md) — Regras visuais invioláveis que tanto o `site/` quanto o `cms/` devem respeitar.
