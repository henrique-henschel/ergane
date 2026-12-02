package br.app.ergane.api.compartilhado.security;

import br.app.ergane.api.compartilhado.desenvolvimento.AmbienteLocal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

/**
 * Origens de navegador autorizadas a chamar {@code /api/**}. Usado pelos filtros de segurança via
 * {@code http.cors(...)} (bean "corsConfigurationSource"): o {@code CorsFilter} responde o preflight
 * (OPTIONS) antes da autenticação, e as demais requisições seguem as regras de JWT normalmente.
 *
 * <ul>
 *   <li>Ambiente local (perfil {@code local} com banco em localhost, sem staging/prod):
 *   qualquer porta em localhost/127.0.0.1.</li>
 *   <li>Demais ambientes: somente as origens exatas de {@code ergane.cors.origens} (lista separada por
 *   vírgula). HTTPS é exigido, exceto para loopback (ex.: Expo Web em http://localhost:8081 no staging).
 *   Curingas são recusados na inicialização.</li>
 * </ul>
 */
@Configuration
public class ConfiguracaoCors {

    private static final Set<String> HOSTS_LOOPBACK = Set.of("localhost", "127.0.0.1");

    @Bean
    CorsConfigurationSource corsConfigurationSource(Environment ambiente,
                                                    @Value("${ergane.cors.origens:}") String configuradas) {
        CorsConfiguration configuracao = new CorsConfiguration();
        List<String> origens = origensConfiguradas(configuradas);
        if (!origens.isEmpty()) {
            configuracao.setAllowedOrigins(origens);
        }
        if (AmbienteLocal.ativo(ambiente) && ambiente.matchesProfiles("!staging & !prod")) {
            configuracao.setAllowedOriginPatterns(List.of("http://localhost:[*]", "http://127.0.0.1:[*]"));
        }

        UrlBasedCorsConfigurationSource origem = new UrlBasedCorsConfigurationSource();
        if (configuracao.getAllowedOrigins() == null && configuracao.getAllowedOriginPatterns() == null) {
            return origem;
        }
        configuracao.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuracao.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Idempotency-Key"));
        configuracao.setExposedHeaders(List.of("Location", "Retry-After"));
        configuracao.setMaxAge(3600L);
        origem.registerCorsConfiguration("/api/**", configuracao);
        return origem;
    }

    static List<String> origensConfiguradas(String configuradas) {
        return origensConfiguradas(configuradas, "ergane.cors.origens");
    }

    /**
     * Valida uma lista de origens exatas separadas por vírgula (HTTPS, ou HTTP somente em loopback, sem curingas).
     * Compartilhado com o WebSocket da IA para que ambos sigam a mesma política de origens.
     */
    public static List<String> origensConfiguradas(String configuradas, String propriedade) {
        return Arrays.stream(configuradas.split(","))
                .map(String::strip)
                .filter(origem -> !origem.isEmpty())
                .map(origem -> validar(origem, propriedade))
                .distinct()
                .toList();
    }

    private static String validar(String origem, String propriedade) {
        URI uri;
        try {
            uri = URI.create(origem);
        } catch (IllegalArgumentException ex) {
            throw invalida(origem, propriedade);
        }
        boolean semExtras = uri.getHost() != null && uri.getRawUserInfo() == null
                && (uri.getRawPath() == null || uri.getRawPath().isEmpty())
                && uri.getRawQuery() == null && uri.getRawFragment() == null;
        boolean esquemaAceito = "https".equals(uri.getScheme())
                || ("http".equals(uri.getScheme()) && uri.getHost() != null && HOSTS_LOOPBACK.contains(uri.getHost()));
        if (origem.contains("*") || !semExtras || !esquemaAceito) {
            throw invalida(origem, propriedade);
        }
        return origem;
    }

    private static IllegalArgumentException invalida(String origem, String propriedade) {
        return new IllegalArgumentException("Origem inválida em " + propriedade + ": \"" + origem
                + "\". Use origens exatas (esquema://host[:porta]), HTTPS fora de localhost e sem curingas.");
    }

}
