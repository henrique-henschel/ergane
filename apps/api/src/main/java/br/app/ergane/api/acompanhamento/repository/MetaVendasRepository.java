package br.app.ergane.api.acompanhamento.repository;

import br.app.ergane.api.acompanhamento.model.MetaVendas;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface MetaVendasRepository extends JpaRepository<MetaVendas, UUID> {

    Optional<MetaVendas> findByContaIdAndInicioAndFim(UUID contaId, LocalDate inicio, LocalDate fim);
}
