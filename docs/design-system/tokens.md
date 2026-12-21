# Tokens Oficiais

Espelho direto de [`site/src/styles/tokens.css`](../../site/src/styles/tokens.css). Sempre use variáveis CSS em vez de valores literais.

## 1. Paleta e Uso Permitido

### Superfícies

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--gray-bg` | `#f8f7f3` | Fundo principal (papel quente) de todas as páginas claras. |
| `--white` | `#ffffff` | Superfície de cards/inputs sobre `--gray-bg`. |
| `--surface-warm` | `#f5f2e8` | Destaque quente sutil sobre fundo claro. |
| `--surface-subtle` | `#f1efe7` | Fundo de avatares, estados hover leves e preenchimentos discretos. |
| `--black` | `#111111` | Tinta principal, rodapé, card *Programação e Casa*, citação papal e CTAs primários escuros. |
| `--dark-bg` | `#050505` | Fundo das páginas de tema escuro (`/caminho.html` e `/hallel.html`). |
| `--dark-surface` | `#141414` | Superfícies elevadas no tema escuro. |
| `--photo-bg` | `#141311` | Placeholder de fundo atrás de imagens e banners. |

### Destaque e Acento (Contraste WCAG AA)

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--yellow` | `#ffd500` | Destaque institucional sobre fundos **escuros** (`#111111` / `#050505`), botões amarelos (texto `#111111`) e marcação `<mark class="brand-mark">`. **Nunca usar como texto sobre fundo claro.** |
| `--accent-on-light` | `#8a6500` | Cor de destaque e metadados sobre fundos **claros** (`--gray-bg` / `--white`), garantindo contraste AA+. |

### Texto e Bordas

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--text` | `#141414` | Texto principal sobre fundo claro. |
| `--text-soft` | `#484640` | Parágrafos editoriais, resumos e legendas de leitura. |
| `--muted` | `#59564e` | Textos secundários e metadados neutros em fundo claro. |
| `--muted-dark` | `#c4c1b8` | Texto secundário sobre fundo escuro (rodapé, PIX, contato final). |
| `--border-light` | `#e5e2d8` | Bordas sutis de inputs, dropdowns e linhas internas dentro de listas. |
| `--border-strong` | `#ccc7b8` | Borda de botões secundários/outline em fundo claro. |
| `--border-dark` | `rgba(255, 255, 255, 0.14)` | Linhas internas discretas sobre superfícies escuras. |

### Tokens Locais da Navbar (`Header.astro`)

Declarados em `.mises-header` e sobrescritos em `.mises-header--glass-dark`:

| Token | Claro | Escuro |
| :--- | :--- | :--- |
| `--nav-surface` | `#fdfcf9` | `#12110f` |
| `--nav-ink` | `#14120e` | `#ffffff` |
| `--nav-link-ink` | `#3f3b33` | `#cbc6ba` |
| `--nav-muted` | `#7d776b` | `#9a9589` |
| `--nav-gold` | `#b88918` | `#ebd071` |
| `--nav-cta-ink` | `#785806` | `#ebd071` |
| `--nav-rule` | `rgba(120, 96, 48, 0.2)` | `rgba(235, 208, 113, 0.2)` |
| `--nav-menu-border` | `rgba(138, 101, 0, 0.16)` | `rgba(235, 208, 113, 0.18)` |
| `--nav-hover-bg` | `#f5f1e6` | `rgba(255, 255, 255, 0.06)` |

## 2. Tipografia

Carregada em **1 único `<link>`** do Google Fonts em `site/src/layouts/SiteLayout.astro`:

```text
Montserrat (pesos 400, 500, 600, 700, 800, 900)
```

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--font` | `"Montserrat", Arial, sans-serif` | Títulos, navegação, botões, cards e números. |
| `--font-text` | `"Montserrat", Arial, sans-serif` | Corpo de texto, resumos, legendas e metadados. |
| `--font-serif` | `Georgia, "Times New Roman", serif` | Restrita a citações editoriais (Caminho, Cessão e mosaico de Sobre). |

### Hierarquia Padrão

| Papel | Tamanho | Peso | Entrelinha | Tracking | Cor |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Título de seção (`.portal-section-head__title`) | `clamp(1.38rem, 2.05vw, 1.76rem)` | `800` | `1.15` | `-0.025em` | `--black` |
| Título de split horizontal (`.journal-lead__title`, `.portal-benefactor__title`) | `clamp(1.38rem, 2vw, 1.72rem)` | `700` | `1.24` | `-0.024em` | `--black` |
| Título abaixo de card (`.journal-card__title`, `.live-video-card__title`) | `1.04rem` | `700` | `1.32` | `-0.015em` | `--black` |
| Metadado / subtítulo abaixo de card ou rótulo | `0.72rem` | `500` | `1.5` | `0.16em` (`uppercase`) | `--accent-on-light` (claro) / `--yellow` (escuro) |
| Título `ShowcaseCard` | `clamp(1.06rem, 1.55vw, 1.44rem)` (`featured`: até `1.98rem`) | `800` | `1.14` | `-0.01em` (`uppercase`) | `--white` |
| Subtítulo `ShowcaseCard` | `clamp(0.72rem, 0.9vw, 0.82rem)` (`featured`: até `0.94rem`) | `400` | `1.2` | `0.28em–0.42em` (`uppercase`) | `--yellow` |
| Corpo / resumo editorial | `0.94rem–0.98rem` | `400` | `1.74–1.76` | normal | `--text-soft` |
| Citação institucional (`.quote-band__text`) | `clamp(1.1rem, 2vw, 1.3rem)` | `400` | `1.8` | normal | `--white` |
| Links da navbar (desktop) | `clamp(0.96rem, 1.08vw, 1.06rem)` | `500` (`CTA`: `600`) | — | `0.015em` | `--nav-link-ink` (`CTA`: `--nav-cta-ink`) |

> **Regra numérica:** sempre aplicar `font-variant-numeric: tabular-nums` em contadores, datas, métricas e chaves PIX.

> **Peso proibido:** não usar `font-weight: 950` (não existe na Montserrat). Máximo permitido: `900`.

## 3. Geometria (`border-radius`) e Sombras

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--radius-sm` | `5px` | Padrão único para cards, thumbnails, ads, botões, inputs e dropdowns. |
| `--radius-md` | `5px` | Mesmo valor oficial (`5px`) para manter coesão total. |
| `--radius-lg` | `5px` | Mesmo valor oficial (`5px`). |
| `--radius-xl` | `5px` | Mesmo valor oficial (`5px`). |
| `--radius-pill` | `999px` | Uso excepcional somente quando um elemento realmente precisar de cápsula. |
| `0` | `0` | Rodapé institucional (`.mises-footer`). |
| `50%` | `50%` | Exclusivo para avatares circulares (Fundadores) e botões redondos funcionais (Voltar no Hallel, lightbox). |

**Sombras:** cards estáticos são planos (zero sombra). Use apenas `--shadow-sm/md/lg` quando um elemento realmente flutuar sobre o conteúdo (dropdown da navegação, skip link ou lightbox).

## 4. Escala Oficial de Espaçamento

| Token | Valor | Uso Principal |
| :--- | :--- | :--- |
| `--space-2xs` | `8px` | Distância entre título e metadado abaixo de cards; gaps mínimos. |
| `--space-xs` | `12px` | Espaçamento interno compacto. |
| `--space-sm` | `16px` | Espaço abaixo de títulos de lista lateral; respiro entre ações. |
| `--space-md` | `24px` | Gap entre `ShowcaseCard` da Dobra 2; padding do rodapé de card escuro; métricas. |
| `--space-lg` | `36px` | Gap entre cabeçalho de seção e conteúdo (`.portal-band`); grids de 2 e 3 colunas; blocos da coluna lateral. |
| `--space-xl` | `56px` | Separação vertical entre seções no **mobile** (`<= 640px`). |
| `--space-2xl` | `88px` | Separação vertical entre seções no **desktop** (`.portal-stack`) e topo do rodapé. |

**Largura de container:** `--container: 1280px` com `--gutter: clamp(16px, 3vw, 24px)`.

## 5. Tokens de Movimento

Referência completa e regras de uso em [motion.md](./motion.md).

| Token | Valor | Uso Principal |
| :--- | :--- | :--- |
| `--ease-editorial` | `cubic-bezier(0.22, 1, 0.36, 1)` | Curva oficial editorial (sem bounce). |
| `--ease-subtle` | `cubic-bezier(0.4, 0, 0.2, 1)` | Transições neutras secundárias. |
| `--duration-instant` | `120ms` | Press tátil (`:active`). |
| `--duration-fast` | `160ms` | Hover/focus, dropdowns, bordas. |
| `--duration-base` | `220ms` | FAQ, lightbox e indicadores. |
| `--duration-media` | `520ms` | Zoom sutil de fotos, crossfade e linha `1px`. |
| `--duration-reveal` | `560ms` | Revelação na rolagem (`[data-reveal]`). |
| `--duration-rule` | `620ms` | Desenho da linha fina (`[data-reveal="rule"]`). |
| `--motion-y-sm` | `10px` | Deslocamento vertical curto. |
| `--motion-y-md` | `16px` | Deslocamento padrão de `[data-reveal="up"]`. |
| `--motion-stagger` | `55ms` | Atraso incremental entre irmãos em `[data-reveal-group]`. |
