package br.app.ergane.api.inteligencia.websocket;

import com.fasterxml.jackson.annotation.JsonInclude;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.UUID;

final class ProtocoloIa {
    static final String PING = "system.ping";
    static final String ENVIAR_MENSAGEM = "chat.message.send";
    static final String CANCELAR_RESPOSTA = "chat.response.cancel";
    static final int LIMITE_TEXTO = 2000;
    private final ObjectMapper json;

    ProtocoloIa(ObjectMapper json) {
        this.json = json;
    }

    Entrada ler(String texto) {
        JsonNode evento;
        try {
            evento = json.readerFor(JsonNode.class)
                    .with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                    .with(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY)
                    .readValue(texto);
        } catch (JacksonException ex) {
            return Entrada.erro(null, "MENSAGEM_INVALIDA");
        }
        if (evento == null || !evento.isObject()) return Entrada.erro(null, "MENSAGEM_INVALIDA");
        String pedido = identificador(evento.path("requestId"));
        if (pedido == null || !evento.path("type").isTextual()
                || !evento.path("version").isIntegralNumber() || !evento.path("version").canConvertToInt()) {
            return Entrada.erro(pedido, "MENSAGEM_INVALIDA");
        }
        if (evento.path("version").intValue() != 1) return Entrada.erro(pedido, "VERSAO_INCOMPATIVEL");
        String tipo = evento.path("type").asText();
        return switch (tipo) {
            case PING -> evento.size() == 3 ? new Entrada(tipo, pedido, null, null, null, null)
                    : Entrada.erro(pedido, "MENSAGEM_INVALIDA");
            case ENVIAR_MENSAGEM -> lerMensagem(evento, pedido);
            case CANCELAR_RESPOSTA -> lerCancelamento(evento, pedido);
            default -> Entrada.erro(pedido, "EVENTO_DESCONHECIDO");
        };
    }

    private static Entrada lerMensagem(JsonNode evento, String pedido) {
        String mensagem = identificador(evento.path("messageId"));
        JsonNode payload = evento.path("payload");
        if (evento.size() != 5 || mensagem == null || !payload.isObject() || payload.size() != 1
                || !payload.path("text").isTextual()) {
            return Entrada.erro(pedido, "MENSAGEM_INVALIDA");
        }
        String texto = payload.path("text").asText().strip();
        if (texto.isEmpty() || texto.length() > LIMITE_TEXTO) return Entrada.erro(pedido, "TEXTO_INVALIDO");
        return new Entrada(ENVIAR_MENSAGEM, pedido, mensagem, null, texto, null);
    }

    private static Entrada lerCancelamento(JsonNode evento, String pedido) {
        String geracao = identificador(evento.path("generationId"));
        if (evento.size() != 4 || geracao == null) return Entrada.erro(pedido, "MENSAGEM_INVALIDA");
        return new Entrada(CANCELAR_RESPOSTA, pedido, null, geracao, null, null);
    }

    private static String identificador(JsonNode valor) {
        if (!valor.isTextual()) return null;
        String texto = valor.asText();
        if (texto.length() != 36) return null;
        try {
            return UUID.fromString(texto).toString().equalsIgnoreCase(texto) ? texto : null;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    String serializar(String tipo, String pedido, String codigo) {
        return serializar(tipo, pedido, null, null, null, codigo);
    }

    String serializar(String tipo, String pedido, Chat chat, Integer sequencia, String texto, String codigo) {
        return json.writeValueAsString(new Evento(1, tipo, UUID.randomUUID(), pedido, Instant.now(),
                chat == null ? null : chat.conversationId(),
                chat == null ? null : chat.generationId(),
                chat == null ? null : chat.inReplyTo(),
                sequencia, texto == null ? null : new Texto(texto), codigo));
    }

    record Entrada(String tipo, String requestId, String messageId, String generationId, String texto, String erro) {
        static Entrada erro(String pedido, String codigo) {
            return new Entrada(null, pedido, null, null, null, codigo);
        }
    }

    /** Identifica a geração nos eventos de chat enviados ao cliente. */
    record Chat(String conversationId, String generationId, String inReplyTo) { }

    record Texto(String text) { }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Evento(int version, String type, UUID messageId, String requestId, Instant occurredAt,
                  String conversationId, String generationId, String inReplyTo, Integer sequence,
                  Texto payload, String errorCode) { }
}
