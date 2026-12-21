# Catálogo de Componentes (Padrão Home)

Todos os componentes vivem em `site/src/components/`. Os contratos TypeScript estão em `site/src/types/content.ts`.

---

## 1. Header / Navbar

- **Arquivo:** `site/src/components/layout/Header.astro`
- **Estilos:** `site/src/styles/components.css` (Seção 1)
- **Script:** `site/src/lib/nav.ts`
- **Regras visuais:**
  - `background: transparent` — herda exatamente a cor de fundo da página (`--gray-bg` no claro, `--dark-bg` no escuro).
  - **Sem barra superior preta e sem linhas divisórias** entre logo, links e banner.
  - **Masthead centralizado:** 4 ícones sociais pequenos (`22×22px`, `0.72rem`) imediatamente acima da **`logo 2.png`** (`clamp(96px, 8.2vw, 122px)` desktop; `46px` mobile; `40px` em `<= 380px`). Sem texto ao lado da logo.
  - **Barra de navegação:** `width: min(100%, 1140px)` com `justify-content: space-between` e `gap: clamp(28px, 3.6vw, 56px)`.
  - `Ajude a Obra` fica integrado à mesma linha de textos (sem caixa/botão), em peso `600` e cor `--nav-cta-ink`.
  - Hover / ativo / dropdown aberto: apenas escurecimento para `--nav-ink` + `text-decoration: underline` (`text-underline-offset: 9px`, `text-decoration-thickness: 1.5px`).
  - **Dropdowns (`<details data-nav-dropdown>`):** superfície `--nav-surface`, borda `1px solid var(--nav-menu-border)`, `border-radius: var(--radius-md)` (`5px`), sombra suave flutuante, título `0.96rem / 600` + descrição `0.85rem / 400`.
  - **Respiro:** `margin-bottom: 44px` desktop (`28px` mobile).
  - **Contratos obrigatórios:** exatamente **1 `<nav data-mises-nav>`** no DOM; `data-mises-nav-toggle` com `aria-label="Abrir menu"` e `aria-expanded`; no mobile (`<= 860px`), `.mises-nav` deve manter `display: flex; flex-direction: column;`.

---

## 2. Cabeçalho de Seção (`.portal-section-head`)

- **Estilos:** `site/src/styles/components.css` (Seção 6)
- **Estrutura:**
  ```html
  <div class="portal-section-head">
    <h2 class="portal-section-head__title">Viva a Missão Servos</h2>
    <a href="/sobre.html" class="portal-section-head__link">
      Conheça nossa essência
    </a>
  </div>
  ```
- **Regras:**
  - Alinhamento horizontal (`space-between`), título à esquerda e link secundário à direita.
  - **Sem linha divisória** acima ou abaixo.
  - **Sem seta** no link secundário (hover com cor `--accent-on-light` + underline limpo).
  - Em `<= 640px`, empilha alinhado à esquerda (`gap: 8px`).

---

## 3. ShowcaseCard (Card-Base de `ref/`)

- **Arquivo:** `site/src/components/ui/ShowcaseCard.astro`
- **Estilos:** `site/src/styles/pages/home.css`
- **Props principais:** `ShowcaseCardData` (`title`, `subtitle`, `image`, `alt`, `objectPosition`, `slides?`, `href`, `external?`, `ariaLabel?`) + `featured?`, `stretch?`, `compact?`, `priority?`.
- **Anatomia visual:**
  - Foto em cobertura total (`object-fit: cover`), `border-radius: var(--radius-md)` (`5px`), fundo `#000000`.
  - Degradê inferior de 4 paradas garantindo legibilidade total do texto sem escurecer rostos no topo.
  - Legenda centralizada na base: **título uppercase `800` branco** + **linha fina `1px` branca (`rgba(255,255,255,0.72)`)** + **subtítulo uppercase `400` amarelo (`--yellow`) com tracking `0.28em–0.42em`**.
  - Em grid de 3 colunas (`.portal-editorial-grid .showcase-card`), usar `aspect-ratio: 16 / 10` para preservar rostos acima do degradê.
  - Suporta crossfade silencioso via `slides` (`src/lib/card-carousel.ts`, respeita `prefers-reduced-motion`).

---

## 4. Cards com Texto Abaixo da Foto (`JournalCard` e `LiveVideoCard`)

Padrão **unificado** para qualquer card cuja legenda fique fora/abaixo da imagem:

- **Arquivos:**
  - `site/src/components/ui/JournalCard.astro` (`JournalArticleData`: `title`, `meta?`, `summary?`, `image`, `alt`, `objectPosition?`, `href`, `external?`)
  - `site/src/components/ui/LiveVideoCard.astro` (`LiveVideoCardData`: `title`, `meta`, `image`, `alt`, `href`, `external?`)
- **Estilos:** `site/src/styles/pages/home.css`
- **Regras visuais (idênticas nos dois):**
  - Mídia: `aspect-ratio: 16 / 9`, `border-radius: var(--radius-md)` (`5px`), sem badge/play sobreposto, sem borda de caixa.
  - Texto (`.journal-card__body` / `.live-video-card__body`): `padding: 18px 10px 4px`, centralizado, `gap: var(--space-2xs)` (`8px`).
  - Título: `1.04rem`, peso `700`, `line-height: 1.32`, `letter-spacing: -0.015em`, cor `--black` (hover `--accent-on-light`).
  - Metadado (`meta`): `0.72rem`, peso `500`, `letter-spacing: 0.16em`, `uppercase`, cor `--accent-on-light`.
  - **Proibido:** linha divisória entre título e metadado, ícone inline no texto e parágrafo longo sob cards em grade de 2–3 colunas.

---

## 5. Splits Horizontais (Foto + Texto Lado a Lado)

Usados em **3 blocos da Home**:

1. **Matéria-chefe do Caderno:** `site/src/components/sections/JournalLeadArticle.astro`
2. **Continente Digital:** inline em `site/src/pages/index.astro` (`.portal-digital-lead`)
3. **Sustente a Obra / Benfeitor:** inline em `site/src/pages/index.astro` (`.portal-benefactor`)

- **Regras visuais:**
  - Grid `minmax(0, 1.08fr) minmax(0, 1fr)` com **`gap: 44px`** (`align-items: center`).
  - Imagem à esquerda em `aspect-ratio: 16 / 10`, `border-radius: var(--radius-md)` (`5px`).
  - Conteúdo à direita alinhado à esquerda no desktop (`gap: 18px`, `line-height: 1.76`).
  - **Sem linhas divisórias** acima de métricas, notas ou links.
  - Em `<= 960px` (quando a imagem empilha acima do texto), o texto e as ações centralizam automaticamente.
  - Botões sem ícones ou setas na frente.

---

## 6. Coluna Lateral do Caderno (`NewsSidebarFeed` + `PortalScheduleCard`)

Layout em `.portal-journal`: `grid-template-columns: minmax(0, 1fr) 320px; gap: 44px; align-items: stretch;`.

### Lista de Cima — Boletim da Missão (`NewsSidebarFeed.astro`)
- **Sem cor de fundo**, sem padding de caixa, sem borda externa e **sem tags na direita**.
- Título `.portal-rail-title`: `1.05rem`, peso `800`, `margin-bottom: var(--space-sm)`.
- Itens: divisória interna sutil `rgba(20, 18, 12, 0.08)`, `padding: 14px 0`, texto `0.94rem / 600` (`var(--font)`).

### Lista de Baixo — Programação e Casa (`PortalScheduleCard.astro`)
- Card escuro `#111111` (`--black`), `border-radius: var(--radius-md)` (`5px`), `padding: 28px 26px`.
- Título branco com a mesma tipografia do Boletim (`1.05rem / 800`), sublinhado por uma linha fina branca `1px` (`rgba(255, 255, 255, 0.35)`).
- Itens com `padding: 14px 0` e texto `0.94rem / 600` (mesmo ritmo do Boletim). Campo `when` é renderizado apenas se não estiver vazio; **sem ícones** à esquerda ou à direita.
- **Alinhamento de base:** `.portal-schedule` usa `flex: 1 1 auto` e `.portal-schedule__footer` usa `margin-top: auto` para alinhar exatamente a base do card escuro com a base do banner `frentesBannerAd` (em `<= 1120px`, volta ao fluxo natural).

---

## 7. AdminAdBanner (Espaços de Propaganda)

- **Arquivo:** `site/src/components/ui/AdminAdBanner.astro`
- **Contrato:** `AdminAdSlotData` (`format`, `image`, `alt`, `ariaLabel`, `href`, `external?`, `objectPosition?`).
- **Acabamento:** 100% imagem limpa, `border-radius: var(--radius-md)` (`5px`), **sem borda, sem sombra e sem texto sobreposto**.

| `format` | Proporção (`aspect-ratio`) | Uso típico |
| :--- | :---: | :--- |
| `leaderboard` | `3 / 1` | Banner horizontal largo entre seções (ex.: Retiros, Hallel, Vida Fraterna). |
| `wide` | `9 / 4` | Par de banners horizontais lado a lado. |
| `portrait` | `4 / 5` | Banner vertical na coluna lateral (entre Boletim e Programação). |
| `rect` | `16 / 9` | Banner retangular lateral. |
| `square` | `1 / 1` | Banner quadrado. |

---

## 8. Citação Institucional (`.quote-band--portal`)

- **Estilos:** `site/src/styles/pages/home.css`
- Fundo `#111111`, `border-radius: var(--radius-md)` (`5px`), padding amplo `clamp(52px, 6vw, 84px) clamp(28px, 5vw, 64px)`.
- **Sem ícone de aspas.**
- Texto com destaque pontual em `.text-yellow` (`--yellow`), seguido de uma **linha fina branca `1px` (`.quote-band__rule`, `min(220px, 60%)`)** e `<cite>` em `--yellow`, peso `500`, tracking `0.28em`, caixa alta.

---

## 9. Botões Padronizados (`.ui-button`)

- **Estilos:** `site/src/styles/components.css` (Seção 3)
- **Especificação única:** `Montserrat` (`var(--font)`), peso **`600`** em todas as variantes (incluindo `.ui-button--yellow`), caixa alta com `letter-spacing: 0.14em`, `line-height: 1.1`, `min-height: 44px` e `border-radius: var(--radius-md)` (`5px`).
- **Tamanhos:**
  - `sm`: `padding: 10px 18px; font-size: 0.72rem;`
  - `md` (padrão): `padding: 12px 26px; font-size: 0.78rem;`
  - `lg`: `padding: 15px 32px; font-size: 0.84rem;`
- Botões de ação da Home (`.portal-benefactor__cta` e `.portal-benefactor__secondary`) seguem a mesma especificação exata de fonte, peso, tracking e padding.

---

## 10. BannerCta (Padrão `ref/` ShowcaseCard)

- **Arquivo:** `site/src/components/sections/BannerCta.astro`
- **Estilos:** `site/src/styles/components.css` (Seção 7)
- **Variante `centered`:** replica a estrutura visual do card de referência:
  - Fundo `#000000`, `border-radius: 5px`, conteúdo centralizado vertical e horizontalmente (`justify-content: center`).
  - Degradê vertical de 4 paradas centralizado (`0.24` → `0.54` → `0.72` → `0.88`) preservando contraste WCAG AA no centro da foto.
  - Título único em branco, caixa alta, `Montserrat 800`, `clamp(1.42rem, 2.25vw, 1.98rem)`, `letter-spacing: -0.01em`, com `text-shadow` sutil.
  - Linha fina branca `1px` (`.banner-cta__rule`, `width: min(90%, 460px)`, `rgba(255, 255, 255, 0.72)`).
  - Descrição opcional e ações padronizadas com `.ui-button`.

---

## 11. Footer Institucional

- **Arquivo:** `site/src/components/layout/Footer.astro`
- **Estilos:** `site/src/styles/components.css` (Seção 2)
- Fundo `#111111`, `border-radius: 0`, `margin-top: var(--space-2xl)` (`88px`).
- **Logo institucional ampliada:** `logo 2.png` em `height: clamp(88px, 7.6vw, 112px)` no desktop e `76px` no mobile (`<= 640px`), servida com `widths={[320, 560]}` para nitidez em telas HiDPI.
- 4 colunas (marca + redes sociais + 3 colunas de links vindas de `site/src/data/navigation.ts`).
- Links de texto (incluindo WhatsApp e e-mail) sem ícones na frente; cores secundárias via `var(--muted-dark)`.

---

## 12. Carrossel Fotográfico Silencioso (`/socio.html`)

- **Arquivo:** `site/src/pages/socio.astro` (`.donation-carousel`)
- **Script:** `site/src/lib/carousel.ts`
- Transição automática por crossfade silencioso (`5s`), pausando ao passar o mouse, focar ou ocultar a aba, e respeitando `prefers-reduced-motion: reduce`.
- **Sem botões ou bolinhas de navegação** abaixo/sobre a imagem (fotografia 100% limpa).
