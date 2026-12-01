package br.app.ergane.api.consistencia.service;

import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.AlteracaoAuditada;
import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

@Service
public class AlteracaoAuditadaService {

    private final EntityManager entityManager;
    private final ContextoConta contextoConta;
    private final ObjectMapper json;

    public AlteracaoAuditadaService(EntityManager entityManager, ContextoConta contextoConta, ObjectMapper json) {
        this.entityManager = entityManager;
        this.contextoConta = contextoConta;
        this.json = json;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void registrarCriacao(TipoEntidadeAuditada tipo, UUID entidadeId, long versao, UUID autorId,
                                 Object valoresPosteriores) {
        entityManager.persist(new AlteracaoAuditada(contextoConta.getContaId(), tipo, entidadeId, null, versao,
                null, json.writeValueAsString(valoresPosteriores), autorId, null));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void registrarAlteracao(TipoEntidadeAuditada tipo, UUID entidadeId, Long versaoAnterior, long versaoNova,
                                   Object valoresAnteriores, Object valoresPosteriores, UUID autorId, String motivo) {
        AlteracaoAuditada alteracao = new AlteracaoAuditada(contextoConta.getContaId(), tipo, entidadeId, versaoAnterior,
                versaoNova,
                valoresAnteriores == null ? null : json.writeValueAsString(valoresAnteriores),
                valoresPosteriores == null ? null : json.writeValueAsString(valoresPosteriores),
                autorId, motivo);
        entityManager.persist(alteracao);
        entityManager.flush();
    }
}
