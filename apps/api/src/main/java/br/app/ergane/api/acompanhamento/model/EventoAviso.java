package br.app.ergane.api.acompanhamento.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

/** Aviso calculado, deduplicado por chave, com os dados que o justificam (UC29, UC32). D10 pendente. */
@Entity
@Table(name = "eventos_aviso")
public class EventoAviso {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    private TipoAviso tipo;

    @Column(nullable = false, updatable = false, length = 200)
    private String chaveDeduplicacao;

    /** Origem do aviso (meta, produto...); polimórfico, sem FK. */
    @Column(nullable = true, updatable = false)
    private UUID referenciaId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant calculadoEm;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, updatable = false)
    private String dadosJustificativa;

    protected EventoAviso() {

    }

    public EventoAviso(UUID contaId, TipoAviso tipo, String chaveDeduplicacao, UUID referenciaId,
                       String dadosJustificativa) {
        this.contaId = contaId;
        this.tipo = tipo;
        this.chaveDeduplicacao = chaveDeduplicacao;
        this.referenciaId = referenciaId;
        this.dadosJustificativa = dadosJustificativa;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public TipoAviso getTipo() {
        return tipo;
    }

    public String getChaveDeduplicacao() {
        return chaveDeduplicacao;
    }

    public UUID getReferenciaId() {
        return referenciaId;
    }

    public Instant getCalculadoEm() {
        return calculadoEm;
    }

    public String getDadosJustificativa() {
        return dadosJustificativa;
    }

}
