package br.app.ergane.api.inteligencia.websocket;

import br.app.ergane.api.compartilhado.security.ConfiguracaoCors;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.service.ContaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.security.core.Authentication;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

@Configuration
@EnableWebSocket
class ConfiguracaoWebSocketIa implements WebSocketConfigurer {
    private final SocketIa socket;
    private final ContaService contas;
    private final String[] origens;

    ConfiguracaoWebSocketIa(SocketIa socket, ContaService contas, Environment ambiente,
                            @Value("${ergane.ia.websocket.origens:}") String configuradas) {
        this.socket = socket;
        this.contas = contas;
        var permitidas = new LinkedHashSet<String>();
        if (ambiente.matchesProfiles("local & !prod & !staging")) {
            permitidas.addAll(List.of("http://localhost:8081", "http://127.0.0.1:8081"));
        }
        // Mesma política do CORS: origens exatas, HTTPS ou HTTP em loopback (Expo Web apontando para o staging).
        permitidas.addAll(ConfiguracaoCors.origensConfiguradas(configuradas, "ergane.ia.websocket.origens"));
        this.origens = permitidas.toArray(String[]::new);
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(socket, CredencialWebSocket.ROTA)
                .addInterceptors(new HandshakeInterceptor() {
                    @Override
                    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                                   WebSocketHandler handler, Map<String, Object> atributos) {
                        if (!(request.getPrincipal() instanceof Authentication auth) || !auth.isAuthenticated()
                                || !(auth.getPrincipal() instanceof UsuarioAutenticado usuario)
                                || !(auth.getDetails() instanceof Instant expira) || !expira.isAfter(Instant.now())) {
                            response.setStatusCode(HttpStatus.UNAUTHORIZED);
                            return false;
                        }
                        if (!CredencialWebSocket.PROTOCOLO.equals(request.getHeaders().getFirst("Sec-WebSocket-Protocol"))) {
                            response.setStatusCode(HttpStatus.BAD_REQUEST);
                            return false;
                        }
                        if (!contas.temAcesso(usuario.usuarioId(), usuario.contaAtivaId())) {
                            response.setStatusCode(HttpStatus.FORBIDDEN);
                            return false;
                        }
                        atributos.put(SocketIa.ACESSO, new SocketIa.Acesso(usuario, expira));
                        return true;
                    }

                    @Override
                    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                               WebSocketHandler handler, Exception exception) { }
                })
                .setAllowedOrigins(origens);
    }
}
