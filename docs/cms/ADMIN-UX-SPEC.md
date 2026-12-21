# Especificação de UX do Painel Admin (`cms/`)

Diretrizes visuais, navegação, fluxos e estados obrigatórios para que o responsável pela Missão Servos gerencie o site inteiro com tranquilidade, sem precisar entender programação.

---

## 1. Princípios de Experiência (Usuário Não Técnico)

1. **Linguagem pastoral e direta (`pt-BR`):** usar termos do cotidiano da Missão (*"Publicar no Site"*, *"Rascunho salvo"*, *"Ocultar anúncio"*, *"Alterações pendentes"*), nunca jargões como *deploy*, *JSON*, *schema*, *cache* ou *endpoint*.
2. **Medo zero de quebrar o site:** toda edição salva primeiro como **rascunho**. O site público só muda quando o dono clica em **"Publicar no Site"**.
3. **Sem editor drag-and-drop:** a ordem e a estrutura visual permanecem protegidas; o editor mostra formulários limpos, correspondendo exatamente à seção real do site.
4. **Enquadramento assistido:** ao trocar qualquer foto, o painel informa a proporção esperada (`16:9`, `4:3`, `1:1`) e oferece um **seletor visual de ponto focal** (basta clicar no rosto ou no ponto principal da foto).
5. **Reversível por padrão:** excluir mídia ou evento sempre usa *soft delete*, e blocos publicados mantêm histórico de revisões.

---

## 2. Identidade Visual do Painel Admin

Herdada diretamente de [docs/design-system/tokens.md](../design-system/tokens.md), com cara de ferramenta editorial limpa (sem aparência de dashboard genérico de SaaS):

- **Cores:** fundo `--gray-bg` (`#f8f7f3`), cartões `--white` (`#ffffff`), barra lateral/ações primárias `--black` (`#111111`), botão de publicar e acentos escuros `--yellow` (`#ffd500`), rótulos e links em fundo claro `--accent-on-light` (`#8a6500`), bordas `--border-light` (`#e5e2d8`).
- **Tipografia:** `Montserrat` (`400–800`), `tabular-nums` em datas, contadores e dimensões.
- **Geometria:** cantos retos padronizados em **`5px`** (`--radius-sm/md`).
- **Componentes:** `shadcn/ui` adaptado aos tokens acima (sem sombras exageradas, sem gradientes neon, sem `<svg>` desenhado à mão — ícones via `lucide-react`).
- **Responsividade:** usável tanto no computador quanto no celular (`1440px`, `768px`, `390px`) — o dono frequentemente troca um anúncio ou publica um aviso pelo telefone.

---

## 3. Mapa de Telas e Navegação

Barra lateral fixa no desktop / gaveta (`Sheet`) no mobile, com **6 itens principais**:

1. **Início (`/`)**
2. **Páginas (`/paginas`)**
3. **Anúncios (`/anuncios`)**
4. **Eventos (`/eventos`)**
5. **Mídia (`/midia`)**
6. **Equipe e Histórico (`/equipe`, `/historico`)** *(Equipe visível só para `owner`)*

Barra superior discreta: indicador de estado (**"Tudo publicado"** ou **"3 alterações aguardando publicação"**) + botão principal **`Publicar no Site`**.

### 3.1 Login e Aceite de Convite (`/login`, `/convite/[token]`)
- Apenas e-mail e senha (zero botão de *"Criar conta"* público).
- Tela `/convite/[token]` valida o token de uso único, exibe o e-mail convidado e permite definir nome e senha forte.

### 3.2 Início (`/`)
- Cartão principal de status: data/hora da última publicação, botão **`Publicar no Site`** (abre diálogo de confirmação listando o que vai mudar).
- Resumo rápido (3 indicadores `tabular-nums`): *Alterações em rascunho*, *Anúncios ativos / total*, *Eventos publicados*.
- Atalhos diretos: *Criar novo evento*, *Gerenciar anúncios*, *Editar Página Inicial*.

### 3.3 Editor de Páginas (`/paginas` e `/paginas/[pageKey]`)
- `/paginas` mostra uma grade limpa com as 9 páginas + **Configurações Gerais** (`site`), indicando quais têm alterações em rascunho.
- `/paginas/[pageKey]` organiza os blocos fixos em abas/acordeões com o nome real da dobra (ex.: em `Home`: *Carrossel do Topo*, *Viva a Missão*, *Nossas Frentes*, *Boletim*, *Programação*, *Continente Digital*, *Lives*, *Carisma*, *Sustente a Obra*, *Citação*).
- Cada bloco traz:
  - Campos com contador de caracteres em tempo real (ex.: `34 / 42`);
  - Validação imediata em português (`"Use um link começando com https:// ou /"`);
  - `MediaPicker` para trocar fotos/vídeos com prévia na **proporção real** do card;
  - Botão **`Salvar Rascunho`** + **`Ver Histórico`** (permite restaurar uma versão anterior para o rascunho).
- Listas repetíveis (ex.: slides do carrossel, galeria do Caminho, galeria da Chácara, FAQ, boletim, programação) têm botões **`Adicionar item`**, **`Remover`**, **`Subir` / `Descer`** (reordenação acessível por teclado, sem depender de arrastar).

### 3.4 Anúncios e Banners (`/anuncios`)
- Lista os 4 espaços de propaganda da Home (e futuros espaços) com:
  - Miniatura na proporção correta + etiqueta do formato (*"Horizontal largo · 1200×400 px"* ou *"Vertical lateral · 1080×1350 px"*);
  - Interruptor grande **`Visível no site`** / **`Oculto no site`** (mostra aviso claro: *"Ao ocultar, o espaço é recolhido automaticamente sem deixar buraco"*);
  - Botão **`Editar`** para trocar a arte, texto alternativo, link de destino, opção *"Abrir em nova aba"* e agendamento opcional (*"Mostrar entre data X e data Y"*).

### 3.5 Eventos (`/eventos`, `/eventos/novo`, `/eventos/[id]`)
- Lista com filtros por status (**Todos**, **Publicado**, **Rascunho**, **Arquivado**) e busca por título.
- Formulário dividido em 4 blocos objetivos:
  1. **Identidade:** título, slug (gerado automaticamente e editável), categoria opcional, capa (`16:9` com ponto focal), resumo curto, descrição, programação e avisos importantes.
  2. **Data e Local:** início/fim do evento, nome do local, endereço, cidade/UF, link do Google Maps.
  3. **Inscrições e Exibição:** link externo de inscrição, início/fim das inscrições, janela opcional de exibição no site.
  4. **Publicação:** status (`Rascunho` / `Publicado` / `Arquivado`), toggle *Destaque*, botão salvar.
- A estrutura cobre tanto o `/eventos.html` atual quanto a futura página renovada de eventos sem exigir retrabalho.

### 3.6 Biblioteca de Mídia (`/midia`)
- Upload com *drag-and-drop* e seleção de pasta (`home`, `caminho`, `hallel`, `chacara`, `ads`, `eventos`, etc.).
- Barra de progresso real durante o upload direto para o Cloudflare R2.
- Ao clicar em uma mídia: exibe dimensões reais (`width × height`), peso, texto alternativo padrão, lista de onde está sendo usada no site e botão de excluir (desabilitado se estiver em uso).

### 3.7 `MediaPicker` e Seletor de Ponto Focal (Componente Reutilizável)
- Modal (`Dialog`) com duas abas: **`Escolher da biblioteca`** e **`Enviar nova foto/vídeo`**.
- Depois de selecionar a foto, mostra a moldura com a **proporção exata do card** (`16:9`, `4:3`, `1:1` ou `3:4`) e permite clicar na imagem para posicionar o ponto focal (grava `objectPosition`, ex.: `"50% 24%"`).

---

## 4. Estados Obrigatórios em Todas as Telas

Todo carregamento ou ação assíncrona deve implementar os 4 estados abaixo:

| Estado | Como Aparece no Painel |
| :--- | :--- |
| **`Loading`** | Skeletons discretos com a altura real dos cards/linhas (zero salto de layout). |
| **`Empty`** | Mensagem curta explicativa + botão de ação primária (ex.: *"Nenhum evento cadastrado ainda. Criar primeiro evento"*). |
| **`Error`** | Alerta claro em português com motivo acionável e botão **`Tentar novamente`** (zero stack trace ou código técnico cru). |
| **`Success`** | Confirmação discreta (`toast`) + atualização imediata do indicador *"Alterações pendentes"* / *"Publicado às HH:mm"*. |
