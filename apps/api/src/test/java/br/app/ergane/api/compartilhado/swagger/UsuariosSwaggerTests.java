package br.app.ergane.api.compartilhado.swagger;

import org.assertj.core.util.Throwables;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UsuariosSwaggerTests {

    @TempDir
    private Path temporario;

    @Test
    void recarregaConfiguracaoRevogandoSomenteOUsuarioRemovido() throws Exception {
        var bcrypt = new BCryptPasswordEncoder(12);
        String ana = """
                {"username":"ana","passwordHash":"%s"}
                """.formatted(bcrypt.encode("senha-ficticia-ana"));
        String bia = """
                {"username":"bia","passwordHash":"%s"}
                """.formatted(bcrypt.encode("senha-ficticia-bia"));
        Path segredo = Files.writeString(temporario.resolve("usuarios.json"),
                "{\"users\":[%s,%s]}".formatted(ana, bia));
        var inicial = UsuariosSwagger.carregar(segredo.toString());
        var credencialAna = UsernamePasswordAuthenticationToken.unauthenticated("ana", "senha-ficticia-ana");
        var credencialBia = UsernamePasswordAuthenticationToken.unauthenticated("bia", "senha-ficticia-bia");
        assertThat(inicial.authenticate(credencialAna).isAuthenticated()).isTrue();
        assertThat(inicial.authenticate(credencialBia).isAuthenticated()).isTrue();

        Files.writeString(segredo, "{\"users\":[%s]}".formatted(bia));
        var atualizado = UsuariosSwagger.carregar(segredo.toString());
        assertThatThrownBy(() -> atualizado.authenticate(credencialAna)).isInstanceOf(BadCredentialsException.class);
        assertThat(atualizado.authenticate(credencialBia).isAuthenticated()).isTrue();
    }

    @Test
    void recarregaConfiguracaoTrocandoSomenteASenhaAlterada() throws Exception {
        var bcrypt = new BCryptPasswordEncoder(12);
        String usuarios = """
                {"users":[{"username":"ana","passwordHash":"%s"},{"username":"bia","passwordHash":"%s"}]}
                """;
        String hashBia = bcrypt.encode("senha-ficticia-bia");
        Path segredo = Files.writeString(temporario.resolve("usuarios.json"),
                usuarios.formatted(bcrypt.encode("senha-ficticia-ana"), hashBia));
        var credencialAntiga = UsernamePasswordAuthenticationToken.unauthenticated("ana", "senha-ficticia-ana");
        var credencialNova = UsernamePasswordAuthenticationToken.unauthenticated("ana", "nova-ficticia-ana");
        var credencialBia = UsernamePasswordAuthenticationToken.unauthenticated("bia", "senha-ficticia-bia");
        assertThat(UsuariosSwagger.carregar(segredo.toString()).authenticate(credencialAntiga).isAuthenticated()).isTrue();

        Files.writeString(segredo, usuarios.formatted(bcrypt.encode("nova-ficticia-ana"), hashBia));
        var atualizado = UsuariosSwagger.carregar(segredo.toString());
        assertThatThrownBy(() -> atualizado.authenticate(credencialAntiga)).isInstanceOf(BadCredentialsException.class);
        assertThat(atualizado.authenticate(credencialNova).isAuthenticated()).isTrue();
        assertThat(atualizado.authenticate(credencialBia).isAuthenticated()).isTrue();
    }

    @Test
    void stagingAtivoFalhaNaInicializacaoComSegredoAusenteVazioOuInvalido() throws Exception {
        Path segredo = temporario.resolve("usuarios.json");
        var contexto = new WebApplicationContextRunner()
                .withUserConfiguration(InfraestruturaSeguranca.class, ConfiguracaoSegurancaSwagger.class)
                .withPropertyValues("ergane.swagger.enabled=true", "ergane.swagger.users-file=" + segredo)
                .withInitializer(aplicacao -> aplicacao.getEnvironment().setActiveProfiles("staging"));

        contexto.run(aplicacao -> assertThat(aplicacao.getStartupFailure())
                .hasRootCauseInstanceOf(IllegalStateException.class)
                .hasStackTraceContaining("O segredo de usu"));
        String hashValido = new BCryptPasswordEncoder(12).encode("senha-ficticia");
        for (String conteudo : List.of("", "{\"users\":[]}", "{malformado",
                "{\"users\":[{\"username\":\"ana\",\"passwordHash\":\"segredo-ficticio-invalido\"}]}",
                "{\"users\":[{\"username\":123,\"passwordHash\":\"%s\"}]}".formatted(hashValido),
                "{\"users\":[{\"username\":true,\"passwordHash\":\"%s\"}]}".formatted(hashValido))) {
            Files.writeString(segredo, conteudo);
            contexto.run(aplicacao -> {
                var falha = aplicacao.getStartupFailure();
                assertThat(falha).hasRootCauseInstanceOf(IllegalStateException.class)
                        .hasStackTraceContaining("Swagger");
                assertThat(Throwables.getStackTrace(falha)).doesNotContain("segredo-ficticio-invalido", hashValido);
            });
        }
        contexto.withPropertyValues("ergane.swagger.enabled=false")
                .run(aplicacao -> assertThat(aplicacao).hasSingleBean(SecurityFilterChain.class));
    }

    @EnableWebSecurity
    static class InfraestruturaSeguranca {
    }
}
