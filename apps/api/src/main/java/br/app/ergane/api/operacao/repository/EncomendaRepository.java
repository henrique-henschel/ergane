package br.app.ergane.api.operacao.repository;

import br.app.ergane.api.operacao.model.Encomenda;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EncomendaRepository extends JpaRepository<Encomenda, UUID> {

    List<Encomenda> findAllByContaIdOrderByEntregaPrevistaAscCriadaEmDesc(UUID contaId);

    Optional<Encomenda> findByContaIdAndId(UUID contaId, UUID id);

}
