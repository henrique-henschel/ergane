package br.app.ergane.api.operacao.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Valor adicional de vendas não detalhadas no período (UC24); não gera itens, produtos nem horários. D06 pendente. */
@Entity
@Table(name = "complementos_agregados")
public class ComplementoAgregado {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @Column(nullable = false)
    private LocalDate periodoInicio;

    @Column(nullable = false)
    private LocalDate periodoFim;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorAdicional;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant registradoEm;

    @Column(nullable = true)
    private UUID substituidoPorId;

    @Version
    @Column(nullable = false)
    private Long versao;

    protected ComplementoAgregado() {

    }

    public ComplementoAgregado(UUID contaId, UUID autorId, LocalDate periodoInicio, LocalDate periodoFim,
                               BigDecimal valorAdicional) {
        this.contaId = contaId;
        this.autorId = autorId;
        this.periodoInicio = periodoInicio;
        this.periodoFim = periodoFim;
        this.valorAdicional = valorAdicional;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getAutorId() {
        return autorId;
    }

    public LocalDate getPeriodoInicio() {
        return periodoInicio;
    }

    public LocalDate getPeriodoFim() {
        return periodoFim;
    }

    public BigDecimal getValorAdicional() {
        return valorAdicional;
    }

    public Instant getRegistradoEm() {
        return registradoEm;
    }

    public UUID getSubstituidoPorId() {
        return substituidoPorId;
    }

    public Long getVersao() {
        return versao;
    }

}
