package br.app.ergane.api.consistencia.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

/** Registro do que mudou, por quem e quando, sem apagar o original (RT02). */
@Entity
@Table(name = "alteracoes_auditadas")
public class AlteracaoAuditada {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 40)
    private TipoEntidadeAuditada entidadeTipo;

    /** Identificador da entidade alterada; polimórfico, sem FK. */
    @Column(nullable = false, updatable = false)
    private UUID entidadeId;

    @Column(nullable = true, updatable = false)
    private Long versaoAnterior;

    @Column(nullable = false, updatable = false)
    private Long versaoNova;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = true, updatable = false)
    private String valoresAnteriores;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = true, updatable = false)
    private String valoresPosteriores;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant ocorridaEm;

    @Column(nullable = true, updatable = false, length = 500)
    private String motivo;

    protected AlteracaoAuditada() {

    }

    public AlteracaoAuditada(UUID contaId, TipoEntidadeAuditada entidadeTipo, UUID entidadeId, Long versaoAnterior,
                             Long versaoNova, String valoresAnteriores, String valoresPosteriores, UUID autorId,
                             String motivo) {
        this.contaId = contaId;
        this.entidadeTipo = entidadeTipo;
        this.entidadeId = entidadeId;
        this.versaoAnterior = versaoAnterior;
        this.versaoNova = versaoNova;
        this.valoresAnteriores = valoresAnteriores;
        this.valoresPosteriores = valoresPosteriores;
        this.autorId = autorId;
        this.motivo = motivo;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public TipoEntidadeAuditada getEntidadeTipo() {
        return entidadeTipo;
    }

    public UUID getEntidadeId() {
        return entidadeId;
    }

    public Long getVersaoAnterior() {
        return versaoAnterior;
    }

    public Long getVersaoNova() {
        return versaoNova;
    }

    public String getValoresAnteriores() {
        return valoresAnteriores;
    }

    public String getValoresPosteriores() {
        return valoresPosteriores;
    }

    public UUID getAutorId() {
        return autorId;
    }

    public Instant getOcorridaEm() {
        return ocorridaEm;
    }

    public String getMotivo() {
        return motivo;
    }

}
