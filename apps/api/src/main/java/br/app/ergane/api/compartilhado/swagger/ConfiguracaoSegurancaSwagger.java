package br.app.ergane.api.compartilhado.swagger;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.www.BasicAuthenticationEntryPoint;
import org.springframework.security.web.context.NullSecurityContextRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.IpAddressMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

import static br.app.ergane.api.compartilhado.swagger.AmbienteSwagger.CAMINHO_OPENAPI;
import static br.app.ergane.api.compartilhado.swagger.AmbienteSwagger.CAMINHO_UI;
import static br.app.ergane.api.compartilhado.swagger.AmbienteSwagger.CAMINHO_WEBJARS;

@Configuration(proxyBeanMethods = false)
class ConfiguracaoSegurancaSwagger {

    private static final RequestMatcher LOOPBACK =
            new OrRequestMatcher(new IpAddressMatcher("127.0.0.0/8"), new IpAddressMatcher("::1"));

    @Bean
    @Order(0)
    SecurityFilterChain rotasDocumentacao(HttpSecurity http, Environment ambiente,
            @Value("${ergane.swagger.users-file:/etc/secrets/swagger-users.json}") String arquivoUsuarios,
            @Value("${spring.mvc.servlet.path:/}") String servletPath) throws Exception {
        http.securityMatcher(rotasSwagger(servletPath))
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .securityContext(contexto -> contexto.securityContextRepository(new NullSecurityContextRepository()))
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable);

        switch (AmbienteSwagger.modo(ambiente)) {
            case STAGING -> configurarBasic(http, arquivoUsuarios);
            case LOCAL -> {
                http.authorizeHttpRequests(auth -> auth.requestMatchers(LOOPBACK).permitAll().anyRequest().denyAll());
                ocultarRota(http);
            }
            case DESATIVADO -> {
                http.authorizeHttpRequests(auth -> auth.anyRequest().denyAll());
                ocultarRota(http);
            }
        }
        return http.build();
    }

    private static RequestMatcher rotasSwagger(String servletPath) {
        var caminhos = PathPatternRequestMatcher.withDefaults();
        if (!"/".equals(servletPath)) {
            caminhos = caminhos.basePath(servletPath);
        }
        return new OrRequestMatcher(
                caminhos.matcher(CAMINHO_UI),
                caminhos.matcher("/swagger-ui/**"),
                caminhos.matcher(CAMINHO_OPENAPI + "/**"),
                caminhos.matcher(CAMINHO_OPENAPI + ".yaml/**"),
                caminhos.matcher(CAMINHO_WEBJARS.replace("/**", "/*swagger-ui/**"))
        );
    }

    private static void configurarBasic(HttpSecurity http, String arquivoUsuarios) throws Exception {
        var desafio = new BasicAuthenticationEntryPoint();
        desafio.setRealmName("Ergane Swagger");
        desafio.afterPropertiesSet();

        http.authenticationManager(UsuariosSwagger.carregar(arquivoUsuarios))
                .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
                .httpBasic(basic -> basic.authenticationEntryPoint(desafio))
                .exceptionHandling(erros -> erros.authenticationEntryPoint(desafio));
    }

    private static void ocultarRota(HttpSecurity http) throws Exception {
        http.exceptionHandling(erros -> erros
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.NOT_FOUND))
                .accessDeniedHandler((request, response, ex) -> response.setStatus(HttpStatus.NOT_FOUND.value())));
    }
}
