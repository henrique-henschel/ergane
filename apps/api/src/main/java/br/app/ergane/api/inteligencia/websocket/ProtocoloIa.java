package br.app.ergane.api.inteligencia.websocket;

import com.fasterxml.jackson.annotation.JsonInclude;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.UUID;

final class ProtocoloIa {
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
            return new Entrada(null, "MENSAGEM_INVALIDA");
        }
        if (evento == null || !evento.isObject()) return new Entrada(null, "MENSAGEM_INVALIDA");
        String pedido = identificador(evento.path("requestId"));
        if (pedido == null || !evento.path("type").isTextual()
                || !evento.path("version").isIntegralNumber() || !evento.path("version").canConvertToInt()) {
            return new Entrada(pedido, "MENSAGEM_INVALIDA");
        }
        if (evento.path("version").intValue() != 1) return new Entrada(pedido, "VERSAO_INCOMPATIVEL");
        if (!"system.ping".equals(evento.path("type").asText())) return new Entrada(pedido, "EVENTO_DESCONHECIDO");
        if (evento.size() != 3) return new Entrada(pedido, "MENSAGEM_INVALIDA");
        return new Entrada(pedido, null);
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
        return json.writeValueAsString(new Evento(1, tipo, UUID.randomUUID(), pedido, Instant.now(), codigo));
    }

    record Entrada(String requestId, String erro) { }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Evento(int version, String type, UUID messageId, String requestId, Instant occurredAt, String errorCode) { }
}
