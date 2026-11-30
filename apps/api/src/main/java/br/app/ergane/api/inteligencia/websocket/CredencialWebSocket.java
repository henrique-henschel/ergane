package br.app.ergane.api.inteligencia.websocket;

import jakarta.servlet.Filter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;

import java.util.Arrays;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;

public final class CredencialWebSocket implements BearerTokenResolver {
    public static final String ROTA = "/ws/inteligencia";
    static final String PROTOCOLO = "ergane.ai.v1";
    private static final String CABECALHO = "Sec-WebSocket-Protocol";
    private static final String PREFIXO = "bearer.";
    private final DefaultBearerTokenResolver padrao = new DefaultBearerTokenResolver();

    @Override
    public String resolve(HttpServletRequest request) {
        String token = padrao.resolve(request);
        if (!rotaSocket(request)) return token;
        var alternativas = protocolos(request).stream().filter(p -> p.startsWith(PREFIXO)).toList();
        if (alternativas.isEmpty()) return token;
        if (token != null || alternativas.size() != 1) throw invalida();
        String navegador = alternativas.getFirst().substring(PREFIXO.length());
        if (navegador.length() > 4096 || !navegador.matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+")) {
            throw invalida();
        }
        return navegador;
    }

    private static List<String> protocolos(HttpServletRequest request) {
        return Collections.list(request.getHeaders(CABECALHO)).stream()
                .flatMap(h -> Arrays.stream(h.split(","))).map(String::strip).toList();
    }

    private static boolean rotaSocket(HttpServletRequest request) {
        return "GET".equals(request.getMethod()) && ROTA.equals(request.getServletPath());
    }

    private static OAuth2AuthenticationException invalida() {
        return new OAuth2AuthenticationException(new OAuth2Error("invalid_token", "Credencial inválida.", null));
    }

    /** Spring negocia apenas o protocolo público. A credencial já foi consumida pelo Resource Server. */
    public static Filter ocultarDoHandshake() {
        return (request, response, chain) -> {
            if (!(request instanceof HttpServletRequest http) || !rotaSocket(http)) {
                chain.doFilter(request, response);
                return;
            }
            var protocolosPublicos = protocolos(http).contains(PROTOCOLO) ? List.of(PROTOCOLO) : List.<String>of();
            chain.doFilter(new HttpServletRequestWrapper(http) {
                @Override
                public String getHeader(String nome) {
                    return Collections.list(getHeaders(nome)).stream().findFirst().orElse(null);
                }

                @Override
                public Enumeration<String> getHeaders(String nome) {
                    if (HttpHeaders.AUTHORIZATION.equalsIgnoreCase(nome)) return Collections.emptyEnumeration();
                    if (CABECALHO.equalsIgnoreCase(nome)) return Collections.enumeration(protocolosPublicos);
                    return super.getHeaders(nome);
                }

                @Override
                public Enumeration<String> getHeaderNames() {
                    return Collections.enumeration(Collections.list(super.getHeaderNames()).stream()
                            .filter(nome -> !HttpHeaders.AUTHORIZATION.equalsIgnoreCase(nome)).toList());
                }
            }, response);
        };
    }
}
