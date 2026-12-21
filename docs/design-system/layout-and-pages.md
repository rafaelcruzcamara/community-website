# Layout, Arquitetura CSS e Páginas

## 1. Arquitetura CSS Modular

Ordem de carregamento no build Astro:

```text
site/src/styles/
├── tokens.css              # Global (SiteLayout) — cores, Montserrat, raios (5px), escala --space-*, tokens de movimento
├── base.css                # Global (SiteLayout) — reset, acessibilidade, skip-link, .brand-mark
├── motion.css              # Global (SiteLayout) — sistema editorial de movimento (html.motion-ready + [data-reveal] + micro-interações)
├── components.css          # Global (SiteLayout) — Header, Footer, botões, carrossel base, cabeçalho de seção, BannerCta, SocialBar
├── pages/
│   ├── home.css            # Importado só em src/pages/index.astro
│   ├── fundacao.css        # Importado só em src/pages/fundacao.astro
│   ├── sobre.css           # Importado só em src/pages/sobre.astro
│   ├── cessao.css          # Importado só em src/pages/cessao.astro
│   ├── socio.css           # Importado só em src/pages/socio.astro
│   ├── contato.css         # Importado só em src/pages/contato.astro
│   └── eventos.css         # Importado só em src/pages/eventos.astro e eventos/[slug].astro
└── themes/
    ├── caminho-dark.css    # Tema escuro de src/pages/caminho.astro
    └── hallel-urban.css    # Tema escuro urbano de src/pages/hallel.astro
```

**Regra de manutenção:** estilos exclusivos de uma página ficam sempre em `src/styles/pages/<pagina>.css`. Só adicione algo em `components.css` se for realmente reutilizado em 2+ páginas.

## 2. Separação Conteúdo × Layout

- **Contratos:** `site/src/types/content.ts` (prontos para futura integração com painel admin/CMS).
- **Dados:** `site/src/data/<pagina>.ts` (imagens locais importadas de `src/assets/images/` e otimizadas em WebP via `<ManagedImage />` / `<Image />`).
- **Vídeos e OG:** arquivos públicos em `site/public/media/`.
- **Módulo de eventos:** `site/src/services/events.ts` (consulta o CMS no build, valida URLs/datas e interrompe o build em erro para nunca publicar agenda incompleta).

## 3. Breakpoints Oficiais

| Largura | Comportamento |
| :--- | :--- |
| `<= 1120px` | `.portal-journal` vira coluna única; coluna lateral (`.portal-journal__rail`) vira grade de 2 colunas com altura natural (`align-items: start; height: auto`). |
| `<= 960px` | Grades de 2 e 3 colunas viram 1 coluna; splits horizontais empilham foto acima do texto e centralizam o corpo/ações; `ShowcaseCard` usa `aspect-ratio: 4 / 3`. |
| `<= 860px` | Navbar colapsa para barra mobile (`hambúrguer + logo 2.png centralizada`); dropdowns abrem inline; ícones sociais vão para o rodapé do menu aberto. |
| `<= 640px` | `.portal-stack` reduz de `88px` para `56px` (`--space-xl`); cabeçalhos `.portal-section-head` empilham à esquerda; botões de CTA ocupam `100%` quando em coluna. |
| `<= 380px` | Logo mobile reduz para `40px` de altura garantindo folga lateral. |

## 4. Como Criar Uma Nova Página ou Seção

1. Defina ou reutilize os tipos em `site/src/types/content.ts`.
2. Coloque textos e imagens reais em `site/src/data/<pagina>.ts`.
3. Crie a página em `site/src/pages/<pagina>.astro` usando `<SiteLayout title="..." active="...">` e `<div class="mises-container portal-stack">`.
4. Monte as seções em `<section class="portal-band">` usando componentes existentes (`ShowcaseCard`, `JournalCard`, `LiveVideoCard`, `JournalLeadArticle`, `AdminAdBanner`, `BannerCta`, `SocialBar`).
5. Se precisar de estilos exclusivos, crie `site/src/styles/pages/<pagina>.css` usando somente tokens de `tokens.css` e importe no `.astro`.
6. Atualize `site/src/data/navigation.ts` e `site/src/pages/sitemap.xml.ts` se a rota for pública.

## 5. Acessibilidade e Progressive Enhancement

- **Sem JavaScript (`<noscript>`):** carrosséis e menu principal permanecem acessíveis e visíveis (`data-nav-ready` só é adicionado via JS); `motion-ready` nunca é ativada, garantindo `opacity: 1` em todos os blocos `[data-reveal]`.
- **Movimento reduzido:** controlado por `site/src/lib/motion.ts` e `site/src/styles/motion.css`; respeitar sempre `prefers-reduced-motion: reduce` em transições, revelações, carrosséis e contadores.
- **Teclado e foco:** `:focus-visible` visível em todos os controles; `Esc` fecha dropdowns, menu mobile e lightbox devolvendo o foco ao gatilho.
- **Imagens:** `alt` descritivo em conteúdo e `loading="eager"` + `fetchpriority="high"` apenas no LCP (logo da navbar e primeiro slide/hero).

## 6. Verificação Obrigatória (`site/`)

```powershell
npm run format:check   # Prettier
npm test               # Vitest (unitários)
npm run check          # Astro check (tipos e templates)
npm run test:e2e       # Playwright (build fail-closed + 8 testes no Chromium em dist-test/)
```
