# Missão Servos — melhorias do painel e publicação

22/12/2026 · Codex · Porte grande · Execução retomada

## Objetivo e escopo

Executar os oito itens e todos os critérios de `mudanças.md`. O administrador deve conseguir editar, salvar e conferir o resultado no site de teste, inclusive quando um link ou título ficar vazio. Preservar alterações locais, autenticação, permissões, posições das seções e dados existentes. Sem migração de banco ou publicação em produção.

## O que usar e por quê

Manter Next.js no CMS, contratos Zod compartilhados e Astro estático no site. A validação comum evita que o painel salve conteúdo rejeitado no build. O slide já admite `href` opcional em `packages/contracts/src/blocks/home.ts:17`. Os contratos de evento exigem título em `packages/contracts/src/events.ts:49`, linhas 154 e 183. Ajustar as três fronteiras em conjunto.

## Implementação e aceite por fluxo

1. Adaptar `cms/src/components/auth/LoginForm.tsx` e a página de acesso conforme o bloco visual. Conferir ordem de tabulação, envio, carregamento e erros associados a cada campo.
2. Iniciar com senha oculta. Usar botão de tipo button dentro do campo com nome acessível alternando entre Mostrar senha e Ocultar senha. Testar Enter e Espaço sem envio ou perda do valor.
3. Inventariar banners nos editores de conteúdo e anúncios. Oferecer Destino por imagem mesmo em registros antigos sem a chave. Validar no cliente e servidor, aceitar caminhos do site e URLs HTTPS seguras, indicar erro junto ao campo e omitir a chave ao limpar. Conferir o bootstrap e os consumidores Astro, inclusive `site/src/components/sections/HeroCarousel.astro`. Só envolver a imagem em link quando houver destino. Manter controles independentes e retirar slides inativos da navegação por teclado.
4. Resolver o nome da seção na lista e no editor a partir do título atual do rascunho, inclusive sectionTitle. Substituir rótulos históricos como o de `cms/src/components/editor/block-catalog.ts:32` por função ou posição quando o título estiver vazio. Manter chaves e ordem. Testar renomear, recarregar e limpar sem publicar o rótulo administrativo.
5. Em `cms/src/components/events/EventForm.tsx`, listagem, API e contratos, normalizar ausência ou espaços para string vazia e preservar limites de nomes preenchidos. Preservar slugs existentes e gerar identificador único independente do nome em novas entradas. Usar data e local no painel e no nome acessível do link. Em `site/src/components/events/EventCard.astro`, detalhes e demais listagens, omitir o título vazio e sua margem. Conferir metadados, acesso direto e eventos com nome.
6. Centralizar avisos em fila fixa no canto superior direito, empilhados, dispensáveis e com largura limitada no celular. Anunciar sucesso com status e falha com alert, preservar foco e manter erros junto aos campos. Validar ao fim de formulário longo e durante rolagem.
7. Marcar a página atual com aria-current e indicador de forma. Usar diálogo no menu compacto com foco contido, fechamento por toque ou Escape e retorno ao acionador. Permitir quebra de títulos e ações.
8. Centralizar tokens em `cms/src/app/globals.css` e documentar versão, anatomia, variantes, estados, interação, acessibilidade e dimensões por componente em `docs/design-system/`. Aplicar a formulários, navegação, tabelas, cartões, diálogos e demais padrões existentes.

## Bloco visual

Produto, painel denso. Usar Material Design 3 como referência de interação. Adaptar a composição de `image.png` com painel arredondado, formulário à esquerda e imagem da Missão à direita. Priorizar identificação do painel, campos e uma ação Entrar. Em telas compactas ocultar a imagem decorativa. Usar acervo local da Missão e preservar a identidade pública.

Manter Space Grotesk e JetBrains Mono para dados técnicos. Proposta de tokens para fundo, superfície, texto, borda e destaque, respectivamente

| Tema | --bg | --surface | --fg | --border | --accent |
|---|---|---|---|---|---|
| Escuro | #08090D | #151720 | #F5F6FA | #777D8C | #FFD500 |
| Claro | #F5F5F2 | #FFFFFF | #0E0E11 | #747474 | #FFD500 |

Usar texto escuro sobre amarelo. Escala de 4, 8, 12, 16, 24 e 32 px. Reservar 4–8 px entre rótulo, campo e erro, 16 px entre campos e 24–32 px entre seções. Alvos de 48 px. Abaixo de 768 px usar uma coluna, de 768 a 1023 px adaptar grupos e a partir de 1024 px manter lateral visível. Cabeçalho breve seguido da área principal de edição ou listagem. Reutilizar Button, Input, Label, Dialog, Alert, Table, Card e Skeleton de `cms/src/components/ui/` e ícones Lucide. Prever foco visível, contraste AA, movimento reduzido, estados vazio, carregando, desativado, falha e sucesso.

## Verificação e reversão

- Base anterior à implementação de 45 testes de contratos aprovados. Acrescentar regressões para cada fluxo. Executar check:all, test:all, builds locais dos dois aplicativos, lint disponível, Impeccable e Playwright.
- Em 390, 768 e 1440 px conferir temas, fontes, imagens, contraste, toque, teclado, foco, console, conteúdo longo, ausente e em carregamento, rolagem e sobreposições.
- Publicar somente em teste. Conferir dois destinos distintos, remoção de um deles, endereço inseguro, seção renomeada e eventos com e sem título. Distinguir testes com fixtures de publicação integrada. Registrar evidência em mudanças.md apenas após cada verificação.
- Revisar diff e arquivos preparados antes do commit. Para reverter, restaurar a versão anterior da interface e do site de teste, mantendo leitura compatível com eventos sem nome até regularizar os dados.
