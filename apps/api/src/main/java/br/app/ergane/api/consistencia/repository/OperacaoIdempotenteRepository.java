package br.app.ergane.api.consistencia.repository;

import br.app.ergane.api.consistencia.model.OperacaoIdempotente;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OperacaoIdempotenteRepository extends JpaRepository<OperacaoIdempotente, UUID> {

    Optional<OperacaoIdempotente> findByContaIdAndChave(UUID contaId, String chave);

}
