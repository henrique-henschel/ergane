package br.app.ergane.api.compartilhado;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;
import java.util.Set;

@Configuration
public class ConfiguracaoOpenApi {

    private static final String BEARER = "bearerAuth";

    @Bean
    OpenAPI erganeOpenApi() {
        return new OpenAPI()
                .info(new Info().title("Ergane API").version("v1")
                        .description("Use o accessToken do login para autorizar chamadas protegidas. "
                                + "Selecione uma conta antes de usar as rotas de categorias e produtos."))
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
