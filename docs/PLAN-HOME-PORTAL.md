# PLAN — Redesign Editorial da Home (Portal Institucional, Jornal/Blog e Espaços de Anúncios do Admin)

- **Status:** `Aprovado — Revisado após feedback visual (carrossel no topo, sem barra ticker, slots laterais somente imagem+link, artigos planos sem AI slop)`
- **Porte (Fase 0):** `Médio/Grande (docs/PLAN-HOME-PORTAL.md)`
- **Data:** `2026-12-12`
- **Autor / Agente:** Antigravity

---

## 1. Objetivo e Escopo

- **Objetivo:** Evoluir a **página Home (`site/src/pages/index.astro`)** para um formato **híbrido de portal institucional + jornal/blog** (inspirado estruturalmente em **Vatican News** e **Canção Nova**), preservando **100% da identidade visual da Missão Servos**, mantendo os cards fotográficos orgânicos já aprovados nos destaques e introduzindo cadernos editoriais, boletim lateral, coluna de espiritualidade e **espaços padronizados de propagandas/campanhas internas do futuro painel admin**.
- **Dentro do escopo:**
  - Reestruturação completa da Home (`site/src/pages/index.astro`);
  - Novos contratos TypeScript orientados a dados em `site/src/types/content.ts` (prontos para o futuro painel admin editar matérias, boletins, colunas e banners de propaganda);
  - Dados 100% reais e links existentes em `site/src/data/home.ts` (sem notícias fictícias nem placeholder);
  - Novos componentes editoriais e de anúncios internos em `site/src/components/sections/` e `site/src/components/ui/`;
  - 2 ilustrações editoriais minimalistas (traço em nanquim + detalhe dourado da marca) geradas como imagem otimizada em `site/src/assets/images/home/` para os blocos institucionais de apoio/atendimento;
  - Estilos consolidados em `site/src/styles/components.css` (e zero alterações em CSS de outras páginas);
  - Validação completa (`astro check`, `vitest`, `prettier`, `playwright` E2E, `impeccable detect` com `exit 0` e auditoria visual em `1440px`, `768px` e `390px`).
- **Fora do escopo:**
  - Qualquer alteração nas outras 7 páginas institucionais (`sobre`, `fundacao`, `caminho`, `hallel`, `cessao`, `socio`, `contato`);
  - Módulo `eventos`, CMS externo (`cms-c5az.onrender.com`), páginas `/eventos/*`, `/inscricao.html`;
  - Construção de backend, autenticação ou painel admin funcional (nesta etapa entregamos apenas os contratos e slots visuais prontos para conexão futura).

---

## 2. O Que Será Usado (WHAT — Stack, Libs, MCPs e Componentes)

- **Stack / Runtime:** Astro `^7.4.14` (estático), TypeScript `^6.0.3`, CSS modular com tokens (`tokens.css`, `base.css`, `components.css`). Zero frameworks JS extras ou troca de stack.
- **Ícones e Ilustrações:**
  - Ícones de interface via Font Awesome 6 já carregado no `SiteLayout.astro` (zero `<svg>` escrito à mão em `src/`);
  - 2 ilustrações editoriais minimalistas estilo gravura/vetor em traço limpo (`#111111` + `#ffd500` sobre papel quente `#f5f2e8`) geradas via `image-generator` e servidas via `<ManagedImage />` em WebP/AVIF:
    1. `ilustracao-benfeitor.png` — espaço lateral de campanha *"Seja Benfeitor"*;
    2. `ilustracao-atendimento.png` — bloco editorial *"Atendimento & Oração / Fale Conosco"*.
- **MCPs e Referências Consultadas:**
  - **Playwright MCP:** inspeção real de `https://www.vaticannews.va/pt.html` e `https://www.cancaonova.com/` (extração exclusiva de arquitetura editorial, grade de primeira página, barra de programação ao vivo e slots de superbanner/sidebar);
  - **21st-dev MCP:** referências estruturais de layout editorial (`Blog Grid` id `28557`, `Split Image Blog List` id `28595`, `Article With Author Sidebar` id `29471`, `Editorial service list` id `37530`);
  - **Primitivos Headless / Semânticos (Editorial Mode):** HTML5 semântico (`<section>`, `<article>`, `<aside>`, `<nav>`, `<figure>`, `<time>`, `<details>`), preservação integral da acessibilidade do `HeroCarousel` (teclado, foco, `prefers-reduced-motion`).
- **Novos Componentes a Criar:**
  1. `site/src/components/sections/PortalTickerBar.astro` — faixa fina de programação e transmissões ao vivo no topo da Home;
  2. `site/src/components/sections/NewsSidebarFeed.astro` — coluna lateral *"Boletim da Missão"* (lista jornalística com fios `1px`, editoria e acesso rápido);
  3. `site/src/components/sections/JournalLeadArticle.astro` — matéria principal horizontal de caderno (foto `16:10` à esquerda + editoria, manchete, resumo e link à direita);
  4. `site/src/components/ui/JournalCard.astro` — card clássico de blog/jornal (foto `16:9` no topo + editoria, título e resumo em texto limpo abaixo sobre superfície clara, sem texto sobre a foto);
  5. `site/src/components/sections/FoundersColumnList.astro` — coluna *"Voz da Missão"* (retratos P&B circulares dos fundadores e comunidade + reflexões/links reais);
  6. `site/src/components/ui/AdminAdBanner.astro` — componente oficial de **propaganda/campanha gerenciável pelo admin**, com variantes `leaderboard` (horizontal entre seções) e `sidebar` (bloco lateral na coluna direita), selo discreto `"Campanha Institucional"` e proporção travada.

---

## 3. Por Que Foi Escolhido (WHY — Justificativa Técnica)

- **Abordagem Híbrida (Aprovada pelo Usuário):** Mantém o impacto visual e orgânico dos `MediaCard` já lapidados (com reveal GPU, linha dourada `1px` e `AvatarGroup` P&B) na **Primeira Página** e no **Caderno Multimídia**, enquanto entrega a escaneabilidade de um portal jornalístico vivo nos cadernos de leitura, no boletim lateral e nos espaços de anúncios internos.
- **Zero Quebra dos Testes E2E e do Conteúdo Real:** O `HeroCarousel` atual (testado por `site.spec.ts` para pausa por teclado/ponteiro e `reduced-motion`) permanece na Home como **Faixa Rotativa de Campanhas do Admin**, mantendo os 3 banners reais (`banner-principal`, `post-pent`, `hallel-2026`) sem competir com a manchete jornalística da primeira página.
- **100% Orientado a Dados (Admin-Ready):** Toda matéria, nota do boletim, coluna e espaço de anúncio (`AdminAdSlotData`) vive tipada em `src/data/home.ts`, com proporções fixas de arte para que o futuro painel admin troque imagem, título, resumo e link sem risco de quebrar o layout.

---

## 4. Como Tudo Se Relaciona (HOW — Arquitetura, Fluxo e Pastas)

- **Fluxo de Dados:** `site/src/types/content.ts` (contratos) -> `site/src/data/home.ts` (conteúdo real + slots de anúncios) -> `site/src/pages/index.astro` (composição editorial em dobras) -> `components/{ui,sections}/*` (layout fixo) -> `site/src/styles/components.css` (estilo responsivo em `1440px / 768px / 390px`).
- **Árvore de Arquivos a Criar/Alterar:**
  ```text
  site/src/
  ├── assets/images/home/
  │   ├── ilustracao-benfeitor.png        # (novo) ilustração editorial minimalista
  │   └── ilustracao-atendimento.png      # (novo) ilustração editorial minimalista
  ├── types/content.ts                    # (editar) novos tipos: TickerItemData, NewsBulletData, JournalArticleData, ColumnistItemData, AdminAdBannerData
  ├── data/home.ts                        # (editar) estruturar todo o conteúdo real da Home nos novos cadernos e slots de anúncio
  ├── components/
  │   ├── ui/
  │   │   ├── MediaCard.astro             # (manter intacto) usado na Primeira Página e Caderno Multimídia
  │   │   ├── JournalCard.astro           # (novo) card clássico de artigo/blog (imagem + texto abaixo)
  │   │   └── AdminAdBanner.astro         # (novo) banner de campanha/anúncio do admin (leaderboard | sidebar)
  │   └── sections/
  │       ├── PortalTickerBar.astro       # (novo) faixa fina "Ao Vivo & Programação"
  │       ├── NewsSidebarFeed.astro       # (novo) "Boletim da Missão" (lista jornalística lateral)
  │       ├── JournalLeadArticle.astro    # (novo) matéria-chefe horizontal do caderno
  │       └── FoundersColumnList.astro    # (novo) coluna "Voz da Missão" (fundadores e espiritualidade)
  ├── pages/index.astro                   # (editar) composição do novo portal editorial híbrido
  └── styles/components.css               # (editar) estilos do portal editorial, grades jornalísticas e responsividade
  ```
- **Tabela Oficial de Medidas dos Espaços de Propaganda do Admin (`AdminAdBanner` + `HeroCarousel`):**

  | Slot de Anúncio (Admin) | Posição na Home | Proporção (`aspect-ratio`) | Medida Recomendada (Exportação) | Comportamento CSS | Limite de Peso |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | **Anúncio Lateral (`sidebar`)** | Coluna direita da Primeira Página (abaixo do Boletim) | `4:3` (imagem) + bloco editorial | `800×600px` | `aspect-ratio: 4/3` + `object-cover` | Até `120 KB` (`.webp`/`.jpg`) |
  | **Superbanner Horizontal (`leaderboard`)** | Faixa inteira entre Cadernos (ex.: Retiros / Campanhas) | `21:5` desktop / `16:9` mobile | `1400×360px` (arte ampla) ou foto `1600×900px` | Fundo coberto + conteúdo à esquerda, zona segura central | Até `200 KB` (`.webp`/`.jpg`) |
  | **Carrossel de Campanhas (`HeroCarousel`)** | Faixa rotativa de destaques institucionais | `16:9` / `21:9` responsivo | `1600×900px` | `object-fit: cover`, pausa acessível | Até `220 KB` por slide |

---

## 5. Bloco Visual / Espacial (Fonte Única — `anti-slop.md` + `editorial-mode.md`)

- **Modo + Arquétipo:** **Editorial Híbrido — Jornal Institucional / Suíço-Editorial** (grade assimétrica com fios `1px solid var(--border-light)`, cabeçalhos de caderno com fio superior `2px solid var(--black)`, superfícies planas em papel quente `#f8f7f3` / branco `#ffffff` / escuro editorial `#111111`, combinando `MediaCard` aprovados com artigos clássicos de jornal). Banimentos estritos de `anti-slop.md`: `0` `<svg>` manual, `0` pílulas decorativas sobre `h1`, `0` listras laterais (`side-tab`), `0` micro-labels `uppercase` esticados sobre títulos, `0` cards genéricos com ícone redondo + texto de 3 linhas, `0` copy fictícia.
- **Referência / DNA:**
  - `https://www.vaticannews.va/pt.html` (inspecionado via Playwright): faixa de programação no topo + primeira página em 3 colunas (manchete grande + 2 secundárias + coluna lateral de boletim cronológico com fios horizontais);
  - `https://www.cancaonova.com/` (inspecionado via Playwright): superbanners horizontais de campanhas entre editorias + bloco *"Palavra dos Fundadores"* com retratos + faixa de sustentação *"Seja Sócio/Benfeitor"*;
  - `21st-dev` (`Blog Grid` #28557, `Split Image Blog List` #28595, `Article With Author Sidebar` #29471): proporção de caderno com matéria-chefe + lista lateral limpa. *(Zero cópia de cores ou estética — 100% identidade Missão Servos.)*
- **Paleta + Fontes (100% Identidade Atual Preservada):**
  - `--gray-bg: #f8f7f3` (fundo papel quente do portal) · `--white: #ffffff` (superfícies de artigos/colunas) · `--surface-warm: #f5f2e8` (blocos de serviço/campanha) · `--black: #111111` (tinta editorial e caderno multimídia) · `--border-light: #e5e2d8` (fios divisórios) · `--yellow: #ffd500` e `--accent-on-light: #8a6500` (destaque institucional WCAG AA).
  - Fontes reais: `Red Hat Display` (manchetes e cadernos) + `Red Hat Text` (leitura, legendas e boletim) + `Georgia` (citação editorial e falas dos fundadores).
- **Quebra de Ritmo + 1 Protagonista por Dobra (`anti-slop.md` §1):**
  - **Faixa 0 — Barra de Programação (`Leve / Utilitária`):** faixa escura fina `#111111` com horários das lives reais e atalho para YouTube/Eventos (não compete com a capa).
  - **Dobra 1 — Primeira Página / Capa Jornalística (`Densa / Híbrida`):** 1 protagonista claro — manchete principal `Caminho de São José` (`MediaCard featured`) à esquerda, 2 destaques empilhados ao centro (`Como é a vida na missão?`, `Conheça os missionários`) e coluna direita com `Boletim da Missão` (4 avisos reais com fios `1px`) + **Anúncio Lateral do Admin (`Seja Benfeitor` com ilustração editorial)**.
  - **Dobra 2 — Carrossel de Campanhas do Admin (`Visual / Respiro`):** `HeroCarousel` com rótulo de editoria discreto (`"Campanhas e Destaques"`), mantendo os 3 banners institucionais (`banner-principal`, `post-pent`, `hallel-2026`) e controles acessíveis.
  - **Dobra 3 — Caderno "Frentes de Missão & Vida Comunitária" + Sidebar "Voz da Missão" (`Leve / Leitura Jornalística`):** grid `8 + 4` com divisor vertical `1px`: à esquerda, matéria-chefe horizontal (*Aonde Mandar Eu Irei — Grupo de Oração*) + 2 artigos clássicos (`JournalCard`: *Hallel* e *Caminho de São José*); à direita, coluna *Voz da Missão* (retratos P&B dos fundadores e comunidade) + box editorial de atendimento (*Fale Conosco* com ilustração editorial).
  - **Dobra 4 — Superbanner Horizontal do Admin (`Respiro / Divulgação Interna`):** `AdminAdBanner` variante `leaderboard` para **Chácara São José · Faça o seu Retiro Conosco** (`/cessao.html`).
  - **Dobra 5 — Caderno Multimídia "Continente Digital & Lives" (`Densa / Escuro Editorial #111111`):** contraste forte de ritmo — editorial digital + faixa de números reais (`20k+`, `10M+`, `5+` com `tabular-nums`) + card de *Bastidores* + grade das 3 transmissões ao vivo (*Bom dia com São José*, *Terço das Famílias*, *XIII Aniversário*).
  - **Dobra 6 — Faixa "Sustente a Obra" + Palavra da Igreja + Redes (`Silenciosa / Institucional`):** bloco horizontal de benfeitoria (`/socio.html`), citação `Evangelii Nuntiandi, 5` em `Georgia` com amplo respiro e barra social.
- **Componentes / Mídia (Assemble-First):**
  - Fotos 100% reais já existentes em `site/src/assets/images/` (otimizadas pelo Astro via `ManagedImage.astro`);
  - 2 ilustrações editoriais minimalistas geradas via `image-generator` (salvas em `site/src/assets/images/home/`);
  - Semânticos HTML5 + Font Awesome 6 (sem `<svg>` manual).

---

## 6. Etapas Verificáveis, Bordas e Segurança

1. **Gerar 2 ilustrações editoriais minimalistas (`image-generator`)** em `site/src/assets/images/home/` -> verificar: leitura visual via `read_file` confirmando estilo limpo, fundo compatível (`#f5f2e8`) e zero texto borrado.
2. **Estender contratos em `site/src/types/content.ts` e estruturar dados reais em `site/src/data/home.ts`** -> verificar: `npm run check` (0 erros de tipo).
3. **Criar os 6 novos componentes editoriais/anúncios (`PortalTickerBar`, `NewsSidebarFeed`, `JournalLeadArticle`, `JournalCard`, `FoundersColumnList`, `AdminAdBanner`)** -> verificar: sem `<svg>` manual, sem níveis de heading pulados (`h1` -> `h2` -> `h3`), links externos com `rel="noopener noreferrer"`.
4. **Atualizar `site/src/pages/index.astro` e consolidar estilos em `site/src/styles/components.css`** -> verificar: responsividade limpa em `1440px`, `768px` e `390px` (sem overflow horizontal, sem quebra de proporção nos anúncios).
5. **Executar Gate Final Completo (`anti-slop.md` §7):**
   - `npm run format` + `npm run check` + `npm test` + `npm run format:check` + `npm run test:e2e`;
   - `npx --yes impeccable detect site/dist-test/index.html` (`exit_code == 0`);
   - Grep de diff confirmando `0` `<svg` e `0` `picsum.photos` adicionados em `site/src/`;
   - Auditoria visual Playwright (`home-desktop.png`, `home-tablet.png`, `home-mobile.png`) inspecionados via `read_file`.
- **Bordas & Segurança:**
  - Zero injeção de HTML não sanitizado (`set:html` proibido);
  - Links externos sempre com `target="_blank" rel="noopener noreferrer"`;
  - Imagens sempre com `alt` descritivo (ou `alt=""` quando puramente decorativas) e `aspect-ratio` travado contra CLS;
  - `HeroCarousel` mantém seletores/ARIA testados em `tests/site.spec.ts` para não introduzir regressão;
  - Em mobile (`<= 960px` / `<= 640px`), a Primeira Página e os Cadernos empilham em 1 coluna com ordem de leitura natural (Manchete -> Destaques -> Boletim -> Anúncio Lateral).

---

## 7. Critérios de Aceite (DoD) e Rollback

- [ ] Execução 100% fiel a este plano (zero desvios sem atualizar este `.md` antes).
- [ ] `astro check` (`0` erros), `vitest` (`17/17`), `prettier` (`OK`), `playwright` (`8/8`), `impeccable detect` (`exit 0`), `0` `<svg`/`picsum.photos` no diff.
- [ ] Inspeção visual confirmada nos 3 viewports (`1440px`, `768px`, `390px`) sem overflow, sem quebra de texto e sem colisão de elementos.
- [ ] Apenas a página Home e seus componentes/estilos/dados foram impactados; módulo `eventos` e demais 7 páginas permanecem intactos.
- **Rollback:** Qualquer reversão parcial ou total pode ser feita com `git checkout -- site/src/pages/index.astro site/src/data/home.ts site/src/types/content.ts site/src/styles/components.css` e remoção dos novos arquivos de componentes/ilustrações listados na Seção 4 (o checkpoint seguro da refatoração está salvo no commit `ddb9049`).
