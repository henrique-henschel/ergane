package br.app.ergane.api.inteligencia.websocket;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ConfiguracaoWebSocketIaTests {

    @Test
    void aceitaOrigensHttpsEExpoWebEmLoopback() {
        assertThatCode(() -> criar("https://app.ergane.app.br, http://localhost:8081, http://127.0.0.1:19006"))
                .doesNotThrowAnyException();
    }

    @Test
    void recusaCuringasEHttpForaDeLoopback() {
        for (String origem : new String[]{"https://*.ergane.app.br", "http://app.ergane.app.br", "https://app.example/x"}) {
            assertThatThrownBy(() -> criar(origem))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("ergane.ia.websocket.origens");
        }
    }

    private static ConfiguracaoWebSocketIa criar(String origens) {
        return new ConfiguracaoWebSocketIa(null, null, new MockEnvironment(), origens);
    }
}
