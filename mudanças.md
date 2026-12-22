# Missão Servos — Melhorias no CMS e no site público

Este documento reúne oito mudanças propostas. As caixas de seleção indicam o que verificar antes de considerar cada mudança concluída.

## Acesso ao painel

### 1. Redesenhar a tela de login

Adaptar a composição da imagem de referência à identidade da Missão Servos. Manter o formulário como elemento principal, com identificação clara do painel, campos de e-mail e senha e botão **Entrar**.

> ![imagem de referencia](image.png)

- [x] Em celular e computador, os campos, o botão e as mensagens de erro ficam legíveis sem rolagem horizontal.
- [x] A ordem de navegação por teclado acompanha a ordem visual dos campos e controles.

### 2. Permitir mostrar e ocultar a senha

Adicionar um botão dentro do campo de senha. A senha começa oculta.

- [x] **Mostrar senha** revela o valor digitado e muda para **Ocultar senha**.
- [x] Alternar a visibilidade preserva o valor, funciona pelo teclado e não envia o formulário.

## Conteúdo e publicação

### 3. Permitir links em todos os banners

Disponibilizar o campo **Destino** em todos os editores de banners, inclusive em cada slide do carrossel da página inicial. O administrador pode adicionar, trocar ou remover o link de cada imagem separadamente.

- [ ] Publicar dois slides com destinos diferentes e verificar se cada um abre a página correta por clique, toque e teclado.
- [ ] Confirmar que os links internos levam ao site público e que os externos mantêm o endereço informado.
- [ ] Remover o destino de um slide e verificar se a imagem continua visível, sem link vazio e sem interferir nos controles do carrossel.
- [ ] Rejeitar endereços inseguros e explicar o erro junto ao campo.

### 4. Exibir os nomes atuais das seções no CMS

Evitar que o painel identifique uma seção pelo conteúdo que ela tinha inicialmente. Usar o título editável quando disponível. Se o título estiver vazio, identificar a seção pela função ou posição, como **Destaque da página inicial**.

**Exemplo de validação** — Se o administrador trocar “Boletim da Missão” por “Notícias da comunidade”, o novo nome deve aparecer na lista de seções e no editor após salvar e recarregar.

- [ ] Renomear uma seção preserva seu conteúdo, posição e vínculo com a página.
- [ ] Limpar o título mantém a seção identificável no CMS. O rótulo administrativo não aparece no site.

### 5. Tornar o nome do evento opcional

Permitir criar, editar e publicar eventos com o campo **Nome do evento** em branco. No site público, omitir o título e o espaço reservado a ele.

- [ ] Salvar e reabrir um evento sem nome mantém o campo vazio. Um nome composto apenas de espaços recebe o mesmo tratamento.
- [ ] Na listagem e na página do evento, não aparecem títulos vazios, textos como “Sem nome” ou espaços extras.
- [ ] O evento continua acessível pelo link, com identificação adequada para leitores de tela. No CMS, o administrador consegue distingui-lo pela data e pelo local.
- [ ] Eventos com nome continuam exibindo o título normalmente.

## Navegação e uso diário

### 6. Manter os avisos visíveis durante a rolagem

Exibir confirmações e erros em avisos flutuantes fixos no canto da tela. Quem salvar uma alteração no fim de um formulário deve ver o resultado sem voltar ao topo.

- [ ] Testar uma ação bem-sucedida e uma falha no fim de uma página longa. O aviso permanece visível ao rolar.
- [ ] Em telas pequenas, os avisos não cobrem a ação principal. Avisos simultâneos não se sobrepõem.
- [ ] Leitores de tela anunciam o resultado sem deslocar o foco. Erros de preenchimento também aparecem junto aos campos correspondentes.

### 7. Melhorar a barra de navegação

Organizar a barra superior e o menu lateral para que o usuário reconheça a página atual e encontre as ações disponíveis em qualquer tamanho de tela.

- [ ] A seção ativa tem indicação visual além da cor e identificação para leitores de tela.
- [ ] Em telas pequenas, o menu abre e fecha por toque e teclado. Ao fechar, o foco volta ao botão que abriu o menu.
- [ ] Títulos longos e ações da página não se sobrepõem nem ficam inacessíveis.

### 8. Padronizar espaçamentos e dimensões

Aplicar uma escala compartilhada de espaçamento em todo o painel. Aproximar elementos relacionados, como rótulo, campo e mensagem de erro. Usar intervalos maiores entre grupos de campos e entre seções.

- [ ] Cabeçalhos, cartões, tabelas e formulários seguem os mesmos alinhamentos e margens em páginas equivalentes.
- [ ] A distância entre elementos permite distinguir grupos de conteúdo mesmo sem divisórias.
- [ ] Em celular, tablet e computador, os controles continuam fáceis de acionar e o conteúdo não sofre cortes.

## Diretrizes visuais para todas as mudanças

Usar o [Material Design 3](https://m3.material.io/) como referência em toda a interface, preservando a identidade da Missão Servos. A tabela orienta a revisão dos componentes e fluxos existentes.

| Área                    | O que revisar                                                                                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fundamentos visuais     | Formas, bordas, cantos, elevação, sombras, opacidade, ícones, imagens, ilustrações e movimento.                                                                                                      |
| Espaçamento e dimensões | Escala, margens, preenchimento, intervalos, proporções, limites de largura e altura, ritmo vertical e densidade.                                                                                     |
| Layout                  | Grades, colunas, contêineres, alinhamento, distribuição, sobreposição, espaços livres e fluxo do conteúdo no painel e na barra lateral.                                                              |
| Tipografia              | Família, escala, peso, altura de linha, espaçamento entre letras, hierarquia, largura de leitura, alinhamento e truncamento.                                                                         |
| Cores                   | Paleta principal, secundária e neutra, superfícies, texto, bordas, cores semânticas, contraste e estados interativos nos temas claro e escuro.                                                       |
| Componentes             | Botões, campos, seletores, cartões, tabelas, listas, indicadores, avatares, menus, abas, diálogos, avisos, banners, carrosséis, paginação e gráficos.                                                |
| Especificações          | Documentar estrutura, variantes, tamanhos, espaçamento interno, alinhamento, conteúdo, comportamento e acessibilidade por componente.                                                                |
| Interações              | Passagem do ponteiro, foco, seleção, acionamento, desativação, arraste, teclado, transições, progresso, carregamento e falhas.                                                                       |
| Responsividade          | Definir pontos de quebra, grades e dimensões fluidas, adaptação de texto e espaçamento, visibilidade, rolagem e áreas de toque.                                                                      |
| Acessibilidade          | HTML semântico, contraste, foco visível, teclado, leitores de tela, atributos ARIA quando necessários, redução de movimento e identificação de erros.                                                |
| Padrões de tela         | Aplicar regras comuns a login, cadastro, busca, filtros, listagens, detalhes, painel, configurações, confirmações e estados vazios ou de erro.                                                       |
| Documentação            | Centralizar valores reutilizáveis de cor, espaço, tamanho, tipografia, raio, sombra, movimento e pontos de quebra. Registrar nomes, regras de uso e versões para manter o código alinhado ao design. |

## Verificação final

- [ ] Conferir as telas em larguras de 390, 768 e 1440 pixels, incluindo conteúdo longo, ausente e em carregamento.
- [ ] Percorrer os fluxos por teclado e verificar foco, mensagens, contraste e navegação por toque.
- [ ] Conferir o resultado de banners, seções e eventos no site público após a publicação em ambiente de teste.
