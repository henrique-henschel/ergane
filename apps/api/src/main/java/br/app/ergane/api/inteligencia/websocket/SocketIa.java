package br.app.ergane.api.inteligencia.websocket;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.exception.FalhaAutenticacaoException;
import br.app.ergane.api.identidade.service.ContaService;
import br.app.ergane.api.identidade.service.PerfilService;
import br.app.ergane.api.identidade.service.ValidacaoSessaoService;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.SubProtocolCapable;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Component
class SocketIa extends TextWebSocketHandler implements SubProtocolCapable {
    static final String ACESSO = SocketIa.class.getName() + ".acesso";
    private static final int LIMITE_BYTES = 4096;
    private static final int EVENTOS_POR_SEGUNDO = 8;
    private static final CloseStatus SEM_CREDENCIAL = new CloseStatus(4401, "Credencial encerrada");
    private static final CloseStatus SEM_ACESSO = new CloseStatus(4403, "Acesso encerrado");
    private static final CloseStatus OCIOSO = new CloseStatus(4408, "Conexão ociosa");
    private final ConcurrentHashMap<String, Conexao> conexoes = new ConcurrentHashMap<>();
    private final ScheduledExecutorService limpeza = Executors.newSingleThreadScheduledExecutor(
            Thread.ofPlatform().daemon().name("ergane-ia-socket").factory());
    private final ProtocoloIa protocolo;
    private final ValidacaoSessaoService sessoes;
    private final ContaService contas;
    private final ModelosIa modelos;
    private final PerfilService perfil;
    private final Duration tempoLimiteResposta;
    private final int maximo;
    private final int maximoPorUsuario;
    private final long ociosidadeNanos;

    SocketIa(ObjectMapper json, ValidacaoSessaoService sessoes, ContaService contas, ModelosIa modelos, PerfilService perfil,
             @Value("${ergane.ia.websocket.maximo:128}") int maximo,
             @Value("${ergane.ia.websocket.maximo-por-usuario:4}") int maximoPorUsuario,
             @Value("${ergane.ia.websocket.ociosidade-segundos:60}") int ociosidadeSegundos,
             @Value("${ergane.ia.chat.tempo-limite-segundos:90}") int tempoLimiteSegundos) {
        if (maximo < 1 || maximoPorUsuario < 1 || ociosidadeSegundos < 1 || tempoLimiteSegundos < 1) {
            throw new IllegalArgumentException("Os limites do WebSocket devem ser positivos.");
        }
        this.protocolo = new ProtocoloIa(json);
        this.sessoes = sessoes;
        this.contas = contas;
        this.modelos = modelos;
        this.perfil = perfil;
        this.tempoLimiteResposta = Duration.ofSeconds(tempoLimiteSegundos);
        this.maximo = maximo;
        this.maximoPorUsuario = maximoPorUsuario;
        this.ociosidadeNanos = TimeUnit.SECONDS.toNanos(ociosidadeSegundos);
    }

    @PostConstruct
    void iniciarLimpeza() {
        limpeza.scheduleWithFixedDelay(this::limparConexoes, 2, 2, TimeUnit.SECONDS);
    }

    @PreDestroy
    void encerrar() {
        limpeza.shutdownNow();
        conexoes.values().forEach(c -> fechar(c, CloseStatus.GOING_AWAY));
    }

    @Override
    public List<String> getSubProtocols() {
        return List.of(CredencialWebSocket.PROTOCOLO);
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession sessao) throws IOException {
        if (!(sessao.getAttributes().remove(ACESSO) instanceof Acesso acesso)) {
            sessao.close(SEM_CREDENCIAL);
            return;
        }
        sessao.setTextMessageSizeLimit(LIMITE_BYTES);
        sessao.setBinaryMessageSizeLimit(LIMITE_BYTES);
        var conexao = new Conexao(new ConcurrentWebSocketSessionDecorator(sessao, 2000, LIMITE_BYTES * 2), acesso);
        conexao.conversa = new ConversaIa(modelos.obter(),
                () -> modelos.instrucoes(perfil.consultarPreferenciasThiago(acesso.usuario())),
                protocolo, tempoLimiteResposta, evento -> enviar(conexao, evento));
        if (!admitir(conexao)) {
            sessao.close(CloseStatus.SERVICE_OVERLOAD);
            return;
        }
        enviar(conexao, "connection.ready", null, null);
    }

    @Override
    protected void handleTextMessage(WebSocketSession sessao, TextMessage mensagem) {
        Conexao conexao = conexoes.get(sessao.getId());
        if (conexao == null) return;
        if (mensagem.getPayloadLength() > LIMITE_BYTES) {
            fechar(conexao, CloseStatus.TOO_BIG_TO_PROCESS);
            return;
        }
        if (!conexao.reservarEvento()) {
            fechar(conexao, CloseStatus.POLICY_VIOLATION);
            return;
        }
        if (!conexao.acesso.expira().isAfter(Instant.now())) {
            fechar(conexao, SEM_CREDENCIAL);
            return;
        }

        var evento = protocolo.ler(mensagem.getPayload());
        if (evento.erro() != null) {
            enviar(conexao, "connection.error", evento.requestId(), evento.erro());
            return;
        }
        var usuario = conexao.acesso.usuario();
        try {
            var atual = sessoes.validar(usuario.usuarioId(), usuario.sessaoId(), usuario.tokenAcessoId());
            if (!Objects.equals(atual.contaAtivaId(), usuario.contaAtivaId())
                    || !contas.temAcesso(atual.usuarioId(), atual.contaAtivaId())) {
                fechar(conexao, SEM_ACESSO);
                return;
            }
            conexao.ultimoPing = System.nanoTime();
            switch (evento.tipo()) {
                case ProtocoloIa.ENVIAR_MENSAGEM ->
                        conexao.conversa.responder(evento.requestId(), evento.messageId(), evento.texto());
                case ProtocoloIa.CANCELAR_RESPOSTA -> conexao.conversa.cancelar(evento.requestId(), evento.generationId());
                default -> enviar(conexao, "system.pong", evento.requestId(), null);
            }
        } catch (FalhaAutenticacaoException ex) {
            fechar(conexao, SEM_CREDENCIAL);
        } catch (RuntimeException ex) {
            fechar(conexao, CloseStatus.SERVER_ERROR);
        }
    }

    @Override
    public void handleTransportError(WebSocketSession sessao, Throwable erro) {
        Conexao conexao = conexoes.get(sessao.getId());
        if (conexao != null) fechar(conexao, CloseStatus.SERVER_ERROR);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession sessao, CloseStatus status) {
        Conexao conexao = conexoes.remove(sessao.getId());
        if (conexao != null) conexao.conversa.encerrar();
    }

    private synchronized boolean admitir(Conexao candidata) {
        var usuario = candidata.acesso.usuario().usuarioId();
        if (conexoes.size() >= maximo || conexoes.values().stream()
                .filter(c -> c.acesso.usuario().usuarioId().equals(usuario)).count() >= maximoPorUsuario) return false;
        conexoes.put(candidata.sessao.getId(), candidata);
        return true;
    }

    private void limparConexoes() {
        var agora = Instant.now();
        long monotono = System.nanoTime();
        conexoes.values().forEach(conexao -> {
            if (!conexao.acesso.expira().isAfter(agora)) fechar(conexao, SEM_CREDENCIAL);
            else if (monotono - conexao.ultimoPing >= ociosidadeNanos) fechar(conexao, OCIOSO);
            else conexao.conversa.verificarTempoLimite();
        });
    }

    private void enviar(Conexao conexao, String tipo, String pedido, String codigo) {
        enviar(conexao, protocolo.serializar(tipo, pedido, codigo));
    }

    private void enviar(Conexao conexao, String evento) {
        try {
            conexao.sessao.sendMessage(new TextMessage(evento));
        } catch (IOException | RuntimeException ex) {
            fechar(conexao, CloseStatus.SERVER_ERROR);
        }
    }

    private void fechar(Conexao conexao, CloseStatus status) {
        if (!conexoes.remove(conexao.sessao.getId(), conexao)) return;
        conexao.conversa.encerrar();
        try {
            conexao.sessao.close(status);
        } catch (IOException | RuntimeException ignored) {
            // O transporte já pode ter encerrado. A conexão foi removida do registro local.
        }
    }

    record Acesso(UsuarioAutenticado usuario, Instant expira) { }

    private static final class Conexao {
        private final WebSocketSession sessao;
        private final Acesso acesso;
        private ConversaIa conversa;
        private volatile long ultimoPing = System.nanoTime();
        private long inicioJanela = ultimoPing;
        private int eventos;

        private Conexao(WebSocketSession sessao, Acesso acesso) {
            this.sessao = sessao;
            this.acesso = acesso;
        }

        private synchronized boolean reservarEvento() {
            long agora = System.nanoTime();
            if (agora - inicioJanela >= TimeUnit.SECONDS.toNanos(1)) {
                inicioJanela = agora;
                eventos = 0;
            }
            return ++eventos <= EVENTOS_POR_SEGUNDO;
        }
    }
}
