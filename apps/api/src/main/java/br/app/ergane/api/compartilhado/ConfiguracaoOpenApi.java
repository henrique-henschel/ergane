package br.app.ergane.api.compartilhado;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;
import java.util.Set;

@Configuration
public class ConfiguracaoOpenApi {

    private static final String BEARER = "bearerAuth";

    @Bean
    OpenAPI erganeOpenApi(@Value("${server.servlet.context-path:}") String contexto,
                         @Value("${spring.mvc.servlet.path:/}") String servletPath) {
        // O navegador usa a origem da documentação, inclusive o HTTPS externo ao proxy.
        String caminho = contexto + ("/".equals(servletPath) ? "" : servletPath);
        return new OpenAPI()
                .info(new Info().title("Ergane API").version("v1")
                        .description("Use o accessToken do login para autorizar chamadas protegidas. "
                                + "Selecione uma conta antes de usar as rotas de categorias e produtos."))
                .servers(List.of(new Server().url(caminho.isEmpty() ? "/" : caminho)))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }

    @Bean
    OpenApiCustomizer operacoesPublicas() {
        return api -> {
            if (api.getPaths() == null) {
                return;
            }
            Set.of("/api/cadastros", "/api/sessoes", "/api/sessoes/renovacoes").forEach(caminho -> {
                var rota = api.getPaths().get(caminho);
                if (rota != null && rota.getPost() != null) {
                    rota.getPost().setSecurity(List.of());
                }
            });
        };
    }
}
