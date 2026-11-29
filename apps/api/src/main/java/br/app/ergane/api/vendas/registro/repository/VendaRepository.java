package br.app.ergane.api.vendas.registro.repository;

import br.app.ergane.api.operacao.model.Venda;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface VendaRepository extends JpaRepository<Venda, UUID> {
}
