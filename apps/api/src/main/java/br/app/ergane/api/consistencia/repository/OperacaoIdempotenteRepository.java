package br.app.ergane.api.consistencia.repository;

import br.app.ergane.api.consistencia.model.OperacaoIdempotente;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface OperacaoIdempotenteRepository extends JpaRepository<OperacaoIdempotente, UUID> {

    Optional<OperacaoIdempotente> findByContaIdAndChave(UUID contaId, String chave);

    @Modifying
    @Query(value = """
            insert into operacoes_idempotentes (conta_id, chave, tipo, hash_conteudo, estado)
            values (:contaId, :chave, :tipo, :hash, 'EM_PROCESSAMENTO')
            on conflict (conta_id, chave) do nothing
            """, nativeQuery = true)
    int reservar(@Param("contaId") UUID contaId, @Param("chave") String chave,
                 @Param("tipo") String tipo, @Param("hash") String hash);

}
