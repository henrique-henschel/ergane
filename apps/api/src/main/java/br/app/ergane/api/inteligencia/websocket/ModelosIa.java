package br.app.ergane.api.inteligencia.websocket;

import dev.langchain4j.data.message.SystemMessage;
import dev.langchain4j.model.anthropic.AnthropicStreamingChatModel;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.googleai.GoogleAiGeminiStreamingChatModel;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;

@Component
class ModelosIa {
    private static final Duration TIMEOUT = Duration.ofSeconds(45);
    private static final String PROMPT = "prompts/ergane-ai.md";
    private final StreamingChatModel modelo;
    private final SystemMessage instrucoes = carregarInstrucoes();

    ModelosIa(Environment ambiente) {
        String provedor = ambiente.getProperty("ergane.ia.provedor", "desativado").strip().toLowerCase(Locale.ROOT);
        String nome = ambiente.getProperty("ergane.ia.modelo", "").strip();
        modelo = switch (provedor) {
            case "claude" -> {
                String chave = ambiente.getProperty("ANTHROPIC_API_KEY", "").strip();
                yield chave.isEmpty() ? null : AnthropicStreamingChatModel.builder()
                        .apiKey(chave).modelName(nome.isEmpty() ? "claude-haiku-5-5" : nome)
                        .maxTokens(2048).timeout(TIMEOUT).build();
            }
            case "gemini" -> {
                String chave = ambiente.getProperty("GEMINI_API_KEY", "").strip();
                yield chave.isEmpty() ? null : GoogleAiGeminiStreamingChatModel.builder()
                        .apiKey(chave).modelName(nome.isEmpty() ? "gemini-3.5-flash" : nome)
                        .maxOutputTokens(2048).timeout(TIMEOUT).build();
            }
            default -> null;
        };
    }

    StreamingChatModel obter() {
        return modelo;
    }

    SystemMessage instrucoes() {
        return instrucoes;
    }

    private static SystemMessage carregarInstrucoes() {
        try {
            return SystemMessage.from(new ClassPathResource(PROMPT).getContentAsString(StandardCharsets.UTF_8).strip());
        } catch (IOException ex) {
            throw new UncheckedIOException("Prompt da Ergane AI não encontrado: " + PROMPT, ex);
        }
    }
}
