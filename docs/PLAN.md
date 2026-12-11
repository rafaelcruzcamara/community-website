# Plano de Refatoração Total — Site Missão Servos do Espírito Santo

**Status:** Aguardando aprovação explícita antes da execução  
**Escopo:** Arquitetura, organização de conteúdo, consolidação de CSS, padronização de cards orientados a dados (prontos para futuro painel admin) e organização de mídia  
**Fora de escopo nesta etapa:** Painel admin, autenticação, backend, CMS externo e módulo `eventos` (reservados para fase futura)

---

## 1. O Que, Por Quê e Como (WHAT / WHY / HOW)

### WHAT (O que será feito)
Reestruturar completamente a arquitetura front-end das **8 páginas institucionais** (`index`, `sobre`, `fundacao`, `caminho`, `hallel`, `cessao`, `socio`, `contato`) em Astro estático:
- Separar **100% do conteúdo** em arquivos tipados em `src/data/` (contratos prontos para futuro painel admin);
- Unificar componentes visuais reutilizáveis em `src/components/ui/` e `src/components/sections/` com layout fixo e conteúdo via props;
- Eliminar `legacy-shared.css` (`62,2 KB` / `2.693` linhas / `467 !important`) e os CSS duplicados por página, consolidando um sistema limpo de estilos em `src/styles/`;
- Reorganizar a Arquitetura de Informação (menu principal e rodapé) para expor todas as 8 páginas com clareza;
- Padronizar todas as artes/fotos em **apenas 3 proporções oficiais (`16:9`, `4:3` e `1:1`)** com `aspect-ratio` travado + `object-cover`, organizando imagens em `src/assets/images/` e vídeos em `public/media/videos/`.

### WHY (Por quê — Diagnóstico Real em Disco)
- **CSS inflado e conflitante:** 14 arquivos CSS somando **189,7 KB / 9.926 linhas / 611 `!important`** (`legacy-shared.css` sozinho tem `62,2 KB` e `467 !important`; `sobre.css` tem 3 blocos conflitantes de `.hero-3d`; `caminho.css`, `cessao.css` e `socio.css` carregam centenas de linhas de seletores mortos).
- **Conteúdo acoplado às páginas:** 7 das 8 páginas têm 100% do conteúdo hardcoded no `.astro` (`cessao.astro` 544 linhas, `index.astro` 378, `socio.astro` 293, `sobre.astro` 281, `caminho.astro` 237, `hallel.astro` 197, `contato.astro` 141, `fundacao.astro` 118), dificultando manutenção e impedindo a futura conexão com um painel admin.
- **Lacunas de navegação:** `Chácara/Retiros (cessao)`, `Hallel` e `Contato` não estão acessíveis no menu principal; `Quem Somos` e `Fundação` ficam em lados opostos do logo.
- **Mídia sem padrão de proporção:** `62` imagens em `src/assets/` (`24,40 MB`) + `12` arquivos em `public/legacy/` (`11,97 MB`, sendo 9 `.mp4` com nomes com espaços/typos como `frentre.mp4` e `bosuqe baixo.mp4`), misturando **7+ proporções diferentes**.
- **Saúde atual verificada:**
  - `npm run check`: PASS (61 arquivos, 0 erros)
  - `npm test`: PASS (5 suítes, 17/17 testes)
  - `npm run test:e2e`: PASS (7/7 testes em `dist-test/`)
  - `npm run build` (CMS real): FAIL por timeout de 10s no CMS externo (`https://cms-c5az.onrender.com/api/events`), proteção intencional enquanto o CMS está fora do escopo.

### HOW (Como — Execução Incremental)
Execução em **6 fases seguras (Fase 0 → Fase 5)** com checkpoint Git inicial, migração incremental de layout/CSS/dados/componentes, remoção de arquivos legados apenas após 100% da substituição e validação final via `astro check`, Vitest e Playwright nos 3 viewports (`1440px`, `768px`, `390px`).

---

## 2. Bloco Visual e Arquitetura de Informação (Trava de Identidade)

### Trava de Identidade Visual (Inegociável)
- **100% da identidade atual preservada:**
  - Tokens de cor: `--yellow: #ffd500`, `--accent-on-light: #8a6500`, `--black: #111111`, `--white: #ffffff`, `--gray-bg: #fafafa`, `--dark-bg: #050505` (Caminho e Hallel), `--muted: #595959`, `--muted-dark: #a8a8a8`.
  - Tipografia: `Red Hat Display` (400–900) + `Georgia` nas citações editoriais.
  - Linguagem visual: cards arredondados editoriais, barra centralizada com logo ao meio, clima acolhedor/missionário no modo claro e editorial/urbano nos temas escuros de Caminho e Hallel.
- **PROIBIDO** copiar paleta, tipografia ou estética dos portais de referência.

### Referências Estruturais Analisadas (IA e Fluxos Exclusivamente)
Inspecionadas via Playwright para extrair apenas padrões de organização de informação:
- **Canção Nova (`cancaonova.com`) & Cáritas (`caritas.org.br`):** agrupamento institucional claro (`Quem Somos`, `Fundação/História`, `Missão`) separado de `Frentes de Missão / Áreas de Atuação`.
- **Comunidade Shalom (`comshalom.org`):** menu enxuto em 5–6 polos principais + CTA de sustentação permanente em destaque.
- **Portal A12 (`a12.com`):** separação clara entre institucional, mídia/conteúdo e serviços/espaços ao visitante, refletida nas colunas do rodapé.

### Nova Navegação Principal e Rodapé
Mantendo a simetria visual atual da barra centralizada (`3 itens à esquerda · Logo central · 2 itens + CTA à direita`):

- **Header (Desktop + Mobile):**
  - Esquerda: `Início` (`/`) · `A Missão` *(dropdown acessível: Quem Somos & Carisma `/sobre.html`, Fundação e Fundadores `/fundacao.html`)* · `Frentes e Espaços` *(dropdown acessível: Caminho de São José `/caminho.html`, Hallel `/hallel.html`, Chácara e Retiros `/cessao.html`)*
  - Centro: Logo Missão Servos (`/`)
  - Direita: `Eventos` (`/eventos.html`) · `Contato` (`/contato.html`) · **`Ajude a Obra`** (CTA `/socio.html`)
- **Footer (4 colunas):**
  1. **Marca (`mises.`)** + lema + redes sociais oficiais
  2. **A Missão:** Quem Somos (`/sobre.html`), Carisma (`/sobre.html#carisma`), Fundação (`/fundacao.html`)
  3. **Frentes e Serviços:** Caminho de São José (`/caminho.html`), Hallel (`/hallel.html`), Chácara para Retiros (`/cessao.html`), Agenda e Eventos (`/eventos.html`)
  4. **Participe e Contato:** Seja Benfeitor (`/socio.html`), Fale Conosco (`/contato.html`), WhatsApp e E-mail

### Papel das 8 Páginas Institucionais (URLs `.html` Preservadas)
1. `/` (`index.astro`) — Hub da Missão (carrossel, acessos rápidos, banner retiros, essência, lives/mídia, números, convite a benfeitor e citação)
2. `/sobre.html` — Essência, carisma/missão, vídeo institucional, caminho vocacional, pertenças e CTA vocacional
3. `/fundacao.html` — Origem histórica e cards dos fundadores
4. `/caminho.html` — Retiro itinerante, métricas (`56 km`, `3 dias`), jornada `01 → 02 → 03`, citação e álbum fotográfico
5. `/hallel.html` — Landing jovem do acampamento, galeria mista (fotos/vídeos) e consulta de inscrições
6. `/cessao.html` — Estrutura da chácara para retiros, galeria filtrável com lightbox, FAQ e reserva/mapa
7. `/socio.html` — Galeria de frutos, doação rápida via PIX e cadastro de benfeitor
8. `/contato.html` — Canais oficiais de atendimento (WhatsApp, E-mail e localização)

*(Rotas `/eventos.html`, `/eventos/[slug].astro` e `/inscricao.html` permanecem intocadas para a fase futura.)*

---

## 3. Nova Arquitetura de Pastas (Orientada a Dados / Pronta para Admin)

```text
site/
├── public/
│   ├── media/
│   │   ├── videos/            # 9 .mp4 renomeados em ASCII kebab-case
│   │   └── og/                # og-banner.jpg + favicon.png
│   └── legacy/                # Apenas logo fallback usado por eventos (intocado)
└── src/
    ├── assets/
    │   └── images/            # Imagens locais organizadas por domínio (home, sobre, fundacao, caminho, hallel, chacara, socio)
    ├── types/
    │   ├── content.ts         # Contratos TypeScript de Cards, Banners, Galerias, FAQ, Navegação (prontos p/ futuro admin/CMS)
    │   └── event.ts           # Intocado
    ├── data/
    │   ├── site.ts            # Marca, contatos, CNPJ PIX, redes sociais, SEO padrão
    │   ├── navigation.ts      # Estrutura de Header e Footer
    │   ├── home.ts            # Todos os blocos e cards da Home
    │   ├── sobre.ts           # Hero, mosaico, vídeo, vocacional, pertenças e CTA
    │   ├── fundacao.ts        # História e fundadores
    │   ├── caminho.ts         # Hero, estatísticas, capítulos, citação e álbum
    │   ├── hallel.ts          # Hero, faixas, galeria bento e CTA
    │   ├── cessao.ts          # Hero, estrutura, galeria filtrável, FAQ e CTA/mapa
    │   ├── socio.ts           # Carrossel de frutos, PIX e metadados do formulário
    │   └── contato.ts         # Canais de atendimento
    ├── layouts/
    │   └── SiteLayout.astro   # Layout único (Head/SEO, Header, <main>, Footer, fallback <noscript>)
    ├── components/
    │   ├── layout/            # Header.astro, Footer.astro
    │   ├── ui/                # ManagedImage.astro, ButtonLink.astro, IconButton.astro, SectionHeader.astro, MediaCard.astro
    │   ├── sections/          # HeroCarousel.astro, BannerCta.astro, StatsBand.astro, MediaGallery.astro, FaqAccordion.astro, StoryTimeline.astro, FoundersGrid.astro, PixCard.astro, SocialBar.astro
    │   └── events/            # Intocado
    ├── lib/                   # Módulos TS tipados (nav, carousel, counters, cessao-gallery, socio-page, video-autoplay, card-links)
    ├── pages/                 # 8 páginas curtas (~30–70 linhas cada) compondo sections + data
    └── styles/
        ├── tokens.css         # Paleta, tipografia, raios, espaçamentos, proporções
        ├── base.css           # Reset, acessibilidade, tabular-nums, reduced-motion
        ├── components.css     # Header, Footer, botões, cards e seções reutilizáveis
        └── themes/            # Variações temáticas isoladas (caminho-dark.css, hallel-urban.css)
```

### Preparação para o Futuro Painel Admin
- Todo card/seção consome um contrato estrito definido em `src/types/content.ts` (título, subtítulo/badge, texto, imagem, label do botão, link e `external`).
- O **layout visual permanece fixo nos componentes**; na fase futura do admin/CMS, basta trocar a fonte de `src/data/*.ts` por leitura de API/JSON mantendo exatamente os mesmos componentes.
- Consolidação de CSS reduzirá os atuais ~190 KB / 9.926 linhas / 611 `!important` para ~35–45 KB limpos sem trocar de stack nem adicionar dependências pesadas.

---

## 4. Estratégia de Imagens e Mídia (Agora vs. Futuro Admin)

- **Agora (site estático):**
  - Manter as `62` imagens locais (`24,40 MB`) organizadas em `src/assets/images/` e processadas pelo pipeline `<Image />` do Astro (WebP responsivo, `widths`/`sizes`, `width`/`height` explícitos, `fetchpriority="high"` nos heroes e `loading="lazy"` abaixo da dobra).
  - Mover os `9` vídeos `.mp4` (`11,54 MB`) para `public/media/videos/` com nomes limpos em kebab-case.
- **Futuro (quando o painel admin existir):**
  - Adotar armazenamento externo dedicado para uploads do admin: **Cloudflare R2** (sem cobrança de egress, ideal para fotos e `.mp4`) + **Cloudflare Images** ou **Cloudinary** (conversão automática para WebP/AVIF e redimensionamento na URL).
  - O componente `ManagedImage.astro` já nascerá aceitando tanto `ImageMetadata` (local) quanto `{ src: string; alt: string }` (URL externa), sempre com `aspect-ratio` travado e `object-fit: cover`.

---

## 5. Padrão Oficial de Medidas dos Cards (Guia para Produção de Artes)

Todas as artes do site ficam padronizadas em **apenas 3 proporções oficiais (`16:9`, `4:3` e `1:1`)**:

| Tipo de Card / Seção | Proporção (`aspect-ratio`) | Exportação Recomendada (px) | Comportamento no CSS | Zona Segura (evitar corte de rostos/textos) | Formato e Peso Máximo |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **1. Hero Carrossel e Banners Horizontais** *(Topo da Home, Banner Retiros, CTA Vocacional, CTA Chácara)* | **`16:9`** | **`1600 × 900 px`** | `aspect-ratio: 16 / 9; object-fit: cover; object-position: center;` | Manter textos/logos nos **75% centrais** (margem segura de **12% nas laterais** e **15% no rodapé**, reservado para controles/badges) | `.webp` ou `.jpg` (qualidade 82–85%) — **máx. 250 KB** |
| **2. Cards Padrão, Lives, Galeria da Chácara e Vídeos** *(Cards horizontais da Home, Lives, Galeria Cessão, Vídeos)* | **`16:9`** | **`1200 × 675 px`** | `aspect-ratio: 16 / 9; object-fit: cover; object-position: center 25%;` | Evitar texto nos **25% inferiores** (área do título/gradiente escuro sobre a foto) e manter rostos no terço superior/central | `.webp` ou `.jpg` — **máx. 180 KB** *(vídeos `.mp4` H.264 720p sem áudio até **2 MB**)* |
| **3. Cards Editoriais, Pessoas, Frentes e História** *(Frentes na Home, Fundadores, Pertenças em Sobre, Capítulos do Caminho, Carrossel Sócio)* | **`4:3`** | **`1200 × 900 px`** | `aspect-ratio: 4 / 3; object-fit: cover; object-position: center 20%;` | Manter cabeças/rostos abaixo dos **12% do topo** e acima dos **22% inferiores**; recortes transparentes com margem mínima de **8%** nas bordas | `.webp` ou `.jpg` — **máx. 180 KB** *(recortes transparentes: `.webp` lossless/90 ou `.png` até **250 KB**)* |
| **4. Cards Quadrados, Bento Compacto, Logo e QR Code** *(Logo do Header, QR Code PIX, tiles quadrados Hallel/álbum)* | **`1:1`** | **`800 × 800 px`** *(Logo: `512 × 512 px`; QR Code: `600 × 600 px`)* | `aspect-ratio: 1 / 1; object-fit: cover;` *(Logo e QR Code: `object-fit: contain;`)* | Margem interna mínima de **10%** em toda a volta (QR Code obrigatório com borda branca de **10%**) | `.webp` até **120 KB** *(QR Code sempre `.png` sem perda)* |

> **Garantia de estabilidade para o futuro admin:** como todos os cards terão `aspect-ratio` fixo + `object-fit: cover`, qualquer imagem enviada fora da medida exata manterá o grid perfeitamente alinhado, sem quebrar alturas nem deslocar o layout.

---

## 6. Fases de Execução Seguras

### Fase 0 — Checkpoint de Segurança no Git
- Commitar o estado atual validado (melhorias de UX/UI da rodada anterior + este `docs/PLAN.md`) como ponto limpo de restauração antes de mover/refatorar arquivos.

### Fase 1 — Sistema de Estilos, Layout Base e Navegação
- Criar `src/styles/{tokens,base,components}.css` e `src/styles/themes/{caminho-dark,hallel-urban}.css`.
- Criar `src/types/content.ts`, `src/data/site.ts` e `src/data/navigation.ts`.
- Refatorar `Header.astro` e `Footer.astro` em `src/components/layout/` alimentados por `navigation.ts`.

### Fase 2 — Componentes Orientados a Dados e Extração das 8 Páginas
- Criar `ManagedImage.astro`, `SectionHeader.astro`, `MediaCard.astro` e as seções reutilizáveis em `src/components/sections/` seguindo as 3 proporções oficiais.
- Extrair 100% do conteúdo hardcoded para `src/data/{home,sobre,fundacao,caminho,hallel,cessao,socio,contato}.ts`.
- Reescrever as 8 páginas em `src/pages/` para composição limpa (~30–70 linhas cada), preservando URLs e aparência.

### Fase 3 — Reorganização de Imagens e Vídeos
- Mover imagens para `src/assets/images/{home,sobre,fundacao,caminho,hallel,chacara,socio}/` com nomes ASCII padronizados.
- Mover os 9 `.mp4` para `public/media/videos/` (corrigindo typos como `frentre.mp4` → `entrada-principal.mp4`, `bosuqe baixo.mp4` → `bosque-baixo.mp4`, `WhatsApp Video...mp4` → `hallel-encontro.mp4`) e `og-banner.jpg` para `public/media/og/`.

### Fase 4 — Limpeza Segura de Arquivos Mortos e Legados
**Arquivos/pastas a remover após migração completa das 8 páginas:**
- `site/src/styles/legacy-shared.css`
- `site/src/styles/global.css` (substituído por `tokens.css` + `base.css` + `components.css`)
- `site/src/styles/pages/{index,sobre,fundacao,caminho,hallel,cessao,socio,contato}.css`
- `site/src/styles/components/{header,footer,button-link}.css` (absorvidos em `components.css` ou escopados nos componentes)
- Componentes antigos da Home substituídos em `site/src/components/home/`
- Pasta vazia `site/public/legacy-css-backup/` e pastas esvaziadas `site/public/legacy/{chacara,hallel}/`
- *(Mantidos intocados para a fase futura: `eventos.astro`, `eventos/[slug].astro`, `eventos.css`, `src/components/events/*`, `src/services/events*`, `public/legacy/img/download-removebg-preview.png`.)*

### Fase 5 — Validação Completa
- Executar `npm run check`, `npm test`, `npm run format:check` e `npm run test:e2e`.
- Validar no Playwright em **`1440px`, `768px` e `390px`** todas as 8 páginas: screenshots visuais, `0` erros no console, `0` imagens quebradas, `0` overflow/cortes horizontais, contraste WCAG AA e funcionamento de dropdowns, menu mobile, carrosséis, galeria/lightbox, FAQ, cópia PIX e formulário.

---

## 7. Critérios de Aceite (DoD)
- [ ] Checkpoint Git limpo antes de iniciar a Fase 1.
- [ ] 100% da identidade visual atual preservada (paleta, tipografia, clima e propósito).
- [ ] Todas as 8 páginas acessíveis pelo menu principal e pelo rodapé, com URLs `.html` preservadas.
- [ ] 100% dos cards e conteúdos das 8 páginas extraídos para `src/data/` com tipagem estrita pronta para futuro admin.
- [ ] `legacy-shared.css` eliminado; 0 arquivos mortos ou pastas vazias restantes.
- [ ] Todos os cards obedecendo estritamente às 3 proporções oficiais (`16:9`, `4:3`, `1:1`) com `aspect-ratio` + `object-cover`.
- [ ] `astro check`, Vitest, Prettier e Playwright E2E + auditoria visual 3 viewports aprovados com `0` erros.
