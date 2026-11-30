# Consulta de alertas e localização da venda

## UC32 e decisões de geração

`GET /api/alertas?pagina=0` consulta o histórico persistido em `eventos_aviso` para o negócio ativo. A resposta contém `registros` e `temMais`, com até 50 registros por página. A consulta usa a sessão autorizada e não altera estoque, meta ou vendas.

- O aviso de estoque aponta para o produto. A consulta exige acompanhamento habilitado, saldo de referência conhecido e limite configurado. O snapshot precisa informar `saldoConsiderado` e `limiteMinimo`.
- O aviso de meta aponta para as vendas do período usado. A meta de referência deve pertencer ao negócio. O snapshot precisa informar `totalConsiderado` e `valorAlvo`.
- Ambos usam `inicio` e `fim` em ISO 8601, `ocorridoEm` como instante e `pendenteSincronizacao` quando aplicável. O resultado diferencia a avaliação histórica, dados pendentes e mudanças verificáveis na referência de estoque ou na meta. Eventos sem justificativa verificável são omitidos. A chave única existente por negócio impede cópias do mesmo evento persistido.
- Uma preferência desabilitada para o canal aplicativo no negócio ou para o usuário suprime o aviso opcional na consulta, inclusive se a outra estiver habilitada. Na ausência de preferência contrária, o evento registrado pode ser consultado. Mensagens operacionais continuam nos fluxos que as produzem.

D03 ainda não define saldo global atualizado, movimentos e política de insuficiência. D10 ainda não define geração, canais de entrega, hierarquia de preferências, periodicidade, revisão e reaviso. Esta entrega não cria um produtor de eventos, nem alerta geográfico, de tendência ou de queda de vendas. Sem eventos elegíveis persistidos, a lista fica vazia.

## Barra de notificações do Android

A tela **Avisos** permite habilitar os canais do Android e publicar um aviso consultável na barra mediante ação explícita. A mensagem do sistema é genérica e os detalhes ficam no aplicativo autenticado. O módulo mobile `src/notificacoes` separa o catálogo de tipos e canais da entrega. O recurso é local ao aparelho, sem push remoto e sem publicação automática dos eventos de UC32.

A futura fila UC33/UC34 poderá chamar `notificacoesDoSistema.notificarVendaOfflineSincronizada({ operacaoId, vendaId })` somente após gravar a confirmação definitiva do servidor. Use a mesma identificação da operação nas repetições. O módulo usa essa identificação para consolidar a notificação enquanto estiver na barra. A fila continua responsável por executar o aviso na transição para sincronizada, pois a fila persistente ainda não existe. O envio não pede permissões e a ausência de autorização do Android não interfere na confirmação da venda.

## Localização da venda

O registro `POST /api/vendas` aceita o objeto opcional `localizacao`, com latitude e longitude numéricas (até cinco casas decimais), precisão declarada de 0,1 a 1.000 metros e instante da captura. A migração Flyway V28 inclui quatro colunas anuláveis em `vendas`. O detalhe autorizado `GET /api/vendas/{id}` expõe a localização com origem `DISPOSITIVO`; o resumo e a resposta do POST mantêm seus formatos. Vendas antigas retornam localização nula. A chave idempotente vincula também a localização, quando enviada. A autoria e a ocorrência continuam independentes da captura. O cliente mantém uma tentativa sem resposta em memória, conforme o fluxo existente. Não há fila persistente de sincronização UC33/UC34.

O app solicita permissão em primeiro plano somente ao tocar em **Usar localização atual** e faz uma leitura pontual. É possível cancelar, remover ou confirmar sem esperar. Não há captura manual, armazenagem de trajetos, associação ao perfil, exibição de coordenadas na tela ou compartilhamento automático. No Android, **Abrir no mapa** pede confirmação antes de entregar o ponto ao aplicativo de mapas escolhido pelo sistema. A web mantém a indicação de localização, sem integração com um provedor de mapas. A posição é declarada pelo dispositivo e não comprova onde a venda aconteceu.

Para a LGPD, a finalidade proposta é permitir ao negócio consultar o local opcional de uma venda. O acesso segue as permissões vigentes de consulta de vendas no negócio ativo. As coordenadas não são copiadas para auditoria, resposta idempotente ou telemetria. Antes do uso em produção, ainda é necessário definir base legal, aviso de privacidade, prazo de retenção ou anonimização, tratamento de backups e procedimento para excluir ou exportar o dado. A permissão do sistema, por si só, não resolve essas decisões. Até definir retenção específica, a posição acompanha o ciclo do registro de venda.
