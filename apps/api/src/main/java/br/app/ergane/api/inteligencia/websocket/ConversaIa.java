package br.app.ergane.api.inteligencia.websocket;

import br.app.ergane.api.inteligencia.websocket.ProtocoloIa.Chat;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.SystemMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.exception.RateLimitException;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.chat.response.PartialResponse;
import dev.langchain4j.model.chat.response.PartialResponseContext;
import dev.langchain4j.model.chat.response.StreamingChatResponseHandler;
import dev.langchain4j.model.chat.response.StreamingHandle;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;

/**
 * Conversa de uma única conexão WebSocket. Guarda apenas os textos trocados no próprio socket,
 * por isso usuários e negócios diferentes nunca compartilham memória.
 * Todos os métodos que alteram estado são sincronizados: cada geração emite um único terminal
 * e nenhum fragmento é enviado depois dele.
 */
final class ConversaIa {
    static final int TURNOS_LEMBRADOS = 6;
    private final String id = UUID.randomUUID().toString();
    private final StreamingChatModel modelo;
    private final Supplier<SystemMessage> instrucoes;
    private final ProtocoloIa protocolo;
    private final long limiteNanos;
    private final Consumer<String> saida;
    private final List<ChatMessage> historico = new ArrayList<>();
    private Geracao atual;

    ConversaIa(StreamingChatModel modelo, Supplier<SystemMessage> instrucoes, ProtocoloIa protocolo,
               Duration limite, Consumer<String> saida) {
        this.modelo = modelo;
        this.instrucoes = instrucoes;
        this.protocolo = protocolo;
        this.limiteNanos = limite.toNanos();
        this.saida = saida;
    }

    synchronized void responder(String pedido, String mensagemId, String texto) {
        if (modelo == null) {
            saida.accept(protocolo.serializar("connection.error", pedido, "IA_INDISPONIVEL"));
            return;
        }
        if (atual != null) {
            saida.accept(protocolo.serializar("connection.error", pedido, "GERACAO_EM_ANDAMENTO"));
            return;
        }
        var requisicao = ChatRequest.builder().messages(mensagensPara(texto)).build();
        var geracao = new Geracao(pedido, new Chat(id, UUID.randomUUID().toString(), mensagemId), texto);
        atual = geracao;
        enviar("chat.message.accepted", geracao, null, null, null);
        if (atual != geracao) return; // a conexão caiu ao enviar o aceite
        Thread.startVirtualThread(() -> {
            try {
                modelo.chat(requisicao, ouvinte(geracao));
            } catch (RuntimeException ex) {
                falhar(geracao, ex);
            }
        });
    }

    synchronized void cancelar(String pedido, String geracaoId) {
        if (atual == null || !atual.chat.generationId().equals(geracaoId)) {
            saida.accept(protocolo.serializar("connection.error", pedido, "GERACAO_NAO_ENCONTRADA"));
            return;
        }
        interromper("GERACAO_CANCELADA");
    }

    /** Chamado periodicamente pela limpeza do socket. */
    synchronized void verificarTempoLimite() {
        if (atual != null && System.nanoTime() - atual.inicio >= limiteNanos) interromper("TEMPO_ESGOTADO");
    }

    /** Desconexão: interrompe a geração sem enviar nada ao cliente. */
    synchronized void encerrar() {
        if (atual == null) return;
        atual.cancelarProvedor();
        atual = null;
    }

    private List<ChatMessage> mensagensPara(String texto) {
        var mensagens = new ArrayList<ChatMessage>();
        mensagens.add(instrucoes.get());
        mensagens.addAll(historico);
        mensagens.add(UserMessage.from(texto));
        return mensagens;
    }

    private StreamingChatResponseHandler ouvinte(Geracao geracao) {
        return new StreamingChatResponseHandler() {
            @Override
            public void onPartialResponse(PartialResponse trecho, PartialResponseContext contexto) {
                receberTrecho(geracao, trecho.text(), contexto.streamingHandle());
            }

            @Override
            public void onCompleteResponse(ChatResponse resposta) {
                concluir(geracao, resposta);
            }

            @Override
            public void onError(Throwable erro) {
                falhar(geracao, erro);
            }
        };
    }

    private synchronized void receberTrecho(Geracao geracao, String trecho, StreamingHandle provedor) {
        if (geracao != atual) {
            provedor.cancel();
            return;
        }
        geracao.provedor = provedor;
        transmitir(geracao, trecho);
    }

    private synchronized void concluir(Geracao geracao, ChatResponse resposta) {
        if (geracao != atual) return;
        // Provedor que não transmitiu fragmentos: entrega a resposta inteira como um único delta.
        if (geracao.sequencia == 0 && resposta.aiMessage() != null) transmitir(geracao, resposta.aiMessage().text());
        lembrar(geracao.pergunta, geracao.resposta.toString());
        atual = null;
        enviar("chat.response.completed", geracao, null, null, null);
    }

    private synchronized void falhar(Geracao geracao, Throwable erro) {
        if (geracao != atual) return;
        atual = null;
        enviar("chat.response.failed", geracao, null, null, codigoDe(erro));
    }

    private void transmitir(Geracao geracao, String trecho) {
        if (trecho == null || trecho.isEmpty()) return;
        geracao.resposta.append(trecho);
        enviar("chat.response.delta", geracao, ++geracao.sequencia, trecho, null);
    }

    private void interromper(String codigo) {
        var geracao = atual;
        atual = null;
        geracao.cancelarProvedor();
        enviar("chat.response.failed", geracao, null, null, codigo);
    }

    /** Mantém apenas os últimos turnos completos (pergunta e resposta). */
    private void lembrar(String pergunta, String resposta) {
        if (resposta.isBlank()) return;
        historico.add(UserMessage.from(pergunta));
        historico.add(AiMessage.from(resposta));
        while (historico.size() > TURNOS_LEMBRADOS * 2) historico.subList(0, 2).clear();
    }

    private void enviar(String tipo, Geracao geracao, Integer sequencia, String texto, String codigo) {
        saida.accept(protocolo.serializar(tipo, geracao.pedido, geracao.chat, sequencia, texto, codigo));
    }

    private static String codigoDe(Throwable erro) {
        for (var causa = erro; causa != null; causa = causa.getCause()) {
            if (causa instanceof RateLimitException) return "LIMITE_PROVEDOR";
            if (causa instanceof dev.langchain4j.exception.TimeoutException
                    || causa instanceof java.util.concurrent.TimeoutException
                    || causa instanceof java.net.http.HttpTimeoutException) return "TEMPO_ESGOTADO";
        }
        return "FALHA_PROVEDOR";
    }

    private static final class Geracao {
        private final String pedido;
        private final Chat chat;
        private final String pergunta;
        private final long inicio = System.nanoTime();
        private final StringBuilder resposta = new StringBuilder();
        private int sequencia;
        private StreamingHandle provedor;

        private Geracao(String pedido, Chat chat, String pergunta) {
            this.pedido = pedido;
            this.chat = chat;
            this.pergunta = pergunta;
        }

        /** Se nenhum fragmento chegou ainda, o próximo fragmento encontrará a geração encerrada e cancelará o provedor. */
        private void cancelarProvedor() {
            if (provedor != null) provedor.cancel();
        }
    }
}
