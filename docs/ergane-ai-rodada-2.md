# Ergane AI · Preparação dos provedores

Os adaptadores de streaming estão configurados e cobertos por testes com HTTP simulado. A ligação entre mensagens do WebSocket e provedores externos ainda está pendente. O endpoint atual continua operando com os eventos da primeira etapa.

## Configuração da API

| Variável | Valores |
| --- | --- |
| `ERGANE_IA_PROVEDOR` | `claude` ou `gemini`. Sem configuração, o chat fica desativado. |
| `ANTHROPIC_API_KEY` | Credencial do backend quando Claude for selecionado. |
| `GEMINI_API_KEY` | Credencial do backend quando Gemini for selecionado. |
| `ERGANE_IA_MODELO` | Opcional. Padrões `claude-haiku-5-5` e `gemini-3.5-flash`, respectivamente. |

A API pode iniciar com ou sem chave. A seleção permanece no backend. Nenhuma mensagem é encaminhada aos provedores pelo WebSocket nesta versão.

O projeto usa os módulos `langchain4j-anthropic` e `langchain4j-google-ai-gemini` **1.24.1** no Java 21 e Spring Boot 4.1.2. Os adaptadores configuram timeout de 45 segundos e até 2.048 tokens de saída. [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide) · [Gemini 3.5 Flash](https://ai.google.dev/gemini-api/docs/models) · [Streaming LangChain4j](https://docs.langchain4j.dev/tutorials/response-streaming/)

## Contrato previsto para o chat

O chat deverá usar `/ws/inteligencia`, o subprotocolo público `ergane.ai.v1` e as credenciais da etapa 1. Exemplo de mensagem prevista após `connection.ready`:

    {"version":1,"type":"chat.message.send","requestId":"9d5e756a-9f0b-4f81-83ca-a1b3477eabee","messageId":"e5501064-d404-4b65-890d-3d2d84da41b4","payload":{"text":"Como divulgar meus bolos na feira?"}}

O aceite deverá informar `conversationId`, `generationId`, preservar `requestId` e indicar a mensagem original em `inReplyTo`. Cada callback textual do provedor deverá produzir `chat.response.delta`, com `sequence` a partir de 1 e texto em `payload.text`. O término deverá emitir `chat.response.completed` ou `chat.response.failed` com código sanitizado.

O desenho previsto limita a memória aos seis últimos turnos completos de uma mesma conversa, no socket autenticado. Após reconectar, a pessoa inicia uma conversa nova. O comando de cancelamento reservado usa `chat.response.cancel` e identifica a geração no contexto atual.

## Validação

`WebSocketIaTests` valida o handshake e ping/pong da primeira etapa contra a API e o PostgreSQL reais. `ModelosIaTests` exercita os adaptadores oficiais com respostas HTTP de streaming simuladas no loopback e comprova que o primeiro fragmento chega antes do fim da resposta HTTP. A suíte não chama contas externas nem usa créditos.
