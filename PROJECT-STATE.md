# Missão Servos — CMS | 22/12/2026

## Estado Atual
Implementação local parcial de mudanças.md conforme SPEC.md.
O painel usa Next.js e o site público usa Astro.
As alterações de publicação, busca, acesso e mídia da sessão anterior foram preservadas.
O workspace tem edições concorrentes, inclusive em arquivos de eventos e identidade.
Sem deploy, alterações de produção ou migrações nesta sessão.

## Última Sessão
- Login local em http://localhost:3000/login. O teste de origem inválida passou no Playwright.
- Rede do GitHub e escrita no Git original bloqueadas. Commit preparado em cópia para exportação.
- Login com relevo dourado em CSS e alternância de senha acessível.
- Login validado nos dois temas em 390, 768 e 1440 px com erro simulado e teclado.
- Gaveta móvel com diálogo Radix e restauração do foco.
- Estilos de painel, temas e medidas em cms/src/app/globals.css.
- Guia de uso em docs/design-system/painel-v2.md.
- Avisos de ações em fila fixa e erros junto aos campos.
- Slides da home e da página de sócio com destino independente.
- Links opcionais em BannerCta e na capa do Hallel.
- O link é removido do JSON quando o editor limpa o destino.
- Os títulos de seção salvos identificam a lista, o editor e o resumo de publicação.
- A página e os cartões públicos de evento omitem títulos vazios.
- A lista do CMS usa data, local e slug para desambiguar eventos.
- O formulário e os contratos aceitam nome vazio. A gravação depende da migração.
- A regressão de criação e reabertura em cms-workflows.spec.ts exige sessão de teste.
- As restrições SQL ainda impedem nomes de eventos e destinos de anúncio vazios.
- check:all passou, incluindo 91 arquivos Astro sem diagnósticos.
- Build do CMS e build de teste do site concluídos.
- As últimas execuções passaram com 51 testes de contratos, 86 do CMS e 33 do site.
- Playwright no Chrome passou em 14 cenários do site e 6 de acesso e segurança.
- Quatro cenários autenticados ficaram sem credenciais de teste.
- O teste do site usa dados locais e uma API simulada de eventos.
- Impeccable indisponível no cache local.

## Próximos Passos Imediatos
1. Conferir git status e edições simultâneas antes de retomar.
2. Obter autorização para a migração em cms/src/db/schema.ts e cms/drizzle.
3. Revisar chk_events_title_len, chk_ad_slots_draft_href_len e chk_ad_slots_published_href_len.
4. Alinhar os contratos de anúncios, AdsManager e AdminAdBanner com a migração.
5. Usar automated-testing para confirmar persistência e publicação em banco isolado.
6. Validar menu, foco, avisos e título salvo com sessão administrativa de teste.
7. Conferir o checklist remanescente em mudanças.md com o publicador de teste.

### Pendências anteriores de infraestrutura

1. Confirmar o domínio público com o responsável pelo site.
2. Verificar se o deploy ativo do CMS já usa SITE_PUBLIC_URL e SITE_DEPLOY_HOOK_URL na Vercel.
3. Usar o hook do projeto Cloudflare Pages do site, na branch de publicação correta.
4. Após autorização de produção, publicar uma alteração controlada e comparar /cms-build.json com o histórico.
5. Validar anúncios e busca com credenciais E2E de teste usando automated-testing.

## Comandos de Execução e Verificação
- npm run check:all
- npm run test:all
- npm run dev:cms (porta 3000)
- npm run test:e2e:site (porta padrão 4321)
- Usar PLAYWRIGHT_CHANNEL=chrome para o navegador instalado.
- npm run check:cms
- npm run test:cms
- npm run build:cms
- npm run test:e2e:cms (porta 3100, após build)

## Pendências, Riscos e Bloqueios
- Os valores da Vercel e os registros de produção não foram inspecionados.
- A configuração sintaticamente válida do hook não garante o sucesso da chamada externa.
- Verificar o cabeçalho CORS do HTML após deploy na CDN.
- Conferir o Git antes de retomar. Este resumo pode ficar desatualizado.
