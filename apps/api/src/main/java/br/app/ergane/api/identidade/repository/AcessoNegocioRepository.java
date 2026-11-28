package br.app.ergane.api.identidade.repository;

import br.app.ergane.api.identidade.dto.ContaResumoResponse;
import br.app.ergane.api.identidade.model.AcessoNegocio;
import br.app.ergane.api.identidade.model.PapelConta;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AcessoNegocioRepository extends JpaRepository<AcessoNegocio, UUID> {

    @Query("""
            SELECT COUNT(a) > 0 FROM AcessoNegocio a, Conta c
            WHERE a.usuarioId = :usuarioId AND a.contaId = :contaId
                AND a.ativo = true AND c.id = a.contaId AND c.ativa = true
            """)
    boolean temAcessoAtivo(@Param("usuarioId") UUID usuarioId, @Param("contaId") UUID contaId);

    @Query("""
            SELECT new br.app.ergane.api.identidade.dto.ContaResumoResponse(c.id, c.nome, a.papel)
            FROM AcessoNegocio a JOIN Conta c ON c.id = a.contaId
            WHERE a.usuarioId = :usuarioId AND a.ativo = true AND c.ativa = true
            ORDER BY c.nome, c.id
            """)
    List<ContaResumoResponse> listarAutorizadas(@Param("usuarioId") UUID usuarioId);

    @Query("""
            SELECT gestor.papel AS papelGestor, alvo.papel AS papelAlvo
            FROM AcessoNegocio gestor, AcessoNegocio alvo, Conta c
            WHERE gestor.usuarioId = :usuarioId AND gestor.ativo = true AND gestor.contaId = c.id
                AND alvo.id = :acessoId AND alvo.contaId = c.id AND c.id = :contaId AND c.ativa = true
            """)
    Optional<PapeisRevogacao> consultarPapeisParaRevogacao(@Param("contaId") UUID contaId,
                                                          @Param("usuarioId") UUID usuarioId,
                                                          @Param("acessoId") UUID acessoId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT a FROM AcessoNegocio a
            WHERE a.contaId = :contaId AND (a.usuarioId = :usuarioId OR a.id = :acessoId)
            ORDER BY a.id
            """)
    List<AcessoNegocio> bloquearAcessosParaRevogacao(@Param("contaId") UUID contaId,
                                                     @Param("usuarioId") UUID usuarioId,
                                                     @Param("acessoId") UUID acessoId);

    interface PapeisRevogacao {
        PapelConta getPapelGestor();

        PapelConta getPapelAlvo();
    }

}
