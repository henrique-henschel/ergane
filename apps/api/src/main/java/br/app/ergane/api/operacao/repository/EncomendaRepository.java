package br.app.ergane.api.operacao.repository;

import br.app.ergane.api.operacao.model.Encomenda;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EncomendaRepository extends JpaRepository<Encomenda, UUID> {

    List<Encomenda> findAllByContaIdOrderByEntregaPrevistaAscCriadaEmDesc(UUID contaId);

    Optional<Encomenda> findByContaIdAndId(UUID contaId, UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Encomenda e where e.contaId = :contaId and e.id = :id")
    Optional<Encomenda> buscarParaAtualizacao(@Param("contaId") UUID contaId, @Param("id") UUID id);

}
