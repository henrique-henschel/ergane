package br.app.ergane.api.compartilhado.desenvolvimento;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Permite o app web de desenvolvimento (Expo Web em http://localhost:8081) chamar a API.
 * Só vale no ambiente local; fora dele nenhuma origem externa é liberada.
 * Usado pelos filtros de segurança via {@code http.cors(...)} (bean "corsConfigurationSource").
 */
@Configuration
public class CorsLocal {

    @Bean
    CorsConfigurationSource corsConfigurationSource(Environment ambiente) {
        UrlBasedCorsConfigurationSource origem = new UrlBasedCorsConfigurationSource();
        if (!AmbienteLocal.ativo(ambiente)) {
            return origem;
        }

        CorsConfiguration configuracao = new CorsConfiguration();
        configuracao.setAllowedOriginPatterns(List.of("http://localhost:[*]", "http://127.0.0.1:[*]"));
        configuracao.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuracao.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Idempotency-Key"));
        configuracao.setExposedHeaders(List.of("Location", "Retry-After"));
        origem.registerCorsConfiguration("/api/**", configuracao);
        return origem;
    }

}
