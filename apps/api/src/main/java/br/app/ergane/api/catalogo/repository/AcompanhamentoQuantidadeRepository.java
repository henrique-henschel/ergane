package br.app.ergane.api.catalogo.repository;

import br.app.ergane.api.catalogo.model.AcompanhamentoQuantidade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AcompanhamentoQuantidadeRepository extends JpaRepository<AcompanhamentoQuantidade, UUID> {

    Optional<AcompanhamentoQuantidade> findByContaIdAndProdutoId(UUID contaId, UUID produtoId);

    List<AcompanhamentoQuantidade> findAllByContaIdAndProdutoIdIn(UUID contaId, Collection<UUID> produtoIds);

}
