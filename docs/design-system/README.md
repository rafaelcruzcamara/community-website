# Design System — Missão Servos do Espírito Santo

Fonte única de verdade visual e estrutural do site da **Missão Servos do Espírito Santo**. Todo ajuste, seção ou página nova deve seguir rigorosamente os padrões definidos nesta pasta.

## Princípio Visual Central

Toda a linguagem do site nasce dos **3 cards principais de referência** (`ShowcaseCard`, registrados em `ref/Captura de tela 2026-12-12 145708.png`):

- **Fotografia protagonista e limpa**, sem badges flutuantes, botões sobrepostos ou ruído visual.
- **Geometria reta e contida:** cantos padronizados em **`5px`** (`--radius-sm/md/lg/xl`).
- **Paleta institucional quente e de alto contraste:** papel quente `#f8f7f3` (`--gray-bg`), preto `#111111` (`--black`), branco `#ffffff` (`--white`) e amarelo `#ffd500` (`--yellow`, com `--accent-on-light: #8a6500` para contraste WCAG AA sobre fundo claro).
- **Tipografia única:** **`Montserrat`** (`400–900`) em todo o site.
- **Assinatura editorial:** títulos firmes em peso `700–900` e rótulos/metadados curtos em caixa alta espaçada (`0.14em–0.28em`, peso `500–600`).

## Índice

- [tokens.md](./tokens.md) — Cores, contraste, tipografia, raios e escala oficial de espaçamento (`site/src/styles/tokens.css`).
- [motion.md](./motion.md) — Tokens de movimento, revelação progressiva na rolagem (`data-reveal`), micro-interações e acessibilidade (`site/src/styles/motion.css`, `site/src/lib/motion.ts`).
- [components.md](./components.md) — Anatomia e regras de cada componente da Home e do layout compartilhado.
- [layout-and-pages.md](./layout-and-pages.md) — Arquitetura CSS modular, breakpoints, acessibilidade, criação de novas páginas e verificadores.

## Regras Invioláveis (Zero AI Slop)

1. **Sem linhas divisórias entre seções.** Separe dobras usando exclusivamente a escala `--space-*` (`--space-2xl: 88px` desktop, `--space-xl: 56px` mobile).
2. **Sem setas decorativas em textos, links ou botões.** Não usar `fa-arrow-right` nem `fa-arrow-down` em links de seção, cards ou CTAs. Manter apenas `fa-arrow-left` em botões funcionais de *Voltar* e as setas de navegação do lightbox.
3. **Sem ícones na frente de textos/botões e sem ícones inline nos textos abaixo de cards.** Os textos de `JournalCard`, `LiveVideoCard`, `JournalLeadArticle`, `PortalScheduleCard`, `Footer` e botões são tipografia pura.
4. **Sem ícones decorativos clichês ou efeitos artificiais.** Proibidos `fa-quote-left`, `fa-heart` em legendas, `fa-comments`, badges de play com `backdrop-filter` sobre miniaturas e losangos/bolinhas sob links.
5. **Sem sombras pesadas em cards estáticos.** Sombras são restritas a elementos flutuantes reais (dropdown do header e lightbox).
6. **Sem `<svg>` escrito à mão em `src/`.** Ícones funcionais usam o Font Awesome já carregado (somente onde há função real: hambúrguer, chevron, redes sociais, lightbox, `+` do FAQ); fotos e logo usam `<Image>` / `<ManagedImage>`.
7. **Sem fontes ou raios fora do sistema.** Apenas `Montserrat` (`Georgia` restrita a citações editoriais via `--font-serif`) e `5px` nos blocos/controles (`0` no rodapé, `50%` somente em avatares circulares e botões redondos funcionais).
8. **Sem badges ou kickers acima de títulos ou sobre fotos.** Não exibir etiquetas, pílulas, rótulos `kicker` ou selos flutuantes acima de títulos ou sobre imagens.

## Checklist Rápido Antes de Publicar Qualquer Mudança Visual

- [ ] Usa apenas tokens de `site/src/styles/tokens.css` (sem hexadecimais, `border-radius`, durações ou curvas soltas).
- [ ] Respeita o sistema de movimento em `docs/design-system/motion.md` (`html.motion-ready`, sem `data-reveal` em hero/LCP, `prefers-reduced-motion: reduce`).
- [ ] Não adicionou linha divisória entre seções, seta decorativa nem ícone inline em texto/card.
- [ ] Respeita a fonte `Montserrat` e `tabular-nums` em números/métricas/datas.
- [ ] Mantém contraste WCAG AA (`--accent-on-light` sobre claro, `--yellow` sobre escuro).
- [ ] Links externos `target="_blank"` incluem `rel="noopener noreferrer"`.
- [ ] Conteúdo separado em `src/data/*.ts` com tipagem em `src/types/content.ts`.
- [ ] Estilos específicos colocados em `src/styles/pages/<pagina>.css` (não inflar `components.css`).
- [ ] Verificadores passando: `npm run format:check`, `npm test`, `npm run check` e `npm run test:e2e`.
