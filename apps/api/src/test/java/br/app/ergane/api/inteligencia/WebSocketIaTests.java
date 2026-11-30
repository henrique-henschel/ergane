package br.app.ergane.api.inteligencia;

import br.app.ergane.api.identidade.repository.SessaoRepository;
import br.app.ergane.api.identidade.service.TokenSessaoService;
import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(webEnvironment = RANDOM_PORT, properties = {
        "ergane.ia.websocket.origens=https://app.example.test",
        "ergane.ia.websocket.maximo-por-usuario=1",
        "ergane.ia.websocket.ociosidade-segundos=6"
})
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
class WebSocketIaTests {
    @LocalServerPort private int porta;
    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate banco;
    @Autowired private PasswordEncoder senhas;
    @Autowired private ObjectMapper json;
    @Autowired private SessaoRepository sessoes;
    @Autowired private TokenSessaoService tokens;

    private final List<WebSocket> sockets = new ArrayList<>();
    private final HttpClient cliente = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private CenarioDeAcesso cenario;
    private UUID usuario;
    private UUID conta;
    private UUID outraConta;
    private String token;

    @BeforeEach
    void preparar() throws Exception {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        usuario = cenario.usuario("Pessoa com acesso ao WebSocket");
        conta = cenario.conta("Negócio ativo do socket");
        outraConta = cenario.conta("Outro negócio");
        token = cenario.tokenComContaSelecionada(usuario, conta);
    }

    @AfterEach
    void limpar() {
        sockets.forEach(WebSocket::abort);
        cliente.close();
        banco.update("DELETE FROM sessoes WHERE usuario_id = ?", usuario);
        banco.update("DELETE FROM acessos_negocio WHERE usuario_id = ?", usuario);
        banco.update("DELETE FROM usuarios WHERE id = ?", usuario);
        banco.update("DELETE FROM contas WHERE id IN (?, ?)", conta, outraConta);
    }

    @Test
    void autorizaUpgradeNativoERespondePongComCorrelacao() throws Exception {
        Ouvidor ouvidor = new Ouvidor();
        WebSocket socket = abrir(nativo(token), ouvidor);
        assertThat(socket.getSubprotocol()).isEqualTo("ergane.ai.v1");
        assertThat(ouvidor.proximo().path("type").asText()).isEqualTo("connection.ready");
        String requestId = UUID.randomUUID().toString();
        socket.sendText(ping(requestId), true).join();
        var pong = ouvidor.proximo();
        assertThat(pong.path("version").intValue()).isEqualTo(1);
        assertThat(pong.path("type").asText()).isEqualTo("system.pong");
        assertThat(pong.path("requestId").asText()).isEqualTo(requestId);
        assertThat(UUID.fromString(pong.path("messageId").asText())).isNotNull();
        assertThat(Instant.parse(pong.path("occurredAt").asText())).isNotNull();
    }

    @Test
    void autenticaComoNavegadorSemEcoarCredencialERecusaOrigemAlheia() throws Exception {
        rejeitar(navegador("https://outra.example.test"), 403);
        Ouvidor ouvidor = new Ouvidor();
        assertThat(abrir(navegador("https://app.example.test"), ouvidor).getSubprotocol()).isEqualTo("ergane.ai.v1");
        assertThat(ouvidor.proximo().path("type").asText()).isEqualTo("connection.ready");
    }

    @Test
    void rejeitaTokenAusenteInvalidoExpiradoOuAmbiguoAntesDoUpgrade() {
        rejeitar(cliente.newWebSocketBuilder().subprotocols("ergane.ai.v1"), 401);
        rejeitar(nativo("invalido"), 401);
        var sessao = sessoes.findById(idSessao()).orElseThrow();
        var expirado = tokens.emitir(sessao, "ignorado-no-teste", Instant.now().minusSeconds(960)).accessToken();
        rejeitar(nativo(expirado), 401);
        rejeitar(navegador("https://app.example.test").header("Authorization", "Bearer " + token), 401);
    }

    @Test
    void rejeitaContaAusenteOuVinculoRevogado() throws Exception {
        banco.update("UPDATE sessoes SET conta_ativa_id = NULL WHERE id = ?", idSessao());
        rejeitar(nativo(token), 403);
        banco.update("UPDATE sessoes SET conta_ativa_id = ? WHERE id = ?", outraConta, idSessao());
        rejeitar(nativo(token), 403);
    }

    @Test
    void rejeitaPayloadInvalidoEventoDesconhecidoETentativaDeInjetarConta() throws Exception {
        Ouvidor ouvidor = new Ouvidor();
        var socket = abrir(nativo(token), ouvidor);
        ouvidor.proximo();
        socket.sendText("{", true).join();
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("MENSAGEM_INVALIDA");
        String requestId = UUID.randomUUID().toString();
        socket.sendText(ping(requestId).replace("system.ping", "chat.message.send"), true).join();
        var desconhecido = ouvidor.proximo();
        assertThat(desconhecido.path("type").asText()).isEqualTo("connection.error");
        assertThat(desconhecido.path("errorCode").asText()).isEqualTo("EVENTO_DESCONHECIDO");
        assertThat(desconhecido.path("requestId").asText()).isEqualTo(requestId);
        String mensagem = ping(requestId);
        socket.sendText(mensagem.substring(0, mensagem.length() - 1) + ",\"contaId\":\"" + outraConta + "\"}", true).join();
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("MENSAGEM_INVALIDA");
        socket.sendText(mensagem.replace("\"version\":1", "\"version\":2"), true).join();
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("VERSAO_INCOMPATIVEL");
    }

    @Test
    void encerraAoTrocarDeContaOuRevogarSessao() throws Exception {
        Ouvidor primeiro = new Ouvidor();
        var socket = abrir(nativo(token), primeiro);
        primeiro.proximo();
        cenario.vincular(usuario, outraConta);
        cenario.selecionar(token, outraConta);
        socket.sendText(ping(UUID.randomUUID().toString()), true).join();
        assertThat(primeiro.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(4403);

        Ouvidor segundo = new Ouvidor();
        var nova = abrir(nativo(token), segundo);
        segundo.proximo();
        banco.update("UPDATE sessoes SET revogada_em = now() WHERE id = ?", idSessao());
        nova.sendText(ping(UUID.randomUUID().toString()), true).join();
        assertThat(segundo.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(4401);
    }

    @Test
    void limitaConexoesELiberaAoEncerrarInclusiveMensagemGrande() throws Exception {
        Ouvidor primeiro = new Ouvidor();
        var socket = abrir(nativo(token), primeiro);
        primeiro.proximo();
        Ouvidor recusado = new Ouvidor();
        abrir(nativo(token), recusado);
        assertThat(recusado.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(1013);
        socket.sendText("a".repeat(5000), true).join();
        assertThat(primeiro.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(1009);

        Ouvidor novo = new Ouvidor();
        var reconectado = abrir(nativo(token), novo);
        assertThat(novo.proximo().path("type").asText()).isEqualTo("connection.ready");
        reconectado.sendClose(WebSocket.NORMAL_CLOSURE, "").join();
        assertThat(novo.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(1000);
        Ouvidor aposEncerrar = new Ouvidor();
        abrir(nativo(token), aposEncerrar);
        assertThat(aposEncerrar.proximo().path("type").asText()).isEqualTo("connection.ready");
    }

    @Test
    void encerraConexaoOciosa() throws Exception {
        Ouvidor ouvidor = new Ouvidor();
        abrir(nativo(token), ouvidor);
        ouvidor.proximo();
        assertThat(ouvidor.fechamento.get(12, TimeUnit.SECONDS)).isEqualTo(4408);
    }

    private UUID idSessao() {
        return banco.queryForObject("SELECT id FROM sessoes WHERE usuario_id = ?", UUID.class, usuario);
    }

    private static String ping(String id) {
        return "{\"version\":1,\"type\":\"system.ping\",\"requestId\":\"" + id + "\"}";
    }

    private WebSocket.Builder nativo(String credencial) {
        return cliente.newWebSocketBuilder().subprotocols("ergane.ai.v1").header("Authorization", "Bearer " + credencial);
    }

    private WebSocket.Builder navegador(String origem) {
        return cliente.newWebSocketBuilder().subprotocols("ergane.ai.v1", "bearer." + token).header("Origin", origem);
    }

    private URI destino() {
        return URI.create("ws://127.0.0.1:" + porta + "/ws/inteligencia");
    }

    private WebSocket abrir(WebSocket.Builder builder, Ouvidor ouvidor) {
        var socket = builder.buildAsync(destino(), ouvidor).orTimeout(8, TimeUnit.SECONDS).join();
        sockets.add(socket);
        return socket;
    }

    private void rejeitar(WebSocket.Builder builder, int status) {
        assertThatThrownBy(() -> builder.buildAsync(destino(), new Ouvidor()).orTimeout(8, TimeUnit.SECONDS).join())
                .hasCauseInstanceOf(WebSocketHandshakeException.class)
                .satisfies(ex -> assertThat(((WebSocketHandshakeException) ex.getCause()).getResponse().statusCode())
                        .isEqualTo(status));
    }

    private final class Ouvidor implements WebSocket.Listener {
        private final LinkedBlockingQueue<String> mensagens = new LinkedBlockingQueue<>();
        private final StringBuilder fragmentos = new StringBuilder();
        private final CompletableFuture<Integer> fechamento = new CompletableFuture<>();

        JsonNode proximo() throws InterruptedException {
            String texto = mensagens.poll(8, TimeUnit.SECONDS);
            assertThat(texto).as("mensagem WebSocket").isNotNull();
            return json.readTree(texto);
        }

        @Override
        public CompletionStage<?> onText(WebSocket socket, CharSequence texto, boolean ultimo) {
            fragmentos.append(texto);
            if (ultimo) {
                mensagens.add(fragmentos.toString());
                fragmentos.setLength(0);
            }
            socket.request(1);
            return CompletableFuture.completedFuture(null);
        }

        @Override
        public CompletionStage<?> onClose(WebSocket socket, int codigo, String motivo) {
            fechamento.complete(codigo);
            return CompletableFuture.completedFuture(null);
        }

        @Override
        public void onError(WebSocket socket, Throwable erro) {
            fechamento.completeExceptionally(erro);
        }
    }
}
