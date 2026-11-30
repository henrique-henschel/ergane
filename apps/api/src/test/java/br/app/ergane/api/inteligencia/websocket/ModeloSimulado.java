package br.app.ergane.api.inteligencia.websocket;

import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.chat.response.PartialResponse;
import dev.langchain4j.model.chat.response.PartialResponseContext;
import dev.langchain4j.model.chat.response.StreamingChatResponseHandler;
import dev.langchain4j.model.chat.response.StreamingHandle;

import java.util.List;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/** Modelo de streaming controlado pelo teste. Nenhuma requisição sai da máquina. */
final class ModeloSimulado implements StreamingChatModel {
    private final LinkedBlockingQueue<Chamada> chamadas = new LinkedBlockingQueue<>();

    @Override
    public void chat(ChatRequest requisicao, StreamingChatResponseHandler ouvinte) {
        chamadas.add(new Chamada(requisicao, ouvinte));
    }

    Chamada proxima() throws InterruptedException {
        Chamada chamada = chamadas.poll(5, TimeUnit.SECONDS);
        assertThat(chamada).as("chamada ao modelo").isNotNull();
        return chamada;
    }

    static final class Chamada implements StreamingHandle {
        private final ChatRequest requisicao;
        private final StreamingChatResponseHandler ouvinte;
        private volatile boolean cancelada;

        private Chamada(ChatRequest requisicao, StreamingChatResponseHandler ouvinte) {
            this.requisicao = requisicao;
            this.ouvinte = ouvinte;
        }

        List<ChatMessage> mensagens() {
            return requisicao.messages();
        }

        void trecho(String texto) {
            ouvinte.onPartialResponse(new PartialResponse(texto), new PartialResponseContext(this));
        }

        void concluir(String texto) {
            ouvinte.onCompleteResponse(ChatResponse.builder().aiMessage(AiMessage.from(texto)).build());
        }

        void falhar(Throwable erro) {
            ouvinte.onError(erro);
        }

        @Override
        public void cancel() {
            cancelada = true;
        }

        @Override
        public boolean isCancelled() {
            return cancelada;
        }
    }
}
