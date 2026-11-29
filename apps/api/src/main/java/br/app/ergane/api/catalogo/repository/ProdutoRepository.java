package br.app.ergane.api.catalogo.repository;

import br.app.ergane.api.catalogo.model.Produto;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProdutoRepository extends JpaRepository<Produto, UUID>, JpaSpecificationExecutor<Produto> {

    Optional<Produto> findByContaIdAndId(UUID contaId, UUID id);

    /** UC07: produtos ativos por categoria; cada linha é [categoriaId, quantidade]. */
    @Query("""
            select p.categoriaId, count(p) from Produto p
            where p.contaId = :contaId and p.arquivadoEm is null and p.categoriaId is not null
            group by p.categoriaId
            """)
    List<Object[]> contarAtivosPorCategoria(@Param("contaId") UUID contaId);

    long countByContaIdAndCategoriaIdAndArquivadoEmIsNull(UUID contaId, UUID categoriaId);

    /** Inclui arquivados: a categoria continua referenciada pelo histórico. */
    boolean existsByContaIdAndCategoriaId(UUID contaId, UUID categoriaId);

    /** Espelha o índice uq_produtos_conta_nome_diferenciador; diferenciador ausente é passado como "". */
    @Query("""
            select count(p) > 0 from Produto p
            where p.contaId = :contaId
              and p.arquivadoEm is null
              and lower(p.nome) = lower(:nome)
              and lower(coalesce(p.diferenciador, '')) = lower(:diferenciador)
            """)
    boolean existeAtivoComNomeEDiferenciador(@Param("contaId") UUID contaId, @Param("nome") String nome,
                                             @Param("diferenciador") String diferenciador);

    /** UC05: mesma regra do índice, ignorando o próprio produto em edição. */
    @Query("""
            select count(p) > 0 from Produto p
            where p.contaId = :contaId
              and p.id <> :id
              and p.arquivadoEm is null
              and lower(p.nome) = lower(:nome)
              and lower(coalesce(p.diferenciador, '')) = lower(:diferenciador)
            """)
    boolean existeOutroAtivoComNomeEDiferenciador(@Param("contaId") UUID contaId, @Param("nome") String nome,
                                                  @Param("diferenciador") String diferenciador,
                                                  @Param("id") UUID id);

}
