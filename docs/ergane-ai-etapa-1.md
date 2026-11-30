# Ergane AI · Fundação WebSocket

## Decisão de transporte

Na base `develop` (`312678f`), a API é um monólito modular com Spring Boot 4.1.2, alvo Java 21 e PostgreSQL. Docker e CI usam Java 21. A API já verifica JWT RS256, sessão revogável e acesso ao negócio ativo. Os papéis pertencem aos vínculos de cada negócio. Qualquer papel com vínculo ativo pode fazer o ping técnico, que não consulta dados. As ferramentas futuras deverão reaplicar as permissões de cada caso de uso.

O endpoint `GET /ws/inteligencia` usa WebSocket nativo do Spring, mensagens JSON de texto e subprotocolo `ergane.ai.v1`. O construtor nativo WebSocket atende a Expo e navegadores. STOMP e SockJS acrescentariam destinos, assinaturas e fallbacks desnecessários para a comunicação ponto a ponto. REST mantém seu contrato.

## Autenticação e isolamento

- O upgrade exige o Resource Server existente. Clientes nativos podem enviar `Authorization: Bearer <JWT>` e oferecer `ergane.ai.v1`. Navegadores oferecem `["ergane.ai.v1", "bearer.<JWT>"]`, pois o construtor WebSocket padrão não permite definir Authorization. Não combine os formatos. O resolver só aceita a alternativa em `GET /ws/inteligencia`. A resposta negocia apenas `ergane.ai.v1`. Nenhum JWT vai na URL.
- Após o Resource Server autenticar, um filtro retira a credencial dos cabeçalhos entregues ao handler. O registro guarda os identificadores do principal, a conta ativa e a expiração, sem guardar o JWT. Proxies, APM e logs de entrada devem ocultar `Authorization` e `Sec-WebSocket-Protocol`.
- O vínculo é verificado antes do upgrade. Cada ping revalida sessão, identificação do token vigente e vínculo com a conta fixada no handshake. A próxima mensagem técnica detecta revogação, renovação ou troca de negócio. A limpeza periódica fecha conexões expiradas ou ociosas, mesmo sem novos eventos.
- Credencial ausente, inválida ou expirada retorna HTTP 401. Conta sem autorização ou origem recusada retorna 403. O cliente não determina conta, usuário ou papel.
- O handshake mantém a verificação de origem do Spring. O perfil exclusivamente local admite Expo Web em `http://localhost:8081` e `http://127.0.0.1:8081`. Origens adicionais usam HTTPS explícito, sem curingas. Clientes nativos sem Origin continuam sujeitos ao JWT. Clientes que enviam Origin passam pela mesma verificação. CORS e CSRF de REST ficaram preservados.

## Protocolo ativo

Cliente envia:

    {"version":1,"type":"system.ping","requestId":"c5acb072-2f7f-489b-a5bb-85c12d67feb8"}

Servidor responde:

    {"version":1,"type":"system.pong","messageId":"e4619d89-d1ca-4c13-bada-a980a88b6cb9","requestId":"c5acb072-2f7f-489b-a5bb-85c12d67feb8","occurredAt":"2026-11-30T12:00:00Z"}

O servidor envia `connection.ready` depois da admissão. Eventos de saída têm versão, tipo, UUID de mensagem e instante UTC. Quando há uma correlação válida, a resposta preserva seu UUID. Entradas inválidas retornam `connection.error` com `errorCode` igual a `MENSAGEM_INVALIDA`, `VERSAO_INCOMPATIVEL` ou `EVENTO_DESCONHECIDO`. O erro omite o conteúdo recebido. O ping pode ser repetido sem efeitos de negócio.

Limites padrão de 4 KiB por mensagem, oito mensagens por segundo por conexão, 128 conexões por instância, quatro por usuário por instância e 60 segundos desde o último ping válido. O servidor fecha mensagens grandes com 1009, binárias com 1003, excesso de frequência com 1008 e falta de capacidade com 1013. Expiração ou revogação usa 4401, troca de negócio ou vínculo usa 4403, e ociosidade usa 4408. O encerramento libera o registro de conexão.

## Extensões reservadas

| Evento | Direção | Finalidade e campos adicionais |
| --- | --- | --- |
| `chat.message.send` | Cliente → API | `messageId` estável nas repetições, `requestId` da tentativa, `conversationId` se existir e `payload.text`. |
| `chat.message.accepted` | API → cliente | Confirma aceite, identifica mensagem de entrada, conversa e `generationId`. |
| `chat.response.started` e `chat.response.delta` | API → cliente | Identificadores de conversa, geração e correlação. Fragmentos com `sequence` a partir de 1 e `payload.text`. |
| `chat.response.completed` e `chat.response.failed` | API → cliente | Único terminal por geração, incluindo a última sequência e código sanitizado de falha ou cancelamento. |
| `chat.response.cancel` | Cliente → API | Cancelamento idempotente de `generationId` no contexto autorizado. |
| `connection.resume` | Cliente → API | Retomada após novo handshake por conversa, geração e última sequência. Sem replay, deve retornar erro sem criar geração implicitamente. |

O cliente futuro descarta duplicatas, eventos de conexões antigas e fragmentos de outra geração. Lacunas exigirão recuperação. O servidor futuro deverá deduplicar pelo negócio, conversa e identificador estável do comando, validar propriedade e limitar cada geração a um terminal. Aceite e conclusão são eventos distintos. Nesta etapa os eventos reservados retornam `EVENTO_DESCONHECIDO`.

## Mobile e reconexão

`apps/mobile/src/components/Header.js` tem o botão IA e a prop `onIAPress`. A branch não contém consumidor dessa prop, rota de conversa, lista, campo de entrada ou estados de chat versionados. Quando a interface aprovada estiver no repositório, deve preservar tema e navegação. O adaptador futuro pode viver dentro do fluxo de sessão de `auth/ProvedorSessao.js` e `auth/sessao.js`, que encapsula token e renovação. A URL do socket deriva do backend configurado.

Aguardar `connection.ready` e enviar ping aproximadamente a cada 20 segundos enquanto o app estiver ativo. Fechar ao sair, trocar de negócio, perder autorização ou fazer logout. Reconectar falhas transitórias, ociosidade ou sobrecarga com atraso exponencial e jitter. Em 4401, utilizar a renovação existente; em 4403, aguardar conta autorizada. Uma reconexão pode chegar a outra instância.

## LangChain4j para a próxima etapa

As integrações estáveis **1.24.1** são `dev.langchain4j:langchain4j-anthropic` e `dev.langchain4j:langchain4j-google-ai-gemini`. Usar os módulos Java com beans explícitos evita depender dos starters Spring Boot 4 que a documentação ainda publica como beta. Java 21 é adequado para essa estratégia. A convergência das dependências e a carga do contexto com Spring Boot 4.1.2 deverão ser verificadas ao instalar os módulos. [Release estável](https://github.com/langchain4j/langchain4j/releases/tag/1.24.1) · [Integração Spring Boot](https://docs.langchain4j.dev/tutorials/spring-boot-integration/)

- `AnthropicStreamingChatModel` e `GoogleAiGeminiStreamingChatModel` suportam streaming e ferramentas. A porta interna proposta é `GeradorResposta`, com entrada e observador do domínio e retorno cancelável. Os adaptadores traduzem fragmentos, terminais e chamadas de ferramenta sem expor classes de SDK. Conferir capacidades e cancelamento do modelo efetivamente configurado. [Anthropic](https://docs.langchain4j.dev/integrations/language-models/anthropic/) · [Gemini](https://docs.langchain4j.dev/integrations/language-models/google-ai-gemini/)
- Um seletor de beans no backend escolhe provedor e modelo configurados. `ANTHROPIC_API_KEY` e `GEMINI_API_KEY` ficam apenas no servidor. Limitar timeout de transporte, primeiro fragmento, intervalo entre fragmentos e duração total. Normalizar cancelamento, timeout, configuração, limites de taxa e falhas transitórias. Permitir retentativa limitada antes do primeiro fragmento e sem repetir ferramenta. Depois de começar, emitir um único terminal e não alternar provedor no meio da geração. Manter logs de prompts, respostas e credenciais desativados.

## Staging e deploy

O repositório documenta staging no Render. O mesmo serviço pode expor `wss://api-staging.ergane.app.br/ws/inteligencia`. Confirmar encaminhamento de Upgrade e dos subprotocolos e omitir dos logs os cabeçalhos sensíveis. Definir `ERGANE_IA_WEBSOCKET_ORIGENS` com origens HTTPS explícitas. Incluir a origem pública da API se clientes nativos a enviarem e a aplicação receber HTTP após terminação TLS. Uma aplicação web em domínio diferente ainda precisa obter JWT conforme a política REST do ambiente.

As propriedades `ergane.ia.websocket.maximo`, `maximo-por-usuario` e `ociosidade-segundos` ajustam os limites por instância. Os health checks HTTP em `/actuator/health` e `/actuator/health/readiness` continuam disponíveis. Durante deploys o Render pode encerrar conexões e redistribuir as próximas. Validar autenticação, origem e ping com `wss://` em staging antes de ligar a interface. [WebSockets no Render](https://render.com/docs/websocket)

## Teste de integração local

Com o PostgreSQL de testes disponível, execute `./mvnw -Dtest=WebSocketIaTests test` em `apps/api` (`.\mvnw.cmd` no Windows). O teste sobe a API em porta aleatória e conecta o cliente WebSocket do JDK ao servidor real. As duas formas de apresentar a credencial são testadas sem depender de um navegador ou aparelho.
