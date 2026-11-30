package br.app.ergane.api.inteligencia.websocket;

import br.app.ergane.api.identidade.model.PreferenciasThiago;
import br.app.ergane.api.identidade.model.PreferenciasThiago.Personalidade;
import br.app.ergane.api.identidade.repository.SessaoRepository;
import br.app.ergane.api.identidade.service.TokenSessaoService;
import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.UserMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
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
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doReturn;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = RANDOM_PORT, properties = {
        "ergane.ia.websocket.origens=https://app.example.test",
        "ergane.ia.websocket.maximo-por-usuario=1",
        "ergane.ia.websocket.ociosidade-segundos=6"
})
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
class WebSocketIaTests {
    private static final String AJUSTES_THIAGO = "/api/perfil/thiago";
    @LocalServerPort private int porta;
    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate banco;
    @Autowired private PasswordEncoder senhas;
    @Autowired private ObjectMapper json;
    @Autowired private SessaoRepository sessoes;
    @Autowired private TokenSessaoService tokens;
    /** Mantém o prompt real e troca apenas o provedor por um modelo simulado nos testes de chat. */
    @MockitoSpyBean private ModelosIa modelos;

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
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("MENSAGEM_INVALIDA");
        socket.sendText(mensagemChat(requestId, UUID.randomUUID().toString(), "   "), true).join();
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("TEXTO_INVALIDO");
        socket.sendText(ping(requestId).replace("system.ping", "agenda.sync"), true).join();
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
    void conversaComStreamingEMemoriaSemEnviarCredencialOuIdentificadoresAoProvedor() throws Exception {
        var modelo = new ModeloSimulado();
        doReturn(modelo).when(modelos).obter();
        Ouvidor ouvidor = new Ouvidor();
        var socket = abrir(nativo(token), ouvidor);
        ouvidor.proximo();

        String requestId = UUID.randomUUID().toString();
        String messageId = UUID.randomUUID().toString();
        socket.sendText(mensagemChat(requestId, messageId, "Como divulgar meus bolos na feira?"), true).join();
        var aceite = ouvidor.proximo();
        assertThat(aceite.path("type").asText()).isEqualTo("chat.message.accepted");
        assertThat(aceite.path("requestId").asText()).isEqualTo(requestId);
        assertThat(aceite.path("inReplyTo").asText()).isEqualTo(messageId);

        var chamada = modelo.proxima();
        var instrucoesIniciais = modelos.instrucoes(PreferenciasThiago.PADRAO);
        assertThat(chamada.mensagens().getFirst()).isEqualTo(instrucoesIniciais);
        assertThat(chamada.mensagens().getLast()).isEqualTo(UserMessage.from("Como divulgar meus bolos na feira?"));
        assertThat(chamada.mensagens()).hasSize(2);
        assertThat(chamada.mensagens().toString()).doesNotContain(token, usuario.toString(), conta.toString(),
                requestId, messageId);

        chamada.trecho("Ofereça ");
        chamada.trecho("degustação.");
        var primeiro = ouvidor.proximo();
        assertThat(primeiro.path("type").asText()).isEqualTo("chat.response.delta");
        assertThat(primeiro.path("sequence").intValue()).isEqualTo(1);
        assertThat(primeiro.path("payload").path("text").asText()).isEqualTo("Ofereça ");
        assertThat(ouvidor.proximo().path("payload").path("text").asText()).isEqualTo("degustação.");
        var professor = new PreferenciasThiago(Personalidade.PROFESSOR, true, true, false, false);
        salvarPreferencias(token, professor);
        assertThat(chamada.mensagens().getFirst()).isEqualTo(instrucoesIniciais);
        chamada.concluir("Ofereça degustação.");
        var fim = ouvidor.proximo();
        assertThat(fim.path("type").asText()).isEqualTo("chat.response.completed");
        assertThat(fim.path("generationId").asText()).isEqualTo(aceite.path("generationId").asText());

        socket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "E nas redes?"), true)
                .join();
        assertThat(ouvidor.proximo().path("conversationId").asText()).isEqualTo(aceite.path("conversationId").asText());
        assertThat(modelo.proxima().mensagens()).containsExactly(modelos.instrucoes(professor),
                UserMessage.from("Como divulgar meus bolos na feira?"), AiMessage.from("Ofereça degustação."),
                UserMessage.from("E nas redes?"));
    }

    @Test
    void persisteTresPersonalidadesEIsolaPreferenciasEHistoricoEntreUsuariosDoMesmoNegocio() throws Exception {
        mvc.perform(get(AJUSTES_THIAGO)).andExpect(status().isUnauthorized());
        assertThat(consultarPreferencias(token)).isEqualTo(PreferenciasThiago.PADRAO);
        for (var estilo : Personalidade.values()) {
            var preferencias = new PreferenciasThiago(estilo, true, true, false, false);
            salvarPreferencias(token, preferencias);
            assertThat(consultarPreferencias(token)).isEqualTo(preferencias);
        }

        var outroUsuario = cenario.usuario("Outra pessoa no mesmo negócio");
        try {
            var outroToken = cenario.tokenComContaSelecionada(outroUsuario, conta);
            assertThat(consultarPreferencias(outroToken)).isEqualTo(PreferenciasThiago.PADRAO);
            var profissional = new PreferenciasThiago(Personalidade.PROFISSIONAL, true, false, true, false);
            salvarPreferencias(outroToken, profissional);
            assertThat(consultarPreferencias(token).personalidade()).isEqualTo(Personalidade.PROFESSOR);

            var modelo = new ModeloSimulado();
            doReturn(modelo).when(modelos).obter();
            var ouvidor = new Ouvidor();
            var socket = abrir(nativo(token), ouvidor);
            ouvidor.proximo();
            socket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "Pergunta pessoal"), true).join();
            ouvidor.proximo();
            modelo.proxima().concluir("Resposta pessoal");
            ouvidor.proximo();
            ouvidor.proximo();

            var outroOuvidor = new Ouvidor();
            var outroSocket = abrir(nativo(outroToken), outroOuvidor);
            outroOuvidor.proximo();
            outroSocket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "Olá"), true).join();
            outroOuvidor.proximo();
            assertThat(modelo.proxima().mensagens()).containsExactly(modelos.instrucoes(profissional), UserMessage.from("Olá"));
        } finally {
            banco.update("DELETE FROM sessoes WHERE usuario_id = ?", outroUsuario);
            banco.update("DELETE FROM acessos_negocio WHERE usuario_id = ?", outroUsuario);
            banco.update("DELETE FROM usuarios WHERE id = ?", outroUsuario);
        }
    }

    @Test
    void cancelaGeracaoEInterrompeProvedorAoDesconectar() throws Exception {
        var modelo = new ModeloSimulado();
        doReturn(modelo).when(modelos).obter();
        Ouvidor ouvidor = new Ouvidor();
        var socket = abrir(nativo(token), ouvidor);
        ouvidor.proximo();

        socket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "Pergunta"), true).join();
        String geracao = ouvidor.proximo().path("generationId").asText();
        var chamada = modelo.proxima();
        chamada.trecho("Começo");
        ouvidor.proximo();
        socket.sendText("{\"version\":1,\"type\":\"chat.response.cancel\",\"requestId\":\"" + UUID.randomUUID()
                + "\",\"generationId\":\"" + geracao + "\"}", true).join();
        var cancelada = ouvidor.proximo();
        assertThat(cancelada.path("type").asText()).isEqualTo("chat.response.failed");
        assertThat(cancelada.path("errorCode").asText()).isEqualTo("GERACAO_CANCELADA");
        assertThat(chamada.isCancelled()).isTrue();
        chamada.trecho(" atrasado");

        socket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "Outra"), true).join();
        assertThat(ouvidor.proximo().path("type").asText()).isEqualTo("chat.message.accepted");
        var segunda = modelo.proxima();
        segunda.trecho("Parcial");
        assertThat(ouvidor.proximo().path("type").asText()).isEqualTo("chat.response.delta");
        socket.sendClose(WebSocket.NORMAL_CLOSURE, "").join();
        assertThat(ouvidor.fechamento.get(10, TimeUnit.SECONDS)).isEqualTo(1000);
        long limite = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (!segunda.isCancelled() && System.nanoTime() < limite) Thread.onSpinWait();
        assertThat(segunda.isCancelled()).isTrue();
    }

    @Test
    void informaQuandoIaNaoEstaConfigurada() throws Exception {
        Ouvidor ouvidor = new Ouvidor();
        var socket = abrir(nativo(token), ouvidor);
        ouvidor.proximo();
        socket.sendText(mensagemChat(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "Olá"), true).join();
        assertThat(ouvidor.proximo().path("errorCode").asText()).isEqualTo("IA_INDISPONIVEL");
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

    private PreferenciasThiago consultarPreferencias(String credencial) throws Exception {
        String resposta = mvc.perform(get(AJUSTES_THIAGO).header("Authorization", "Bearer " + credencial))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readValue(resposta, PreferenciasThiago.class);
    }

    private void salvarPreferencias(String credencial, PreferenciasThiago preferencias) throws Exception {
        mvc.perform(put(AJUSTES_THIAGO).header("Authorization", "Bearer " + credencial)
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(preferencias)))
                .andExpect(status().isOk());
    }

    private static String ping(String id) {
        return "{\"version\":1,\"type\":\"system.ping\",\"requestId\":\"" + id + "\"}";
    }

    private String mensagemChat(String requestId, String messageId, String texto) {
        return json.writeValueAsString(Map.of("version", 1, "type", "chat.message.send",
                "requestId", requestId, "messageId", messageId, "payload", Map.of("text", texto)));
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
