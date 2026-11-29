package br.app.ergane.api.consistencia.service;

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

    /** Resultado de uma execução anterior com a mesma chave e conteúdo; vazio se a chave é nova. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<UUID> resultadoAnterior(TipoOperacao tipo, String chave, String hash) {
        return repository.findByContaIdAndChave(contextoConta.getContaId(), chave)
                .map(operacao -> {
                    if (operacao.getTipo() != tipo || !operacao.getHashConteudo().equals(hash)) {
                        throw new RegraNegocioException(
                                "Erro! Este identificador de operação já foi usado com outros dados.");
                    }
                    return operacao.getResultadoId();
                });
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void registrarConclusao(TipoOperacao tipo, String chave, String hash, UUID resultadoId) {
        repository.save(new OperacaoIdempotente(contextoConta.getContaId(), chave, tipo, hash,
                EstadoOperacao.CONCLUIDA, resultadoId, null));
    }

}
