# Painel da Missão Servos · versão 2

As medidas e cores ficam em `cms/src/app/globals.css`. Os componentes compartilhados ficam em `cms/src/components/ui`. As telas usam português do Brasil.

## Fundamentos

O tema acompanha o sistema. Usar `--bg-canvas` no fundo, `--surface` em superfícies elevadas, `--fg-primary` em títulos, `--fg-muted` em instruções e `--yellow` com texto escuro na ação principal. Erro e sucesso combinam texto com ícone. O contorno de foco usa `--focus-color`.

Space Grotesk identifica títulos e campos. JetBrains Mono é reservada para endereços e identificadores. Texto de 14 a 16 px, títulos de página de 30 px e números tabulares. Usar transições de 140 a 200 ms e respeitar movimento reduzido.

| Elemento | Estrutura e dimensões | Interação e acesso |
|---|---|---|
| Login | Painel com raio de 32 px, formulário até 416 px, relevo dourado em CSS com raio de 22 px | E-mail, senha, alternância de visibilidade e Entrar nessa ordem. Preservar valores em erros |
| Formulário | Rótulo, controle, ajuda ou erro com 8 px entre itens. Grupos a 16 px e seções a 24 px | Associar rótulos e erros pelo identificador. Desabilitar envio durante gravação |
| Destino | Um campo por imagem, até 500 caracteres | Aceitar HTTPS ou caminho iniciado por barra simples. Limpar remove o link da imagem e preserva os botões independentes |
| Barra e navegação | Cabeçalho de 64 px e lateral recolhível. Gaveta até 320 px | Página ativa marcada por forma e aria-current. Escape fecha a gaveta e restaura o foco |
| Cartão e tabela | Margens de 16 a 32 px, células com 12 px verticais e 16 px horizontais | Ações com nome acessível. Texto longo quebra dentro do cartão. Reservar espaço durante carregamento |
| Botão e seletor | Ação principal amarela, secundária neutra e destrutiva com confirmação | Alvo de 48 px, foco visível, estado desativado durante operação |
| Aviso | Pilha fixa à direita, até 400 px de largura e 32% da altura útil | Sucesso com status e erro com alert. Dispensar individualmente sem mover o foco ao aparecer |
| Carrossel | Imagem e controles independentes | Somente o slide ativo participa da navegação. Suspender avanço com foco, ponteiro ou preferência por movimento reduzido |

## Adaptação

Abaixo de 768 px priorizar o formulário em uma coluna. A partir de 768 px exibir a arte decorativa do login. A partir de 1024 px apresentar a lateral permanente. Testar em 390, 768 e 1440 px com títulos longos e vazios. Verificar que nenhum aviso cobre a ação de salvar no fim do formulário.
