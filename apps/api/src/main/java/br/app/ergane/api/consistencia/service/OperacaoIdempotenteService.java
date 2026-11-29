package br.app.ergane.api.consistencia.service;

import br.app.ergane.api.compartilhado.exception.OperacaoIdempotenteConflitanteException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.EstadoOperacao;
import br.app.ergane.api.consistencia.model.OperacaoIdempotente;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.repository.OperacaoIdempotenteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Garante um único efeito por chave de operação (RT03). Roda dentro da transação do comando:
 * se o comando falha, nada é registrado e o cliente pode repetir com a mesma chave.
 */
@Service
public class OperacaoIdempotenteService {

    private final OperacaoIdempotenteRepository repository;
    private final ContextoConta contextoConta;
    private final ObjectMapper json;

    public OperacaoIdempotenteService(OperacaoIdempotenteRepository repository, ContextoConta contextoConta,
                                      ObjectMapper json) {
        this.repository = repository;
        this.contextoConta = contextoConta;
        this.json = json;
    }

    public String calcularHash(Object conteudo) {
        try {
            byte[] bytes = json.writeValueAsString(conteudo).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 indisponível", ex);
        }
    }

    /** Recupera o resultado anterior ou reserva uma chave nova até o fim da transação. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<UUID> resultadoAnterior(TipoOperacao tipo, String chave, String hash) {
        return reservarOuRecuperar(tipo, chave, hash).map(OperacaoIdempotente::getResultadoId);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void registrarConclusao(TipoOperacao tipo, String chave, String hash, UUID resultadoId) {
        buscar(tipo, chave, hash).concluir(resultadoId, null);
    }

    /** Executa um comando novo ou devolve a resposta armazenada originalmente. */
    @Transactional(propagation = Propagation.MANDATORY)
    public <T> T executar(TipoOperacao tipo, String chave, Object conteudo, Class<T> tipoResposta,
                          Supplier<T> comando, Function<T, UUID> identificarResultado) {
        String hash = calcularHash(conteudo);
        Optional<OperacaoIdempotente> anterior = reservarOuRecuperar(tipo, chave, hash);
        if (anterior.isPresent()) {
            return json.readValue(anterior.get().getRespostaCanonica(), tipoResposta);
        }

        T resposta = comando.get();
        buscar(tipo, chave, hash).concluir(identificarResultado.apply(resposta), json.writeValueAsString(resposta));
        return resposta;
    }

    private Optional<OperacaoIdempotente> reservarOuRecuperar(TipoOperacao tipo, String chave, String hash) {
        // O índice único faz a segunda transação aguardar o commit ou rollback da primeira.
        if (repository.reservar(contextoConta.getContaId(), chave, tipo.name(), hash) == 1) {
            return Optional.empty();
        }

        OperacaoIdempotente anterior = buscar(tipo, chave, hash);
        if (anterior.getEstado() != EstadoOperacao.CONCLUIDA) {
            throw new RegraNegocioException("Erro! Este identificador de operação ainda não tem um resultado.");
        }
        return Optional.of(anterior);
    }

    private OperacaoIdempotente buscar(TipoOperacao tipo, String chave, String hash) {
        OperacaoIdempotente operacao = repository.findByContaIdAndChave(contextoConta.getContaId(), chave)
                .orElseThrow(() -> new IllegalStateException("Operação idempotente não reservada."));
        if (operacao.getTipo() != tipo || !operacao.getHashConteudo().equals(hash)) {
            throw new OperacaoIdempotenteConflitanteException();
        }
        return operacao;
    }

}
