# Auditoria técnica — Missão Servos do Espírito Santo

Data: 03/12/2026  
Escopo: aplicação em `site/`, configurações, páginas, componentes, integração com CMS, estilos, arquivos públicos e testes.  
Estado das correções: **pendentes**. Este documento registra o diagnóstico e propostas; não implementa correções.

## 1. Resumo executivo

O projeto possui uma base aproveitável em Astro, apropriada para conteúdo institucional estático. Os principais problemas estão nos fluxos de eventos e inscrições, na política de atualização dos dados e nos resíduos da migração do site antigo.

O build termina com sucesso mesmo quando a consulta de eventos falha. Na execução analisada, foram geradas 11 páginas, sem páginas individuais de eventos. A inscrição do Hallel aponta para um formulário cujo script necessário não está disponível.

Prioridades imediatas:

1. Recuperar o fluxo de inscrição do Hallel.
2. Resolver a falha do CMS e impedir publicação acidental de uma agenda incompleta.
3. Definir como eventos e prazos serão atualizados após o build.
4. Uniformizar a política de publicação das páginas individuais.
5. Corrigir datas, links e arquivos de mídia incorretos.

Não há indicação de necessidade de reconstruir todo o projeto. A recomendação é corrigir os fluxos críticos e reduzir a dívida técnica gradualmente.

## 2. Como interpretar este relatório

- **Confirmado:** observado no código, na estrutura de arquivos ou na execução dos comandos.
- **Risco condicionado:** o código permite o problema, mas sua ocorrência depende de dados, hospedagem ou serviços externos.
- **Melhoria:** oportunidade de qualidade; não implica que o comportamento atual esteja necessariamente quebrado.
- **P1 — Alta:** compromete fluxo principal, confiabilidade da publicação ou controle de conteúdo público.
- **P2 — Média:** prejudica funcionalidades, acessibilidade ou manutenção.
- **P3 — Baixa:** limpeza, documentação e melhorias incrementais.

As referências de linha correspondem ao estado analisado e podem mudar após edições. A análise considera as alterações locais já existentes, não somente o último commit.

### Limites

Este é um inventário dos problemas encontrados, não uma garantia de ausência de outros defeitos. Não foram executados testes visuais em navegador, Lighthouse, avaliação com leitor de tela, submissões reais de formulários, pagamentos ou auditoria do backend do CMS. Não foram confirmados os ajustes da hospedagem de produção, a entrega de e-mails, a validade bancária do QR Code PIX nem o desempenho em dispositivos reais.

## 3. Evidências de execução

Comandos executados em `site/`:

| Verificação | Resultado observado |
| --- | --- |
| `npm test` | 1 arquivo de testes aprovado; 4 testes aprovados |
| `npm run build` | 11 páginas geradas; aviso de falha na consulta dos eventos |
| Consulta GET direta a `https://cms-c5az.onrender.com/api/events` | HTTP 500 |
| `npm audit` | 1 vulnerabilidade moderada associada ao Astro |
| `npm audit --omit=dev` | Mesmo alerta para a dependência de produção |
| `npm ls --depth=0` | Astro 7.3.8, Vitest 5.1.0 e pacotes locais marcados como `extraneous` |
| Reprodução com `new Date('2030-05-12')` e fuso `America/Cuiaba` | Exibição de `11/05/2030` |
| Resolução de `sobre.html` a partir de `/eventos/retiro` | Destino `/eventos/sobre.html` |

Trechos dos resultados:

```text
Test Files  1 passed (1)
Tests       4 passed (4)

Could not load events; continuing without event data.
11 page(s) built

API HTTP: 500
Content-type: application/json

Date-only em Cuiaba: 11/05/2030
Rodape em detalhe: /eventos/sobre.html
```

O HTTP 500 foi observado em uma chamada posterior ao build. A causa específica da falha ocorrida durante o build não foi preservada pelo serviço e não deve ser presumida como idêntica.

## 4. Fluxos críticos e arquitetura

### EVT-01 — Inscrição do Hallel aponta para uma página incompleta

- **Prioridade / estado:** P1, confirmado.
- **Evidências:** `site/src/pages/hallel.astro:109`; `site/src/pages/inscricao.astro:11–14,106`.
- **Problema:** o botão de inscrição aponta para `inscricao.html?id=hallel`. Essa página referencia `legacy/motor-inscricao.js` e quatro arquivos CSS ausentes do diretório esperado: `zom.css`, `style.css`, `inscricao.css` e `mobile.css`.
- **Impacto:** o evento não é carregado pelo motor esperado e não existe implementação disponível para concluir o fluxo. A interface contém valores iniciais como “Carregando Evento...” e “R$ 0,00”. Os CSS antigos existem em `public/legacy-css-backup/`, mas isso não resolve o script ausente.
- **Solução:** identificar o sistema oficial de inscrições. Se for externo, apontar o botão para a URL válida e definir o destino das URLs antigas. Se a inscrição for interna, concluir a integração, estados de carregamento/erro e processamento antes de disponibilizá-la.
- **Aceite:** o botão leva a um evento correto e permite concluir o fluxo em ambiente de teste; nenhum recurso necessário retorna 404; falhas apresentam mensagem e opção de recuperação.

### EVT-02 — Formulário legado pode enviar dados pessoais na URL

- **Prioridade / estado:** P1, comportamento nativo previsto pelo HTML; submissão real não executada.
- **Evidência:** `site/src/pages/inscricao.astro:48–70`.
- **Problema:** o formulário não define `action` nem `method` e depende de um script ausente.
- **Impacto:** se preenchido e enviado sem interceptação, o navegador usa GET para a própria página, colocando campos como nome, telefone, nascimento e e-mail na query string. Esses dados podem ficar no histórico e nos registros do servidor.
- **Solução:** retirar a possibilidade de submissão enquanto o fluxo estiver indisponível. Para um fluxo interno definitivo, usar um endpoint definido, POST e validação no servidor. Não tratar a validação HTML como validação suficiente do backend.
- **Aceite:** teste com dados fictícios confirma que informações pessoais não aparecem na URL e que falhas não geram falsa confirmação de inscrição.

### EVT-03 — Falha do CMS produz build aparentemente saudável e sem eventos

- **Prioridade / estado:** P1, confirmado.
- **Evidências:** `site/src/services/events.ts:202–227`; `site/src/pages/eventos/[slug].astro:11–16`; resultado do build.
- **Problema:** qualquer erro na consulta é convertido em `[]`, permitindo que o build continue. O CMS retornou HTTP 500 na consulta direta realizada durante a auditoria.
- **Impacto:** se o artefato resultante for publicado substituindo a versão anterior, a agenda pode ficar vazia e páginas individuais podem deixar de existir. Uma falha transitória do backend passa a afetar o conteúdo estático até uma nova publicação.
- **Solução:** adotar uma política explícita: falhar o build quando os dados necessários estiverem indisponíveis, preservando a publicação anterior, ou usar uma última cópia válida com idade máxima e indicação operacional de degradação. Distinguir uma resposta válida com zero eventos de uma falha de consulta. Investigar o HTTP 500 nos logs do CMS, fora deste repositório.
- **Aceite:** simular HTTP 500, timeout, payload inválido e lista legitimamente vazia; somente o último caso pode representar ausência normal de eventos. A publicação anterior deve permanecer utilizável em uma falha de geração.

### EVT-04 — Regras temporais são calculadas somente durante o build

- **Prioridade / estado:** P1, confirmado na aplicação; automação externa não verificada.
- **Evidências:** `site/astro.config.mjs:4`; `site/src/services/events.ts:123–140`; `site/src/pages/eventos/[slug].astro:35–74`.
- **Problema:** visibilidade dos eventos e abertura/encerramento de inscrições são transformados em HTML estático.
- **Impacto:** alterações no CMS e passagem de prazos não atualizam automaticamente a página. Uma inscrição pode continuar visualmente aberta após o prazo ou fechada após a abertura.
- **Solução:** definir requisitos de atualização antes de mudar a arquitetura. Para conteúdo de atualização esporádica, usar reconstruções acionadas por alterações do CMS e também agendadas para transições temporais. Se a atualização precisar ser imediata, avaliar renderização no servidor ou consulta dinâmica nos pontos necessários. Em qualquer opção, o sistema que recebe a inscrição deve validar o prazo no servidor.
- **Aceite:** publicar, alterar um evento e atravessar horários de abertura/encerramento em teste; a interface deve refletir a política e o atraso máximo acordados. O backend deve rejeitar inscrições fora do prazo independentemente do estado visual.

### EVT-05 — Listagem e páginas individuais usam políticas diferentes de publicação

- **Prioridade / estado:** P1, risco condicionado ao conteúdo retornado pelo CMS.
- **Evidências:** `site/src/services/events.ts:239–247`; `site/src/pages/eventos/[slug].astro:11–16`.
- **Problema:** `getEvents()` filtra a listagem; `getStaticPaths()` usa `getAllEvents()` e gera páginas para todos os registros retornados.
- **Impacto:** um evento oculto na listagem pode continuar acessível pela URL individual. Não foi confirmada exposição real de rascunhos, pois a API estava falhando.
- **Solução:** estabelecer regras separadas e explícitas para publicação, presença na listagem e arquivamento. Nunca gerar páginas públicas para rascunhos. Decidir se eventos encerrados devem manter páginas históricas. Aplicar a política também no endpoint público do CMS.
- **Aceite:** testar rascunho, publicado, agendado e arquivado; verificar tanto a listagem quanto os arquivos efetivamente gerados.

### EVT-06 — Diagnóstico da API descarta a causa do erro

- **Prioridade / estado:** P2, confirmado.
- **Evidência:** `site/src/services/events.ts:224–226`.
- **Problema:** o `catch` gera sempre a mesma mensagem e não preserva a distinção entre falha HTTP, timeout, JSON inválido e formato inesperado.
- **Impacto:** investigação e monitoramento ficam prejudicados; operadores não sabem se o problema está no serviço, contrato ou conectividade.
- **Solução:** registrar categorias de erro, status HTTP quando disponível e duração da consulta. Não registrar segredos, dados pessoais ou payloads completos. Associar o resultado à política de build de EVT-03.
- **Aceite:** cada falha simulada produz diagnóstico distinto e suficiente, sem exposição de dados sensíveis.

### EVT-07 — Datas sem horário podem aparecer com um dia a menos

- **Prioridade / estado:** P2, reproduzido; manifestação depende do fuso usado na geração.
- **Evidências:** `site/src/services/events.ts:180–181`; `site/src/components/events/EventCard.astro:12–23`; `site/src/pages/eventos/[slug].astro:21–29,36–44`.
- **Problema:** o tratamento mistura datas civis, timestamps e fuso local. `new Date('YYYY-MM-DD')` interpreta a data como UTC, podendo apresentar o dia anterior em fusos negativos. O serviço usa outra estratégia para datas sem horário.
- **Solução:** criar funções compartilhadas que distingam data sem horário de instante com fuso. Preservar datas civis sem conversão UTC acidental e definir explicitamente o fuso de negócio para timestamps. Confirmar se prazos devem respeitar hora exata ou apenas o dia: atualmente a comparação reduz os valores a dias.
- **Aceite:** testes de data civil, timestamp com offset, mudança de dia e limites de inscrição produzem resultados consistentes em UTC e `America/Cuiaba`.

### EVT-08 — Normalização de eventos ainda deixa casos ambíguos

- **Prioridade / estado:** P2, riscos identificados no código; ocorrência com dados reais não confirmada.
- **Evidências:** `site/src/services/events.ts:49–59,73–89,147–150,169,184–195`; `site/src/pages/eventos/[slug].astro:13–16`.
- **Problemas:**
  - Não há verificação de unicidade após a normalização dos slugs.
  - `status` pode usar `state` como alternativa, embora `state` também represente o estado geográfico.
  - Caminhos relativos de imagens são preservados sem definição da origem; um `/uploads/...` pode ser resolvido no site em vez de no CMS.
  - Datas de exibição inválidas são ignoradas pelo filtro, em vez de necessariamente invalidar o registro.
  - Não há validação de ordem entre início e fim de evento ou inscrições.
- **Solução:** documentar o contrato público do CMS, separar campos de localização e publicação, definir a origem das imagens e validar unicidade e coerência temporal. Manter alternativas de nomes somente quando fizerem parte de compatibilidade necessária e documentada.
- **Aceite:** fixtures com slugs colidentes, status ausente, estado geográfico, imagens relativas e intervalos inválidos têm comportamento explícito, testado e sem publicação involuntária.

## 5. Navegação, conteúdo e interface

### UI-01 — Links relativos quebram no detalhe de eventos

- **Prioridade / estado:** P2, resolução de URL reproduzida.
- **Evidências:** `site/src/components/Footer.astro:18–20`; `site/src/layouts/SiteLayout.astro:40`.
- **Problema:** links como `sobre.html` e o favicon `legacy/img/...` são resolvidos a partir do diretório da página atual. Em `/eventos/retiro`, o rodapé aponta para `/eventos/sobre.html`.
- **Solução:** centralizar a estratégia de URLs internas e usar caminhos a partir da raiz quando a hospedagem for na raiz do domínio. Se houver subdiretório de publicação, respeitar a configuração de base em vez de fixar URLs incompatíveis.
- **Aceite:** links e favicon funcionam na home, nas páginas institucionais e em um detalhe de evento acessado diretamente.

### UI-02 — URLs com e sem `.html` dependem de regras não documentadas

- **Prioridade / estado:** P2, risco condicionado à hospedagem.
- **Evidências:** `site/astro.config.mjs:7`; `site/src/components/Header.astro:24–38`; `site/src/components/Footer.astro:18–29`.
- **Problema:** o build gera arquivos `.html`, mas os links alternam entre caminhos sem extensão e nomes de arquivo.
- **Impacto:** um servidor estático sem resolução de URLs limpas pode retornar 404; barras finais também podem mudar a resolução de caminhos relativos.
- **Solução:** escolher um formato canônico e alinhar links, saída do build e configuração da hospedagem. Definir redirecionamentos para URLs antigas quando necessário.
- **Aceite:** testar acesso direto e atualização de página nas URLs publicadas, usando o comportamento real do servidor de produção, e não apenas o servidor de desenvolvimento.

### UI-03 — Galeria abre mídias diferentes das miniaturas

- **Prioridade / estado:** P2, confirmado no mapeamento.
- **Evidências:** `site/src/pages/cessao.astro:182–193,363–374`.
- **Problema:** os itens de auditório e bosque possuem `data-src` diferente do arquivo exibido pela miniatura. O lightbox utiliza `data-src`.
- **Solução:** corrigir os três mapeamentos e manter cada item em uma única estrutura de dados, evitando duplicação manual de caminhos.
- **Aceite:** abrir cada item afetado exibe o conteúdo correspondente; avançar e voltar respeita a seleção dos filtros.

### UI-04 — Link para âncora de inscrição inexistente no conteúdo ativo

- **Prioridade / estado:** P2, confirmado no código-fonte.
- **Evidências:** `site/src/data/home.ts:29`; `site/src/pages/caminho.astro:199–214`.
- **Problema:** a home aponta para `caminho.html#inccm`, mas a seção que contém esse identificador está comentada.
- **Solução:** apontar para uma seção existente e relevante ou para a página sem fragmento; restaurar a seção somente se fizer parte do fluxo atual.
- **Aceite:** o link leva ao conteúdo prometido e o fragmento corresponde a um identificador presente no HTML renderizado.

### UI-05 — Página de teste vazia é publicada

- **Prioridade / estado:** P3, confirmado pelo build.
- **Evidência:** `site/src/pages/teste.astro:5`.
- **Problema:** `teste.html` é gerada com título de Fundação e sem conteúdo principal.
- **Solução:** retirar o experimento do diretório de rotas de produção após confirmar que não possui uso necessário. Caso seja mantido temporariamente, definir seu propósito e tratamento de indexação.
- **Aceite:** o build de produção não publica uma página de experimento vazia.

### UI-06 — Calendário existente não implementa um calendário real

- **Prioridade / estado:** P3 enquanto inativo; confirmado.
- **Evidências:** `site/src/components/events/EventsCalendar.astro:10–27,42–43`; `site/src/pages/eventos.astro:33`.
- **Problema:** mês e ano fixos, dias de 1 a 35, ausência de alinhamento pelo dia da semana, associação somente pelo número do dia e seleção apenas do primeiro evento correspondente.
- **Impacto:** se ativado, pode mostrar datas inexistentes e misturar eventos de meses diferentes. O componente não está ativo atualmente.
- **Solução:** implementar a grade a partir do mês/ano selecionado, filtrar por data completa e suportar vários eventos por dia antes de reutilizar.
- **Aceite:** cobrir meses de 28, 29, 30 e 31 dias, primeiro dia em diferentes dias da semana e vários eventos na mesma data.

### UI-07 — Mensagem de agenda vazia não diferencia falha de ausência de eventos

- **Prioridade / estado:** P2, confirmado.
- **Evidência:** `site/src/pages/eventos.astro:26–29`.
- **Problema:** “Tente novamente mais tarde” é exibido mesmo em uma página estática que não consulta novamente o CMS ao ser recarregada.
- **Solução:** separar estado vazio de estado de erro conforme a política de EVT-03 e EVT-04. A mensagem deve explicar uma ação que realmente possa ajudar, como um canal de contato, sem sugerir recuperação automática inexistente.
- **Aceite:** conteúdo vazio válido e falha de integração têm resultados distintos e coerentes com o modo de publicação.

### UI-08 — Textos alternativos e conteúdo editorial precisam de revisão

- **Prioridade / estado:** P3, inconsistências confirmadas; dados institucionais não auditados.
- **Evidências:** `site/src/pages/cessao.astro:154–162,187–189`; `site/src/data/home.ts:7–8`; `site/src/pages/index.astro:135–139,166`.
- **Problema:** fotos de quartos têm texto alternativo de pia, auditório tem texto de lanchonete, e existem erros de escrita no conteúdo da home. O segundo banner possui texto alternativo “Loja MISES”, cuja adequação à imagem atual precisa ser confirmada visualmente.
- **Solução:** revisar textos e descrições de imagens com a equipe responsável. Validar também números institucionais, datas e mensagens de inscrição com uma fonte oficial antes de alterá-los.
- **Aceite:** imagens informativas têm descrição correspondente e textos públicos passam por revisão editorial.

## 6. Acessibilidade e semântica

### A11Y-01 — Cards dependem de clique e escondem o link real

- **Prioridade / estado:** P2, confirmado no código.
- **Evidências:** `site/src/styles/pages/index.css:116–118`; `site/src/components/home/HomeLiveCard.astro:25`; `site/src/components/home/HomePageScripts.astro:21–42`.
- **Problema:** o link fica com `display: none`, enquanto um listener transforma o clique no container em navegação. O container não tem comportamento nativo de link por teclado.
- **Solução:** usar um link real envolvendo o conteúdo apropriado ou manter um link visível e focalizável. Evitar simular navegação somente por eventos de mouse.
- **Aceite:** os destinos são alcançáveis com Tab e ativáveis com Enter, com foco visível e nome acessível.

### A11Y-02 — Galeria, modal e FAQ têm semântica e foco incompletos

- **Prioridade / estado:** P2, confirmado no código; avaliação assistiva não executada.
- **Evidências:** `site/src/pages/cessao.astro:201–228,268–275,400–443`.
- **Problema:** itens clicáveis e perguntas são `div`; botões do modal têm apenas ícones; não há implementação de foco inicial, contenção e retorno do foco no modal. A existência de atalhos de setas e Escape não resolve o acesso inicial por teclado.
- **Solução:** usar botões ou elementos nativos adequados, nomes acessíveis e estados expandidos. Implementar o lightbox como diálogo com foco gerenciado, bloqueio de interação com o fundo e retorno ao acionador.
- **Aceite:** abrir, navegar e fechar usando somente teclado; o foco não fica perdido nem atravessa o fundo enquanto o modal está aberto. O FAQ comunica o estado expandido.

### A11Y-03 — Labels não estão associados aos campos

- **Prioridade / estado:** P2, confirmado.
- **Evidências:** `site/src/pages/socio.astro:68–88`; `site/src/pages/inscricao.astro:53–70`.
- **Problema:** labels visuais não usam associação `for`/`id` e não envolvem os inputs. O grupo de nome possui dois campos sem identificação individual adequada.
- **Solução:** fornecer identificadores únicos, labels associados e nomes claros para nome/sobrenome; incluir atributos de preenchimento automático adequados quando aplicável.
- **Aceite:** clicar no label foca o campo; ferramentas de acessibilidade reconhecem o nome de cada controle sem depender do placeholder.

### A11Y-04 — Conteúdo começa invisível e depende de JavaScript

- **Prioridade / estado:** P2, confirmado no CSS e scripts.
- **Evidências:** `site/src/styles/legacy-shared.css:902–913`; `site/src/styles/pages/sobre.css:8–19`; `site/src/pages/contato.astro:219–240`.
- **Problema:** conteúdo relevante recebe `opacity: 0` até um observer adicionar uma classe. Falha ou bloqueio do JavaScript pode deixá-lo invisível. Contadores também começam em zero.
- **Solução:** aplicar melhoria progressiva: conteúdo e valores finais utilizáveis por padrão; ativar estados iniciais de animação somente quando o JavaScript estiver pronto para executá-los.
- **Aceite:** com JavaScript desabilitado ou falha simulada na animação, texto, links e informações principais continuam visíveis.

### A11Y-05 — Animações e carrosséis não oferecem controle suficiente

- **Prioridade / estado:** P2, ausência de tratamento encontrada na revisão.
- **Evidências:** `site/src/components/home/HomeCarousel.astro:79–97`; `site/src/pages/socio.astro:124–132`; estilos de animação em `site/src/styles/legacy-shared.css`.
- **Problema:** rotação automática a cada três segundos sem controle de pausa; não foi encontrado tratamento de `prefers-reduced-motion` nos estilos pesquisados.
- **Solução:** oferecer pausa, suspender rotação durante interação quando apropriado e respeitar preferência de movimento reduzido tanto no CSS quanto nos timers JavaScript. Comunicar qual slide está ativo.
- **Aceite:** a rotação pode ser interrompida por teclado; movimento reduzido desativa efeitos não essenciais e o conteúdo permanece acessível.

### A11Y-06 — Estrutura de landmarks e títulos precisa de correção

- **Prioridade / estado:** P2, confirmado.
- **Evidências:** `site/src/layouts/SiteLayout.astro:61`; `site/src/pages/index.astro:27`; `site/src/pages/eventos.astro:12–16`; `site/src/pages/cessao.astro:17`.
- **Problema:** várias páginas inserem `<main>` dentro do `<main>` do layout. A agenda usa `h2` como título principal. Cessão contém `h4` dentro de `h3`, um aninhamento inválido de headings.
- **Solução:** manter um único landmark principal, usar `section`/`div` nos blocos internos e organizar títulos segundo a estrutura do conteúdo. Separar a citação e sua autoria com elementos apropriados.
- **Aceite:** validar o HTML renderizado e a árvore de headings/landmarks; nenhuma página tem `<main>` aninhado.

## 7. CSS, desempenho e SEO

### CSS-01 — Migração parcial mantém CSS global amplo e sobrescritas repetidas

- **Prioridade / estado:** P2, confirmado.
- **Evidências:** importação de `legacy-shared.css` em `index.css`, `caminho.css`, `cessao.css`, `contato.css` e `socio.css`; `site/src/styles/pages/sobre.css:38,417,510,589`.
- **Problema:** o CSS legado inclui regras para várias páginas, resets e correções sucessivas. Seletores como `.hero-3d` são redefinidos muitas vezes. Há estilos e markup de navegação antigos mantidos e ocultados.
- **Impacto:** mudanças dependem da ordem da cascata, aumentam o risco de regressões e tornam difícil identificar a regra efetiva.
- **Solução:** consolidar uma página/componente por vez, limitar o escopo dos seletores e extrair apenas tokens e utilitários realmente compartilhados. Remover regras obsoletas somente após identificar seus consumidores e verificar o resultado visual.
- **Aceite:** comparar desktop, tablet e celular antes/depois; reduzir duplicações sem alterar funcionalidades ou aparência aprovada.

### CSS-02 — Páginas sobrescrevem o comportamento do cabeçalho compartilhado

- **Prioridade / estado:** P2, risco de cascata; resultado visual não confirmado.
- **Evidências:** `site/src/styles/components/header.css:119–131`; `site/src/styles/pages/contato.css:436–438`; `site/src/styles/pages/socio.css:221–223`.
- **Problema:** o componente define `display: flex !important` no mobile, enquanto estilos de páginas forçam `display: grid !important` para `.mises-nav`. A regra vencedora depende da ordem final dos estilos.
- **Solução:** deixar o layout do cabeçalho sob responsabilidade do próprio componente. Remover sobrescritas externas redundantes após verificar a cascata do HTML gerado.
- **Aceite:** o menu apresenta o mesmo comportamento em todas as páginas nas larguras relevantes, inclusive com menu aberto.

### PERF-01 — Todo o CSS é incorporado ao HTML

- **Prioridade / estado:** P2, escolha confirmada; impacto quantitativo não medido.
- **Evidência:** `site/astro.config.mjs:8`.
- **Problema:** `inlineStylesheets: "always"` incorpora folhas grandes e compartilhadas em cada página, reduzindo o aproveitamento de cache separado entre navegações.
- **Solução:** medir tamanho de HTML, cache e carregamento; avaliar a estratégia automática ou arquivos externos para estilos maiores. Tratar o CSS legado em conjunto com CSS-01.
- **Aceite:** comparar antes/depois com navegação inicial e repetida, demonstrando benefício sem regressão de renderização.

### PERF-02 — Carregamento e dimensionamento de imagens são inconsistentes

- **Prioridade / estado:** P2, oportunidade confirmada no markup; impacto real não medido.
- **Evidências:** `site/src/components/home/HomeLiveCard.astro:14`; `site/src/components/events/EventCard.astro:32`; `site/src/pages/index.astro:69–73`; `site/src/pages/sobre.astro:61–66`.
- **Problema:** várias imagens não oferecem versões responsivas ou dimensões intrínsecas no markup, e imagens abaixo da dobra não usam carregamento adiado. O iframe institucional também não define lazy loading.
- **Solução:** inventariar peso e dimensões das mídias, gerar variantes adequadas e usar `srcset`/`sizes` ou ferramentas de imagem do Astro onde aplicável. Reservar espaço de layout e aplicar lazy loading abaixo da dobra. Não atrasar indiscriminadamente a imagem principal da página.
- **Aceite:** medir transferência, LCP e CLS em condições representativas; validar qualidade visual e ausência de mudanças bruscas de layout.

### SEO-01 — Metadados de busca e compartilhamento estão incompletos

- **Prioridade / estado:** P2, confirmado no layout e estrutura pública revisados.
- **Evidência:** `site/src/layouts/SiteLayout.astro:30–56`.
- **Problema:** há título e idioma, mas não descrição, URL canônica ou Open Graph por página. Não foram encontrados sitemap e `robots.txt` na estrutura pública atual.
- **Solução:** ampliar o contrato do layout com metadados por página, configurar o domínio oficial e padronizar URLs. Gerar sitemap somente com páginas públicas válidas. Definir `robots.txt` conforme a política de indexação; sua ausência, isoladamente, não impede indexação. Avaliar dados estruturados de organização e eventos com informações verificadas.
- **Aceite:** inspecionar HTML gerado, canonical, imagem e título de compartilhamento; o sitemap não inclui rascunhos ou páginas de teste.

## 8. Segurança e integrações externas

### SEC-01 — Astro instalado possui alerta de vulnerabilidade

- **Prioridade / estado:** P2, confirmado pelo npm; exploração no site não confirmada.
- **Evidências:** `npm audit`; Astro instalado 7.3.8.
- **Avisos retornados:**
  - https://github.com/advisories/GHSA-mh32-jxcr-mh9f — injeção de atributo em nomes de tags dinâmicas.
  - https://github.com/advisories/GHSA-r3h5-4585-7x3w — leitura de arquivos pelo endpoint de imagens de `@astrojs/node` em condições específicas.
- **Contexto:** o npm reportou uma dependência vulnerável, com severidade moderada. Este projeto usa saída estática e não declara o adaptador Node; a presença do alerta não demonstra que ambos os cenários sejam aplicáveis.
- **Solução:** verificar as versões corrigidas nos avisos atuais, revisar compatibilidade e atualizar Astro e lockfile de forma controlada. Não executar atualização cega de dependências.
- **Aceite:** testes e build aprovados após atualização, páginas principais verificadas e auditoria sem o alerta aplicável ou com justificativa documentada para eventual pendência.

### SEC-02 — Cadastro de benfeitores depende de entrega externa não validada

- **Prioridade / estado:** P2, integração confirmada; entrega e tratamento externo não verificados.
- **Evidência:** `site/src/pages/socio.astro:62–88`.
- **Problema:** o formulário envia dados ao FormSubmit. O frontend não comprova ativação do destinatário, entrega do e-mail, comportamento em falhas ou tratamento dos dados pelo serviço.
- **Solução:** validar o fluxo em ambiente controlado com dados fictícios e autorização do responsável; confirmar destinatário, redirecionamento, mensagens e proteção contra abuso oferecida pelo serviço. Informar ao usuário a finalidade do cadastro e o destino dos dados de forma apropriada.
- **Aceite:** registrar teste de recebimento e falha; não exibir confirmação de cadastro quando o envio não for concluído. Não enviar dados reais durante testes automatizados.

### SEC-03 — Lightbox monta HTML por interpolação de atributos

- **Prioridade / estado:** P3, fragilidade preventiva; XSS explorável não demonstrado.
- **Evidência:** `site/src/pages/cessao.astro:363–374`.
- **Problema:** `innerHTML` recebe strings construídas com `data-src`. Hoje esses atributos vêm do próprio markup estático; não foi identificado fluxo de entrada externa até esse ponto.
- **Solução:** ao revisar o componente, criar elementos com APIs do DOM e atribuir propriedades diretamente. Se as mídias passarem a vir do CMS, validar tipos e protocolos antes da renderização, incluindo regras específicas para embeds.
- **Aceite:** valores malformados não criam atributos ou elementos extras e os tipos de mídia aceitos estão explicitamente definidos.

## 9. Testes, configuração e manutenção

### QA-01 — Cobertura atual não protege os fluxos principais

- **Prioridade / estado:** P1 para inscrições/publicação; confirmado.
- **Evidência:** `site/src/services/events.test.ts:27–94`.
- **Problema:** existem quatro testes do serviço, cobrindo normalização, URLs inseguras, falhas e datas malformadas. Não há cobertura dos fluxos de inscrição, publicação de páginas, navegação ou interação. A suíte passa apesar do fluxo quebrado do Hallel.
- **Solução:** priorizar testes de publicação/visibilidade, datas e fusos, falha da API no build e destino da inscrição. Depois acrescentar verificação de links/recursos gerados e testes de interação para menu, galeria e formulários. Evitar testes que apenas repetem a implementação.
- **Aceite:** uma regressão equivalente a cada defeito crítico deve falhar em um teste mantido no repositório. Testes de terceiros devem usar mocks ou ambientes de teste, sem inscrições reais.

### QA-02 — Build não substitui checagem de tipos

- **Prioridade / estado:** P2, inconsistências confirmadas; diagnóstico formal de typecheck não executado.
- **Evidências:** `site/package.json:5–9`; `site/src/layouts/SiteLayout.astro:6–13`; `site/src/pages/contato.astro:7`; `site/src/pages/sobre.astro:9`; `site/src/pages/teste.astro:5`.
- **Problema:** não há comando de checagem de tipos. O layout recebe `active="contato"`, `legacyStyles` e `pageCss`, que não correspondem à interface declarada. O build concluiu mesmo com essas inconsistências.
- **Solução:** alinhar os consumidores ao contrato do layout, removendo propriedades obsoletas ou implementando as necessárias. Adicionar a ferramenta de checagem adequada ao Astro e um comando explícito, após aprovar a dependência necessária.
- **Aceite:** checagem de arquivos Astro/TypeScript passa e é executada no processo de validação do projeto.

### QA-03 — Falta padronização automatizada e processo de validação documentado

- **Prioridade / estado:** P2, ausência de scripts/configuração correspondente no projeto revisado.
- **Evidência:** `site/package.json:5–9`.
- **Problema:** não há comandos de lint e formatação, nem pipeline de CI encontrado no repositório. Uma automação externa pode existir, mas não foi verificada.
- **Solução:** acordar padrões mínimos, configurar ferramentas compatíveis e documentar a sequência de validação. Adicionar CI somente após definição do provedor e aprovação das mudanças de infraestrutura. Evitar reformatar todos os arquivos junto com correções funcionais.
- **Aceite:** novas alterações podem ser verificadas de forma reproduzível com comandos documentados, incluindo tipos, testes e build.

### OPS-01 — Documentação operacional e exemplo de ambiente ausentes

- **Prioridade / estado:** P2, confirmado na estrutura revisada.
- **Evidências:** `site/src/lib/api.ts:1`; `site/package.json`; ausência de README do projeto e exemplo de ambiente.
- **Problema:** não estão documentados instalação, versão de Node esperada, URL da API, contrato do CMS, hospedagem, regras de URL, atualização dos eventos e integração de inscrições. A API possui um endereço padrão embutido.
- **Solução:** criar README com instalação, execução, testes, build e publicação; documentar `PUBLIC_API_URL`, contratos e decisões operacionais. Criar exemplo de ambiente sem segredos e definir claramente os ambientes de desenvolvimento e produção. Campos prefixados com `PUBLIC_` não devem conter segredos.
- **Aceite:** uma pessoa consegue preparar e validar o projeto a partir de um checkout limpo usando somente a documentação e configurações não secretas fornecidas.

### OPS-02 — Regras de ignore duplicadas e exemplo de ambiente potencialmente ignorado

- **Prioridade / estado:** P3, confirmado.
- **Evidências:** `.gitignore:1–5`; `site/.gitignore:1–5`.
- **Problema:** o ignore dentro de `site/` repete caminhos com prefixo `site/`, que nesse local apontariam para uma pasta adicional. O ignore da raiz cobre os artefatos atuais, mas a duplicação é enganosa. A regra `.env.*` também ignora um futuro `.env.example`.
- **Solução:** consolidar as regras na raiz ou corrigir os caminhos relativos do arquivo interno. Se for criado um exemplo de ambiente, adicionar exceção explícita apenas para o arquivo sem segredos.
- **Aceite:** dependências, saída de build e ambientes reais continuam ignorados; o exemplo seguro pode ser versionado normalmente.

### OPS-03 — Instalação local contém dependências extraneous

- **Prioridade / estado:** P3, confirmado por `npm ls --depth=0`; causa não determinada.
- **Problema:** a instalação local contém pacotes extras marcados como `extraneous`. Alguns pertencem a cadeias nativas/WASM; não é correto concluir somente por esse resultado que o lockfile está corrompido.
- **Solução:** verificar reprodutibilidade com instalação limpa baseada no lockfile em ambiente controlado, registrando Node, npm e plataforma. Investigar divergências antes de alterar dependências ou regenerar o lockfile.
- **Aceite:** testes e build passam em checkout limpo, e a árvore de dependências esperada está documentada ou sem extras inexplicados.

### OPS-04 — Código e backups legados permanecem no artefato público

- **Prioridade / estado:** P3, confirmado.
- **Evidências:** `site/public/legacy-css-backup/`; `site/public/legacy/main.js`; `site/public/legacy/nav.js`; `site/scripts/migrate-page.ps1:9–10`.
- **Problema:** backups de CSS são copiados para a publicação. Há scripts de navegação antigos sem referências encontradas no código atual. O migrador espera HTML/CSS na raiz, arquivos que não estão presentes na estrutura analisada.
- **Impacto:** aumenta o volume do artefato e a ambiguidade sobre quais arquivos são a fonte oficial. Arquivos públicos não utilizados não são necessariamente baixados pelo visitante, portanto seu impacto não deve ser confundido com peso de carregamento da página.
- **Solução:** inventariar consumidores e classificar arquivos históricos antes de mover ou excluir. Documentar o migrador como histórico ou atualizar seu procedimento, se ainda necessário. Manter backups necessários fora do diretório de publicação.
- **Aceite:** o artefato contém somente recursos públicos necessários, sem quebrar links antigos que ainda precisem ser preservados.

### OPS-05 — Alterações locais precisam ser consideradas na entrega

- **Prioridade / estado:** P2 operacional, confirmado; não é defeito de código.
- **Evidência:** `git status --short` antes e depois da análise.
- **Situação:** já existiam sete arquivos modificados e oito imagens não rastreadas. Algumas páginas modificadas referenciam essas imagens novas.
- **Impacto:** uma publicação a partir do Git pode divergir do ambiente local se código e recursos necessários não forem incluídos juntos.
- **Solução:** revisar o diff e o conjunto de imagens com o responsável; versionar somente os arquivos intencionais quando solicitado. Não descartar mudanças locais nem tratar arquivos desconhecidos como lixo.
- **Aceite:** um checkout da revisão destinada à publicação contém todas as mídias referenciadas e reproduz o build esperado.

## 10. Pontos positivos a preservar

- Estrutura separada entre páginas, componentes, serviços, tipos e estilos.
- Layout compartilhado para cabeçalho, rodapé e metadados básicos.
- Componentes de botões com suporte a nomes acessíveis e links externos.
- Normalização defensiva da API, timeout e restrição de protocolos de URL.
- Testes existentes para respostas malformadas, falhas HTTP/rede e URLs inseguras.
- Parte das galerias já usa lazy loading, decodificação assíncrona e vídeos com `preload="none"`.
- Tratamento de falha na cópia da chave PIX.
- Geração estática adequada para o conteúdo institucional que muda pouco.

## 11. Plano recomendado de execução

### Etapa 1 — Fluxos e publicação confiáveis

Itens: EVT-01 a EVT-06, QA-01 e OPS-05.

Definir o sistema de inscrição, resolver a falha do CMS, estabelecer política de dados indisponíveis e controlar quais eventos podem ser publicados. Incluir os testes correspondentes e confirmar o conjunto de arquivos da entrega.

### Etapa 2 — Correção funcional e contratos

Itens: EVT-07, EVT-08, UI-01 a UI-04, UI-07 e QA-02.

Padronizar datas, contrato da API e URLs; corrigir mídias e âncoras; alinhar props e ativar checagem de tipos.

### Etapa 3 — Acessibilidade, dependências e integração externa

Itens: A11Y-01 a A11Y-06, SEC-01 e SEC-02.

Validar os fluxos por teclado, corrigir semântica e formulários, controlar animações, atualizar a dependência vulnerável e verificar entrega do cadastro em ambiente controlado.

### Etapa 4 — Manutenção, SEO e desempenho

Itens: CSS-01, CSS-02, PERF-01, PERF-02, SEO-01, QA-03, OPS-01 a OPS-04, UI-05, UI-06, UI-08 e SEC-03.

Consolidar estilos por partes, medir otimizações, completar metadados e documentação e retirar resíduos de migração após confirmação de uso.

## 12. Critérios gerais para encerrar as correções

- [ ] Inscrição do Hallel possui destino válido e fluxo testado sem dados reais.
- [ ] Nenhum formulário incompleto envia informações pessoais na URL.
- [ ] Falhas do CMS não substituem uma publicação válida por agenda incompleta.
- [ ] Atualização de eventos e prazos segue uma política explícita e testada.
- [ ] Rascunhos não geram páginas públicas; política de arquivo histórico está definida.
- [ ] Datas são consistentes nos fusos e limites acordados.
- [ ] Links internos e recursos são verificados no artefato final e na hospedagem real.
- [ ] Navegação principal, cards, galeria e FAQ funcionam por teclado.
- [ ] Conteúdo essencial permanece utilizável sem a animação JavaScript.
- [ ] Checagem de tipos, testes e build passam com evidências registradas.
- [ ] Cada bug corrigido possui teste de regressão adequado quando aplicável.
- [ ] Auditoria de dependências é revisada após atualizações.
- [ ] Um checkout limpo reproduz o resultado com todas as mídias necessárias.
- [ ] Documentação descreve instalação, integração, atualização de dados e publicação.
- [ ] Pendências e limites de verificação remanescentes são registrados sem alegação de sucesso não testado.

Mudanças de arquitetura, infraestrutura, dependências ou exclusão de arquivos devem ser planejadas e aprovadas antes da implementação. Este relatório não substitui essas decisões nem autoriza automaticamente todas as intervenções sugeridas.
