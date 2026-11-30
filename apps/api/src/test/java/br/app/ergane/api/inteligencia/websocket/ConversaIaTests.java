package br.app.ergane.api.inteligencia.websocket;

import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.SystemMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.exception.RateLimitException;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.StreamingChatResponseHandler;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

class ConversaIaTests {
    private static final SystemMessage INSTRUCOES = SystemMessage.from("Instruções fixas da Ergane AI.");
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private final ModeloSimulado modelo = new ModeloSimulado();

    @Test
    void transmiteFragmentosEmOrdemEConcluiComUmTerminal() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        String pedido = uuid();
        String mensagem = uuid();
        cliente.conversa.responder(pedido, mensagem, "Como divulgar meus bolos?");

        var aceite = cliente.proximo("chat.message.accepted");
        assertThat(aceite.path("requestId").asText()).isEqualTo(pedido);
        assertThat(aceite.path("inReplyTo").asText()).isEqualTo(mensagem);
        assertThat(aceite.path("conversationId").asText()).isNotBlank();
        String geracao = aceite.path("generationId").asText();

        var chamada = modelo.proxima();
        assertThat(chamada.mensagens()).containsExactly(INSTRUCOES, UserMessage.from("Como divulgar meus bolos?"));
        chamada.trecho("Use ");
        chamada.trecho("fotos.");
        var primeiro = cliente.proximo("chat.response.delta");
        var segundo = cliente.proximo("chat.response.delta");
        assertThat(primeiro.path("sequence").intValue()).isEqualTo(1);
        assertThat(primeiro.path("payload").path("text").asText()).isEqualTo("Use ");
        assertThat(segundo.path("sequence").intValue()).isEqualTo(2);
        assertThat(segundo.path("generationId").asText()).isEqualTo(geracao);

        chamada.concluir("Use fotos.");
        var fim = cliente.proximo("chat.response.completed");
        assertThat(fim.path("generationId").asText()).isEqualTo(geracao);
        assertThat(fim.path("requestId").asText()).isEqualTo(pedido);
        cliente.semMaisEventos();
    }

    @Test
    void lembraConversasConsecutivasLimitadasASeisTurnos() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        for (int turno = 1; turno <= 7; turno++) cliente.turnoCompleto("pergunta " + turno, "resposta " + turno);

        cliente.conversa.responder(uuid(), uuid(), "pergunta 8");
        var mensagens = modelo.proxima().mensagens();
        var esperadas = new ArrayList<ChatMessage>(List.of(INSTRUCOES));
        for (int turno = 2; turno <= 7; turno++) {
            esperadas.add(UserMessage.from("pergunta " + turno));
            esperadas.add(AiMessage.from("resposta " + turno));
        }
        esperadas.add(UserMessage.from("pergunta 8"));
        assertThat(mensagens).containsExactlyElementsOf(esperadas);
    }

    @Test
    void conexoesDiferentesNaoCompartilhamMemoria() throws Exception {
        var primeira = new Cliente(modelo, Duration.ofMinutes(1));
        var segunda = new Cliente(modelo, Duration.ofMinutes(1));
        primeira.turnoCompleto("Meu negócio vende bolos", "Que ótimo!");

        segunda.conversa.responder(uuid(), uuid(), "O que eu vendo?");
        assertThat(modelo.proxima().mensagens()).containsExactly(INSTRUCOES, UserMessage.from("O que eu vendo?"));
        assertThat(segunda.proximo("chat.message.accepted").path("conversationId").asText())
                .isNotEqualTo(primeira.conversationId);
    }

    @Test
    void cancelamentoEncerraGeracaoIgnoraFragmentosAtrasadosENaoEntraNaMemoria() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        String pedido = uuid();
        cliente.conversa.responder(pedido, uuid(), "Primeira pergunta");
        String geracao = cliente.proximo("chat.message.accepted").path("generationId").asText();
        var chamada = modelo.proxima();
        chamada.trecho("Começo");
        cliente.proximo("chat.response.delta");

        cliente.conversa.cancelar(uuid(), uuid());
        assertThat(cliente.proximo("connection.error").path("errorCode").asText()).isEqualTo("GERACAO_NAO_ENCONTRADA");
        cliente.conversa.cancelar(uuid(), geracao);
        var cancelada = cliente.proximo("chat.response.failed");
        assertThat(cancelada.path("errorCode").asText()).isEqualTo("GERACAO_CANCELADA");
        assertThat(cancelada.path("requestId").asText()).isEqualTo(pedido);
        assertThat(chamada.isCancelled()).isTrue();

        chamada.trecho(" atrasado");
        chamada.concluir("Começo atrasado");
        cliente.semMaisEventos();

        cliente.conversa.responder(uuid(), uuid(), "Segunda pergunta");
        assertThat(modelo.proxima().mensagens()).containsExactly(INSTRUCOES, UserMessage.from("Segunda pergunta"));
    }

    @Test
    void cancelamentoAntesDoPrimeiroFragmentoInterrompeProvedorQuandoEleResponder() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        String geracao = cliente.proximo("chat.message.accepted").path("generationId").asText();
        var chamada = modelo.proxima();
        cliente.conversa.cancelar(uuid(), geracao);
        cliente.proximo("chat.response.failed");

        chamada.trecho("tarde demais");
        assertThat(chamada.isCancelled()).isTrue();
        cliente.semMaisEventos();
    }

    @Test
    void falhasDoProvedorViramCodigosSegurosSemDetalhes() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        cliente.proximo("chat.message.accepted");
        modelo.proxima().falhar(new RateLimitException("limite da conta sk-secreta"));
        var limite = cliente.proximo("chat.response.failed");
        assertThat(limite.path("errorCode").asText()).isEqualTo("LIMITE_PROVEDOR");
        assertThat(limite.toString()).doesNotContain("sk-secreta");

        cliente.conversa.responder(uuid(), uuid(), "Outra pergunta");
        cliente.proximo("chat.message.accepted");
        var chamada = modelo.proxima();
        chamada.falhar(new IllegalStateException("detalhe interno"));
        assertThat(cliente.proximo("chat.response.failed").path("errorCode").asText()).isEqualTo("FALHA_PROVEDOR");
        chamada.concluir("resposta depois da falha");
        cliente.semMaisEventos();
    }

    @Test
    void falhaSincronaDoAdaptadorEncerraGeracao() throws Exception {
        var quebrado = new StreamingChatModel() {
            @Override
            public void chat(ChatRequest requisicao, StreamingChatResponseHandler ouvinte) {
                throw new IllegalArgumentException("configuração inválida");
            }
        };
        var cliente = new Cliente(quebrado, Duration.ofMinutes(1));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        cliente.proximo("chat.message.accepted");
        assertThat(cliente.proximo("chat.response.failed").path("errorCode").asText()).isEqualTo("FALHA_PROVEDOR");
    }

    @Test
    void tempoLimiteEncerraGeracaoECancelaProvedor() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMillis(50));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        cliente.proximo("chat.message.accepted");
        var chamada = modelo.proxima();
        chamada.trecho("Parcial");
        cliente.proximo("chat.response.delta");
        Thread.sleep(80);

        cliente.conversa.verificarTempoLimite();
        assertThat(cliente.proximo("chat.response.failed").path("errorCode").asText()).isEqualTo("TEMPO_ESGOTADO");
        assertThat(chamada.isCancelled()).isTrue();
        chamada.concluir("Parcial e final");
        cliente.semMaisEventos();
    }

    @Test
    void desconexaoCancelaProvedorSemEnviarEventos() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        cliente.proximo("chat.message.accepted");
        var chamada = modelo.proxima();
        chamada.trecho("Parcial");
        cliente.proximo("chat.response.delta");

        cliente.conversa.encerrar();
        assertThat(chamada.isCancelled()).isTrue();
        chamada.trecho(" atrasado");
        chamada.concluir("Parcial atrasado");
        cliente.semMaisEventos();
    }

    @Test
    void recusaNovaMensagemDuranteGeracaoEQuandoIaEstaDesativada() throws Exception {
        var cliente = new Cliente(modelo, Duration.ofMinutes(1));
        cliente.conversa.responder(uuid(), uuid(), "Pergunta");
        cliente.proximo("chat.message.accepted");
        cliente.conversa.responder(uuid(), uuid(), "Outra");
        assertThat(cliente.proximo("connection.error").path("errorCode").asText()).isEqualTo("GERACAO_EM_ANDAMENTO");

        var semModelo = new Cliente(null, Duration.ofMinutes(1));
        semModelo.conversa.responder(uuid(), uuid(), "Pergunta");
        assertThat(semModelo.proximo("connection.error").path("errorCode").asText()).isEqualTo("IA_INDISPONIVEL");
    }

    private static String uuid() {
        return UUID.randomUUID().toString();
    }

    private final class Cliente {
        private final LinkedBlockingQueue<String> eventos = new LinkedBlockingQueue<>();
        private final ConversaIa conversa;
        private String conversationId;

        private Cliente(StreamingChatModel modelo, Duration limite) {
            conversa = new ConversaIa(modelo, () -> INSTRUCOES, new ProtocoloIa(JSON), limite, eventos::add);
        }

        JsonNode proximo(String tipo) throws InterruptedException {
            String texto = eventos.poll(5, TimeUnit.SECONDS);
            assertThat(texto).as("evento " + tipo).isNotNull();
            JsonNode evento = JSON.readTree(texto);
            assertThat(evento.path("type").asText()).isEqualTo(tipo);
            return evento;
        }

        void turnoCompleto(String pergunta, String resposta) throws InterruptedException {
            conversa.responder(uuid(), uuid(), pergunta);
            conversationId = proximo("chat.message.accepted").path("conversationId").asText();
            var chamada = modelo.proxima();
            chamada.trecho(resposta);
            chamada.concluir(resposta);
            proximo("chat.response.delta");
            proximo("chat.response.completed");
        }

        void semMaisEventos() throws InterruptedException {
            assertThat(eventos.poll(200, TimeUnit.MILLISECONDS)).isNull();
        }
    }
}
