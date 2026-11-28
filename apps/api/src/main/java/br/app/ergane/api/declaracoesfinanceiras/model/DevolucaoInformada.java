package br.app.ergane.api.declaracoesfinanceiras.model;

import br.app.ergane.api.compartilhado.model.Ocorrencia;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Devolução de valor feita fora da Ergane (UC21). Vínculo com o recebimento de origem depende da D05. */
@Entity
@Table(name = "devolucoes_informadas")
public class DevolucaoInformada {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID obrigacaoId;

    /** D05 pendente. */
    @Column(nullable = true, updatable = false)
    private UUID recebimentoOrigemId;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false, updatable = false, length = 500)
    private String motivo;

    @Embedded
    private Ocorrencia ocorrencia;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant registradaEm;

    protected DevolucaoInformada() {

    }

    public DevolucaoInformada(UUID contaId, UUID obrigacaoId, UUID recebimentoOrigemId, UUID autorId,
                              BigDecimal valor, String motivo, Ocorrencia ocorrencia) {
        this.contaId = contaId;
        this.obrigacaoId = obrigacaoId;
        this.recebimentoOrigemId = recebimentoOrigemId;
        this.autorId = autorId;
        this.valor = valor;
        this.motivo = motivo;
        this.ocorrencia = ocorrencia;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getObrigacaoId() {
        return obrigacaoId;
    }

    public UUID getRecebimentoOrigemId() {
        return recebimentoOrigemId;
    }

    public UUID getAutorId() {
        return autorId;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public String getMotivo() {
        return motivo;
    }

    public Ocorrencia getOcorrencia() {
        return ocorrencia;
    }

    public Instant getRegistradaEm() {
        return registradaEm;
    }

}
