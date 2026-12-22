# Eventos

Na criação e na leitura pública, title ausente ou em branco vira string vazia. No PATCH, omitir mantém o nome e enviar vazio limpa. Nomes preenchidos aceitam 3 a 160 caracteres após aparar espaços. O painel gera o slug obrigatório para novos eventos sem nome.

## Banners e seções

Em slides da home e de sócio, na capa de Hallel e nos blocos BannerCta, href é opcional. Enviar caminho interno iniciado por barra simples ou URL HTTPS segura de até 500 caracteres. Omitir a propriedade para remover o destino da imagem. Os links dos botões de ação são independentes.

Em pendingBlocks, title pode trazer o título atual do rascunho. A identificação permanente continua sendo pageKey e blockKey. O rótulo administrativo de recurso não integra o conteúdo publicado.

A persistência de eventos sem nome e anúncios sem destino requer compatibilizar as restrições SQL antes da liberação.
