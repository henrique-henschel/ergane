# Ergane AI · Chat com Claude e Gemini

O WebSocket `/ws/inteligencia` encaminha as mensagens do chat ao provedor configurado e transmite a resposta em fragmentos. Usa o subprotocolo `ergane.ai.v1` e as credenciais da etapa 1.

## Configuração da API

| Variável | Valores |
| --- | --- |
| `ERGANE_IA_PROVEDOR` | `claude` ou `gemini`. Sem configuração, o chat fica desativado e responde `IA_INDISPONIVEL`. |
| `ANTHROPIC_API_KEY` | Credencial do backend quando Claude for selecionado. |
| `GEMINI_API_KEY` | Credencial do backend quando Gemini for selecionado. |
| `ERGANE_IA_MODELO` | Opcional. Padrões `claude-haiku-5-5` e `gemini-3.5-flash`, respectivamente. |
| `ERGANE_IA_CHAT_TEMPO_LIMITE_SEGUNDOS` | Opcional. Duração máxima de uma resposta. Padrão 90. |

A API pode iniciar com ou sem chave. O projeto usa `langchain4j-anthropic` e `langchain4j-google-ai-gemini` **1.24.1**, com timeout HTTP de 45 segundos e até 2.048 tokens de saída.

O prompt de sistema fica em `apps/api/src/main/resources/prompts/ergane-ai.md` e é usado pelos dois provedores.

## O que é enviado ao provedor

Somente o prompt fixo, o texto digitado pela pessoa e até seis turnos anteriores da mesma conexão. JWT, identificadores de usuário, negócio, sessão ou mensagem e dados do negócio não são enviados.

## Eventos

Cliente → servidor, após `connection.ready`:

    {"version":1,"type":"chat.message.send","requestId":"<uuid>","messageId":"<uuid>","payload":{"text":"Como divulgar meus bolos na feira?"}}
    {"version":1,"type":"chat.response.cancel","requestId":"<uuid>","generationId":"<uuid>"}

O texto tem até 2.000 caracteres. Servidor → cliente, todos com o `requestId` da mensagem original:

| Evento | Conteúdo |
| --- | --- |
| `chat.message.accepted` | `conversationId`, `generationId` e `inReplyTo` (o `messageId` enviado). |
| `chat.response.delta` | `sequence` a partir de 1 e o fragmento em `payload.text`. |
| `chat.response.completed` | Fim da resposta. |
| `chat.response.failed` | `errorCode`: `GERACAO_CANCELADA`, `TEMPO_ESGOTADO`, `LIMITE_PROVEDOR` ou `FALHA_PROVEDOR`. |

Cada geração termina com um único evento `completed` ou `failed`. Depois disso, nenhum fragmento atrasado é enviado. Erros de uso chegam como `connection.error`: `GERACAO_EM_ANDAMENTO` (uma resposta por vez em cada conexão), `GERACAO_NAO_ENCONTRADA`, `TEXTO_INVALIDO` e `IA_INDISPONIVEL`.

## Memória

Cada conexão é uma conversa. Ela guarda em memória os seis últimos turnos concluídos. Respostas canceladas ou com falha não entram no histórico. Ao reconectar, começa uma conversa nova. Como a conexão já está presa ao usuário e ao negócio autenticados, conversas de pessoas ou negócios diferentes nunca se misturam. Ao desconectar, a geração em andamento é cancelada no provedor.

## Validação

- `ConversaIaTests`: streaming, memória de seis turnos, isolamento, cancelamento, falhas, tempo limite e desconexão, com um modelo simulado.
- `WebSocketIaTests`: handshake, autenticação e o chat completo contra a API e o PostgreSQL reais, com o provedor substituído pelo modelo simulado.
- `ModelosIaTests`: adaptadores oficiais com respostas HTTP de streaming simuladas no loopback, além do carregamento do prompt.

A suíte não chama contas externas nem usa créditos.
