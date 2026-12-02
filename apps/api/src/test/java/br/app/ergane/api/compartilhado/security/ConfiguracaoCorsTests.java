package br.app.ergane.api.compartilhado.security;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class ConfiguracaoCorsTests {

    @Test
    void aceitaOrigensExatasSeparadasPorVirgula() {
        assertThat(ConfiguracaoCors.origensConfiguradas(" http://localhost:8081 , https://app.ergane.app.br,,"))
                .isEqualTo(List.of("http://localhost:8081", "https://app.ergane.app.br"));
        assertThat(ConfiguracaoCors.origensConfiguradas("")).isEmpty();
    }

    @Test
    void recusaCuringasHttpForaDeLoopbackECaminhos() {
        for (String invalida : List.of("*", "https://*.ergane.app.br", "http://app.ergane.app.br",
                "https://app.ergane.app.br/", "https://app.ergane.app.br/web", "localhost:8081", "null")) {
            assertThatIllegalArgumentException().isThrownBy(() -> ConfiguracaoCors.origensConfiguradas(invalida));
        }
    }
}
