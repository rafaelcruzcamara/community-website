# Sistema de Movimento (Motion Design System)

Espelho direto de [`site/src/styles/tokens.css`](../../site/src/styles/tokens.css), [`site/src/styles/motion.css`](../../site/src/styles/motion.css) e [`site/src/lib/motion.ts`](../../site/src/lib/motion.ts).

## 1. Princípio: Calma Editorial (Zero Bounce)

O movimento da **Missão Servos** reforça a leitura, a hierarquia e a sensação de papel/revista fotográfica — nunca compete com a fotografia nem com o conteúdo.

- **Contenção física:** desaceleração suave (`--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)`), sem quique (*bounce*), sem *overshoot* elástico.
- **Revelação uma única vez:** blocos entram uma vez durante a rolagem e permanecem estáveis (`observer.unobserve`).
- **Progressive Enhancement estrito:** sem JavaScript ou com `prefers-reduced-motion: reduce`, 100% do conteúdo nasce e permanece visível (`opacity: 1`).

## 2. Tokens Oficiais de Movimento

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--ease-editorial` | `cubic-bezier(0.22, 1, 0.36, 1)` | Curva oficial para revelações, menus, zooms sutis e resposta de linha. |
| `--ease-subtle` | `cubic-bezier(0.4, 0, 0.2, 1)` | Transições neutras de cor e opacidade secundárias. |
| `--ease` | `var(--ease-editorial)` | Alias retrocompatível. |
| `--duration-instant` | `120ms` | Feedback tátil de clique (`:active`). |
| `--duration-fast` | `160ms` | Hover/focus de links, botões, bordas e abertura de dropdowns. |
| `--duration-base` | `220ms` | Abertura de FAQ, lightbox, indicadores de carrossel e setas. |
| `--duration-media` | `520ms` | Zoom sutil em fotos (`1.02`–`1.03`), crossfade de carrosséis e expansão da linha `1px`. |
| `--duration-reveal` | `560ms` | Entrada de seções e cards na rolagem (`[data-reveal]`). |
| `--duration-rule` | `620ms` | Desenho horizontal da linha fina `1px` (`[data-reveal="rule"]`). |
| `--motion-y-sm` | `10px` | Deslocamento vertical curto reservado a micro-elementos. |
| `--motion-y-md` | `16px` | Deslocamento vertical padrão para `[data-reveal="up"]`. |
| `--motion-stagger` | `55ms` | Cadência entre irmãos dentro de `[data-reveal-group]` (limitada a 5 passos = `275ms` máx.). |

## 3. Padrões Declarativos de Revelação (`data-reveal`)

| Atributo | Comportamento | Onde Usar |
| :--- | :--- | :--- |
| `data-reveal="up"` | `opacity: 0 → 1` e `translate3d(0, 16px, 0) → 0` | Cabeçalhos de dobra, cards, splits horizontais, listas de pilares/canais, blocos de narrativa. |
| `data-reveal="fade"` | `opacity: 0 → 1` sem deslocamento | Banners `AdminAdBanner`, `BannerCta`, blocos de citação escuros, vídeo institucional e container da galeria `#galeria`. |
| `data-reveal="rule"` | `scaleX(0) → 1` a partir do centro (+`120ms` delay) | Assinatura de linha fina `1px` em citações e `BannerCta` centralizados. |
| `data-reveal-group` | Aplica `--reveal-delay` progressivo (`55ms`, máx. `275ms`) nos filhos `[data-reveal]` | Grids de cards (`.home-featured-grid`, `.portal-journal__grid`, `.portal-editorial-grid`, `.founders-grid`, `.socio-pillars`, `.contato-channels`, `.events-grid`, linhas de álbum). |

### Regras Invioláveis de Uso

1. **Nunca esconder o LCP / Hero acima da dobra:** não aplicar `data-reveal` em `<h1>` principal de abertura, `HeroCarousel`, `HallelHero` ou `header`.
2. **Nunca aplicar `data-reveal` em itens filtráveis individualmente:** em `/cessao.html`, o atributo fica na `<section id="galeria">` inteira, não em `.gallery-item`.
3. **Sem espera excessiva:** `initializeMotion()` revela imediatamente todo bloco já posicionado acima de `96%` da altura inicial da janela (`viewportThreshold`).

## 4. Micro-interações Oficiais

- **Dropdowns da navbar:** `@keyframes mises-menu-in` (`160ms`, `translateY(-6px → 0)` + opacidade; variante sem `translateX` no mobile).
- **FAQ (`<details>`):** `@keyframes mises-faq-in` (`220ms`) na resposta + rotação suave de `45°` no ícone `+`.
- **Lightboxes (`<dialog>`):** `@keyframes mises-dialog-in` (`220ms`, `scale(0.985 → 1)` + opacidade).
- **Assinatura da linha `1px`:** em `ShowcaseCard` e `BannerCta`, hover ou `:focus-visible` expande sutilmente `.showcase-card__rule` / `.banner-cta__rule` (`scaleX(1.05–1.06)`).
- **Press tátil (`:active`):** `translateY(1px)` em `120ms` nos botões principais (`.ui-button`, `.btn-submit-wide`, `.portal-benefactor__cta`, `.filter-btn`, `.btn-highlight`, `.btn-white-outline`).
- **Paridade de foco (`:focus-visible`):** todos os cards clicáveis replicam exatamente a resposta visual de hover ao receber foco por teclado.

## 5. Acessibilidade e Progressive Enhancement

- **Gate `html.motion-ready`:** o estado inicial `opacity: 0` só é aplicado quando o script inline no `<head>` de `SiteLayout.astro` confirma suporte a `IntersectionObserver` **e** ausência de `prefers-reduced-motion: reduce`.
- **Sem JS (`<noscript>`):** a classe `motion-ready` nunca é adicionada — todo o site aparece com `opacity: 1`.
- **`prefers-reduced-motion: reduce`:** CSS força `opacity: 1`, `transform: none`, `transition: none` e desativa todos os `@keyframes`; além disso, `initializeMotion()` escuta mudanças dinâmicas dessa preferência e revela imediatamente os elementos pendentes.

## 6. Proibições Explícitas

- **Proibido** `bounce`, `spring` elástico ou `cubic-bezier` com valores fora de `[0, 1]`.
- **Proibido** `3D tilt`, paralaxe pesada, partículas ou contadores/animações bloqueando leitura.
- **Proibido** levantar cards com `translateY(-7px)` + sombras difusas pesadas no hover (use borda + cor do título + zoom sutil da fotografia).
- **Proibido** criar animações sem respeitar `prefers-reduced-motion: reduce`.
