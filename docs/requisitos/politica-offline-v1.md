# Política offline — versão inicial

Esta decisão habilita no aplicativo Android as consultas do catálogo já preparado, o registro local de vendas e movimentos de estoque, e o reenvio quando a API voltar a responder. Não habilita cadastro/edição do catálogo, encomendas, análise, exportação, IA ou pagamento externo sem internet.

## Sessão e retenção

- Só há acesso offline depois de autenticação online e seleção de um negócio autorizado.
- O último negócio validado fica associado à sessão protegida do dispositivo. A permissão offline expira sete dias após a última validação online bem-sucedida. Também devem continuar válidos os limites de sessão já aplicados pelo fluxo de autenticação.
- O bloqueio biométrico existente continua obrigatório quando ativo. Não é armazenada senha em texto puro.
- Uma revogação ou remoção de vínculo feita no servidor não é conhecida enquanto o aparelho estiver desconectado. O aplicativo bloqueia o acesso ao receber a rejeição do servidor após reconectar; até lá, dados e operações locais permanecem recuperáveis no dispositivo.
- Catálogo e fila usam SQLite com SQLCipher. A chave é aleatória e guardada no SecureStore deste dispositivo. Perder SecureStore/chave significa que o banco local não pode ser aberto; reinstalar/builds sem SQLCipher não devem anunciar cache seguro.

## Vendas

- O snapshot do catálogo é consultivo; preço, disponibilidade e autorização finais continuam sendo validados pelo servidor no reenvio.
- Uma venda e a operação idempotente são gravadas na mesma transação local. A tela diz “Salva neste aparelho” até a confirmação do servidor.
- A operação usa a chave estável gerada no aparelho no cabeçalho `Idempotency-Key`. Repetição após timeout devolve a resposta canônica do primeiro processamento.
- A venda offline não processa pagamento. Forma de pagamento existente permanece somente informação declarada, conforme o escopo atual.
- Quando o servidor rejeita por versão/preço/produto/autorização, a fila preserva o payload e marca a operação para atenção; não converte rejeição em venda confirmada.

## Estoque

- O saldo mostrado offline é uma projeção: último saldo sincronizado mais movimentos locais pendentes. Saldo desconhecido não é tratado como zero.
- Venda e ajuste offline mudam essa projeção local; a operação preserva delta assinado, produto, negócio e chave própria.
- Na sincronização, o servidor aplica o delta ao saldo atual dentro da transação e deduplica pela mesma chave. O endpoint antigo de saldo absoluto continua para ajuste online e não é usado para replay de movimento offline.
- Alterações concorrentes são somadas como movimentos, sem “última gravação vence”. Produtos arquivados, saldos desconhecidos ou falta de autorização mantêm a operação em conflito para atenção.
- O modo offline não afirma disponibilidade global, pois outro dispositivo pode vender enquanto este estiver desconectado.

## Sincronização e cobertura

- Tentativas ocorrem com o app ativo ao detectar retorno de rede, ao voltar ao primeiro plano e pela ação manual. Rede disponível não garante API disponível.
- Falha de rede/servidor mantém a operação e seu payload; autorização, negócio/produto removido e conflito seguem para atenção. A fila não é apagada antes da confirmação.
- O catálogo local é parcial quando excede o limite de páginas preparado; telas que dependem do servidor exibem indisponibilidade e não simulam dados offline.
- Este banco local ainda não substitui backup comercial. O comerciante deve reconectar para que os registros tenham confirmação central.
