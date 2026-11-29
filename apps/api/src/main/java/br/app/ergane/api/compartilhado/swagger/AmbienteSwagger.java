package br.app.ergane.api.compartilhado.swagger;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.Environment;
import org.springframework.core.env.MapPropertySource;

import java.util.List;
import java.util.Map;

public class AmbienteSwagger implements EnvironmentPostProcessor {

    static final String CAMINHO_UI = "/swagger-ui.html";
    static final String CAMINHO_OPENAPI = "/v3/api-docs";
    static final String CAMINHO_WEBJARS = "/webjars/**";

    enum Modo {
        DESATIVADO, LOCAL, STAGING
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment ambiente, SpringApplication aplicacao) {
        boolean habilitado = modo(ambiente) != Modo.DESATIVADO;
        // O mesmo conjunto de rotas é usado no Springdoc e na cadeia de segurança.
        ambiente.getPropertySources().addFirst(new MapPropertySource("ergane-swagger", Map.of(
                "springdoc.api-docs.enabled", habilitado,
                "springdoc.swagger-ui.enabled", habilitado,
                "springdoc.api-docs.path", CAMINHO_OPENAPI,
                "springdoc.swagger-ui.path", CAMINHO_UI,
                "springdoc.swagger-ui.use-root-path", false,
                "springdoc.use-management-port", false,
                "spring.mvc.webjars-path-pattern", CAMINHO_WEBJARS
        )));
    }

    static Modo modo(Environment ambiente) {
        // O local padrão mantém as facilidades de desenvolvimento. O Swagger exige perfil explícito.
        List<String> perfis = List.of(ambiente.getActiveProfiles());
        if (perfis.contains("prod") || ambiente.matchesProfiles("prod")) {
            return Modo.DESATIVADO;
        }
        if (perfis.contains("staging")) {
            return habilitado(ambiente, false) ? Modo.STAGING : Modo.DESATIVADO;
        }
        if (perfis.contains("local") && habilitado(ambiente, true)) {
            return Modo.LOCAL;
        }
        return Modo.DESATIVADO;
    }

    private static boolean habilitado(Environment ambiente, boolean valorPadrao) {
        return ambiente.getProperty("ergane.swagger.enabled", Boolean.class, valorPadrao);
    }
}
