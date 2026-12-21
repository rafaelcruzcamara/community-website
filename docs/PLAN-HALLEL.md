# PLAN — Refatoração Total da Página Hallel (V4: Fundo Preto Uniforme, JPII Centralizada, Fade Suave, Quebra-Cabeça 3 Linhas e Letras → Ícones 3D)

- **Status:** `Implementado`
- **Porte (Fase 0):** `Médio/Grande (docs/PLAN-HALLEL.md)`
- **Data:** `2026-12-21`
- **Autor / Agente:** Antigravity

---

## 1. Objetivo e Escopo

Aplicar integralmente os 5 ajustes solicitados pelo usuário mantendo o estilo **Dark Minimalista, Jovem Sério (`#000000`)**:
1. **Fundo 100% preto uniforme `#000000`** em toda a página (sem variação `#0A0A0A`).
2. **Degradê suave e curto na base da imagem da Home (Hero)** para eliminar o corte seco, mantendo `object-fit: contain` para não cortar os 3 jovens nas laterais.
3. **Frase após a Home trocada e centralizada:** `São João Paulo II — “Jovens de todos os continentes, não tenhais medo de ser os santos do novo milênio!”`.
4. **Galeria em quebra-cabeça exato de 3 linhas** sem buracos e sem cortes errados, respeitando a proporção real de cada foto/vídeo (`Row 1: 1.77fr 1fr`, `Row 2: 1fr 1fr 1fr`, `Row 3: 1fr 2.37fr`, 7 registros reais, sem filtros nem legendas).
5. **Efeito interativo no título de inscrição (`Faça parte da próxima edição.`):** ao passar o mouse sobre as letras, cada letra se transforma em um **ícone 3D de estúdio** temático do Hallel (fogueira, cruz, violão, tenda, chama, microfone — zero emojis).

---

## 2. Bloco Visual / Espacial *(Fonte Única)*

- **Modo + Arquétipo:** **Editorial Mode — Suíço Dark (`editorial-mode.md` §1–§3)**, `border-radius: 0px`, `0` emojis, `0` `<svg>` manual.
- **Paleta + Fontes:** `#000000` absoluto, `#F5F5F2` (`21:1`), `#A3A39E` (`8.2:1`), bordas `rgba(255,255,255,0.16)`. Fontes: `Syne` (700/800), `Bricolage Grotesque` (400/500/600), `Space Mono` (400/700, `tabular-nums`).
- **Mídia & Ícones:**
  - `image-generator` (6 ícones 3D dark studio com fundo transparente via `sharp`): `icon-3d-campfire.png`, `icon-3d-cross.png`, `icon-3d-guitar.png`, `icon-3d-tent.png`, `icon-3d-flame.png`, `icon-3d-mic.png`;
  - `@lucide/astro` (`ArrowLeft`, `ArrowUpRight`, `ChevronLeft`, `ChevronRight`, `X`);
  - Fotos/vídeos reais do Hallel (`hallel-banner-home.png`, `hallel-palco.jpg`, `cruz.jpeg`, `abraco-1.jpeg`, `abraco-2.jpeg`, `fogueirahallel.png`, `/media/videos/hallel-lual.mp4`, `/media/videos/hallel-encontro.mp4`).

---

## 3. Etapas e Verificação

1. Gerar os 6 ícones 3D e remover o fundo preto externo com `sharp` (`160×160` PNG transparente).
2. Atualizar `hallel-gallery.ts` (`pickMorphIconIndex` + handler hover com decaimento), `hallel-gallery.test.ts` e `hallel.ts`.
3. Atualizar `HallelHero.astro`, `HallelStatement.astro`, `HallelGallery.astro`, `HallelCtaFooter.astro`, `hallel.astro` e `hallel-urban.css`.
4. Rodar Prettier, diff-grep `<svg|picsum.photos`, `npm run check`, `npm test`, `npm run test:e2e` e `npx -y impeccable detect dist-test/hallel.html` (`exit 0`).
5. Auditar via Playwright MCP em `1440×900` (topo + full + close-up do efeito 3D no hover), `768×1024` e `390×844` + smoke do lightbox + `console_errors == 0`.
