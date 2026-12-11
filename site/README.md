# Site — Missão Servos do Espírito Santo

Site institucional estático em Astro, com agenda consultada no CMS durante a geração. O backend do CMS e a configuração da hospedagem não fazem parte deste repositório.

## Preparação

Execute os comandos nesta pasta (`site/`). Use Node **22.23.4 ou superior** e npm **9.6.5 ou superior**, conforme `package.json` e `.nvmrc`.

```sh
npm ci
```

Crie `.env` a partir de `.env.example` usando seu editor. `PUBLIC_API_URL` é a base pública da API, sem `/events` ao final. Não coloque tokens ou senhas em variáveis `PUBLIC_`. A URL deve usar HTTP(S), sem credenciais, query string ou fragmento. Sem configuração, a aplicação usa `https://cms-c5az.onrender.com/api`.

```sh
npm run dev
```

Use a URL mostrada pelo Astro. Páginas que consultam eventos precisam do CMS disponível também em desenvolvimento.

## Verificação

```sh
npm test
npm run check
npm exec playwright install chromium
npm run test:e2e
npm audit
npm run format:check
```

O Playwright inicia uma API fictícia local, exige que um build com HTTP 500 falhe, gera um build com evento publicado e rascunho e verifica as páginas no Chromium. Os testes bloqueiam serviços externos; não comprovam entrega de e-mail, inscrições, pagamentos ou comportamento da hospedagem real. A porta 4321 deve estar livre.

**Isolamento do artefato de teste:** `test:e2e` gera os arquivos de teste em `dist-test/`, sem sobrescrever `dist/`. Para publicar, execute `npm run build` com a API real e publique somente após saída bem-sucedida.

O código foi padronizado com o Prettier configurado. Use `npm run format` para formatar alterações e `npm run format:check` para verificá-las.

### Instalação no Windows

A reinstalação pelo lockfile foi executada com Node 22.23.5 e npm 10.9.9, seguida de testes e build controlado aprovados. Nesse ambiente, `npm ls --depth=0` ainda lista `@img/sharp-wasm32@0.35.5` e `@napi-rs/wasm-runtime@1.2.7` como `extraneous`, inclusive após `npm ci`. Ambos constam no lockfile como dependências opcionais de cadeias WASM; não são dependências diretas do site. Esse resultado foi reproduzido e não impediu as verificações. Não é necessário adicioná-los ao `package.json` para esconder o aviso.

## Build e publicação

```sh
npm run build
npm run preview
```

A saída publicável é `dist/`. A configuração atual pressupõe publicação na raiz de `https://servosdoespiritosanto.com`, com páginas como `/sobre.html` e `/eventos/slug.html`. O domínio configurado deve ser confirmado com o responsável antes da publicação. Redirecionamentos de URLs antigas sem extensão devem ser definidos na hospedagem.

O build interrompe em erro HTTP, timeout de 10 segundos, JSON inválido, formato de resposta inválido, resposta não vazia sem registros válidos ou slugs duplicados. Uma lista vazia válida é aceita. A hospedagem deve conservar a versão anterior quando o build falhar; isso não é configurado pelo frontend.

## Contrato consumido do CMS

Endpoint: `GET {PUBLIC_API_URL}/events`. Resposta: array de eventos ou objeto `{ "events": [...] }`.

Campos principais:

| Campo                                                         | Uso                                                                                                                                                            |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `slug`, `name`                                          | Identificação e título; `title` é alternativa de `name`. Slugs são normalizados e precisam ser únicos.                                                         |
| `status`                                                      | Apenas `published` gera página pública. Ausente vira `draft`; `state` é localização.                                                                           |
| `starts_at`, `ends_at`                                        | Datas do evento; também aceita `start_at` e `end_at`.                                                                                                          |
| `display_starts_at`, `display_ends_at`                        | Janela inclusiva por dia da listagem; aceita as variantes `display_start_at` e `display_end_at`.                                                               |
| `registration_url`                                            | Destino HTTP(S) da inscrição; também aceita `registrationUrl`.                                                                                                 |
| `registration_starts_at`, `registration_ends_at`              | Prazos; também aceita `registrationStartAt` e `registrationEndAt`.                                                                                             |
| `cover_url`, `cover_path`                                     | Imagem HTTP(S) ou caminho relativo à base da API. `/uploads/a.jpg` usa a raiz do CMS; `uploads/a.jpg` usa o caminho da base, por exemplo `/api/uploads/a.jpg`. |
| `summary`, `description`, `schedule`, `important_information` | Conteúdo textual.                                                                                                                                              |
| `venue_name`, `address`, `city`, `state`, `maps_url`          | Localização; aceita alternativas no objeto `location`.                                                                                                         |
| `is_featured`, `is_fixed`, `category`                         | Destaque, marcação e categoria.                                                                                                                                |

Datas civis usam `YYYY-MM-DD`, preservando o dia. Timestamps devem incluir `Z` ou offset explícito. A apresentação usa `America/Cuiaba`. Prazos civis incluem o dia inteiro; timestamps de inscrição são comparados como instantes.

Registros sem identificação/título ou com intervalos invertidos de evento/inscrição são descartados. Datas de evento inválidas podem aparecer como “Data a confirmar”; prazos de inscrição inválidos impedem a abertura do link. Janela de exibição inválida oculta o evento da listagem. Esses tratamentos não substituem validação no CMS.

### Atualização e histórico

Eventos `published` mantêm páginas individuais mesmo fora da janela de listagem, permitindo histórico. Rascunhos e outros status não geram páginas. A lista, o sitemap e o conteúdo refletem o último build.

Com JavaScript, o detalhe recalcula a abertura da inscrição a cada segundo a partir dos prazos incorporados no HTML. Alterações desses prazos no CMS ainda exigem novo build; sem JavaScript vale o estado gerado. O sistema que recebe inscrições deve validar prazo e vagas no servidor.

Ainda precisam ser configurados externamente os rebuilds por alteração do CMS e por transições da janela de exibição, com atraso máximo acordado com o responsável.

## Inscrições e benfeitores

- O Hallel e a URL antiga `/inscricao.html` oferecem atendimento pelo WhatsApp. Não há conclusão de inscrição nem pagamento nessa página.
- O cadastro de benfeitores usa POST para FormSubmit. A ativação do destinatário, recebimento e tratamento de falhas precisam ser validados pelo responsável com dados fictícios autorizados.

## Estrutura e histórico

- `src/pages/`: rotas; `src/layouts/` e `src/components/`: estrutura compartilhada.
- `src/services/events.ts`: consulta, normalização e política de publicação.
- `src/lib/`: datas, inscrições, calendário, carrosséis e módulos interativos.
- `src/styles/`: estilos atuais; `src/assets/`: imagens otimizadas no build; `public/`: recursos estáticos (vídeos e ativos públicos).
- `tests/`: testes de navegador; testes unitários ficam junto do código.
